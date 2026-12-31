import { afterEach, describe, expect, it, vi } from "vitest";
import { VEHICLE_SIZE, mapTilesWithin, MAP_TILE_DRAW_RADIUS } from "@seki/core";
import type * as ParkedCars from "../src/content/parked-cars";
import type * as BarrierRoom from "../src/content/barrier-room";
import { PARKED_CARS, PLAC_ZAMKOWY, RING_REACH, parkedCarsOf } from "../src/content/parked-cars";
import { byCar, byParkedCar } from "../src/content/barrier-room";
import { EDGE_ROOM, LOT_QUERY_REACH, PARKING_LOTS, bodyInLot, lotCarParks, lotOfChunk, lotsNear } from "../src/content/parked-lots";
import { KERB_PARK_KINDS, carParkBox } from "../src/content/lublin/car-parks";
import { overlap } from "../src/content/parked-clash";
import { footprint } from "../src/content/parked-geometry";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { MapTileRegistry } from "../src/content/lublin/tiles";
import type * as ChainPieces from "../src/content/lublin/chain-pieces";
import type * as ParkedLots from "../src/content/parked-lots";
import type * as StreetProps from "../src/content/street-props";
import type * as Terrain from "../src/content/lublin/terrain";
import type { LublinChunkData } from "../src/content/lublin/types";
import { BAY_REACH, KERB_LINE_REACH } from "../src/content/parked-kerb";
import { CAR_SLACK, chainReach, crossingKerbPark } from "../src/content/parked-reach";
import { ROAD_REACH, STOP_STREET_REACH } from "../src/content/parked-street-rules";
import { JOIN } from "../src/content/lublin/road-chains";
import type { Box } from "../src/content/lublin/chunk-reach";
import { INDEX, NOT_LOADED, START, content, enterQuay, load, overRegistry, text } from "./fixtures/tile-registry";

/**
 * The parked cars per map tile (ADR-0115 B3c4): each tile's cars laid from its own chunks, clear of its edge. Over the
 * registry of the tiles round the start, the cars of every chunk there are the city's and read no chunk of the quay; a
 * quay chunk's fail with its name until its tiles are in, then they are the city's. The traffic's lanes, which `fits`
 * keeps a car off, are the map tiles' (ADR-0115 B3c5c2), every tile's `traffic` layer in from the tests' setup: no net is
 * made from the chunks, which would read the quay's.
 */

const CITY = lublinTables();

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** The chunks of the tiles round the start, and the quay's (the four tiles out of it). */
const held = new Set(mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS));
const START_CHUNKS = INDEX.tiles.filter((t) => held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));
const QUAY_CHUNKS = INDEX.tiles.filter((t) => !held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));

/** The registry with these tiles in, in the tile slot, and modules loaded over it from now on (`overRegistry`'s). */
const overTiles = (tiles: readonly string[]): void => {
  setLublinTables(new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(tiles.map((id) => [id, content(id)]))).tables);
  vi.resetModules();
};
const tileChunks = (tile: string): string[] => INDEX.tiles.find((t) => t.id === tile)!.chunks.map((c) => c.id);
/**
 * The city with the streets of these tiles' chunks out once armed, as a ghost's (`MapTileRegistry`), and modules loaded
 * over it from now on. Armed after the city's first-use tables are made (the terrain's stitches, the game's places: they
 * read far, B3c6d), so what fails is what the lots read themselves.
 */
const streetsOut = (tiles: readonly string[]): (() => void) => {
  const out = new Set(tiles.flatMap(tileChunks));
  let armed = false;
  const ghost = (c: LublinChunkData): LublinChunkData =>
    new Proxy(c, {
      get: (t, k, r) => {
        if (armed && k === "streets") throw new Error(`chunk ${c.id}: its tile is not loaded, streets read`);
        return Reflect.get(t, k, r) as unknown;
      },
    });
  setLublinTables({ ...CITY, chunks: CITY.chunks.map((c) => (out.has(c.id) ? ghost(c) : c)) });
  vi.resetModules();
  return () => void (armed = true);
};

/** Off each car's front, back and both sides, a little inside and outside the barriers' room round it. */
const aroundCars = (cars: readonly (typeof PARKED_CARS)[number][]): { x: number; z: number }[] =>
  cars.flatMap((c) => {
    const { width, length } = VEHICLE_SIZE[c.model];
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    return [0.2, 0.5, 0.8].flatMap((k) =>
      [-1, 1].flatMap((s) => [
        { x: c.x + s * fx * (length / 2 + k), z: c.z + s * fz * (length / 2 + k) },
        { x: c.x + s * fz * (width / 2 + k), z: c.z - s * fx * (width / 2 + k) },
      ]),
    );
  });

describe("the parked cars per map tile (ADR-0115 B3c4)", () => {
  it("lays the cars of the start's tiles over the registry round the start as the city's, a quay chunk's once its tiles are in", async () => {
    const want = new Map([...START_CHUNKS, ...QUAY_CHUNKS].map((id) => [id, text(parkedCarsOf(id))]));
    expect(START_CHUNKS.filter((id) => parkedCarsOf(id).length > 0).length).toBeGreaterThan(8);
    expect(QUAY_CHUNKS.filter((id) => parkedCarsOf(id).length > 0).length).toBeGreaterThan(1);
    const registry = overRegistry();
    const pc = (await import("../src/content/parked-cars")) as typeof ParkedCars;
    for (const id of START_CHUNKS) expect(text(pc.parkedCarsOf(id)), id).toBe(want.get(id));
    for (const id of QUAY_CHUNKS) expect(() => pc.parkedCarsOf(id), id).toThrow(NOT_LOADED);
    enterQuay(registry);
    for (const id of QUAY_CHUNKS) expect(text(pc.parkedCarsOf(id)), id).toBe(want.get(id));
  });

  it("keeps the barriers of the start's tiles off the parked cars as the city does, asking only the tiles near", async () => {
    const probes = aroundCars(START_CHUNKS.flatMap((id) => parkedCarsOf(id)));
    const want = probes.map((p) => byParkedCar(p.x, p.z));
    // The lots near a point hold every car the barriers keep off: as a pass over the whole city's cars, also past a tile's edge.
    const everywhere = aroundCars(PARKED_CARS);
    expect(everywhere.map((p) => byParkedCar(p.x, p.z))).toEqual(everywhere.map((p) => PARKED_CARS.some((c) => byCar(c, p.x, p.z, 0))));
    expect(want.filter(Boolean).length).toBeGreaterThan(probes.length / 10);
    expect(want.filter((w) => !w).length).toBeGreaterThan(probes.length / 10);
    overRegistry();
    const br = (await import("../src/content/barrier-room")) as typeof BarrierRoom;
    expect(probes.map((p) => br.byParkedCar(p.x, p.z))).toEqual(want);
  });

  it("files every chunk in the lot of its map tile, and every car's body in its lot off its edge", () => {
    expect(PARKING_LOTS().flatMap((l) => l.chunks.map((c) => c.id)).sort()).toEqual(MAP_CHUNKS.map((c) => c.id).sort());
    for (const t of INDEX.tiles) for (const c of t.chunks) expect(lotOfChunk(c.id)!.chunks.map((k) => k.id), c.id).toEqual(t.chunks.map((k) => k.id));
    for (const c of PARKED_CARS) expect(bodyInLot(lotOfChunk(c.chunk)!, c.x, c.z, c.yaw, c.model), `${c.x},${c.z}`).toBe(true);
    // A chunk's cars are those standing in it, and the chunks' together the city's.
    const ofChunks = MAP_CHUNKS.flatMap((k) => parkedCarsOf(k.id).map((c) => ({ c, in: k.id })));
    for (const { c, in: id } of ofChunks) expect(c.chunk, `${c.x},${c.z}`).toBe(id);
    expect(ofChunks.length).toBe(PARKED_CARS.length);
    // The lots near a point (the barriers' query) hold the lot of every chunk within LOT_QUERY_REACH of it: round each chunk's bounds, out to the reach.
    const missed = MAP_CHUNKS.flatMap((k) => {
      const b = k.bounds;
      const lot = lotOfChunk(k.id)!;
      return [1, 4, LOT_QUERY_REACH - 0.01].flatMap((r) => {
        const along = (from: number, to: number) => Array.from({ length: Math.ceil((to - from) / 3) + 1 }, (_, i) => Math.min(to, from + 3 * i));
        const ring = [
          ...along(b.minX, b.maxX).flatMap((x) => [{ x, z: b.minZ - r }, { x, z: b.maxZ + r }]),
          ...along(b.minZ, b.maxZ).flatMap((z) => [{ x: b.minX - r, z }, { x: b.maxX + r, z }]),
        ];
        return ring.filter((p) => !lotsNear(p.x, p.z).includes(lot)).map((p) => `${k.id} ${p.x},${p.z}`);
      });
    });
    expect(missed).toEqual([]);
  });

  it("keeps two cars either side of a tile's edge apart: a body in its lot stands farther off the edge than the overlap pads it", () => {
    const lot = lotOfChunk("krakowskie-1-1")!;
    const edge = lot.box.maxX;
    const { length } = VEHICLE_SIZE.sedan;
    // Facing along x, its front at the edge less the room: in; a centimetre nearer: out.
    const at = edge - length / 2 - EDGE_ROOM;
    expect(bodyInLot(lot, at - 0.01, 50, Math.PI / 2, "sedan")).toBe(true);
    expect(bodyInLot(lot, at + 0.01, 50, Math.PI / 2, "sedan")).toBe(false);
    // Two such cars nose to nose across the edge, each in its own lot, do not overlap.
    const mine = { x: at - 0.01, z: 50, yaw: Math.PI / 2, model: "sedan" as const };
    const theirs = { x: edge + (edge - mine.x), z: 50, yaw: -Math.PI / 2, model: "sedan" as const };
    expect(footprint(theirs.x, theirs.z, theirs.yaw, theirs.model, 0).every(([x]) => x > edge)).toBe(true);
    expect(overlap(mine, theirs)).toBe(false);
  });

  it("lays a lot's cars from the tiles near it alone, its streets from their pieces there (ADR-0115 B3c6c), and fails by name without one", async () => {
    // The streets of Podzamcze's 2_2 and 3_2 out: the whole streets of the kerb cars of Krakowskie's lots reach into them (a
    // street's chain, the stops of its nearest street), their pieces near the lots do not.
    const lots = ["0_-1", "1_-1", "0_0", "1_0"].flatMap(tileChunks);
    const want = lots.map((id) => text(parkedCarsOf(id)));
    expect(lots.reduce((n, id) => n + parkedCarsOf(id).length, 0)).toBeGreaterThan(30);
    const arm = streetsOut(["2_2", "3_2"]);
    const laid = (await import("../src/content/parked-cars")) as typeof ParkedCars;
    const sp = (await import("../src/content/street-props")) as typeof StreetProps;
    sp.clearOfGame(0, 0, 1);
    // The game's places, which read far (B3c6d): `clearOfGame` files them by their anchors since B3c6d1b, so it no longer computes them.
    for (const a of sp.GAME_ACTORS) void a.spawn.position.x;
    arm();
    expect(lots.map((id) => text(laid.parkedCarsOf(id)))).toEqual(want);
    // A neighbour out: the lot fails with its chunk's name, never lays fewer cars, and so does a street read along it.
    overTiles(INDEX.tiles.map((t) => t.id).filter((t) => held.has(t) && t !== "1_0"));
    const ghost = /^chunk krakowskie-2-1: its tile is not loaded, /;
    const pc = (await import("../src/content/parked-cars")) as typeof ParkedCars;
    expect(() => pc.parkedCarsOf("krakowskie-2-0")).toThrow(ghost);
    const pl = (await import("../src/content/parked-lots")) as typeof ParkedLots;
    const cp = (await import("../src/content/lublin/chain-pieces")) as typeof ChainPieces;
    expect(() => cp.localChainsNear(pl.lotOfChunk("krakowskie-2-0")!.box, KERB_LINE_REACH)).toThrow(ghost);
  });
});

/** Do two boxes meet (closed): a chunk touching a lot, at an edge or a corner. */
const boxesTouch = (a: Box, b: Box): boolean => a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
/** The widest gap between two districts' grids at a corner (m): Podzamcze's first column ends at x 720, Podwale's starts at 760. */
const SEAM_GAP = 40;
const grown = (b: Box, r: number): Box => ({ minX: b.minX - r, maxX: b.maxX + r, minZ: b.minZ - r, maxZ: b.maxZ + r });

/** What each chunk's cars are over the whole city in this graph, read once. */
let cityCars: Map<string, string> | undefined;
const CITY_CARS = (): Map<string, string> => (cityCars ??= new Map(MAP_CHUNKS.map((c) => [c.id, text(parkedCarsOf(c.id))])));
/** How far past a lot's box, along either axis, lie the chunks these calls of `localChainsNear` read at most (m; it grows each query by `JOIN`). */
const lotPast = (lot: Box, asked: readonly { box: Box; reach: number }[]): number =>
  Math.max(0, ...asked.map(({ box: b, reach }) => Math.max(lot.minX - b.minX, b.maxX - lot.maxX, lot.minZ - b.minZ, b.maxZ - lot.maxZ) + reach + JOIN));

/** The parked cars' modules in a graph of their own over the city, every `localChainsNear` they call noted in `asked`. */
const askingChains = async (asked: { box: Box; reach: number }[]): Promise<typeof ParkedCars> => {
  vi.doMock("../src/content/lublin/chain-pieces", async (original) => {
    const m = await original<typeof ChainPieces>();
    return { ...m, localChainsNear: (box: Box, reach: number) => (asked.push({ box, reach }), m.localChainsNear(box, reach)) };
  });
  vi.resetModules();
  return (await import("../src/content/parked-cars")) as typeof ParkedCars;
};

describe("the parked cars of a chunk alone (ADR-0115 B3c6d1e step 2, the curator's Z10)", () => {
  afterEach(() => void vi.doUnmock("../src/content/lublin/chain-pieces"));
  const ids = MAP_CHUNKS.map((c) => c.id);
  const REACH = chainReach(CITY.chunks);

  // Each chunk alone, in a module graph of its own: its cars to the bit (place, yaw, model, tint, height on the ground or a deck),
  // and the chains its lot reads, read round places within `chainReach` of the lot's box (`localChainsNear` grows a query by `JOIN`).
  it.each(ids.map((id) => [id] as const))("lays chunk %s's cars alone as the whole city does, reading the chains within its lot's reach", async (id) => {
    const want = CITY_CARS().get(id)!;
    const asked: { box: Box; reach: number }[] = [];
    const pc = await askingChains(asked);
    expect(text(pc.parkedCarsOf(id))).toBe(want);
    expect(lotPast(lotOfChunk(id)!.box, asked), id).toBeLessThanOrEqual(REACH);
    // A lot with cars by a kerb asked for its streets.
    if (want !== "[]") expect(asked.length, id).toBeGreaterThan(0);
  });

  it("asks for chains past the lots as far as a bus stop's street, past the bays round a kerb car park, within the reach the data give", async () => {
    // Lot by lot in one graph: 93.2 m past nabrzeze-0-1's lot on the map of 11.12, a post 16.6 m off it and its street round it.
    const asked: { box: Box; reach: number }[] = [];
    const pc = await askingChains(asked);
    const past = PARKING_LOTS().map((lot) => {
      asked.length = 0;
      for (const c of lot.chunks) pc.parkedCarsOf(c.id);
      return lotPast(lot.box, asked);
    });
    // The bays are read round a kerb car park's whole box, past its lot's edge where it crosses it (80 m on the map of 11.12).
    const bays = PARKING_LOTS().map((lot) => lotPast(lot.box, lotCarParks(lot).filter((p) => KERB_PARK_KINDS.has(p.kind)).map((p) => ({ box: carParkBox(p), reach: BAY_REACH }))));
    expect(Math.max(...bays)).toBeGreaterThan(JOIN + CAR_SLACK + ROAD_REACH);
    expect(Math.max(...past)).toBeGreaterThan(Math.max(...bays));
    expect(Math.max(...past)).toBeLessThanOrEqual(REACH);
  });

  // An order a test: the three in one took 15 s of 20 on a slow runner (G-2304).
  it.each([
    ["in the table's order", ids],
    ["backwards", [...ids].reverse()],
    ["interleaved", ids.map((_, i) => ids[(i * 7) % ids.length]!)],
  ] as const)("lays every chunk's cars as the whole city does %s, in a graph of its own", async (_, order) => {
    expect(new Set(order).size).toBe(ids.length);
    vi.resetModules();
    const pc = (await import("../src/content/parked-cars")) as typeof ParkedCars;
    for (const id of order) expect(text(pc.parkedCarsOf(id)), id).toBe(CITY_CARS().get(id));
  });

  // The curator's Z11c (B3c6d1e step 3): a lot's cars, in a graph of their own, read the content of the chunks touching the
  // lot and of no other, the furniture's pieces by them too (before, the furniture and the scenes' blocks round a car
  // read up to 513 m off the lot). Armed after the game's places and the terrain of the chunks touching the lot are made:
  // a chunk's terrain is made whole, with its neighbours' (step 1), and the game's places read far on first use (B3c6d).
  it.each(INDEX.tiles.map((t) => [t.id] as const))("lays lot %s's cars reading the chunks touching it alone (Z11c)", async (tile) => {
    const lot = lotOfChunk(tileChunks(tile)[0]!)!;
    // Across a seam of two districts' grids a corner chunk not touching the lot lies near it: Podwale's first column starts
    // 40 m east of Podzamcze's first (ADR-0114, 17.12), and a bus stop or a flight of steps there is within the readers' reach.
    const district = CITY.chunks.find((c) => c.id === tileChunks(tile)[0])!.district;
    const touching = new Set(CITY.chunks.filter((c) => boxesTouch(c.district === district ? c.bounds : grown(c.bounds, SEAM_GAP), lot.box)).map((c) => c.id));
    const reads = new Set<string>();
    let armed = false;
    const note = (id: string) => void (armed && reads.add(id));
    const spy = (c: LublinChunkData): LublinChunkData => new Proxy(c, { get: (t, k, r) => (typeof k === "string" && !["id", "district", "bounds"].includes(k) && note(c.id), Reflect.get(t, k, r) as unknown) });
    const props = new Proxy(CITY.props, { get: (t, k, r) => (typeof k === "string" && note(k), Reflect.get(t, k, r) as unknown) });
    setLublinTables({ ...CITY, chunks: CITY.chunks.map(spy), props });
    vi.resetModules();
    const sp = (await import("../src/content/street-props")) as typeof StreetProps;
    const tr = (await import("../src/content/lublin/terrain")) as typeof Terrain;
    sp.clearOfGame(0, 0, 1);
    for (const a of sp.GAME_ACTORS) void a.spawn.position.x;
    for (const id of touching) void tr.SHAPED_TERRAIN.get(id);
    armed = true;
    const pc = (await import("../src/content/parked-cars")) as typeof ParkedCars;
    for (const id of tileChunks(tile)) expect(text(pc.parkedCarsOf(id)), id).toBe(CITY_CARS().get(id));
    expect([...reads].filter((id) => !touching.has(id)), tile).toEqual([]);
    // The lot reads its own chunks at least, and those with cars round them.
    expect(reads.size, tile).toBeGreaterThan(0);
  });

  it("reaches as far as the readers ask, and a kerb car park across a lot's edge takes it past them by its length (Z10, as Z1)", () => {
    expect(REACH).toBe(JOIN + Math.max(KERB_LINE_REACH, CAR_SLACK + ROAD_REACH, CAR_SLACK + STOP_STREET_REACH, RING_REACH + PLAC_ZAMKOWY.maxZ - PLAC_ZAMKOWY.minZ, BAY_REACH + crossingKerbPark(CITY.chunks)));
    expect(crossingKerbPark(CITY.chunks)).toBeGreaterThan(30);
    expect(REACH).toBeLessThan(200);
    // A kerb car park 150 m long across the east edge of the first chunk's lot.
    const c = CITY.chunks[0]!;
    const lot = lotOfChunk(c.id)!.box;
    const [x0, z0] = [lot.maxX - 75, c.bounds.minZ + 10];
    const long = { id: "long", kind: "street_side", outline: [x0, z0, x0 + 150, z0, x0 + 150, z0 + 2, x0, z0 + 2] };
    const chunks = CITY.chunks.map((k) => (k === c ? { ...c, carParks: [...(c.carParks ?? []), long] } : k));
    expect(crossingKerbPark(chunks)).toBe(150);
    expect(chainReach(chunks)).toBe(JOIN + BAY_REACH + 150);
  });
});
