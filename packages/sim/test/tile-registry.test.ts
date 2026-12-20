import { types } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TILE_DRAW_UNLOAD_RADIUS, MAP_TRAFFIC_ROUTES_FILE, SCENERY_FAR_UNLOAD_RADIUS, type MapTileLayer, type MapTilePort, mapTileReach, mapTilesWithin } from "@seki/core";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { MAP_BOOT_AT, MapTileRegistry, MapTileStream, enterMapTiles, firstMapTiles, openMapTiles, withContentReach } from "../src/content/lublin/tiles";
import { PLAYER_SPAWN } from "../src/content/district-m0";
import { CONTENT_REACH } from "../src/content/lublin/content-reach.generated";
import type * as WorldMap from "../src/content/world-map";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { INDEX, NABRZEZE, NOT_LOADED, QUAY, START, content, load, read, round, text } from "./fixtures/tile-registry";

/**
 * The registry of the map tiles held in memory (ADR-0115 B3c1): the `map` layer of every tile, the content of the
 * tiles round a point, ghosts for the chunks of the rest. A ghost tells its id, district and bounds, and any other
 * read fails naming it; a tile coming in fills its ghosts, so the tables read as the whole city's once every tile
 * is in, whatever order they came in. Tiles come in nearest first, within `MAP_TILE_DRAW_RADIUS`, and are named to
 * let go only past `MAP_TILE_DRAW_UNLOAD_RADIUS`.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();

/** A server over the disk answering later requests first, counting the requests, failing those `fail` says. */
const server = (fail: (id: string, layer: MapTileLayer) => boolean = () => false) => {
  const asked: string[] = [];
  let delay = 0;
  const port: MapTilePort = {
    index: async () => INDEX,
    load: (id, layer) => {
      asked.push(`${id}.${layer}`);
      return new Promise((done, reject) => setTimeout(() => (fail(id, layer) ? reject(new Error(`map/${id}.${layer}.json: HTTP 503`)) : done(load(id, layer))), 20 - Math.min(20, delay++)));
    },
    routes: async () => read(MAP_TRAFFIC_ROUTES_FILE),
  };
  return { port, asked };
};

describe("the map tiles' registry (ADR-0115 B3c1)", () => {
  it("holds the tiles round the start, their chunks the city's, and ghosts for the rest that tell only their index", () => {
    const registry = round(START);
    const out = INDEX.tiles.map((t) => t.id).filter((id) => !registry.has(id));
    expect(out).toEqual(["9_0", "10_0", "9_1", "10_1"]);
    const { chunks, props, map } = registry.tables;
    expect(chunks.map((c) => c.id)).toEqual(CITY.chunks.map((c) => c.id));
    expect(text(map)).toBe(text(CITY.map));
    const ghosts = chunks.filter((c) => c.id.startsWith("nabrzeze-"));
    expect(ghosts.length).toBeGreaterThan(3);
    for (const c of chunks) expect(types.isProxy(c), c.id).toBe(c.id.startsWith("nabrzeze-"));
    for (const c of chunks.filter((c) => !types.isProxy(c))) expect(text(c), c.id).toBe(text(CITY.chunks.find((d) => d.id === c.id)));
    for (const g of ghosts) {
      const city = CITY.chunks.find((d) => d.id === g.id)!;
      expect([g.district, text(g.bounds)]).toEqual([city.district, text(city.bounds)]);
      expect(() => g.terrain).toThrow(NOT_LOADED);
      expect(() => "terrain" in g).toThrow(NOT_LOADED);
      expect(() => Object.keys(g)).toThrow(NOT_LOADED);
      expect(() => props[g.id]).toThrow(NOT_LOADED);
    }
    expect(() => Object.keys(props)).toThrow(NOT_LOADED);
    expect(text(props["krakowskie-1-1"])).toBe(text(CITY.props["krakowskie-1-1"]));
  });

  it("fills the ghosts as the tiles come in, in any order: the tables read as the whole city's, the same objects", () => {
    for (const order of [(ids: string[]) => ids, (ids: string[]) => [...ids].reverse()]) {
      const registry = round(START);
      const before = [...registry.tables.chunks];
      const out = INDEX.tiles.map((t) => t.id).filter((id) => !registry.has(id));
      for (const id of order(out)) registry.enter(id, content(id));
      expect(registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id));
      expect(registry.tables.chunks.every((c, i) => c === before[i])).toBe(true);
      expect(text(registry.tables)).toBe(text(CITY));
      expect(Object.keys(registry.tables.props)).toEqual(Object.keys(CITY.props));
      expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
    }
  });

  it("names the tiles to bring in nearest first, and the ones to let go only past the unload radius", () => {
    const registry = round(START);
    const legs = [START, NABRZEZE, START];
    let between = 0;
    for (let leg = 0; leg + 1 < legs.length; leg++) {
      const a = legs[leg]!;
      const b = legs[leg + 1]!;
      for (let s = 0; s <= 50; s++) {
        const x = a.x + ((b.x - a.x) * s) / 50;
        const z = a.z + ((b.z - a.z) * s) / 50;
        const enter = registry.toEnter(x, z);
        const leave = registry.toLeave(x, z);
        for (const t of INDEX.tiles) {
          const d = mapTileReach(t, x, z);
          expect(enter.includes(t.id), `${t.id} at ${x},${z}`).toBe(!registry.has(t.id) && d <= MAP_TILE_DRAW_RADIUS);
          expect(leave.includes(t.id), `${t.id} at ${x},${z}`).toBe(registry.has(t.id) && d > MAP_TILE_DRAW_UNLOAD_RADIUS);
          if (registry.has(t.id) && d > MAP_TILE_DRAW_RADIUS && d <= MAP_TILE_DRAW_UNLOAD_RADIUS) between++;
        }
        const reach = enter.map((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, x, z));
        expect(reach).toEqual([...reach].sort((p, q) => p - q));
        for (const id of enter) registry.enter(id, content(id));
      }
    }
    // The walk passed tiles held between the two radii: kept, not named to let go.
    expect(between).toBeGreaterThan(0);
    expect(registry.toLeave(START.x, START.z)).toEqual(["9_0", "10_0", "9_1", "10_1"].filter((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, START.x, START.z) > MAP_TILE_DRAW_UNLOAD_RADIUS));
  });

  it("opens round a point from a server answering in any order, fetches a tile once, and brings one that failed in when asked again", async () => {
    const failing = new Set(["9_0.chunks"]);
    const { port, asked } = server((id, layer) => failing.has(`${id}.${layer}`));
    try {
      const held = await openMapTiles(port, START);
      const { registry } = held;
      expect(lublinTables()).toBe(registry.tables);
      expect(trafficSource()).toEqual({ net: held.traffic });
      expect(asked.filter((a) => a.endsWith(".map")).length).toBe(INDEX.tiles.length);
      expect(registry.tilesIn()).toEqual(mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS));
      asked.length = 0;
      const want = registry.toEnter(QUAY.x, QUAY.z);
      expect([...want].sort()).toEqual(["10_0", "10_1", "9_0", "9_1"]);
      // Nearest first: the quay's tiles by their nearest chunk to the point.
      const reach = want.map((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, QUAY.x, QUAY.z));
      expect(reach).toEqual([...reach].sort((p, q) => p - q));
      expect(want).toEqual(["10_1", "10_0", "9_1", "9_0"]);
      // Two asks at once fetch each layer once; the failed tile stays out and is named again.
      const both = Promise.allSettled([enterMapTiles(held, port, want), enterMapTiles(held, port, want)]);
      const [first, second] = await both;
      expect(first.status).toBe("rejected");
      expect((first as PromiseRejectedResult).reason.message).toMatch(/^map tiles not loaded: map tile 9_0: map\/9_0\.chunks\.json: HTTP 503$/);
      expect(second.status).toBe("fulfilled");
      // Each content layer once, and the traffic's of a tile whose layer was not in yet, with it.
      const traffic = asked.filter((a) => a.endsWith(".traffic"));
      expect(asked.length - traffic.length).toBe(want.length * 2);
      expect(new Set(traffic).size).toBe(traffic.length);
      expect(registry.has("9_0")).toBe(false);
      expect(registry.toEnter(QUAY.x, QUAY.z)).toEqual(["9_0"]);
      expect(() => registry.tables.chunks.find((c) => c.id === "nabrzeze-0-0")!.terrain).toThrow(NOT_LOADED);
      failing.clear();
      await enterMapTiles(held, port, registry.toEnter(QUAY.x, QUAY.z));
      expect(registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id));
      expect(text(lublinTables())).toBe(text(CITY));
      expect(INDEX.tiles.every((t) => held.traffic.has(t.id))).toBe(true);
    } finally {
      setLublinTables(CITY);
      setTrafficSource(TRAFFIC);
    }
  });

  it("leaves out a tile whose content does not match the index, and takes it when it does", () => {
    const registry = round(START);
    const right = content("9_0");
    const chunks = right.chunks as { format: number; chunks: { id: string }[] };
    const renamed = { ...right, chunks: { ...chunks, chunks: [{ ...chunks.chunks[0]!, id: "nabrzeze-9-9" }] } };
    const short = { ...right, chunks: { ...chunks, chunks: [] } };
    expect(registry.ask("9_0")).toBe(true);
    expect(registry.ask("9_0")).toBe(false);
    // On its way, it is not named to bring in again.
    expect(registry.toEnter(QUAY.x, QUAY.z)).toEqual(["10_1", "10_0", "9_1"]);
    expect(() => registry.enter("9_0", renamed)).toThrow("map/9_0.chunks.json: chunk 0 is nabrzeze-9-9, the index lists nabrzeze-0-0");
    expect(registry.has("9_0")).toBe(false);
    expect(() => registry.enter("9_0", short)).toThrow("map/9_0.chunks.json: 0 chunks, the index lists 1");
    expect(registry.has("9_0")).toBe(false);
    expect(registry.ask("9_0")).toBe(true);
    expect(() => registry.enter("9_0", { ...right, props: { format: 0 } })).toThrow("map/9_0.props.json: map tile format 0");
    expect(registry.has("9_0")).toBe(false);
    registry.enter("9_0", right);
    expect(registry.has("9_0")).toBe(true);
    expect(registry.ask("9_0")).toBe(false);
    expect(() => registry.ask("99_99")).toThrow("map tile 99_99: not in the index");
  });

  it("fills every chunk of a tile with several as it comes in (v1453)", () => {
    const registry = round(NABRZEZE);
    const many = INDEX.tiles.filter((t) => t.chunks.length > 1 && !registry.has(t.id));
    expect(many.length).toBeGreaterThan(0);
    for (const t of many) {
      registry.enter(t.id, content(t.id));
      for (const { id } of t.chunks) expect(text(registry.tables.chunks.find((c) => c.id === id)), id).toBe(text(CITY.chunks.find((c) => c.id === id)));
    }
  });

  it("opens the whole city without a point: plain tables, the ones installed", async () => {
    const { port } = server();
    try {
      const { registry } = await openMapTiles(port);
      const { chunks, props } = registry.tables;
      expect(chunks.some((c) => types.isProxy(c))).toBe(false);
      expect(types.isProxy(props)).toBe(false);
      expect(text(registry.tables)).toBe(text(CITY));
      expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
    } finally {
      setLublinTables(CITY);
      setTrafficSource(TRAFFIC);
    }
  });
});

/*
 * The tiles each tile's content reads come in with it (ADR-0115 B3c6d1d): the baked `CONTENT_REACH` (`baked-terrain.test.ts`
 * holds it to what the content reads), so the content of the tiles round the player reads no ghost, and a tile is let go
 * only once no tile held reads it. A read the tiles in do not cover still fails naming the chunk, every time, and gives the
 * city's content once its tile is in (k1498: a failed read keeps nothing).
 */

/** The content of the chunks of `tiles` the game makes first: things, street, rooms, terrain and decks, in a module graph over the tables in the slot. */
const contentOf = async (tiles: readonly string[]): Promise<string> => {
  vi.resetModules();
  const { WORLD_CHUNKS } = (await import("../src/content/world-map")) as typeof WorldMap;
  const ids = new Set(INDEX.tiles.filter((t) => tiles.includes(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
  return text(WORLD_CHUNKS.filter((c) => ids.has(c.id)).map((c) => [c.id, c.props, c.street, c.rooms, c.terrain, c.decks]));
};

describe("the map tiles' registry with what each tile's content reads (ADR-0115 B3c6d1d)", () => {
  const ring = mapTilesWithin(INDEX, NABRZEZE.x, NABRZEZE.z, MAP_TILE_DRAW_RADIUS);

  it("opens round the edge of the quay with every tile the ring's content reads, and its content reads as the city's", async () => {
    const { port } = server();
    try {
      const { registry } = await openMapTiles(port, NABRZEZE);
      // Podzamcze's two tiles in the ring read Podzamcze's others, the Old Town and Krakowskie's east (B3c6d1e step 3), the quay's its own four.
      expect(ring.length).toBeLessThan(INDEX.tiles.length);
      expect(registry.tilesIn()).toEqual(withContentReach(INDEX, ring, CONTENT_REACH));
      for (const id of ring) for (const r of CONTENT_REACH[id] ?? []) expect(registry.has(r), `${r}, read by ${id}`).toBe(true);
      // The registry knows what each tile reads (v1613): nothing to bring in, and no tile the ring's content reads lets go.
      expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
      expect(registry.toLeave(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
      const city = (setLublinTables(CITY), await contentOf(ring));
      setLublinTables(registry.tables);
      expect(await contentOf(ring)).toBe(city);
    } finally {
      setLublinTables(CITY);
      setTrafficSource(TRAFFIC);
      vi.resetModules();
    }
  });

  it("brings in with a tile the tiles its content reads, nearest first, and lets them go only with the last tile reading them", () => {
    const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(), CONTENT_REACH);
    const enter = registry.toEnter(QUAY.x, QUAY.z);
    expect(enter).toEqual(["10_1", "10_0", "9_1", "9_0"]);
    for (const id of enter) registry.enter(id, content(id));
    // At the quay's western edge: the draw radius names Podzamcze's two eastern tiles of Śródmieście and, since 17.12, Podwale's
    // four (ADR-0114); their content six more, the Old Town's 2_-1 and 2_0, Podzamcze's 2_1 and 2_2 and the valley's 1_1 and
    // 1_2 (B3c6d1e step 4: the barriers' cuts baked, Podzamcze reads no tile of Krakowskie).
    const at = NABRZEZE;
    const drawn = mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS).filter((id) => !registry.has(id));
    const wanted = registry.toEnter(at.x, at.z);
    expect(drawn.length).toBeLessThan(wanted.length);
    expect(wanted).toEqual(withContentReach(INDEX, drawn, CONTENT_REACH).filter((id) => !registry.has(id)).sort((a, b) => mapTileReach(INDEX.tiles.find((t) => t.id === a)!, at.x, at.z) - mapTileReach(INDEX.tiles.find((t) => t.id === b)!, at.x, at.z)));
    for (const id of wanted) registry.enter(id, content(id));
    // Far west, past the unload radius of all but Krakowskie's four tiles: the tile their content reads of those held
    // (Krakowskie's east, 1_-1, held from the deptak) kept, though past it too; the Old Town, Podzamcze and the quay, which
    // none of the four reads, let go (B3c6d1e step 3: before, every tile of Śródmieście read every other, and Śródmieście
    // was kept whole; step 4: Krakowskie reads no tile of Podzamcze, its 2_1 goes too; step 6: M0's props read the terrain
    // under them alone, so Krakowskie's middle reads no tile of the Old Town, whose 2_0, kept before, goes too).
    registry.enter("1_-1", content("1_-1"));
    const west = { x: -1500, z: 0 };
    const past = INDEX.tiles.filter((t) => mapTileReach(t, west.x, west.z) > MAP_TILE_DRAW_UNLOAD_RADIUS).map((t) => t.id);
    expect(past).toEqual(expect.arrayContaining(["1_-1", "2_-1", "2_0", "2_1", "3_1", "3_2", "9_0", "10_0", "9_1", "10_1"]));
    expect(CONTENT_REACH["0_0"]).toEqual(expect.arrayContaining(["1_-1"]));
    expect(CONTENT_REACH["0_0"]).not.toEqual(expect.arrayContaining(["2_0"]));
    expect(registry.has("1_-1")).toBe(true);
    // ADR-0114 E5: the Czechówka valley's 0_1, read by Krakowskie's 0_0 and -1_0, reads Podzamcze's 2_1 and 2_2 by its seam, so they stay.
    // Podwale (ADR-0114, 17.12): its four tiles go, and with them the Old Town's 2_-1, which only Podwale's tiles read.
    // Bernardyńska (ADR-0114, 20.12): its 2_-2 goes too, and Zamojska's 3_-3 and Al. Unii's 3_-2 (20.12).
    expect(registry.toLeave(west.x, west.z)).toEqual(["2_-1", "2_0", "3_1", "3_2", "9_0", "10_0", "9_1", "10_1", "3_-1", "4_-1", "3_0", "4_0", "2_-2", "3_-3", "3_-2"]);
  });

  it("fails a read of a tile not in every time, naming its chunk, and reads the city's once it is in (k1498)", async () => {
    // The quay without its south-eastern tile, whose terrain the north-western one's seams read.
    const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(["9_0", "10_0", "9_1"].map((id) => [id, content(id)])), CONTENT_REACH);
    expect(CONTENT_REACH["9_0"]).toContain("10_1");
    expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toContain("10_1");
    try {
      const city = (setLublinTables(CITY), await contentOf(["9_0"]));
      setLublinTables(registry.tables);
      vi.resetModules();
      const { WORLD_CHUNKS } = (await import("../src/content/world-map")) as typeof WorldMap;
      const quay = WORLD_CHUNKS.find((c) => c.id === "nabrzeze-0-0")!;
      for (let i = 0; i < 2; i++) expect(() => [quay.street, quay.terrain]).toThrow(/^chunk nabrzeze-1-1: its tile is not loaded, /);
      registry.enter("10_1", content("10_1"));
      expect(text([[quay.id, quay.props, quay.street, quay.rooms, quay.terrain, quay.decks]])).toBe(city);
    } finally {
      setLublinTables(CITY);
      vi.resetModules();
    }
  });
});

/*
 * The landmarks stay drawn after the ring of tiles shrank (ADR-0115 B3c6d1e step 3, the curator's Z3'): from a point in
 * each district and from the start and the quay's east, every landmark building whose chunk the scenery's far ring holds
 * (to its unload radius) is in a tile held, the city's building to the outline, so its detail or its far body is drawn;
 * one past that ring is the castle group's silhouette (`SKYLINE_LANDMARKS` in the engine, baked, reading no chunk:
 * `import-over-ring.test.ts`) or out of sight in the city as well. A list, not a picture.
 */

/** The landmarks: name, OSM id, chunk. */
const LANDMARKS = [
  ["Brama Krakowska", "r7224409", "stare-miasto-0-0"],
  ["Wieża Trynitarska", "w66286371", "stare-miasto-0-0"],
  ["Archikatedra", "w66286341", "stare-miasto-1-0"],
  ["Zamek", "w48500136", "podzamcze-1-0"],
  ["Donżon", "w450180469", "podzamcze-1-0"],
  ["Kaplica", "w66258167", "podzamcze-2-0"],
  ["Brama Grodzka", "w232362876", "stare-miasto-1-1"],
] as const;
/** The castle group, drawn past the far ring as the skyline's silhouette. */
const SKYLINE = new Set<string>(["w48500136", "w450180469", "w66258167"]);
const tileOf = (chunk: string): string => INDEX.tiles.find((t) => t.chunks.some((c) => c.id === chunk))!.id;
const reachOf = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, at: { x: number; z: number }): number =>
  Math.hypot(Math.max(b.minX - at.x, 0, at.x - b.maxX), Math.max(b.minZ - at.z, 0, at.z - b.maxZ));

/** What the tiles held round `at` give of each landmark. */
const landmarksAt = (registry: MapTileRegistry, at: { x: number; z: number }): string[] =>
  LANDMARKS.map(([name, id, chunk]) => {
    const city = CITY.chunks.find((c) => c.id === chunk)!;
    if (reachOf(city.bounds, at) > SCENERY_FAR_UNLOAD_RADIUS) return `${name}: ${SKYLINE.has(id) ? "skyline" : "out of sight"}`;
    if (!registry.has(tileOf(chunk))) return `${name}: its tile ${tileOf(chunk)} not held`;
    const held = registry.tables.chunks.find((c) => c.id === chunk)!.buildings.find((b) => b.id === id);
    return `${name}: ${text(held) === text(city.buildings.find((b) => b.id === id)) ? "drawn" : "not the city's"}`;
  });

describe("the landmarks round each district over the tiles held (ADR-0115 B3c6d1e step 3, Z3')", () => {
  const near = LANDMARKS.map(([name]) => `${name}: drawn`);
  const castle = new Set(["Zamek", "Donżon", "Kaplica"]);
  it.each([
    ["the start", START, near],
    ["Krakowskie", { x: -100, z: 70 }, near],
    ["the Old Town", { x: 600, z: -100 }, near],
    ["Podzamcze", { x: 950, z: 650 }, near],
    ["the quay", NABRZEZE, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "drawn" : "out of sight"}`)],
    ["the quay's east", QUAY, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "skyline" : "out of sight"}`)],
    // B3c6d1e step 4: every point of the map whose ring shrinks, one of each ring (a sweep every 50 m): the quay's west
    // edge drops Krakowskie's west, its south Krakowskie's east and the Old Town's 2_-1, as the quay itself.
    ["the quay's west edge", { x: 2300, z: 100 }, LANDMARKS.map(([name]) => `${name}: ${name.startsWith("Brama K") || name.startsWith("Wieża") ? "out of sight" : "drawn"}`)],
    ["the quay's south", { x: 2650, z: 100 }, LANDMARKS.map(([name]) => `${name}: ${name === "Kaplica" ? "drawn" : castle.has(name) ? "skyline" : "out of sight"}`)],
    // Step 5 (Z3''): the Old Town's 2_0 no longer reads Krakowskie's middle (its scene made Neon Koi's back on its terrain),
    // so north of the quay's west edge the ring drops 0_-1 and 0_0, Brama Grodzka and the castle drawn, the rest out of sight.
    ["the quay's west, north of its edge", { x: 2300, z: 240 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) || name === "Brama Grodzka" ? "drawn" : "out of sight"}`)],
    // Off the map (pnpm ring:edge's sweep round it), Krakowskie's -1_-1 no longer reads 1_-1 and 1_0, nor Krakowskie's east
    // (1_-1, krakowskie-2-0) its 2_1: west of Krakowskie the ring drops them, no landmark drawn there, the castle on the skyline.
    ["west of Krakowskie, off the map", { x: -1760, z: -380 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "skyline" : "out of sight"}`)],
    ["west of Krakowskie, nearer", { x: -1320, z: -380 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "skyline" : "out of sight"}`)],
    // Step 6 (Z3''): M0's and the Old Town's props read the terrain under them alone, so Krakowskie's middle (0_-1, 0_0)
    // no longer reads the Old Town, its east (1_0) not Krakowskie's west, nor the Old Town's 2_-1 Podzamcze's 3_1. Off the
    // map each class of pnpm ring:edge: west of Krakowskie the ring drops the Old Town or 3_1, north of the map Krakowskie's
    // west; where the far ring holds the Old Town's gates or every landmark, they are drawn.
    ["west of Krakowskie, without the Old Town", { x: -1540, z: -380 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "skyline" : "out of sight"}`)],
    ["west of Krakowskie, without 3_1", { x: -1100, z: -350 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "skyline" : name.startsWith("Brama K") || name.startsWith("Wieża") ? "drawn" : "out of sight"}`)],
    ["north of the map, without Krakowskie's west", { x: 360, z: 1720 }, LANDMARKS.map(([name]) => `${name}: ${castle.has(name) ? "drawn" : "out of sight"}`)],
    ["north-east of the map, without Krakowskie's west", { x: 1330, z: 1290 }, LANDMARKS.map(([name]) => `${name}: drawn`)],
  ])("opens round %s with every landmark the far ring draws", async (_, at, want) => {
    const { port } = server();
    try {
      const { registry } = await openMapTiles(port, at);
      expect(landmarksAt(registry, at)).toEqual(want);
    } finally {
      setLublinTables(CITY);
      setTrafficSource(TRAFFIC);
    }
  });
});

/*
 * The tiles streamed round the game (ADR-0115 B3c6d3, Z5): opened round a point, the tiles the registry and the traffic
 * want there are in, so the stream has nothing to bring (no ring of its own, and hysteresis keeps a tile but never pulls
 * one in); moved away, it brings what the point wants, a load's sleepers' chunks' tiles with it, and a tile that does not
 * come is named and asked for again.
 */
describe("the map's tiles streamed round the game (ADR-0115 B3c6d3)", () => {
  const PODZAMCZE = { x: 1076.65, z: 160.6 };
  const OLD_TOWN = { x: 560, z: -20 };
  const WEST_OF_QUAY = { x: 2300, z: 240 };
  const restore = () => {
    setLublinTables(CITY);
    setTrafficSource(TRAFFIC);
  };

  it("boots at the new game's start", () => {
    expect(Math.hypot(MAP_BOOT_AT.x - PLAYER_SPAWN.position.x, MAP_BOOT_AT.z - PLAYER_SPAWN.position.z)).toBeLessThan(1);
    expect(firstMapTiles(INDEX, MAP_BOOT_AT)).toEqual(firstMapTiles(INDEX, PLAYER_SPAWN.position));
  });

  it.each([
    ["the start", START],
    ["the Old Town", OLD_TOWN],
    ["the footbridge of podzamcze-2-0", PODZAMCZE],
    ["north of the quay's west edge", WEST_OF_QUAY],
    ["Nabrzeże", NABRZEZE],
    ["the quay's east", QUAY],
  ])("opened round %s, wants nothing more there", async (_, at) => {
    const { port, asked } = server();
    try {
      const held = await openMapTiles(port, at);
      const stream = new MapTileStream(held, port);
      expect(held.registry.tilesIn()).toEqual(firstMapTiles(INDEX, at));
      expect(held.registry.toEnter(at.x, at.z)).toEqual([]);
      expect(held.traffic.toEnter(at.x, at.z, held.registry.wanted(at.x, at.z))).toEqual([]);
      expect([stream.missing(at), stream.ready(at)]).toEqual([[], true]);
      asked.length = 0;
      stream.pump(at);
      await stream.bring(at);
      expect(asked).toEqual([]);
    } finally {
      restore();
    }
  });

  it("holds a point's content only with every tile its tile reads", async () => {
    const { port } = server();
    try {
      const { registry } = await openMapTiles(port, WEST_OF_QUAY);
      const centre = (tile: string) => {
        const b = INDEX.tiles.find((t) => t.id === tile)!.chunks[0]!.bounds;
        return [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2] as const;
      };
      // 1_-1 is in, read by 2_0, but reads Krakowskie's middle, which is not.
      expect(["1_-1", "2_0", "9_0"].map((id) => registry.has(id))).toEqual([true, true, true]);
      expect(["1_-1", "2_0", "9_0"].map((id) => registry.holds(...centre(id)))).toEqual([false, true, true]);
      expect(registry.holds(START.x, START.z)).toBe(false);
      // And by chunk, for the renderer's readers of the whole city's lists (B3c6d3b): the same tile with its row.
      const chunkOf = (tile: string) => INDEX.tiles.find((t) => t.id === tile)!.chunks[0]!.id;
      expect(["1_-1", "2_0", "9_0", "0_0"].map((id) => registry.tables.holdsChunk!(chunkOf(id)))).toEqual([false, true, true, false]);
    } finally {
      restore();
    }
  });

  it("brings in what a point wants, a load's sleepers' tiles with it, and names a tile that did not come", async () => {
    let down = true;
    const { port, asked } = server((id, layer) => down && id === "0_0" && layer === "chunks");
    try {
      const held = await openMapTiles(port, QUAY);
      const stream = new MapTileStream(held, port);
      const sleepers = { ...QUAY, chunks: ["krakowskie-1-0"] };
      const tile = INDEX.tiles.find((t) => t.chunks.some((c) => c.id === "krakowskie-1-0"))!.id;
      const want = withContentReach(INDEX, [tile], CONTENT_REACH);
      expect(stream.missing(sleepers)).toEqual(want);
      await expect(stream.bring(sleepers)).rejects.toThrow(/map tile 0_0/);
      expect(stream.missing(sleepers)).toEqual(["0_0"]);
      down = false;
      asked.length = 0;
      const entered = held.registry.tables.entered!();
      await stream.bring(sleepers);
      expect(asked).toEqual(["0_0.chunks", "0_0.props"]);
      // One tile more in: the renderer's readers by chunk look again (B3c6d3b).
      expect(held.registry.tables.entered!()).toBe(entered + 1);
      expect([stream.ready(sleepers), stream.error]).toEqual([true, null]);
      expect(held.registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id).filter((id) => firstMapTiles(INDEX, QUAY).includes(id) || want.includes(id)));
    } finally {
      restore();
    }
  });

  it("with every tile in, wants nothing anywhere without reading a ring (U2 of v1643)", async () => {
    const { port, asked } = server();
    try {
      const held = await openMapTiles(port);
      const stream = new MapTileStream(held, port);
      const rings = [vi.spyOn(held.registry, "wanted"), vi.spyOn(held.registry, "toEnter"), vi.spyOn(held.traffic, "toEnter")];
      asked.length = 0;
      for (const at of [START, NABRZEZE, QUAY, { x: 9000, z: 9000 }]) {
        expect([stream.ready(at), stream.missing(at), stream.stuck(at)]).toEqual([true, [], []]);
        stream.pump(at);
      }
      expect(rings.map((r) => r.mock.calls.length)).toEqual([0, 0, 0]);
      expect(asked).toEqual([]);
    } finally {
      restore();
    }
  });
});
