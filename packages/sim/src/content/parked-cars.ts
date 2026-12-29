import { SpatialHash, VEHICLE_SIZE, type VehicleModel, type ViewDescriptor, bodyOf } from "@seki/core";
import type { StaticProp } from "./builders";
import { aisleBays, moduleAisles } from "./aisle-bays";
import { localChainsNear } from "./lublin/chain-pieces";
import { boxesMeet } from "./lublin/chunk-reach";
import { TileMemo, ownChunk } from "./lublin/tile-memo";
import { surfacesAt } from "./lublin/roads";
import { MAP_CHUNKS } from "./lublin/sites";
import type { LublinCarParkData } from "./lublin/types";
import { LINE_ROOM } from "./lane-room";
import { pairSegmentDistance } from "./parked-geometry";
import { type ParkingLot, PARKING_LOTS, bodyInLot, inLot, lotCarParks, lotOfChunk } from "./parked-lots";
import { chunkOf } from "./parked-street-rules";
import { ParkedClash } from "./parked-clash";
import { PARKED_MODELS, type ParkedCar, SQUARE_TAKEN, clearOfBreaklines, cornersOffLanes, fits, hash, modelAt, underBody } from "./parked-fit";
import { bayCars, kerbCars } from "./parked-kerb";
import { breaklineDistance } from "./lublin/breaklines";
import { groundY, restingY } from "./lublin/terrain";
import { lazy, lazyArray } from "./lazy";

export { type ParkedCar, byLane } from "./parked-fit";

/**
 * Cars parked along the kerbs and on Plac Zamkowy (ADR-0050), which really is a car park.
 * Pure data of the map, chosen once by position hashes: the side streets' right-hand kerb where
 * the carriageway leaves room beside the lane, and rows of bays on the square's cobbles. Each
 * one is a static solid of the simulation and a piece of the scenery. Laid per map tile (its lot,
 * `parked-lots.ts`, ADR-0115 B3c4): a tile's cars from its own streets and car parks, clear of each
 * other in the tile and of its edge, so they hang on no other tile's cars. Where a car may stand
 * is `parked-fit.ts`'s, the cars by the kerbs `parked-kerb.ts`'s.
 */

/** The car park of Plac Zamkowy: the square's cobbles west of the castle stairs, in rows of bays. */
export const PLAC_ZAMKOWY = { minX: 712, maxX: 762, minZ: 188, maxZ: 300 } as const;
/** Bays: across 2.7 m, rows 6 m deep with a 6 m aisle every second row. */
const BAY_WIDTH = 2.7;
const ROW_STEP = [6, 12] as const;

/** How far round the square its ring is kept free (m). */
export const RING_REACH = 4.5;
/**
 * The square's own street (its ring) stays a free way round the bays: the chains named so with a point within `RING_REACH` of the
 * square, their segments read from the chunks near it (`localChainsNear`, ADR-0115 B3c6c), as a bay on the square sees them.
 */
const RING = lazy(() =>
  localChainsNear(PLAC_ZAMKOWY, RING_REACH)
    .filter((c) => c.name === "Plac Zamkowy")
    .flatMap((c) => [...c.segments()]),
);
/** Is (x, z) within `RING_REACH` of the square's ring (a bay on the square, ADR-0115 B3c6c: of its segments near the square)? */
export const nearRing = (x: number, z: number): boolean => RING().some(([a, b]) => pairSegmentDistance(x, z, a, b) < RING_REACH);

/** The square's cars in a lot: its bays whose middle is in the lot, each car's body in it. */
const squareCars = (lot: ParkingLot): ParkedCar[] => {
  const out: ParkedCar[] = [];
  if (!boxesMeet(lot.box, PLAC_ZAMKOWY, 0)) return out;
  let x = PLAC_ZAMKOWY.minX + 3;
  for (let row = 0; x < PLAC_ZAMKOWY.maxX; row++) {
    // Rows face each other across an aisle: east, then west.
    const yaw = row % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let z = PLAC_ZAMKOWY.minZ + 2; z < PLAC_ZAMKOWY.maxZ; z += BAY_WIDTH) {
      if (!inLot(lot, x, z)) continue;
      const surfaces = surfacesAt(x, z);
      if (!surfaces.includes("cobble") && !surfaces.includes("square")) continue;
      if (nearRing(x, z) || hash(x, z, 4) / 0x100000000 >= SQUARE_TAKEN) continue;
      const model = bodyOf(modelAt(x, z), hash(x, z, 5));
      if (model === "delivery" || !bodyInLot(lot, x, z, yaw, model) || !fits(x, z, yaw, model) || !cornersOffLanes(x, z, yaw, model)) continue;
      out.push({ chunk: chunkOf(x, z), x, y: 0, z: Math.round(z * 100) / 100, yaw, model, tint: hash(x, z, 5) });
    }
    x += ROW_STEP[row % 2]!;
  }
  return out;
};

/**
 * Cars in the bays along the aisles of the surface car parks (T-352, `aisle-bays.ts`): as full as
 * Plac Zamkowy's bays (`SQUARE_TAKEN`), each whole on the park's paving where `fits` lets it.
 */
/** A park with no rows of its own: not Plac Zamkowy, whose bays `squareCars` lays at its own step. */
const laidHere = (outline: readonly number[]): boolean => {
  const n = outline.length / 2;
  const [cx, cz] = [0, 1].map((k) => Array.from({ length: n }, (_, i) => outline[2 * i + k]!).reduce((a, v) => a + v, 0) / n) as [number, number];
  return !(cx >= PLAC_ZAMKOWY.minX && cx <= PLAC_ZAMKOWY.maxX && cz >= PLAC_ZAMKOWY.minZ && cz <= PLAC_ZAMKOWY.maxZ);
};

/** Surface car parks with the aisles their bays line: the map's, else laid from the outline. */
const withAisles = (parks: readonly LublinCarParkData[]) =>
  parks
    .filter((p) => p.kind === "surface")
    // The map's aisles, else the modules the park's outline holds (`moduleAisles`, the backlog's item of 25.11, part 2).
    .map((p) => ({ id: p.id, outline: p.outline, aisles: (p.aisles?.length ?? 0) > 0 ? (p.aisles ?? []) : laidHere(p.outline) ? moduleAisles(p.outline) : [] }))
    .filter((p) => p.aisles.length > 0);
/** The city's surface car parks with their aisles, each once: the glitch scan and the tests read them; the cars, a lot's own. */
const surfaceParks = lazy(() => withAisles([...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()]));
/** `surfaceParks()` as an array, computed on first use. */
export const SURFACE_PARKS: readonly ReturnType<typeof surfaceParks>[number][] = lazyArray(surfaceParks);
/**
 * The models a car park's bay takes: no delivery truck, 5.8 m long against a 5 m bay. It drew the
 * street's model and stood empty when that was a truck: 97 of the 645 bays of the city's 19 car
 * parks with aisles (the curator's review of #1037, the backlog's item of 25.11).
 */
const BAY_MODELS: readonly VehicleModel[] = PARKED_MODELS.filter((m) => m !== "delivery");
const bayModelAt = (x: number, z: number): VehicleModel => BAY_MODELS[hash(x, z, 3) % BAY_MODELS.length]!;

/** Most a car is pulled along its bay off a terrace's wall (m): the bay's slack, 5 m deep for cars of 3.9-5 m. */
const BREAK_PULL = 1;
/**
 * Where a car stands in a bay running up to a terrace's wall (G-977): pulled along its axis, away
 * from the wall, until its body keeps `BREAK_ROOM` from the line, as the cars stand with their
 * tails 0.5-0.9 m off the parapet on the orthophoto; the bay as it is elsewhere, none if it fits nowhere.
 */
const inBay = (b: { x: number; z: number; yaw: number }, model: VehicleModel): { x: number; z: number } | null => {
  if (fits(b.x, b.z, b.yaw, model)) return b;
  if (clearOfBreaklines(b.x, b.z, b.yaw, model)) return null;
  const [fx, fz] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  const half = VEHICLE_SIZE[model].length / 2;
  // Away from the wall: towards the end of the body farther from the line.
  const away = breaklineDistance(b.x + fx * half, b.z + fz * half) >= breaklineDistance(b.x - fx * half, b.z - fz * half) ? 1 : -1;
  for (let s = 0.1; s <= BREAK_PULL + 1e-9; s += 0.1) {
    const at = { x: Math.round((b.x + fx * away * s) * 100) / 100, z: Math.round((b.z + fz * away * s) * 100) / 100 };
    if (clearOfBreaklines(at.x, at.z, b.yaw, model)) return fits(at.x, at.z, b.yaw, model) ? at : null;
  }
  return null;
};

/** A lot's cars in the aisles' bays: of the surface car parks its chunks list, the bays whose middle is in the lot, each car's body in it. */
const aisleCars = (lot: ParkingLot): ParkedCar[] =>
  aisleBays(withAisles(lotCarParks(lot))).flatMap((b) => {
    if (!inLot(lot, b.x, b.z) || hash(b.x, b.z, 6) / 0x100000000 >= SQUARE_TAKEN) return [];
    const model = bodyOf(bayModelAt(b.x, b.z), hash(b.x, b.z, 7));
    const at = inBay(b, model);
    if (!at || !bodyInLot(lot, at.x, at.z, b.yaw, model)) return [];
    return [{ chunk: chunkOf(at.x, at.z), x: at.x, y: 0, z: at.z, yaw: b.yaw, model, tint: hash(b.x, b.z, 7) }];
  });

/** A lot's cars of each way of laying them, before the last pass drops those on an earlier one: the square's, the aisles', the kerbs', the kerb car parks'. */
const LOT_STAGES = new TileMemo<ParkingLot, readonly (readonly ParkedCar[])[]>();
const lotStages = (lot: ParkingLot): readonly (readonly ParkedCar[])[] => {
  let known = LOT_STAGES.get(lot);
  if (!known) {
    known = [squareCars(lot), aisleCars(lot), kerbCars(lot), bayCars(lot)];
    LOT_STAGES.set(lot, known, lot.chunks);
  }
  return known;
};

/** The city's cars of each way of laying them, lot by lot (for the tests). */
export const parkedStages = lazy((): readonly (readonly ParkedCar[])[] => [0, 1, 2, 3].map((i) => PARKING_LOTS().flatMap((l) => lotStages(l)[i]!)));

/**
 * A lot's parked cars, on the paving drawn under each body (G-130), in a stable order: the square's bays first, then
 * the surface car parks' along their aisles, the kerbs' and the mapped kerb car parks', no two overlapping. Parked on
 * the first ask for one of its chunks (ADR-0115 B3c4). Made of its tile's chunks, whose `CONTENT_REACH` row holds the rest
 * it reads: gone with the tile, or with a tile it reads (B3c8b), and laid afresh, the same, once they are back.
 */
const LOT_CARS = new TileMemo<ParkingLot, readonly ParkedCar[]>();
const lotCars = (lot: ParkingLot): readonly ParkedCar[] => {
  let known = LOT_CARS.get(lot);
  if (!known) {
    const kept: ParkedCar[] = [];
    const laid = new ParkedClash();
    for (const c of lotStages(lot).flat()) {
      if (laid.clashes(c, c)) continue;
      kept.push(c);
      laid.add(c);
    }
    known = kept.map((c) => ({ ...c, y: Math.round(restingY(underBody(c.x, c.z, c.yaw, c.model)) * 100) / 100 }));
    LOT_CARS.set(lot, known, lot.chunks);
  }
  return known;
};

/** The parked cars of a lot (`parked-lots`), for the readers that ask near a place: the barriers' room. */
export const parkedCarsInLot = (lot: ParkingLot): readonly ParkedCar[] => lotCars(lot);

const CHUNK_CARS = new TileMemo<string, readonly ParkedCar[]>();
/** The parked cars standing in a chunk, in their lot's order: its lot's cars, laid on the first ask. */
export const parkedCarsOf = (chunk: string): readonly ParkedCar[] => {
  let known = CHUNK_CARS.get(chunk);
  if (!known) {
    const lot = lotOfChunk(chunk);
    known = lot ? lotCars(lot).filter((c) => c.chunk === chunk) : [];
    CHUNK_CARS.set(chunk, known, ownChunk(chunk));
  }
  return known;
};

/**
 * Every parked car of the city, lot by lot in the order of the tiles' first chunks in the table. Only who reads the
 * whole city takes it (the tests, the glitch scan, an older save's flag by index); the game reads a chunk's.
 */
export const parkedCars: () => readonly ParkedCar[] = lazy(() => PARKING_LOTS().flatMap(lotCars));
/** `parkedCars()` as an array, for the readers outside the content. */
export const PARKED_CARS: readonly ParkedCar[] = lazyArray(parkedCars);

/**
 * A parked car's place on the map, a decimetre's grid: what the game knows it by (its flag once she took it, G-978;
 * its solid's and its view's `parked`), so nothing reads the whole city's list to tell a car (ADR-0115 B3c4).
 */
export const parkedPlace = (c: { readonly x: number; readonly z: number }): string => `${c.x.toFixed(1)},${c.z.toFixed(1)}`;

/** The view of a parked car: drawn by the scenery. */
export const parkedView = (c: ParkedCar): ViewDescriptor => ({ kind: "vehicle", model: c.model, tint: c.tint, parked: true });

/**
 * A parked car as a static solid of the simulation: its footprint turned by its yaw, as tall as
 * the car, reaching down into the terrain under its lowest point so nobody slips under its low side.
 * A car of the street's (`street`) carries its place, so she can break into it; P-1's do not.
 */
export const parkedProp = (c: ParkedCar, floor?: number, street = false): StaticProp => {
  const { width, length, height } = VEHICLE_SIZE[c.model];
  const fx = Math.sin(c.yaw);
  const fz = Math.cos(c.yaw);
  const corner = (a: number, b: number) => ({ x: fx * length * b + fz * width * a, z: fz * length * b - fx * width * a });
  // On a floor of its own (under the street, ADR-0074 stage 4) the terrain is not under it.
  const low = floor ?? Math.min(...underBody(c.x, c.z, c.yaw, c.model).map((p) => groundY(p.x, p.z)));
  return {
    center: { x: c.x, y: c.y, z: c.z },
    view: parkedView(c),
    solid: true,
    prisms: [{ points: [corner(-0.5, -0.5), corner(0.5, -0.5), corner(0.5, 0.5), corner(-0.5, 0.5)], bottom: Math.min(-0.3, low - c.y - 0.1), top: height }],
    scenery: true,
    ...(street ? { parked: { place: parkedPlace(c), yaw: c.yaw } } : {}),
  };
};

/** The city's parked cars by their middles, on first use: the patrol cars' links are laid past them (`lane-graph-make.ts`). */
const parkedGrid = lazy(() => {
  const grid = new SpatialHash<ParkedCar>(16);
  for (const c of PARKED_CARS) {
    const r = Math.hypot(VEHICLE_SIZE[c.model].length, VEHICLE_SIZE[c.model].width) / 2;
    grid.insert(c, c.x - r, c.z - r, c.x + r, c.z + r);
  }
  return grid;
});

/** Is (x, z) at least `room` m from the side of every parked car: does a line there let the widest car by (`LINE_ROOM`)? */
export const clearOfParked = (x: number, z: number, room = LINE_ROOM): boolean =>
  !parkedGrid().some(x - room, z - room, x + room, z + room, (c) => {
    const [dx, dz, s, k] = [x - c.x, z - c.z, Math.sin(c.yaw), Math.cos(c.yaw)];
    const { width, length } = VEHICLE_SIZE[c.model];
    return Math.hypot(Math.max(0, Math.abs(dx * k - dz * s) - width / 2), Math.max(0, Math.abs(dx * s + dz * k) - length / 2)) < room;
  });
