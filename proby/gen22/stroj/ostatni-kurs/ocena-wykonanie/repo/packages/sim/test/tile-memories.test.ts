import { afterEach, describe, expect, it, vi } from "vitest";
import type { MapTileContent } from "../src/content/lublin/tile-registry";
import { perChunk } from "../src/content/lublin/chunk-reach";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { MAP_TILE_DRAW_RADIUS, mapTilesWithin } from "@seki/core";
import { CONTENT_REACH, MapTileRegistry, withContentReach } from "../src/content/lublin/tiles";
import { INDEX, QUAY, START, content, enterQuay, load, round, text } from "./fixtures/tile-registry";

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

/** The modules of the memories (B3c8b1's by default) in a graph of their own over the tables in the slot now. */
const fresh = async (paths: Readonly<Record<string, string>> = PATHS): Promise<Modules> => {
  vi.resetModules();
  const out: Modules = {};
  for (const [k, path] of Object.entries(paths)) out[k] = (await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>;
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

/** B3c8b2's memories: the barriers, the crowd, the furniture's index and records, the streets, the foot zones. */
const B2 = {
  barriers: "world-barriers",
  room: "barrier-room",
  crowdBarriers: "crowd-barriers",
  crowd: "crowd",
  spots: "crowd-spots",
  seats: "crowd-seats",
  furniture: "furniture-index",
  street: "street-props",
  walls: "lamps-on-walls",
  cars: "parked-cars",
  roads: "lublin/roads",
  foot: "../world/vehicle/foot-zones",
} as const;
/** The docks (passers-by's crowd, parked cars, doors, walls), the quay's west (seats, a fence on into the east's tile), a walked chunk (lanes). */
const [DOCKS, WEST, EAST, WALKED] = ["nabrzeze-1-1", "nabrzeze-0-0", "nabrzeze-1-0", "krakowskie-1-0"] as const;
type Pt = { readonly x: number; readonly z: number };
type Item = Pt & { readonly prop: string };
const chunkIn = (id: string): LublinChunkData => lublinTables().chunks.find((c) => c.id === id)!;
const cellOf = (p: Pt): { minX: number; maxX: number; minZ: number; maxZ: number } => ({ minX: p.x - 1, maxX: p.x + 1, minZ: p.z - 1, maxZ: p.z + 1 });

/** The points the readers ask at, from the whole city's content. */
const sitesOf = (m: Modules) => {
  const props = (id: string) => (m.street!.WORLD_STREET_PROPS as Readonly<Record<string, readonly Item[]>>)[id]!;
  const find = (id: string, prop: string): Pt => props(id).find((p) => p.prop === prop)!;
  const fence = chunkIn(WEST).barriers!.find((b) => b.id === "w154191322")!.line;
  const across = fence.flatMap((v, k) => (k % 2 === 0 ? [{ x: v, z: fence[k + 1]! }] : [])).sort((a, b) => Math.abs(a.x - 2500) - Math.abs(b.x - 2500))[0]!;
  // A street of the quay's west running on into the east's tile, at a point of it 50 m off that tile.
  const roads = m.roads! as { chainsOf: Fn; STREET_CHAINS: { reach: (n: string) => readonly { id: string }[] } };
  const chains = roads.chainsOf(chunkIn(WEST)) as readonly { name: string; points: readonly (readonly [number, number])[] }[];
  const [sx, sz] = chains.filter((c) => roads.STREET_CHAINS.reach(c.name).some((k) => k.id === EAST)).flatMap((c) => c.points).find(([x, z]) => x > 2320 && x < 2450 && z > 80 && z < 250)!;
  const wall = (m.crowdBarriers!.solidSegmentsOf as Fn)(chunkIn(DOCKS)) as readonly { a: Pt }[];
  return {
    door: find(DOCKS, "door"),
    shrub: find(DOCKS, "shrubs"),
    piece: find(DOCKS, "lamp-road"),
    car: ((m.cars!.parkedCarsOf as Fn)(DOCKS) as readonly Pt[])[0]!,
    wall: wall[0]!.a,
    fence: across,
    street: { x: sx, z: sz },
  };
};
type Sites = ReturnType<typeof sitesOf>;

/** Each B3c8b2 memory's reader: over the docks', the west's and the walked chunk's tiles gone (`own`), over the east's (`next`). */
const readersB2 = (m: Modules, s: Sites): { own: Record<string, () => unknown>; next: Record<string, () => unknown> } => {
  const f = (mod: string, name: string) => m[mod]![name] as Fn;
  const rec = (mod: string, name: string) => m[mod]![name] as Readonly<Record<string, unknown>>;
  const bounds = (id: string) => chunkIn(id).bounds;
  const ids = (cs: unknown) => (cs as readonly { id: string }[]).map((c) => c.id);
  return {
    own: {
      barriers: () => rec("barriers", "WORLD_BARRIERS")[DOCKS],
      barrierCells: () => {
        const out: unknown[] = [];
        f("crowdBarriers", "barriersNear")(s.wall.x, s.wall.z, (a: Pt, b: Pt) => out.push([a, b]));
        return out;
      },
      doors: () => f("room", "facadeDoorsAt")(s.door.x, s.door.z),
      footprints: () => f("room", "inFootprint")(s.shrub.x, s.shrub.z, 0),
      parkedGrids: () => f("room", "byParkedCar")(s.car.x, s.car.z),
      lanes: () => f("crowd", "crowdLanesOf")(WALKED),
      crowd: () => rec("crowd", "CROWD_CHUNKS")[WEST],
      spots: () => f("spots", "crowdSpotsOf")(WEST),
      seats: () => f("seats", "seatSpotsOf")(WEST),
      furniture: () => f("furniture", "furnitureNear")(s.piece.x, s.piece.z),
      street: () => rec("street", "WORLD_STREET_PROPS")[DOCKS],
      streetCells: () => f("street", "streetPiecesIn")(DOCKS, bounds(DOCKS)),
      walls: () => rec("walls", "STREET_PROPS_ON_WALLS")[DOCKS],
    },
    next: {
      barriers: () => rec("barriers", "WORLD_BARRIERS")[WEST],
      fence: () => f("barriers", "barriersNear")([WEST, EAST], s.fence.x, s.fence.z, 3),
      streets: () => ids(f("roads", "chainsNear")(cellOf(s.street), 0)),
      ownStreets: () => ids(f("roads", "chainsOf")(chunkIn(WEST))),
      footZones: () => f("foot", "footGroundAt")(s.street.x, s.street.z),
    },
  };
};
/**
 * The registry round `at` as the game opens it (`openMapTiles`): the tiles with their rows (`CONTENT_REACH`), so a
 * chunk's content is kept only while the tiles of its tile's row are too (`keptSince`).
 */
const ringOf = (at: { readonly x: number; readonly z: number }): MapTileRegistry => {
  const ids = withContentReach(INDEX, mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);
  return new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(ids.map((id) => [id, content(id)])), CONTENT_REACH);
};
/** The ring round the start with the quay's tiles in. */
const ringOverQuay = (): MapTileRegistry => {
  const registry = ringOf(START);
  for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
  return registry;
};
const QUAY_TILES = ["9_0", "10_1"];
const goneAny = (tiles: readonly string[]): RegExp => gone(`(?:${tiles.join("|")})`);
/** A quay's tile with no car parks, no barriers and no furniture in its chunks: a tile back with other content. */
const bare = (id: string): MapTileContent => {
  const c = withoutCarParks(id);
  for (const chunk of (c.chunks as { chunks: { barriers?: unknown }[] }).chunks) delete chunk.barriers;
  const props = (c.props as { props: Record<string, unknown> }).props;
  for (const k of Object.keys(props)) props[k] = {};
  return c;
};

describe("the content's memories of B3c8b2 letting go of a tile that left (ADR-0115 B3c8b2)", () => {
  it("fail a read over the tiles once they left, and give the city's again once they are back", async () => {
    const m0 = await fresh(B2);
    const sites = sitesOf(m0);
    const city = readersB2(m0, sites);
    const [own, next] = [readAll(city.own), readAll(city.next)];
    // Each reads something there (the foot zones: a car street's carriageway, not for feet).
    for (const [k, v] of Object.entries({ ...own, ...next })) expect(["[]", ...(k === "footZones" ? [] : ["false"]), "null", undefined], k).not.toContain(v);
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const quay = readersB2(await fresh(B2), sites);
    expect([readAll(quay.own), readAll(quay.next)]).toEqual([own, next]);
    const tiles = [...QUAY_TILES, tileOf(WALKED)];
    for (const t of tiles) registry.leave(t);
    for (const [k, read] of Object.entries(quay.own)) expect(read, k).toThrow(goneAny(tiles));
    for (const t of tiles) registry.enter(t, content(t));
    expect([readAll(quay.own), readAll(quay.next)]).toEqual([own, next]);
    // A chunk whose content reads the tile next door lets go of what it made of it (its `CONTENT_REACH` row).
    registry.leave(tileOf(EAST));
    for (const [k, read] of Object.entries(quay.next)) expect(read, k).toThrow(gone(tileOf(EAST)));
    registry.enter(tileOf(EAST), content(tileOf(EAST)));
    // The fence across the two chunks' edge laid once on each side, as in the city (v1635), the rest as in the city.
    expect(readAll(quay.next)).toEqual(next);
  });

  it("give the content of tiles back with other content: no car parks, barriers or furniture", async () => {
    const m0 = await fresh(B2);
    const sites = sitesOf(m0);
    const city = readAll(readersB2(m0, sites).own);
    const other = ringOverQuay();
    for (const t of QUAY_TILES) {
      other.leave(t);
      other.enter(t, bare(t));
    }
    setLublinTables(other.tables);
    const want = readAll(readersB2(await fresh(B2), sites).own);
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const quay = readersB2(await fresh(B2), sites).own;
    expect(readAll(quay)).toEqual(city);
    for (const t of QUAY_TILES) {
      registry.leave(t);
      registry.enter(t, bare(t));
    }
    expect(readAll(quay)).toEqual(want);
    const changed = Object.keys(want).filter((k) => want[k] !== city[k]);
    expect(changed).toEqual(["barriers", "barrierCells", "doors", "footprints", "parkedGrids", "crowd", "spots", "seats", "furniture", "street", "streetCells", "walls"]);
  });
});

describe("what a chunk made of the chunks of the tile next door (ADR-0115 B3c8b2, v1667)", () => {
  /** By Zamkowa's viaduct, in the ring round the start: the Old Town's tile 2_0 and Podzamcze's 3_1, a bridge's piece of each reading the other's flights. */
  const [OLD, POD] = ["stare-miasto-1-1", "podzamcze-1-0"];
  const NEXT = { decks: "lublin/decks", items: "lublin/terrain-items", barriers: "world-barriers" };
  /** The wall under the Archcathedral (T-251): one line the import clips to the Old Town's two chunks, of tiles 2_-1 and 2_0. */
  const [SOUTH, WALL] = ["stare-miasto-1-0", "w67626198"];
  const wallAt = (): Pt => {
    const line = chunkIn(OLD).barriers!.find((b) => b.id === WALL)!.line;
    const edge = chunkIn(OLD).bounds.minZ;
    return line.flatMap((v, k) => (k % 2 === 0 ? [{ x: v, z: line[k + 1]! }] : [])).sort((a, b) => Math.abs(a.z - edge) - Math.abs(b.z - edge))[0]!;
  };
  const read = (m: Modules, at: Pt) => ({
    bridges: () => (m.decks!.BRIDGE_DECKS as ReadonlyMap<string, readonly object[]>).get(OLD)!,
    flights: () => (m.items!.ownFlights as Fn)(chunkIn(POD)) as readonly object[],
    wall: () => (m.barriers!.barriersNear as Fn)([SOUTH, OLD], at.x, at.z, 3) as readonly object[],
  });

  it("lets go of a bridge's pieces cut by the flights of a tile gone, of a flight first listed by its chunk and of a wall across two tiles", async () => {
    const at = wallAt();
    const city = read(await fresh(NEXT), at);
    const [bridges, flights, wall] = [text(city.bridges()), text(city.flights()), text(city.wall())];
    expect(city.wall().length).toBeGreaterThan(0);
    const registry = ringOf(START);
    expect([registry.has(tileOf(OLD)), registry.has(tileOf(POD))]).toEqual([true, true]);
    setLublinTables(registry.tables);
    const r = read(await fresh(NEXT), at);
    const before = r.bridges();
    expect(text(before)).toBe(bridges);
    // A bridge's piece of the Old Town's tile reads Podzamcze's flights: it goes with Podzamcze's tile (v1667), not kept by its own.
    registry.leave(tileOf(POD));
    expect(r.bridges).toThrow(gone(tileOf(POD)));
    registry.enter(tileOf(POD), content(tileOf(POD)));
    const after = r.bridges();
    expect([text(after), after[0] === before[0]]).toEqual([bridges, false]);
    // Which of Podzamcze's flights its chunk lists first reads the Old Town's chunk listing them too.
    expect([text(r.flights()), text(r.wall())]).toEqual([flights, wall]);
    registry.leave(tileOf(OLD));
    expect(r.flights).toThrow(gone(tileOf(OLD)));
    expect(r.wall).toThrow(gone(tileOf(OLD)));
    registry.enter(tileOf(OLD), content(tileOf(OLD)));
    // The wall's two lines laid again, each once by its own chunk, the cuts of the table's row of each (v1635, T-251).
    expect([text(r.flights()), text(r.wall())]).toEqual([flights, wall]);
  });
});

describe("the game's props and the lazy points over a tile that left (ADR-0115 B3c8b2, the plan's decision)", () => {
  it("keep their numbers: the same props, read the same, while the tile is out and once it is back", async () => {
    const registry = ringOverQuay();
    setLublinTables(registry.tables);
    const world = (await fresh({ world: "world-map" })).world!;
    const props = world.gamePropsOf as (id: string) => readonly object[];
    const id = registry.tables.chunks.find((c) => registry.holdsChunk(c.id) && props(c.id).length > 0)!.id;
    const first = props(id);
    const numbers = text(first);
    registry.leave(tileOf(id));
    expect([props(id) === first, text(props(id))]).toEqual([true, numbers]);
    registry.enter(tileOf(id), content(tileOf(id)));
    expect([props(id) === first, text(props(id))]).toEqual([true, numbers]);
    // The tile back is the same, so the numbers are what it gives.
    setLublinTables(CITY);
    expect(text(((await fresh({ world: "world-map" })).world!.gamePropsOf as (id: string) => readonly object[])(id))).toBe(numbers);
  });
});

describe("what a chunk made of a tile its row does not list (ADR-0115 B3c8b3a, v1669)", () => {
  /**
   * The ring round the start with the quay's tiles in, the rows of the Old Town's tile and of the quay's west's trimmed of
   * Podzamcze's and the east's: a value of the Old Town's or the west's chunk made of a chunk of that tile goes with it by
   * its own `madeOf`, as its chunk's row no longer covers it (a bridge's piece, a chunk's streets, a foot zone's cell).
   */
  const trimmed = (cut: Readonly<Record<string, string>>): MapTileRegistry => {
    const rows = Object.fromEntries(Object.entries(CONTENT_REACH).map(([t, row]) => [t, row.filter((r) => r !== cut[t])]));
    const ids = withContentReach(INDEX, mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);
    const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(ids.map((id) => [id, content(id)])), rows);
    for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
    return registry;
  };
  const [OLD, POD] = ["stare-miasto-1-1", "podzamcze-1-0"];

  it("lets go of it with that tile: a bridge's pieces cut by its flights, a chunk's streets on into it, a foot zone's cell", async () => {
    const paths = { ...B2, decks: "lublin/decks" };
    const sites = sitesOf(await fresh(paths));
    const registry = trimmed({ [tileOf(OLD)]: tileOf(POD), [tileOf(WEST)]: tileOf(EAST) });
    expect(registry.tables.keptSince).toBeDefined();
    setLublinTables(registry.tables);
    const m = await fresh(paths);
    const read = {
      // The pieces themselves: `BRIDGE_DECKS` keeps a chunk's by the chunk, whose row covers what it reads in the game's rows.
      bridges: () => (m.decks!.bridgeDecksOf as Fn)(chunkIn(OLD)),
      ownStreets: () => (m.roads!.chainsOf as Fn)(chunkIn(WEST)),
      footZones: () => (m.foot!.footGroundAt as Fn)(sites.street.x, sites.street.z),
    };
    const before = readAll(read);
    registry.leave(tileOf(POD));
    expect(read.bridges).toThrow(gone(tileOf(POD)));
    registry.leave(tileOf(EAST));
    expect(read.ownStreets).toThrow(gone(tileOf(EAST)));
    expect(read.footZones).toThrow(gone(tileOf(EAST)));
    for (const t of [tileOf(POD), tileOf(EAST)]) registry.enter(t, content(t));
    expect(readAll(read)).toEqual(before);
  });
});
