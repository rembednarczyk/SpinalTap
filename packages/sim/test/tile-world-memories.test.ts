import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TRAFFIC_ROUTES_FILE, type MapTilePort, mapTilesWithin } from "@seki/core";
import type { MapTileContent } from "../src/content/lublin/tile-registry";
import { lublinTables, setLublinTables, worldChunkHeld } from "../src/content/lublin/tile-slot";
import { CONTENT_REACH, MapTileRegistry, openMapTiles, withContentReach } from "../src/content/lublin/tiles";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { OFF_TILE_REACH } from "../src/content/lublin/off-tile-reach.generated";
import type { ChunkDef } from "../src/content/world-map";
import type { StreamCatalog } from "../src/world/stream-catalog";
import { INDEX, QUAY, START, content, load, read, text } from "./fixtures/tile-registry";

/*
 * The world's memories letting go of a tile that left (ADR-0115 B3c8b3a): the stream's catalog forgets the templates of
 * a tile whose chunk lost its content and counts it again with the same ids, a sleeper's id known without counting its
 * chunk, and the ground lets go of a chunk's terrain and bridges. Each in a module graph of its own over the registry
 * round the start with the quay's tiles in, its rows `CONTENT_REACH` as the game has them.
 */

const CITY = lublinTables();
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

const ringOverQuay = (): MapTileRegistry => {
  const ids = withContentReach(INDEX, mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);
  const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(ids.map((id) => [id, content(id)])), CONTENT_REACH);
  for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
  return registry;
};
/** The quay's tiles, none of them round the start. */
const QUAY_TILES = ["9_0", "10_0", "9_1", "10_1"];
const tileOf = (id: string): string => INDEX.tiles.find((t) => t.chunks.some((c) => c.id === id))?.id ?? "";
const gone = (tile: string): RegExp => new RegExp(`its tile is not loaded, .* \\(map tile ${tile}\\)`);
/** The tile's content with the car parks of its chunks taken out (the probe of B3c8a: a tile back with other content). */
const withoutCarParks = (id: string): MapTileContent => {
  const c = content(id);
  for (const chunk of (c.chunks as { chunks: { carParks?: unknown }[] }).chunks) delete chunk.carParks;
  return c;
};
/** The tile's content without its buildings, the solids its chunks count first: the ids of its characters and devices move (v1677). */
const withoutBuildings = (id: string): MapTileContent => {
  const c = content(id);
  for (const chunk of (c.chunks as { chunks: { buildings?: unknown[] }[] }).chunks) chunk.buildings = [];
  return c;
};

/** The world's modules in a graph of their own over the tables in the slot now. */
const fresh = async () => {
  vi.resetModules();
  const world = await import("../src/content/world-map");
  const { StreamCatalog } = await import("../src/world/stream-catalog");
  const { IdAllocator } = await import("../src/world/factory");
  const { GroundField } = await import("../src/world/ground");
  const { cityGroundPlan } = await import("../src/content/lublin/ground-plan");
  return {
    chunks: world.WORLD_CHUNKS,
    devices: world.WORLD_DEVICES,
    catalog: () => new StreamCatalog(new IdAllocator(), world.WORLD_CHUNKS, world.WORLD_DEVICES, world.WORLD_METRO),
    ground: () => new GroundField(world.WORLD_CHUNKS, [], [], cityGroundPlan(world.WORLD_CHUNKS)),
  };
};

/** The quay's chunk with a keyed character and the most solids of its street (its parked cars among them). */
const pick = (chunks: readonly ChunkDef[]): ChunkDef =>
  chunks.filter((c) => QUAY_TILES.includes(tileOf(c.id)) && c.actors.length > 0).sort((a, b) => (b.street?.length ?? 0) - (a.street?.length ?? 0))[0]!;

/** What the catalog gives of a chunk: its solids (id, parked car's place, where it stands) and its keyed characters. */
const view = (catalog: StreamCatalog, id: string) => ({
  props: catalog.propsOf(id).map((t) => [t.id, t.parked ?? null, text(t.make().position)]),
  actors: catalog.actorsOf(id).map((t) => [t.id, t.key]),
});

describe("the stream's catalog over a tile that left (ADR-0115 B3c8b3a)", () => {
  it("forgets the tile's templates, knows a sleeper's id without its chunk, and counts the tile back with the same ids", async () => {
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const m = await fresh();
    const chunk = pick(m.chunks);
    const tile = tileOf(chunk.id);
    const catalog = m.catalog();
    const before = view(catalog, chunk.id);
    expect(before.props.filter(([, parked]) => parked !== null).length).toBeGreaterThan(0);
    const [id, key] = before.actors[0] as [number, string];
    registry.leave(tile);
    expect(() => catalog.propsOf(chunk.id)).toThrow(gone(tile));
    expect(() => catalog.actorsOf(chunk.id)).toThrow(gone(tile));
    // A sleeper of the tile gone (the cap on corpses, a save, the last threat): its id and key without counting its chunk.
    expect([catalog.idOf(key, []), catalog.keyOf(id)]).toEqual([id, key]);
    registry.enter(tile, content(tile));
    expect(view(catalog, chunk.id)).toEqual(before);
  });

  it("gives a tile back with other content (no car parks) the templates a fresh catalog counts over it", async () => {
    const other = ringOverQuay();
    setLublinTables(other.tables);
    const chunk = pick((await fresh()).chunks);
    const tile = tileOf(chunk.id);
    other.leave(tile);
    other.enter(tile, withoutCarParks(tile));
    const want = view((await fresh()).catalog(), chunk.id);
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const catalog = (await fresh()).catalog();
    const before = view(catalog, chunk.id);
    expect(want).not.toEqual(before);
    registry.leave(tile);
    registry.enter(tile, withoutCarParks(tile));
    expect(view(catalog, chunk.id)).toEqual(want);
  });

  it("gives the keyed characters and devices of a tile back with other content the ids of a fresh catalog, and forgets their old ids (v1677)", async () => {
    // The ids the keys of the quay's tiles wake with, and the key each id names, of a catalog `catalog`.
    const keysOf = (m: Awaited<ReturnType<typeof fresh>>) => {
      const chunks = m.chunks.filter((c) => QUAY_TILES.includes(tileOf(c.id)));
      const ids = new Set(chunks.map((c) => c.id));
      return [...chunks.flatMap((c) => c.actors.map((a) => a.spawn.key)), ...m.devices.filter((d) => ids.has(d.chunk)).map((d) => d.key)];
    };
    const ids = (catalog: StreamCatalog, keys: readonly string[]) => keys.map((k) => catalog.idOf(k, []) ?? null);
    const other = ringOverQuay();
    setLublinTables(other.tables);
    for (const t of QUAY_TILES) other.leave(t);
    for (const t of QUAY_TILES) other.enter(t, withoutBuildings(t));
    const m0 = await fresh();
    const keys = keysOf(m0);
    const wantCatalog = m0.catalog();
    const want = ids(wantCatalog, keys);
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const catalog = (await fresh()).catalog();
    const before = ids(catalog, keys);
    // The buildings gone, the characters' and devices' ids move: a device's (its place taken again, M2) and a character's (M4).
    const moved = keys.flatMap((k, i) => (before[i] !== want[i] ? [k] : []));
    expect(moved.some((k) => m0.devices.some((d) => d.key === k))).toBe(true);
    expect(moved.some((k) => !m0.devices.some((d) => d.key === k))).toBe(true);
    for (const t of QUAY_TILES) registry.leave(t);
    for (const t of QUAY_TILES) registry.enter(t, withoutBuildings(t));
    // Counted again (a keyed place keeps its id till then: the tile came back the same so far, B3c8d checks its sha).
    for (const c of m0.chunks) if (QUAY_TILES.includes(tileOf(c.id))) catalog.actorsOf(c.id);
    expect(ids(catalog, keys)).toEqual(want);
    // An old id names what it names in the fresh catalog, never the key that left it (M4).
    const old = before.filter((id): id is number => id !== null && !want.includes(id));
    expect(old.length).toBeGreaterThan(0);
    expect(old.map((id) => catalog.keyOf(id) ?? null)).toEqual(old.map((id) => wantCatalog.keyOf(id) ?? null));
  });
});

describe("the ground over a tile that left (ADR-0115 B3c8b3a)", () => {
  it("lets go of a chunk's terrain and of the bridges read from it, and reads them again once the tile is back", async () => {
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const m = await fresh();
    const ground = m.ground();
    // A bridge of the quay's tiles (over the Bystrzyca) and a point of the terrain of the chunk under its middle.
    const chunks = m.chunks.filter((c) => QUAY_TILES.includes(tileOf(c.id)));
    const mid = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 });
    const under = (p: { x: number; z: number }) => chunks.find((c) => p.x >= c.bounds.minX && p.x <= c.bounds.maxX && p.z >= c.bounds.minZ && p.z <= c.bounds.maxZ);
    const bridge = ground.bridges.find((d) => under(mid(d.box)))!;
    const chunk = under(mid(bridge.box))!;
    const at = { x: chunk.bounds.minX + 1, z: chunk.bounds.minZ + 1 };
    const read = () => ({ height: ground.heightAt(at.x, at.z), slope: ground.slopeAt(at.x, at.z), bridge: text(bridge.ring) });
    const before = read();
    for (const t of QUAY_TILES) registry.leave(t);
    const anyGone = gone(`(?:${QUAY_TILES.join("|")})`);
    // The bridge first: its own check, before a height's lets it go (M7 of v1677).
    expect(() => bridge.ring).toThrow(anyGone);
    expect(() => ground.heightAt(at.x, at.z)).toThrow(anyGone);
    for (const t of QUAY_TILES) registry.enter(t, content(t));
    expect(read()).toEqual(before);
  });
});

/** The tile's content with its chunks' terrain made steep (a slope of 1 along the rows): no block of it gentle. */
const steep = (id: string): MapTileContent => {
  const c = content(id);
  for (const chunk of (c.chunks as { chunks: { terrain?: { cols: number; cell: number; heights: number[] } }[] }).chunks) {
    const t = chunk.terrain;
    if (t) t.heights = t.heights.map((h, k) => h + (k % t.cols) * t.cell);
  }
  return c;
};

describe("the ground's gentle blocks over a tile back with other terrain (ADR-0115 B3c8b3a, v1677)", () => {
  it("forgets a chunk's gentle blocks with its terrain: a tile back steep has the blocks a fresh ground has", async () => {
    const other = ringOverQuay();
    setLublinTables(other.tables);
    for (const t of QUAY_TILES) other.leave(t);
    for (const t of QUAY_TILES) other.enter(t, steep(t));
    const m0 = await fresh();
    const want = m0.ground();
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const ground = (await fresh()).ground();
    const box = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
    // Points of the quay's chunks gentle now and not over the steep terrain (M1: the blocks kept would say gentle).
    const points = m0.chunks
      .filter((c) => QUAY_TILES.includes(tileOf(c.id)))
      .flatMap((c) => Array.from({ length: 16 }, (_, k) => ({ x: c.bounds.minX + 3 + (k % 4) * ((c.bounds.maxX - c.bounds.minX - 6) / 3), z: c.bounds.minZ + 3 + Math.floor(k / 4) * ((c.bounds.maxZ - c.bounds.minZ - 6) / 3) })))
      .filter((p) => ground.gentle.at(p.x, p.z, box) && !want.gentle.at(p.x, p.z, box));
    expect(points.length).toBeGreaterThan(0);
    for (const t of QUAY_TILES) registry.leave(t);
    for (const t of QUAY_TILES) registry.enter(t, steep(t));
    expect(points.map((p) => [ground.gentle.at(p.x, p.z, box), ground.heightAt(p.x, p.z)])).toEqual(points.map((p) => [want.gentle.at(p.x, p.z, box), want.heightAt(p.x, p.z)]));
  });
});

describe("the ground's chunks off the tiles over a tile that left (ADR-0115 B3c8d3b, uwaga v1677)", () => {
  const [W3, TRASA] = ["nabrzeze-w3", "stare-miasto-trasa-podziemna"];
  /** The ring round the start with the quay's tiles in, the rows of the chunks off the tiles given or not. */
  const ring = (offTile: boolean, quay = true): MapTileRegistry => {
    const ids = withContentReach(INDEX, mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);
    const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(ids.map((id) => [id, content(id)])), CONTENT_REACH, offTile ? OFF_TILE_REACH : undefined);
    if (quay) for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
    return registry;
  };
  /** The ground's chunks over the registry, W-3's and Trasa Podziemna's read, and the chunks each tile leaving lets go of. */
  const over = async (registry: MapTileRegistry) => {
    setLublinTables(registry.tables);
    vi.resetModules();
    const { WORLD_CHUNKS } = await import("../src/content/world-map");
    const { GroundChunks } = await import("../src/world/ground-plan");
    const { cityGroundPlan } = await import("../src/content/lublin/ground-plan");
    const chunks = new GroundChunks(WORLD_CHUNKS, [], cityGroundPlan(WORLD_CHUNKS), true);
    const index = (id: string) => WORLD_CHUNKS.findIndex((c) => c.id === id);
    let dropped: string[] = [];
    chunks.onDrop = (i) => void dropped.push(WORLD_CHUNKS[i]!.id);
    for (const id of [W3, TRASA]) chunks.at(index(id));
    /** The chunks off the tiles let go of when `tile` leaves, read again after. */
    return (tile: string): string[] => {
      registry.leave(tile);
      dropped = [];
      for (const id of [W3, TRASA]) chunks.at(index(id));
      return dropped.filter((id) => id === W3 || id === TRASA);
    };
  };

  it("keeps them while no tile their content reads leaves, and lets go of each with a tile of its row", async () => {
    expect(OFF_TILE_REACH[W3]).toEqual(QUAY_TILES);
    const registry = ring(true);
    const rows = [...OFF_TILE_REACH[W3]!, ...OFF_TILE_REACH[TRASA]!];
    const other = registry.tilesIn().find((t) => !rows.includes(t))!;
    expect(other).toBeDefined();
    const leave = await over(registry);
    expect(leave(other)).toEqual([]);
    const cellar = OFF_TILE_REACH[TRASA]![0]!;
    expect(leave(cellar)).toEqual([TRASA]);
    // Back, its row is held again: the next tile leaving, one of W-3's, lets go of W-3's alone.
    registry.enter(cellar, content(cellar));
    expect(leave("9_0")).toEqual([W3]);
  });

  it("lets go of them with any tile without their rows, as before B3c8d3b", async () => {
    const registry = ring(false);
    const rows = [...OFF_TILE_REACH[W3]!, ...OFF_TILE_REACH[TRASA]!];
    const leave = await over(registry);
    expect(leave(registry.tilesIn().find((t) => !rows.includes(t))!)).toEqual([W3, TRASA]);
  });

  it("is kept by the registry only while its row is held and none of it left since, even if back", () => {
    // Round the start the quay's tiles never came: W-3's row is not held, Trasa Podziemna's is.
    const start = ring(true, false);
    expect([start.tables.keptSince!(W3, 0), start.tables.keptSince!(TRASA, 0)]).toEqual([false, true]);
    const registry = ring(true);
    const since = registry.tables.left!();
    expect(registry.tables.keptSince!(W3, since)).toBe(true);
    registry.leave("10_1");
    expect(registry.tables.keptSince!(W3, since)).toBe(false);
    registry.enter("10_1", content("10_1"));
    expect(registry.tables.keptSince!(W3, since)).toBe(false);
    expect(registry.tables.keptSince!(W3, registry.tables.left!())).toBe(true);
    expect(registry.tables.keptSince!("no-such-chunk", 0)).toBe(false);
  });

  it("may be read while its row is held, as a map chunk while its own is, and the whole city always (G-2166)", () => {
    const [near, quay] = ["stare-miasto-0-0", "nabrzeze-0-0"];
    const readable = () => [near, quay, TRASA, W3].map(worldChunkHeld);
    expect(readable()).toEqual([true, true, true, true]);
    const start = ring(true, false);
    setLublinTables(start.tables);
    expect(readable()).toEqual([true, false, true, false]);
    // Tables with no count of what left: by the chunk's own content alone.
    setLublinTables({ ...start.tables, keptSince: undefined } as never);
    expect([near, quay].map(worldChunkHeld)).toEqual([true, false]);
    const registry = ring(true);
    setLublinTables(registry.tables);
    expect(readable()).toEqual([true, true, true, true]);
    registry.leave("10_1");
    expect(worldChunkHeld(W3)).toBe(false);
    registry.enter("10_1", content("10_1"));
    expect(worldChunkHeld(W3)).toBe(true);
  });

  it("is kept so in the game's registry (`openMapTiles`)", async () => {
    const traffic = trafficSource();
    try {
      const port: MapTilePort = { index: async () => INDEX, load: async (id, layer) => load(id, layer), routes: async () => read(MAP_TRAFFIC_ROUTES_FILE) };
      const { registry } = await openMapTiles(port, QUAY);
      expect(registry.tables.keptSince!(W3, registry.tables.left!())).toBe(true);
    } finally {
      setTrafficSource(traffic);
    }
  });
});
