import { type GroundSurface, SpatialHash, VEHICLE_SIZE, type VehicleModel, type ViewDescriptor, bodyOf, pointInPairRingEvenOdd } from "@seki/core";
import type { StaticProp } from "./builders";
import { aisleBays, moduleAisles } from "./aisle-bays";
import { BAY_STEP, type BayLayout, bayDepth, bayLayouts, bayReach, bayYaw, stripCut, stripDepth } from "./kerb-bays";
import { inBuilding, nearestWall } from "./lublin/places";
import { boxesMeet } from "./lublin/chunk-reach";
import { carParkBox } from "./lublin/car-parks";
import { type Pt, type RoadChain, chainsAmong, chainsNear, polylineLength, surfacesAt } from "./lublin/roads";
import { MAP_CHUNKS } from "./lublin/sites";
import type { LublinCarParkData } from "./lublin/types";
import { footprint, pairSegmentDistance } from "./parked-geometry";
import { type ParkingLot, PARKING_LOTS, bodyInLot, inLot, lotCarParks, lotOfChunk } from "./parked-lots";
import { chunkOf, clearOfStops, clearOfZebras, inKerbPark, offMultiLaneKerbs, offOtherRoads } from "./parked-street-rules";
import { ParkedClash } from "./parked-clash";
import { type KerbStrip, clearOfFurniture, clearOfKeptWays } from "./parked-room";
import { breaklineDistance } from "./lublin/breaklines";
import { groundY, restingY, surfaceY } from "./lublin/terrain";
import { clearOfGame } from "./street-props";
import { KERB_ROOM, laneOffset, offsetLine, pointAt, projectOn, roadHalfWidth, turnedRound } from "./traffic-net";
import { perTilePieces, trafficNet } from "./traffic-source";
import { lazy, lazyArray } from "./lazy";

/**
 * Cars parked along the kerbs and on Plac Zamkowy (ADR-0050), which really is a car park.
 * Pure data of the map, chosen once by position hashes: the side streets' right-hand kerb where
 * the carriageway leaves room beside the lane, and rows of bays on the square's cobbles. Each
 * one is a static solid of the simulation and a piece of the scenery. Laid per map tile (its lot,
 * `parked-lots.ts`, ADR-0115 B3c4): a tile's cars from its own streets and car parks, clear of each
 * other in the tile and of its edge, so they hang on no other tile's cars.
 */

export interface ParkedCar {
  readonly chunk: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Facing (its front), radians from +z towards +x. */
  readonly yaw: number;
  readonly model: VehicleModel;
  readonly tint: number;
}

const hash = (x: number, z: number, salt: number): number => {
  let h = Math.imul(Math.round(x * 10) + salt * 7919, 73856093) ^ Math.imul(Math.round(z * 10), 19349663);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};

const PARKED_MODELS: readonly VehicleModel[] = ["sedan", "sedan", "hatchback", "hatchback", "taxi", "van", "delivery"];

/** Bays this far apart along a kerb (m). */
const KERB_BAY = 6.2;
/** Bays this close to a street's ends (its junctions) stay empty. */
const JUNCTION_CLEAR = 12;
/** A parked car's side keeps this far from the axis of a lane cars drive (their half width and a gap, m). */
const LANE_CLEAR = 1.4;
/** Sideways shifts tried for a kerb bay, the kerb line's own first (m, negative towards the axis). */
const KERB_NUDGE = [0, -0.4, -0.8, -1.2, 0.4] as const;
/**
 * Shifts along the kerb tried for a bay none of whose nudges fits (on a slope, a bend, by a
 * driveway's mouth): to a flatter, straighter, free spot nearby (m). A mouth with its room is
 * some 5 m wide, so a bay at its middle has to move past ±2.5 m (G-140).
 */
const KERB_SLIDE = [0, -1.5, 1.5, -2.5, 2.5, -3.5, 3.5] as const;
/** Share of the bays taken. */
const KERB_TAKEN = 0.62;
const SQUARE_TAKEN = 0.8;

/** Points under a car's body at (x, z), facing yaw: its corners, the middles of its sides and its centre. */
const underBody = (x: number, z: number, yaw: number, model: VehicleModel): { x: number; z: number }[] => {
  const { width, length } = VEHICLE_SIZE[model];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  return [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => ({ x: x + fz * width * a + fx * length * b, z: z - fx * width * a + fz * length * b })));
};

/**
 * Most the paving drawn under a car's body may fall from its high side to its low one (m). A
 * parked car is drawn level (turned only by its yaw) and rests on its high side, so on a steeper
 * bay its low side would lift off the paving by more than a kerb (G-130).
 */
const LEVEL_DROP = 0.15;
const level = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const ys = underBody(x, z, yaw, model).map((p) => surfaceY(p.x, p.z));
  return Math.max(...ys) - Math.min(...ys) <= LEVEL_DROP;
};

/**
 * Room a parked car keeps from a terrace's retaining wall (`breaklines.ts`, m): the wall's half
 * thickness (0.2 m), the room a barrier keeps from a parked car (`barrier-room.ts`, 0.35 m) and a
 * margin. Nearer, the wall gives way to the car (`barrierBlocked`) and the terrace's edge stands
 * open over the step (G-971).
 */
const BREAK_ROOM = 0.6;
const clearOfBreaklines = (x: number, z: number, yaw: number, model: VehicleModel): boolean => underBody(x, z, yaw, model).every((p) => breaklineDistance(p.x, p.z) > BREAK_ROOM);

/** Surfaces a car may stand on: the carriageway and the cobbled squares (never a zebra, see `clearOfZebras`). */
const PARKABLE: ReadonlySet<GroundSurface> = new Set<GroundSurface>(["road", "cobble", "square"]);
const parkable = (x: number, z: number): boolean => surfacesAt(x, z).some((s) => PARKABLE.has(s));

/** A kerb car park of a lot (a strip beside the carriageway, a parking lane, half on the pavement): its way of parking, outline and box. */
interface KerbPark {
  readonly orientation: string | undefined;
  readonly ring: readonly Pt[];
  readonly box: ReturnType<typeof carParkBox>;
}
const KERB_KINDS: ReadonlySet<string> = new Set(["street_side", "lane", "half_on_kerb"]);
/** The kerb car parks a lot's chunks list, each once, in the order of its first listing among them. */
const lotKerbParks = (lot: ParkingLot): readonly KerbPark[] =>
  lotCarParks(lot)
    .filter((p) => KERB_KINDS.has(p.kind))
    .map((p) => ({ orientation: p.orientation, ring: Array.from({ length: p.outline.length / 2 }, (_, i): Pt => [p.outline[2 * i]!, p.outline[2 * i + 1]!]), box: carParkBox(p) }));
/**
 * A map tile's segments of the lanes cars drive (not the deliveries') by their boxes in 16 m cells (`SpatialHash`),
 * made the first time a car near the tile is laid (ADR-0115 B3c5c2): a lane nearer than `reach` to a car has a segment
 * whose box meets the square `reach` round it, in a tile near the car (`tilesNear`), so `fits` measures only those
 * segments, as it measured the whole lanes before (a lane's distance is its nearest segment's, `projectOn`).
 */
const laneGrid = perTilePieces((t) => {
  const routes = trafficNet().routes;
  const grid = new SpatialHash<readonly Pt[]>(16);
  for (const p of t.pieces) {
    if (routes[p.route]!.use === "deliveries") continue;
    p.points.slice(1).forEach((b, k) => {
      const a = p.points[k] as Pt;
      grid.insert([a, b], Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]));
    });
  }
  return grid;
});

/** Is (x, z) nearer than `reach` to a lane cars drive (not the deliveries')? */
export const byLane = (x: number, z: number, reach: number): boolean =>
  trafficNet()
    .tilesNear(x, z, reach)
    .some((t) => laneGrid(t).some(x - reach, z - reach, x + reach, z + reach, (s) => projectOn(s, x, z).d < reach));

/**
 * Is a car's footprint at (x, z), facing yaw, wholly on a carriageway or a square and free of
 * walls, furniture, the game's places, service roads, footways, bus stops, multi-lane kerbs and other streets' axes (and carriageways, by the kerb of
 * `own`)? A street's kerb line is set from its median width, so where the carriageway narrows
 * (a bend, a pinch by a pavement) the bay falls on the grass or the pavement unless each corner
 * is checked. A bay on a slope too steep for a level car (`LEVEL_DROP`) stays empty. A car in a
 * kerb car park's `strip` keeps from furniture past its kerb the room `parked-room` gives (G-189).
 */
const fits = (x: number, z: number, yaw: number, model: VehicleModel, own?: RoadChain, strip?: KerbStrip): boolean => {
  if (!parkable(x, z) || !footprint(x, z, yaw, model, 0).every(([px, pz]) => parkable(px, pz)) || !clearOfZebras(x, z, yaw, model)) return false;
  if (!level(x, z, yaw, model) || !clearOfBreaklines(x, z, yaw, model) || !clearOfKeptWays(x, z, yaw, model) || !clearOfStops(x, z, model) || !offMultiLaneKerbs(x, z, yaw)) return false;
  if (!clearOfFurniture(x, z, yaw, model, strip)) return false;
  const { width, length } = VEHICLE_SIZE[model];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  for (const t of [-0.5, 0, 0.5]) {
    const px = x + fx * length * t;
    const pz = z + fz * length * t;
    if (inBuilding(px, pz) || nearestWall(px, pz).d < width / 2 + 0.4) return false;
  }
  // Off every lane cars drive (a junction, a bend of a crossing street).
  if (byLane(x, z, LANE_CLEAR + width / 2)) return false;
  if (own && !offOtherRoads(x, z, width / 2, own)) return false;
  return clearOfGame(x, z, length / 2, length / 2) && chunkOf(x, z) !== "";
};

const modelAt = (x: number, z: number): VehicleModel => PARKED_MODELS[hash(x, z, 3) % PARKED_MODELS.length]!;

/**
 * Cars along both kerbs of the side streets that have the room: on a two-way street each kerb is
 * the right-hand one of its way; on a one-way street both face the way it is driven. A lot's: the
 * streets its chunks list, walked whole (the bays at the same steps from a street's ends in every
 * tile it crosses), the bays by its kerb's points in the lot, each car's body in it.
 */
const kerbCars = (lot: ParkingLot): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const c of chainsAmong(lot.chunks)) {
    if (c.use !== "cars" || (c.kind !== "residential" && c.kind !== "tertiary" && c.kind !== "unclassified")) continue;
    const len = polylineLength(c.points);
    for (const st of [c, turnedRound(c)]) {
      const pts = st.points;
      // The far kerb of a one-way street is walked the other way, but its cars turn to the traffic's way.
      const turned = c.oneway && st !== c;
      const half = roadHalfWidth(st, 1);
      if (half < KERB_ROOM) continue;
      // By the kerb, and never closer to the axis than the lane's car leaves room for.
      const kerb: Pt[] = offsetLine(pts, Math.max(half - 1.15, laneOffset(half) + 2.2));
      for (let s = JUNCTION_CLEAR; s < len - JUNCTION_CLEAR; s += KERB_BAY) {
        const p = pointAt(kerb, s);
        if (!inLot(lot, p.x, p.z) || hash(p.x, p.z, 1) / 0x100000000 >= KERB_TAKEN) continue;
        const yaw = turned ? Math.atan2(-p.tx, -p.tz) : Math.atan2(p.tx, p.tz);
        // Drawn by place, its body by its seed: a third of the sedans are Datsuns (`bodyOf`, 4.12).
        const model = bodyOf(modelAt(p.x, p.z), hash(p.x, p.z, 2));
        // The kerb line is the street's median one; where the carriageway is locally narrower the car edges in.
        const at = (a: number, d: number) => ({ x: p.x + p.tx * a + p.tz * d, z: p.z + p.tz * a - p.tx * d });
        const car = (q: { x: number; z: number }): ParkedCar => ({ chunk: chunkOf(q.x, q.z), x: Math.round(q.x * 100) / 100, y: 0, z: Math.round(q.z * 100) / 100, yaw: Math.round(yaw * 1000) / 1000, model, tint: hash(p.x, p.z, 2) });
        // A bay slid off a footway's mouth (G-143) may reach the last one's: it slides on past it instead.
        // Tried where the car stays, its place rounded to the centimetre: a corner fitted a few millimetres
        // inside the kerb must not end up past it (ADR-0078, the carriageway's edge as the buffer lays it).
        const spot = KERB_SLIDE.flatMap((a) => KERB_NUDGE.map((d) => at(a, d))).find((q) => {
          const k0 = car(q);
          return !inKerbPark(q.x, q.z) && bodyInLot(lot, k0.x, k0.z, k0.yaw, model) && fits(k0.x, k0.z, k0.yaw, model, c) && !laid.clashes(q, k0);
        });
        if (spot === undefined) continue;
        out.push(car(spot));
        laid.add(out.at(-1)!);
      }
    }
  }
  return out;
};

/** The farthest from a street's axis a kerb car park's cars are sought (m). */
const BAY_REACH = 16;
/** Shifts towards the axis tried for a bay car off the kerb (m): its body no more than half a metre from it. */
const BAY_NUDGE = [0, -0.2, -0.4] as const;
/** Shifts along the kerb tried for a bay across it: under half its step, so the next bay keeps its own. */
const ACROSS_SLIDE = [0, -0.6, 0.6] as const;

/**
 * Are both ends of a car across the kerb at (x, z), facing yaw, clear of the lanes cars drive?
 * `fits` keeps only a car's middle that far off them, which is enough along the kerb.
 */
const endsOffLanes = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const { width, length } = VEHICLE_SIZE[model];
  return [-0.5, 0.5].every((t) => {
    const [px, pz] = [x + Math.sin(yaw) * length * t, z + Math.cos(yaw) * length * t];
    return !byLane(px, pz, LANE_CLEAR + width / 2);
  });
};

/**
 * The cars of one side of a street in one kerb car park, in a layout: a bay every `BAY_STEP`,
 * its car at the kerb (the strip's outer edge, G-177) turned as the layout says, with its whole
 * body in the car park. A model longer than the strip is deep gives way to a shorter one, and so
 * does one that fits nowhere in its bay (by a footway past the kerb, G-189).
 */
const stripCars = (lot: ParkingLot, park: KerbPark, c: RoadChain, side: 1 | -1, layout: BayLayout, laid: ParkedClash): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const turned = !c.oneway && side < 0;
  const len = polylineLength(c.points);
  for (let s = 0; s < len; s += BAY_STEP[layout]) {
    const p = pointAt(c.points, s);
    const across = (d: number) => ({ x: p.x + p.tz * side * d, z: p.z - p.tx * side * d });
    const cut = stripCut(park.ring, across, BAY_REACH);
    if (!cut) continue;
    const at = across((cut.from + cut.to) / 2);
    if (!inLot(lot, at.x, at.z) || hash(at.x, at.z, 1) / 0x100000000 >= SQUARE_TAKEN) continue;
    const tint = hash(at.x, at.z, 2);
    const models = PARKED_MODELS.map((m) => bodyOf(m, tint)).filter((m) => bayDepth(layout, m, cut) !== null);
    const drawn = bodyOf(modelAt(at.x, at.z), tint);
    const first = models.includes(drawn) ? drawn : models[hash(at.x, at.z, 3) % models.length];
    if (!first) continue;
    const yaw = bayYaw(layout, p, side, turned);
    const tried = [first, ...[...new Set(models)].filter((m) => bayReach(layout, m) < bayReach(layout, first)).sort((a, b) => bayReach(layout, b) - bayReach(layout, a))];
    const spotOf = (model: VehicleModel): ParkedCar | undefined => {
      const depth = bayDepth(layout, model, cut)!;
      const car = (a: number, d: number): ParkedCar => {
        const q = across(depth + d);
        const x = Math.round((q.x + p.tx * a) * 100) / 100;
        const z = Math.round((q.z + p.tz * a) * 100) / 100;
        return { chunk: chunkOf(x, z), x, y: 0, z, yaw, model, tint };
      };
      return (layout === "parallel" ? KERB_SLIDE : ACROSS_SLIDE)
        .flatMap((a) => BAY_NUDGE.map((d) => car(a, d)))
        .find(
          (k) =>
            footprint(k.x, k.z, yaw, model, 0).every(([x, z]) => pointInPairRingEvenOdd(x, z, park.ring)) &&
            bodyInLot(lot, k.x, k.z, yaw, model) &&
            fits(k.x, k.z, yaw, model, undefined, { ring: park.ring, axis: c.points, side }) &&
            (layout === "parallel" || endsOffLanes(k.x, k.z, yaw, model)) &&
            !laid.clashes(k, k),
        );
    };
    const spot = tried.reduce<ParkedCar | undefined>((got, m) => got ?? spotOf(m), undefined);
    if (!spot) continue;
    out.push(spot);
    // A layout that laid a car is the one kept (`bayCars`), so its cars count for the next ones at once.
    laid.add(spot);
  }
  return out;
};

/**
 * Cars in the car parks the map draws along a street's kerb (`parking=street_side`, `lane`,
 * `half_on_kerb`), walked along the street's axis on each side the area covers: by the kerb, as
 * full as Plac Zamkowy's, along it, aslant or across it as `bayLayouts` reads the area's
 * `orientation` and depth, the first layout any car fits in the lot. The kerb line of `kerbCars` is the
 * street's median one and misses a strip that only widens the carriageway in places. A lot's: the
 * kerb car parks its chunks list, each with the car roads whose axis comes within `BAY_REACH` of it.
 */
const bayCars = (lot: ParkingLot): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const park of lotKerbParks(lot)) {
    for (const c of chainsNear(park.box, BAY_REACH)) {
      if (c.use !== "cars" || !park.ring.some(([x, z]) => projectOn(c.points, x, z).d < BAY_REACH)) continue;
      for (const side of [1, -1] as const) {
        const depth = stripDepth(park.ring, c.points, side, BAY_REACH);
        if (depth === 0) continue;
        out.push(...bayLayouts(park.orientation, depth).reduce<ParkedCar[]>((got, l) => (got.length > 0 ? got : stripCars(lot, park, c, side, l, laid)), []));
      }
    }
  }
  return out;
};

/** The car park of Plac Zamkowy: the square's cobbles west of the castle stairs, in rows of bays. */
const PLAC_ZAMKOWY = { minX: 712, maxX: 762, minZ: 188, maxZ: 300 } as const;
/** Bays: across 2.7 m, rows 6 m deep with a 6 m aisle every second row. */
const BAY_WIDTH = 2.7;
const ROW_STEP = [6, 12] as const;

/** The square's own street (its ring) stays a free way round the bays: the chains named so with a point within 4.5 m of the square. */
const RING = lazy(() => chainsNear(PLAC_ZAMKOWY, 4.5).filter((c) => c.name === "Plac Zamkowy"));
const nearRing = (x: number, z: number): boolean =>
  RING().some((c) => c.points.some((p, i) => i > 0 && pairSegmentDistance(x, z, c.points[i - 1]!, p) < 4.5));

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
      if (model === "delivery" || !bodyInLot(lot, x, z, yaw, model) || !fits(x, z, yaw, model)) continue;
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
const LOT_STAGES = new Map<ParkingLot, readonly (readonly ParkedCar[])[]>();
const lotStages = (lot: ParkingLot): readonly (readonly ParkedCar[])[] => {
  let known = LOT_STAGES.get(lot);
  if (!known) {
    known = [squareCars(lot), aisleCars(lot), kerbCars(lot), bayCars(lot)];
    LOT_STAGES.set(lot, known);
  }
  return known;
};

/** The city's cars of each way of laying them, lot by lot (for the tests). */
export const parkedStages = lazy((): readonly (readonly ParkedCar[])[] => [0, 1, 2, 3].map((i) => PARKING_LOTS().flatMap((l) => lotStages(l)[i]!)));

/**
 * A lot's parked cars, on the paving drawn under each body (G-130), in a stable order: the square's bays first, then
 * the surface car parks' along their aisles, the kerbs' and the mapped kerb car parks', no two overlapping. Parked on
 * the first ask for one of its chunks (ADR-0115 B3c4); a cache to clear with the tiles (B3c8).
 */
const LOT_CARS = new Map<ParkingLot, readonly ParkedCar[]>();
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
    LOT_CARS.set(lot, known);
  }
  return known;
};

/** The parked cars of a lot (`parked-lots`), for the readers that ask near a place: the barriers' room. */
export const parkedCarsInLot = (lot: ParkingLot): readonly ParkedCar[] => lotCars(lot);

const CHUNK_CARS = new Map<string, readonly ParkedCar[]>();
/** The parked cars standing in a chunk, in their lot's order: its lot's cars, laid on the first ask. */
export const parkedCarsOf = (chunk: string): readonly ParkedCar[] => {
  let known = CHUNK_CARS.get(chunk);
  if (!known) {
    const lot = lotOfChunk(chunk);
    known = lot ? lotCars(lot).filter((c) => c.chunk === chunk) : [];
    CHUNK_CARS.set(chunk, known);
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
