import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileIndex } from "@seki/core";
import { installMapTilesAsync } from "@seki/sim/map-tiles";
import { type Fetch, fetchTilePort } from "../src/map-tiles-fetch";

/** The traffic's table of routes as the server holds it (ADR-0115 B3c5c2): no route, its text's digest in the index. */
const ROUTES = `{"format":${MAP_TILE_FORMAT},"fingerprint":{"routes":"","lanes":""},"routes":[]}\n`;
const ROUTES_FILE = { sha256: createHash("sha256").update(ROUTES).digest("hex"), bytes: Buffer.byteLength(ROUTES) };

const INDEX: MapTileIndex = {
  format: MAP_TILE_FORMAT,
  tileSize: MAP_TILE_SIZE,
  tiles: [
    {
      id: "1_0",
      chunks: [{ id: "a-0-0", bounds: { minX: 260, maxX: 400, minZ: 0, maxZ: 100 }, order: 0 }],
      layers: { chunks: { sha256: "c".repeat(64), bytes: 1 }, props: { sha256: "0123456789abcdef".repeat(4), bytes: 1 }, map: { sha256: "d".repeat(64), bytes: 1 }, traffic: { sha256: "e".repeat(64), bytes: 1 } },
    },
  ],
  routes: ROUTES_FILE,
};

/** A server of `files` by path (no query), recording what it was asked; a string is served as the text it is. */
const server = (files: Record<string, unknown>) => {
  const asked: { url: string; cache?: string }[] = [];
  const get: Fetch = async (url, init) => {
    asked.push({ url, ...(init?.cache ? { cache: init.cache } : {}) });
    const body = files[url.split("?")[0]!];
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => (typeof body === "string" ? JSON.parse(body) : body), text: async () => (typeof body === "string" ? body : JSON.stringify(body)) };
  };
  return { get, asked };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the game's map tile port (ADR-0114 E1a)", () => {
  it("asks for the index afresh and for each layer at an address with its digest", async () => {
    const { get, asked } = server({ "map/index.json": INDEX, "map/1_0.props.json": { format: MAP_TILE_FORMAT, props: {} } });
    const port = fetchTilePort("map/", get);
    expect(await port.index()).toEqual(INDEX);
    expect(await port.load("1_0", "props")).toEqual({ format: MAP_TILE_FORMAT, props: {} });
    expect(asked).toEqual([{ url: "map/index.json", cache: "no-cache" }, { url: "map/1_0.props.json?v=0123456789ab" }]);
  });

  it("gives up a request that takes longer than its limit, aborting it, and fails as a server's error does (ADR-0115 B3c8d)", async () => {
    vi.useFakeTimers();
    try {
      const { get } = server({ "map/index.json": INDEX });
      let signal: AbortSignal | undefined;
      // The layer's request hangs for good; the index comes.
      const hanging: Fetch = (url, init) => (url.startsWith("map/index.json") ? get(url, init) : ((signal = init?.signal), new Promise(() => {})));
      const port = fetchTilePort("map/", hanging, 1000);
      await port.index();
      const load = port.load("1_0", "chunks");
      const failed = expect(load).rejects.toThrow("map/1_0.chunks.json?v=cccccccccccc: nothing came in 1 s");
      await vi.advanceTimersByTimeAsync(999);
      expect(signal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await failed;
      expect(signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("brings in a slow link's requests that share it, however long, and gives up one whose body stalls (ADR-0115 B3c8d, v1706)", async () => {
    vi.useFakeTimers();
    try {
      const { get } = server({ "map/index.json": INDEX });
      const layer = new TextEncoder().encode(JSON.stringify({ format: MAP_TILE_FORMAT, props: {} }));
      let stalledSignal: AbortSignal | undefined;
      /** A body coming a byte each `every` ms, `stallAt` bytes in at most. */
      const trickle = (every: number, stallAt = Infinity) => {
        let at = 0;
        return new ReadableStream<Uint8Array>({
          pull: (c) =>
            new Promise<void>((done) =>
              at >= stallAt ? undefined : setTimeout(() => (at < layer.length ? c.enqueue(layer.slice(at, ++at)) : c.close(), done()), every),
            ),
        });
      };
      // The boot's forty-odd layers at once over a link they share: a byte of each every 200 ms, each over 4 s long, past the
      // limit of 1 s as a whole but never 1 s without a byte. One more stalls 5 bytes in.
      const slow: Fetch = async (url, init) => {
        if (url.startsWith("map/index.json")) return get(url, init);
        if (url.startsWith("map/1_0.chunks")) stalledSignal = init?.signal;
        const body = url.startsWith("map/1_0.chunks") ? trickle(200, 5) : trickle(200);
        return { ok: true, status: 200, body, json: async () => ({}), text: async () => "" };
      };
      expect(200 * layer.length).toBeGreaterThan(4 * 1000);
      const port = fetchTilePort("map/", slow, 1000);
      await port.index();
      const layers = Array.from({ length: 42 }, () => port.load("1_0", "props"));
      const stalled = expect(port.load("1_0", "chunks")).rejects.toThrow("map/1_0.chunks.json?v=cccccccccccc: nothing came in 1 s");
      await vi.advanceTimersByTimeAsync(200 * (layer.length + 2));
      expect(await Promise.all(layers)).toEqual(Array.from({ length: 42 }, () => ({ format: MAP_TILE_FORMAT, props: {} })));
      await stalled;
      expect(stalledSignal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("fails on a missing file and on an index of another format", async () => {
    await expect(fetchTilePort("map/", server({ "map/index.json": INDEX }).get).load("9_9", "chunks")).rejects.toThrow("map/9_9.chunks.json: HTTP 404");
    await expect(fetchTilePort("map/", server({ "map/index.json": { ...INDEX, format: 7 } }).get).index()).rejects.toThrow("map/index.json: map tile format 7");
  });

  it("gives the table of routes at an address with its digest, only the one the index lists (ADR-0115 B3c5c2)", async () => {
    const { get, asked } = server({ "map/index.json": INDEX, "map/traffic-routes.json": ROUTES });
    const port = fetchTilePort("map/", get);
    await expect(port.routes()).rejects.toThrow("map/traffic-routes.json: asked for before the index");
    await port.index();
    expect(await port.routes()).toEqual(JSON.parse(ROUTES));
    expect(asked.at(-1)).toEqual({ url: `map/traffic-routes.json?v=${ROUTES_FILE.sha256.slice(0, 12)}` });
    // Another bake's table: of another size, or of the same size and another digest.
    for (const other of [ROUTES.replace("[]", "[ ]"), ROUTES.replace('"routes":""', '"routes":"x"').replace('"lanes":""', '"lanes":"')]) {
      const stale = fetchTilePort("map/", server({ "map/index.json": INDEX, "map/traffic-routes.json": other }).get);
      await stale.index();
      await expect(stale.routes()).rejects.toThrow(/^map\/traffic-routes\.json: \d+ B, sha256 [0-9a-f]{12}; the index lists \d+ B, [0-9a-f]{12}$/);
    }
  });

  it("checks the table's digest on a page without crypto.subtle too (plain HTTP from the LAN)", async () => {
    vi.stubGlobal("crypto", undefined);
    expect(globalThis.crypto?.subtle).toBeUndefined();
    const port = fetchTilePort("map/", server({ "map/index.json": INDEX, "map/traffic-routes.json": ROUTES }).get);
    await port.index();
    expect(await port.routes()).toEqual(JSON.parse(ROUTES));
    // Of the same size, another digest: the size alone would take it.
    const same = ROUTES.replace('"routes":""', '"routes":"x"').replace('"lanes":""', '"lanes":"');
    expect(Buffer.byteLength(same)).toBe(ROUTES_FILE.bytes);
    const stale = fetchTilePort("map/", server({ "map/index.json": INDEX, "map/traffic-routes.json": same }).get);
    await stale.index();
    await expect(stale.routes()).rejects.toThrow(`map/traffic-routes.json: ${ROUTES_FILE.bytes} B, sha256 `);
  });

  it("installs a city the simulation reads, as boot.ts does before the game loads", async () => {
    const chunk = { id: "a-0-0", district: "targ", bounds: INDEX.tiles[0]!.chunks[0]!.bounds, terrain: { originX: 260, originZ: 0, cell: 5, cols: 0, rows: 0, heights: [] } };
    const { get } = server({
      "map/index.json": INDEX,
      "map/traffic-routes.json": ROUTES,
      "map/1_0.chunks.json": { format: MAP_TILE_FORMAT, chunks: [chunk] },
      "map/1_0.props.json": { format: MAP_TILE_FORMAT, props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } } },
      "map/1_0.map.json": { format: MAP_TILE_FORMAT, chunks: [{ id: "a-0-0", district: "targ", bounds: chunk.bounds, ground: [], buildings: [], streets: [] }] },
      "map/1_0.traffic.json": { format: MAP_TILE_FORMAT, pieces: [], nodes: [], edges: [] },
    });
    const slot = Symbol.for("seki.lublin-tables");
    const trafficSlot = Symbol.for("seki.lublin-traffic");
    const holder = globalThis as { [slot]?: unknown; [trafficSlot]?: unknown };
    const [before, trafficBefore] = [holder[slot], holder[trafficSlot]];
    try {
      const { traffic } = await installMapTilesAsync(fetchTilePort("map/", get));
      expect(holder[slot]).toEqual({ chunks: [chunk], props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } }, map: [{ id: "a-0-0", district: "targ", bounds: chunk.bounds, ground: [], buildings: [], streets: [] }], missing: expect.any(Function), holdsChunk: expect.any(Function), entered: expect.any(Function), left: expect.any(Function), keptSince: expect.any(Function) });
      expect(holder[trafficSlot]).toEqual({ net: traffic });
      expect(traffic.has("1_0")).toBe(true);
    } finally {
      holder[slot] = before;
      holder[trafficSlot] = trafficBefore;
    }
  });
});
