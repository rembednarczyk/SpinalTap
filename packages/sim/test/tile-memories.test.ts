import { afterEach, describe, expect, it, vi } from "vitest";
import type { MapTileContent } from "../src/content/lublin/tile-registry";
import { perChunk } from "../src/content/lublin/chunk-reach";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { INDEX, START, content, enterQuay, round, text } from "./fixtures/tile-registry";

/**
 * The content's named memories letting go of a tile that left (ADR-0115 B3c8b1): each, made in a module graph of its
 * own over the tiles round the start and the quay's, fails a read over a chunk of a quay's tile once the tile left,
 * as nothing of it is kept, and gives the whole city's again once it is back; a tile back with other content (its car
 * parks gone) gives that content's. A cache made under one city's tables sees the tiles of another's leave (v1663).
 */

const CITY = lublinTables();
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** The registry round the start with the quay's tiles in. */
const overQuay = () => {
  const registry = round(START);
  enterQuay(registry);
  return registry;
};
const tileOf = (id: string): string => INDEX.tiles.find((t) => t.chunks.some((c) => c.id === id))!.id;
const gone = (tile: string): RegExp => new RegExp(`^chunk [a-z_-]+-\\d-\\d: its tile is not loaded, .* \\(map tile ${tile}\\)`);

/** The tile's content with the car parks of its chunks taken out (the probe of B3c8a: a tile back with other content). */
const withoutCarParks = (id: string): MapTileContent => {
  const c = content(id);
  for (const chunk of (c.chunks as { chunks: { carParks?: unknown }[] }).chunks) delete chunk.carParks;
  return c;
};

type Modules = Record<string, Record<string, unknown>>;
const PATHS = {
  terrain: "lublin/terrain",
  decks: "lublin/decks",
  index: "lublin/index",
  surfaces: "lublin/surfaces",
  kerb: "crowd-kerb-parks",
  kept: "kept-ways",
  rules: "parked-street-rules",
  cars: "parked-cars",
  world: "world-map",
} as const;

/** The modules of B3c8b1's memories in a graph of their own over the tables in the slot now. */
const fresh = async (): Promise<Modules> => {
  vi.resetModules();
  const out: Modules = {};
  for (const [k, path] of Object.entries(PATHS)) out[k] = (await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>;
  return out;
};

type Fn = (...a: unknown[]) => unknown;
type Chunk = { readonly id: string; readonly street?: unknown; readonly props: unknown; readonly terrain?: unknown; readonly decks?: unknown };

/** Each memory's reader at a chunk and a point in it: what the memory gives there. */
const readers = (m: Modules, id: string, at: { readonly x: number; readonly z: number }): Record<string, () => unknown> => {
  const f = (mod: string, name: string) => m[mod]![name] as Fn;
  const map = (mod: string, name: string) => m[mod]![name] as ReadonlyMap<string, unknown>;
  const chunk = () => (m.world!.WORLD_CHUNKS as readonly Chunk[]).find((c) => c.id === id)!;
  return {
    terrain: () => map("terrain", "SHAPED_TERRAIN").get(id),
    bridges: () => map("decks", "BRIDGE_DECKS").get(id),
    decks: () => map("decks", "GROUND_DECKS").get(id),
    deckCells: () => f("decks", "deckGroundAt")(at.x, at.z, 0),
    surfaceCells: () => f("surfaces", "surfacesAt")(at.x, at.z),
    kerbCells: () => f("kerb", "onKerbPark")(at.x, at.z),
    keptCells: () => f("kept", "clearOfKeptWays")(at.x, at.z, 0, "sedan"),
    roadCells: () => f("rules", "offOtherRoads")(at.x, at.z, 1, ""),
    cars: () => f("cars", "parkedCarsOf")(id),
    worldStreet: () => chunk().street,
    worldProps: () => chunk().props,
    worldTerrain: () => chunk().terrain,
    worldDecks: () => chunk().decks,
  };
};
const readAll = (r: Record<string, () => unknown>): Record<string, string> => Object.fromEntries(Object.entries(r).map(([k, read]) => [k, text(read())]));

/**
 * The quay's chunk held over the quay (its tile and its row in, none of them round the start) with the most parked cars
 * over the whole city, its tile and its middle.
 */
const pick = async (): Promise<{ readonly id: string; readonly tile: string; readonly at: { x: number; z: number } }> => {
  const cars = (await import("../src/content/parked-cars")).parkedCarsOf;
  const [start, quay] = [round(START), overQuay()];
  const held = CITY.chunks.filter((c) => quay.holdsChunk(c.id) && !start.has(tileOf(c.id)));
  const c = [...held].sort((a, b) => cars(b.id).length - cars(a.id).length)[0]!;
  return { id: c.id, tile: tileOf(c.id), at: { x: (c.bounds.minX + c.bounds.maxX) / 2, z: (c.bounds.minZ + c.bounds.maxZ) / 2 } };
};

describe("the content's memories letting go of a tile that left (ADR-0115 B3c8b1)", () => {
  it("fail a read over the tile once it left, keep the tiles still held, and give the city's again once it is back", async () => {
    const { id, tile, at } = await pick();
    const city = readAll(readers(await fresh(), id, at));
    expect(JSON.parse(city.cars!).length).toBeGreaterThan(0);
    const registry = overQuay();
    setLublinTables(registry.tables);
    const m = await fresh();
    const quay = readers(m, id, at);
    expect(readAll(quay)).toEqual(city);
    const start = readers(m, "krakowskie-1-1", START);
    const kept = { terrain: start.terrain!(), cars: start.cars!(), street: start.worldStreet!() };
    registry.leave(tile);
    // Each memory read again over the tile gone: nothing of it kept.
    for (const [k, read] of Object.entries(quay)) expect(read, k).toThrow(gone(tile));
    // A tile still held keeps what was made of it, the same objects.
    expect([start.terrain!(), start.cars!(), start.worldStreet!()]).toEqual([kept.terrain, kept.cars, kept.street]);
    expect(start.terrain!()).toBe(kept.terrain);
    expect(start.worldStreet!()).toBe(kept.street);
    registry.enter(tile, content(tile));
    expect(readAll(quay)).toEqual(city);
  });

  it("gives the content of a tile back with other content: its car parks gone, its parked cars and its street's solids change", async () => {
    const { id, tile, at } = await pick();
    const city = readAll(readers(await fresh(), id, at));
    const registry = overQuay();
    setLublinTables(registry.tables);
    const quay = readers(await fresh(), id, at);
    expect(readAll(quay)).toEqual(city);
    registry.leave(tile);
    registry.enter(tile, withoutCarParks(tile));
    const back = readAll(quay);
    expect([back.cars === city.cars, back.worldStreet === city.worldStreet]).toEqual([false, false]);
    // The terrain is the same tile's.
    expect([back.terrain, back.worldTerrain]).toEqual([city.terrain, city.worldTerrain]);
  });

  it("lets the furniture of a tile gone go: a chunk's row is not the record's once the tile left", async () => {
    const { id, tile } = await pick();
    const registry = overQuay();
    setLublinTables(registry.tables);
    const { LUBLIN_STREET_PROPS } = (await fresh()).index as { LUBLIN_STREET_PROPS: Readonly<Record<string, unknown>> };
    const first = LUBLIN_STREET_PROPS[id];
    expect(first).toBeDefined();
    registry.leave(tile);
    // The tile's row is not read: the record kept nothing of it, and the table fails a read of a row of a tile out.
    expect(() => LUBLIN_STREET_PROPS[id]).toThrow(gone(tile));
    registry.enter(tile, content(tile));
    const again = LUBLIN_STREET_PROPS[id];
    expect([again === first, text(again)]).toEqual([false, text(first)]);
  });
});

describe("a cache over the tiles made under other tables (ADR-0115 B3c8b1, v1663)", () => {
  it("sees the tiles of the tables in the slot now leave, not those of the tables it was first used under", async () => {
    const { id, tile } = await pick();
    const computed: string[] = [];
    const buildings = perChunk((c: LublinChunkData) => (computed.push(c.id), c.buildings.map((b) => b.id)));
    // First used under the whole city's tables, as a module's cache is once the tests' setup installed them.
    buildings(CITY.chunks[0]!);
    const registry = overQuay();
    setLublinTables(registry.tables);
    const quay = registry.tables.chunks.find((c) => c.id === id)!;
    const first = buildings(quay);
    registry.leave(tile);
    expect(() => buildings(quay)).toThrow(gone(tile));
    registry.enter(tile, content(tile));
    expect(text(buildings(quay))).toBe(text(first));
    // Under other tables it let go of every chunk: the city's chunk is made again once they are back.
    setLublinTables(CITY);
    buildings(CITY.chunks[0]!);
    expect(computed).toEqual([CITY.chunks[0]!.id, quay.id, quay.id, quay.id, CITY.chunks[0]!.id]);
  });
});

describe("a ghost chunk's tile leaving and back (ADR-0115 B3c8a, v1663)", () => {
  it("takes the content out of the ghost, so a key the tile back lacks is not the old content's", async () => {
    const { id, tile } = await pick();
    const registry = overQuay();
    const chunk = registry.tables.chunks.find((c) => c.id === id)!;
    expect(chunk.carParks!.length).toBeGreaterThan(0);
    registry.leave(tile);
    registry.enter(tile, withoutCarParks(tile));
    expect(["carParks" in chunk, chunk.carParks]).toEqual([false, undefined]);
    expect(Object.keys(chunk).sort()).toEqual(Object.keys(CITY.chunks.find((c) => c.id === id)!).filter((k) => k !== "carParks").sort());
  });
});
