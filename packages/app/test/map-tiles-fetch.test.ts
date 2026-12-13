import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileIndex } from "@seki/core";
import { installMapTilesAsync } from "@seki/sim/map-tiles";
import { type Fetch, fetchTilePort } from "../src/map-tiles-fetch";

/** The traffic's table of routes as the server holds it (ADR-0115 B3c5c2): no route, its text's digest in the index. */
const ROUTES = `{"format":${MAP_TILE_FORMAT},"fingerprint":{"routes":"","lanes":""},"routes":[]}\n`;
/** A file's entry in the index: its text's digest and size. */
const fileOf = (text: string) => ({ sha256: createHash("sha256").update(text).digest("hex"), bytes: Buffer.byteLength(text) });
const ROUTES_FILE = fileOf(ROUTES);

/** Tile 1_0's layers as the server holds them, a chunk of the `targ` beside the Nabrzeże; their digests in the index. */
const CHUNK = { id: "a-0-0", district: "targ", bounds: { minX: 260, maxX: 400, minZ: 0, maxZ: 100 }, terrain: { originX: 260, originZ: 0, cell: 5, cols: 0, rows: 0, heights: [] } };
const LAYERS = {
  chunks: JSON.stringify({ format: MAP_TILE_FORMAT, chunks: [CHUNK] }),
  props: JSON.stringify({ format: MAP_TILE_FORMAT, props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } } }),
  map: JSON.stringify({ format: MAP_TILE_FORMAT, chunks: [{ id: "a-0-0", district: "targ", bounds: CHUNK.bounds, ground: [], buildings: [], streets: [] }] }),
  traffic: JSON.stringify({ format: MAP_TILE_FORMAT, pieces: [], nodes: [], edges: [] }),
} as const;
const LAYER_FILES = Object.fromEntries(Object.entries(LAYERS).map(([layer, text]) => [`map/1_0.${layer}.json`, text]));

const INDEX: MapTileIndex = {
  format: MAP_TILE_FORMAT,
  tileSize: MAP_TILE_SIZE,
  tiles: [
    {
      id: "1_0",
      chunks: [{ id: "a-0-0", bounds: CHUNK.bounds, order: 0 }],
      layers: { chunks: fileOf(LAYERS.chunks), props: fileOf(LAYERS.props), map: fileOf(LAYERS.map), traffic: fileOf(LAYERS.traffic) },
    },
  ],
  routes: ROUTES_FILE,
};
const v = (layer: keyof typeof LAYERS) => INDEX.tiles[0]!.layers[layer].sha256.slice(0, 12);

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
    const { get, asked } = server({ "map/index.json": INDEX, ...LAYER_FILES });
    const port = fetchTilePort("map/", get);
    expect(await port.index()).toEqual(INDEX);
    expect(await port.load("1_0", "props")).toEqual(JSON.parse(LAYERS.props));
    expect(asked).toEqual([{ url: "map/index.json", cache: "no-cache" }, { url: `map/1_0.props.json?v=${v("props")}` }]);
  });

  it("takes a layer only as the index lists it, so a tile that comes back is the one it let go of (ADR-0115 B3c8d2)", async () => {
    const files: Record<string, unknown> = { "map/index.json": INDEX, ...LAYER_FILES };
    const port = fetchTilePort("map/", server(files).get);
    await expect(port.load("1_0", "chunks")).rejects.toThrow("map/1_0.chunks.json: asked for before the index");
    await port.index();
    for (const layer of ["chunks", "props", "map", "traffic"] as const) expect(await port.load("1_0", layer)).toEqual(JSON.parse(LAYERS[layer]));
    // The map baked again on the server since the index: each layer of the tile, of the same size or of another.
    const sameSize = LAYERS.chunks.replace('"targ"', '"tarh"');
    expect(Buffer.byteLength(sameSize)).toBe(INDEX.tiles[0]!.layers.chunks.bytes);
    const again = {
      chunks: [sameSize, LAYERS.chunks.replace("[]}}", "[0]}}")],
      props: [LAYERS.props.replace("[1,", "[3,"), LAYERS.props.replace('"bench"', '"benches"')],
      map: [LAYERS.map.replace('"ground"', '"grund_"')],
      traffic: [LAYERS.traffic.replace('"pieces":[]', '"pieces":[ ]')],
    } as const;
    for (const layer of ["chunks", "props", "map", "traffic"] as const) {
      for (const text of again[layer]) {
        expect(text).not.toBe(LAYERS[layer]);
        files[`map/1_0.${layer}.json`] = text;
        await expect(port.load("1_0", layer), `${layer}: ${text}`).rejects.toThrow(
          new RegExp(`^map/1_0\\.${layer}\\.json: ${Buffer.byteLength(text)} B, sha256 [0-9a-f]{12}; the index lists ${INDEX.tiles[0]!.layers[layer].bytes} B, ${v(layer)}$`),
        );
      }
      files[`map/1_0.${layer}.json`] = LAYERS[layer];
      expect(await port.load("1_0", layer)).toEqual(JSON.parse(LAYERS[layer]));
    }
    // A tile the index has not: not asked for.
    const { get, asked } = server(files);
    const other = fetchTilePort("map/", get);
    await other.index();
    await expect(other.load("9_9", "chunks")).rejects.toThrow("map/9_9.chunks.json: the index lists no tile 9_9");
    expect(asked.map((a) => a.url)).toEqual(["map/index.json"]);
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
      const failed = expect(load).rejects.toThrow(`map/1_0.chunks.json?v=${v("chunks")}: nothing came to the port in 1 s`);
      await vi.advanceTimersByTimeAsync(999);
      expect(signal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await failed;
      expect(signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("brings in a slow link's requests queued six at a time, however long, and gives up when the port gets nothing (ADR-0115 B3c8d, v1706b)", async () => {
    vi.useFakeTimers();
    try {
      const { get } = server({ "map/index.json": INDEX });
      const layer = new TextEncoder().encode(LAYERS.props);
      // The browser's six connections to the host over HTTP/1.1: a request waits in its queue, without a byte, for one free.
      let free = 6;
      const queue: (() => void)[] = [];
      const connection = () => (free > 0 ? (free--, Promise.resolve()) : new Promise<void>((r) => queue.push(r)));
      const release = () => (queue.length > 0 ? queue.shift()!() : free++);
      let stalledSignal: AbortSignal | undefined;
      /** A body coming a byte each 200 ms over its connection, `stallAt` bytes in at most. */
      const trickle = (stallAt = Infinity) => {
        let at = 0;
        return new ReadableStream<Uint8Array>({
          pull: (c) =>
            new Promise<void>((done) =>
              at >= stallAt ? undefined : setTimeout(() => (at < layer.length ? c.enqueue(layer.slice(at, ++at)) : (c.close(), release()), done()), 200),
            ),
        });
      };
      const slow: Fetch = async (url, init) => {
        if (url.startsWith("map/index.json")) return get(url, init);
        await connection();
        const stalls = url.startsWith("map/1_0.chunks");
        if (stalls) stalledSignal = init?.signal;
        return { ok: true, status: 200, body: trickle(stalls ? 5 : Infinity), json: async () => ({}), text: async () => "" };
      };
      // The boot's forty-one layers at once, each over 4 s on its connection, the last ones some 30 s in the queue: far past
      // the limit of 1 s, but the port never 1 s without a byte.
      expect(200 * layer.length).toBeGreaterThan(4 * 1000);
      const port = fetchTilePort("map/", slow, 1000);
      await port.index();
      const layers = Array.from({ length: 41 }, () => port.load("1_0", "props"));
      await vi.advanceTimersByTimeAsync(200 * (layer.length + 2) * Math.ceil(41 / 6));
      expect(await Promise.all(layers)).toEqual(Array.from({ length: 41 }, () => JSON.parse(LAYERS.props)));
      // A request that stalls 5 bytes in with nothing else on its way: the port gets nothing for 1 s, and it is given up.
      const stalled = expect(port.load("1_0", "chunks")).rejects.toThrow(`map/1_0.chunks.json?v=${v("chunks")}: nothing came to the port in 1 s`);
      await vi.advanceTimersByTimeAsync(200 * 5 + 999);
      expect(stalledSignal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await stalled;
      expect(stalledSignal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("fails on a missing file and on an index of another format", async () => {
    const port = fetchTilePort("map/", server({ "map/index.json": INDEX }).get);
    await port.index();
    await expect(port.load("1_0", "chunks")).rejects.toThrow(`map/1_0.chunks.json?v=${v("chunks")}: HTTP 404`);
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
    const chunk = CHUNK;
    const { get } = server({ "map/index.json": INDEX, "map/traffic-routes.json": ROUTES, ...LAYER_FILES });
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
