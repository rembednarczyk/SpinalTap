import { type GroundSurface, SpatialHash, VEHICLE_SIZE, type VehicleModel, type ViewDescriptor, bodyOf, pointInPairRingEvenOdd } from "@seki/core";
import type { StaticProp } from "./builders";
import { aisleBays, moduleAisles } from "./aisle-bays";
import { BAY_STEP, type BayLayout, bayDepth, bayLayouts, bayReach, bayYaw, stripCut, stripDepth } from "./kerb-bays";
import { inBuilding, nearestWall } from "./lublin/places";
import { type Pt, ROAD_CHAINS, type RoadChain, polylineLength, surfacesAt } from "./lublin/roads";
import { MAP_CHUNKS } from "./lublin/sites";
import { footprint, pairSegmentDistance, segmentsGap } from "./parked-geometry";
import { ParkedClash } from "./parked-clash";
import { type KerbStrip, clearOfFurniture, clearOfKeptWays } from "./parked-room";
import { breaklineDistance } from "./lublin/breaklines";
import { groundY, restingY, surfaceY } from "./lublin/terrain";
import { clearOfGame } from "./street-props";
import { KERB_ROOM, type TrafficRoute, laneOffset, offsetLine, pointAt, projectOn, roadHalfWidth, trafficRoutes, turnedRound } from "./traffic-net";
import { lazy, lazyArray } from "./lazy";

/**
 * Cars parked along the kerbs and on Plac Zamkowy (ADR-0050), which really is a car park.
 * Pure data of the map, chosen once by position hashes: the side streets' right-hand kerb where
 * the carriageway leaves room beside the lane, and rows of bays on the square's cobbles. Each
 * one is a static solid of the simulation and a piece of the scenery.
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

const chunkOf = (x: number, z: number): string =>
  MAP_CHUNKS.find((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ)?.id ?? "";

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

/**
 * Room a parked car leaves a zebra (m). The Polish code (art. 49 ust. 1 pkt 2 PoRD) bans parking
 * on a crossing and less than 10 m before it, so the free stretch runs ahead of the car's front
 * (its facing is the lane's way); behind it and to its sides the body only keeps a gap.
 */
const ZEBRA_AHEAD = 10;
const ZEBRA_GAP = 1;
const ZEBRAS = lazy(() =>
  MAP_CHUNKS.flatMap((c) =>
  c.ground
    .filter((g) => g.surface === "crossing")
    .map((g) => {
      const pts = Array.from({ length: g.outline.length / 2 }, (_, i): Pt => [g.outline[2 * i]!, g.outline[2 * i + 1]!]);
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      return { pts, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    }),
  ),
);

/**
 * Does a car at (x, z), facing yaw, keep off every zebra and out of the 10 m before one? Its body
 * is taken as its axis grown by half its width and the gap (a capsule round the footprint, so no
 * corner slips onto a zebra), the axis drawn on ahead of the front by the banned stretch.
 */
const clearOfZebras = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  if (surfacesAt(x, z).includes("crossing")) return false;
  const { width, length } = VEHICLE_SIZE[model];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const back: Pt = [x - (fx * length) / 2, z - (fz * length) / 2];
  const reach = width / 2 + ZEBRA_GAP;
  // The capsule's round tip reaches `reach` past the axis' end: the stretch ahead of the front is then just ZEBRA_AHEAD.
  const ahead = length / 2 + Math.max(0, ZEBRA_AHEAD - reach);
  const front: Pt = [x + fx * ahead, z + fz * ahead];
  const r = reach + ahead;
  return ZEBRAS().every(
    ({ pts, minX, maxX, minZ, maxZ }) =>
      x < minX - r || x > maxX + r || z < minZ - r || z > maxZ + r || pts.every((p, i) => segmentsGap(back, front, pts[(i + 1) % pts.length]!, p) >= reach),
  );
};

const CAR_STREETS = lazy(() => ROAD_CHAINS.filter((c) => c.use === "cars"));
/** Each car road's carriageway reach right and left of its axis (m), read once off its width (ADR-0080). */
const CARRIAGEWAY = lazy(() => new Map(CAR_STREETS().map((c) => [c, [roadHalfWidth(c, 1), roadHalfWidth(c, -1)] as const])));

/**
 * Is a car of half width `hw` at (x, z) off the carriageway of every car road but its own? A
 * street's kerb line is set from how far paving reaches beside it, and beside a street that runs
 * alongside another one (a loop by an avenue) that paving is the other road's: the kerb then
 * falls on its lanes, which a short piece of road without a lane of its own does not guard.
 */
const offOtherRoads = (x: number, z: number, hw: number, own: RoadChain): boolean =>
  CAR_STREETS().every((c) => {
    if (c === own) return true;
    const q = projectOn(c.points, x, z);
    const [right, left] = CARRIAGEWAY().get(c)!;
    return q.d >= (q.side >= 0 ? right : left) + hw;
  });

/**
 * Room a parked car leaves a bus stop (m). The Polish code (art. 49 ust. 1 pkt 9 PoRD) bans
 * stopping less than 15 m from the stop's post, before or after it, on the post's side of its
 * street: within `STOP_ACROSS` of the post across the street (as far as that kerb's cars stand)
 * the car's body keeps that far along it (G-156).
 */
const STOP_CLEAR = 15;
const STOP_ACROSS = 7;
/** A post is by the nearest car road within this (m); one farther off stands by none of them. */
const STOP_STREET = 20;
const BUS_STOPS = lazy(() =>
  MAP_CHUNKS.flatMap((c) => Array.from({ length: (c.busStops ?? []).length / 2 }, (_, i): Pt => [c.busStops![2 * i]!, c.busStops![2 * i + 1]!]))
  .filter((p, i, all) => all.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)
  .flatMap(([x, z]) => {
      const by = CAR_STREETS().map((c) => ({ c, q: projectOn(c.points, x, z) })).sort((a, b) => a.q.d - b.q.d)[0];
      if (!by || by.q.d >= STOP_STREET) return [];
      const t = pointAt(by.c.points, by.q.s);
      return [{ x, z, street: by.c, side: Math.sign(by.q.side), tx: t.tx, tz: t.tz }];
    }),
);

/** Does a car at (x, z) keep out of every bus stop's banned stretch (`STOP_CLEAR`)? */
const clearOfStops = (x: number, z: number, model: VehicleModel): boolean => {
  const reach = STOP_CLEAR + VEHICLE_SIZE[model].length / 2;
  return BUS_STOPS().every(
    (p) =>
      Math.hypot(x - p.x, z - p.z) > reach + STOP_ACROSS ||
      Math.abs((x - p.x) * p.tx + (z - p.z) * p.tz) >= reach ||
      Math.abs((x - p.x) * p.tz - (z - p.z) * p.tx) >= STOP_ACROSS ||
      Math.sign(projectOn(p.street.points, x, z).side) !== p.side,
  );
};

/** The car parks of the map data, each once (one reaching over a chunk's edge is in both chunks). */
const CAR_PARKS = lazy(() =>
  [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()].map((p) => ({
  kind: p.kind,
  orientation: p.orientation,
    ring: Array.from({ length: p.outline.length / 2 }, (_, i): Pt => [p.outline[2 * i]!, p.outline[2 * i + 1]!]),
  })),
);
/** Car parks along a street's kerb: a strip beside the carriageway, a parking lane, half on the pavement. */
const KERB_PARKS = lazy(() => CAR_PARKS().filter((p) => p.kind === "street_side" || p.kind === "lane" || p.kind === "half_on_kerb"));
/** Is (x, z) in a kerb car park? Its bays are `bayCars`', set out as the map draws them, not along the street's median kerb line. */
const inKerbPark = (x: number, z: number): boolean => KERB_PARKS().some((p) => pointInPairRingEvenOdd(x, z, p.ring));

/**
 * A street of two lanes or more a way has no room at its kerb: a car parked there stands on the
 * outer lane (G-155). The game drives one lane a way, so nothing else keeps a car off it. A car
 * is by such a kerb when an axis of one runs within this of it (m) and within 20° of its facing.
 */
const MULTI_LANE_REACH = 12;
const MULTI_LANE_SEGMENTS = lazy(() =>
  MAP_CHUNKS.flatMap((c) => c.multiLaneWays ?? []).flatMap((w) =>
  Array.from({ length: w.line.length / 2 - 1 }, (_, i) => {
    const a: Pt = [w.line[2 * i]!, w.line[2 * i + 1]!];
    const b: Pt = [w.line[2 * i + 2]!, w.line[2 * i + 3]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, tx: (b[0] - a[0]) / (len || 1), tz: (b[1] - a[1]) / (len || 1) };
  }),
  ),
);

/** Is a car at (x, z), facing yaw, off every multi-lane street's kerb, or in a car park the map draws there? */
const offMultiLaneKerbs = (x: number, z: number, yaw: number): boolean =>
  MULTI_LANE_SEGMENTS().every(
    (s) => Math.abs(s.tx * Math.sin(yaw) + s.tz * Math.cos(yaw)) < Math.cos((20 * Math.PI) / 180) || pairSegmentDistance(x, z, s.a, s.b) >= MULTI_LANE_REACH,
  ) || CAR_PARKS().some((p) => pointInPairRingEvenOdd(x, z, p.ring));

/**
 * The lanes cars drive (not the deliveries') by their segments' boxes in 16 m cells (`SpatialHash`),
 * on the first car laid: a lane nearer than `reach` to a car has a segment whose box meets the
 * square `reach` round it, so `fits` measures only those lanes, as it measured all before.
 */
const laneGrid = lazy(() => {
  const grid = new SpatialHash<TrafficRoute>(16);
  for (const r of trafficRoutes()) {
    if (r.use === "deliveries") continue;
    r.points.slice(1).forEach(([bx, bz], k) => {
      const [ax, az] = r.points[k] as Pt;
      grid.insert(r, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
    });
  }
  return grid;
});

/** Is (x, z) nearer than `reach` to a lane cars drive (not the deliveries')? */
export const byLane = (x: number, z: number, reach: number): boolean =>
  laneGrid().some(x - reach, z - reach, x + reach, z + reach, (r) => projectOn(r.points, x, z).d < reach);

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
 * the right-hand one of its way; on a one-way street both face the way it is driven.
 */
const kerbCars = (): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const c of ROAD_CHAINS) {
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
        if (hash(p.x, p.z, 1) / 0x100000000 >= KERB_TAKEN) continue;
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
          return !inKerbPark(q.x, q.z) && fits(k0.x, k0.z, k0.yaw, model, c) && !laid.clashes(q, k0);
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

type KerbPark = ReturnType<typeof KERB_PARKS>[number];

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
const stripCars = (park: KerbPark, c: RoadChain, side: 1 | -1, layout: BayLayout, laid: ParkedClash): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const turned = !c.oneway && side < 0;
  const len = polylineLength(c.points);
  for (let s = 0; s < len; s += BAY_STEP[layout]) {
    const p = pointAt(c.points, s);
    const across = (d: number) => ({ x: p.x + p.tz * side * d, z: p.z - p.tx * side * d });
    const cut = stripCut(park.ring, across, BAY_REACH);
    if (!cut) continue;
    const at = across((cut.from + cut.to) / 2);
    if (hash(at.x, at.z, 1) / 0x100000000 >= SQUARE_TAKEN) continue;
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
 * `orientation` and depth, the first layout any car fits in. The kerb line of `kerbCars` is the
 * street's median one and misses a strip that only widens the carriageway in places.
 */
const bayCars = (): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const park of KERB_PARKS()) {
    for (const c of CAR_STREETS()) {
      if (!park.ring.some(([x, z]) => projectOn(c.points, x, z).d < BAY_REACH)) continue;
      for (const side of [1, -1] as const) {
        const depth = stripDepth(park.ring, c.points, side, BAY_REACH);
        if (depth === 0) continue;
        out.push(...bayLayouts(park.orientation, depth).reduce<ParkedCar[]>((got, l) => (got.length > 0 ? got : stripCars(park, c, side, l, laid)), []));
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

/** The square's own street (its ring) stays a free way round the bays. */
const RING = lazy(() => ROAD_CHAINS.filter((c) => c.name === "Plac Zamkowy"));
const nearRing = (x: number, z: number): boolean =>
  RING().some((c) => c.points.some((p, i) => i > 0 && pairSegmentDistance(x, z, c.points[i - 1]!, p) < 4.5));

const squareCars = (): ParkedCar[] => {
  const out: ParkedCar[] = [];
  let x = PLAC_ZAMKOWY.minX + 3;
  for (let row = 0; x < PLAC_ZAMKOWY.maxX; row++) {
    // Rows face each other across an aisle: east, then west.
    const yaw = row % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let z = PLAC_ZAMKOWY.minZ + 2; z < PLAC_ZAMKOWY.maxZ; z += BAY_WIDTH) {
      const surfaces = surfacesAt(x, z);
      if (!surfaces.includes("cobble") && !surfaces.includes("square")) continue;
      if (nearRing(x, z) || hash(x, z, 4) / 0x100000000 >= SQUARE_TAKEN) continue;
      const model = bodyOf(modelAt(x, z), hash(x, z, 5));
      if (model === "delivery" || !fits(x, z, yaw, model)) continue;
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

/** The surface car parks with the aisles their bays line: the map's, else laid from the outline. The glitch scan reads them too. */
const surfaceParks = lazy(() =>
  [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).filter((p) => p.kind === "surface").map((p) => [p.id, p])).values()]
  // The map's aisles, else the modules the park's outline holds (`moduleAisles`, the backlog's item of 25.11, part 2).
  .map((p) => ({ id: p.id, outline: p.outline, aisles: (p.aisles?.length ?? 0) > 0 ? (p.aisles ?? []) : laidHere(p.outline) ? moduleAisles(p.outline) : [] }))
    .filter((p) => p.aisles.length > 0),
);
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

const aisleCars = (): ParkedCar[] =>
  aisleBays(surfaceParks()).flatMap((b) => {
    if (hash(b.x, b.z, 6) / 0x100000000 >= SQUARE_TAKEN) return [];
    const model = bodyOf(bayModelAt(b.x, b.z), hash(b.x, b.z, 7));
    const at = inBay(b, model);
    if (!at) return [];
    return [{ chunk: chunkOf(at.x, at.z), x: at.x, y: 0, z: at.z, yaw: b.yaw, model, tint: hash(b.x, b.z, 7) }];
  });

/** The cars of each way of laying them, before the last pass drops those on an earlier one: the square's, the aisles', the kerbs', the kerb car parks'. */
export const parkedStages = lazy((): readonly (readonly ParkedCar[])[] => [squareCars(), aisleCars(), kerbCars(), bayCars()]);

/**
 * Every parked car of the city, on the paving drawn under its body (G-130), in a stable order;
 * the square's bays first, then the surface car parks' along their aisles, the kerbs' and the mapped kerb car parks', no two overlapping.
 * Parked on first use (ADR-0114 E1b); the content's own hot loops read the plain array.
 */
export const parkedCars: () => readonly ParkedCar[] = lazy(() => {
  const kept: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const c of parkedStages().flat()) {
    if (laid.clashes(c, c)) continue;
    kept.push(c);
    laid.add(c);
  }
  return kept.map((c) => ({ ...c, y: Math.round(restingY(underBody(c.x, c.z, c.yaw, c.model)) * 100) / 100 }));
});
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
