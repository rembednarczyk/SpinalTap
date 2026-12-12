import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, mapTilesWithin } from "@seki/core";
import type { MapTileContent } from "../src/content/lublin/tile-registry";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { CONTENT_REACH, MapTileRegistry, withContentReach } from "../src/content/lublin/tiles";
import type { ChunkDef } from "../src/content/world-map";
import type { StreamCatalog } from "../src/world/stream-catalog";
import { INDEX, QUAY, START, content, load, text } from "./fixtures/tile-registry";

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
    expect(() => ground.heightAt(at.x, at.z)).toThrow(anyGone);
    expect(() => bridge.ring).toThrow(anyGone);
    for (const t of QUAY_TILES) registry.enter(t, content(t));
    expect(read()).toEqual(before);
  });
});
