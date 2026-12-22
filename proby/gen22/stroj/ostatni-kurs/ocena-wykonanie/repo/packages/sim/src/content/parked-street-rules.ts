import { VEHICLE_SIZE, type VehicleModel, pointInPairRingEvenOdd } from "@seki/core";
import { KERB_PARK_KINDS } from "./lublin/car-parks";
import { type LocalChain, localChainsNear } from "./lublin/chain-pieces";
import { type Box, chunksNearPoint, perChunk } from "./lublin/chunk-reach";
import { MAP_REACH } from "./lublin/map-chunks";
import { JOIN } from "./lublin/road-chains";
import { TileMemo } from "./lublin/tile-memo";
import { type Pt, surfacesAt } from "./lublin/roads";
import type { LublinChunkData } from "./lublin/types";
import { pairSegmentDistance, segmentsGap } from "./parked-geometry";

/**
 * The rules of the road a parked car keeps (the Polish code, PoRD), each read from the chunks near
 * the car (ADR-0115 B3c4): the zebras, the bus stops, the kerbs of the streets of two lanes a way,
 * the car parks the map draws and the carriageways of the other streets. They read no list of the
 * whole city: a car laid in a map tile reads the content of the chunks within a rule's reach of it.
 * Pattern: Spatial Partition (Nystrom, "Game Programming Patterns") over the chunks' bounds, with
 * the reach a listed item lies past its chunk pinned by a test (as `BUILDING_OVERHANG`). The streets
 * are the pieces of their chains near the car with their linear references (`chain-pieces.ts`,
 * ADR-0115 B3c6c), never a whole street's chunks.
 */

const pointBox = (x: number, z: number): Box => ({ minX: x, maxX: x, minZ: z, maxZ: z });
const pairsOf = (flat: readonly number[]): Pt[] => Array.from({ length: flat.length / 2 }, (_, i): Pt => [flat[2 * i]!, flat[2 * i + 1]!]);

/**
 * Room a parked car leaves a zebra (m). The Polish code (art. 49 ust. 1 pkt 2 PoRD) bans parking
 * on a crossing and less than 10 m before it, so the free stretch runs ahead of the car's front
 * (its facing is the lane's way); behind it and to its sides the body only keeps a gap.
 */
const ZEBRA_AHEAD = 10;
const ZEBRA_GAP = 1;
/** A chunk's zebras with their boxes: each lies in its chunk's bounds (tested). */
const zebrasOf = perChunk((c: LublinChunkData) =>
  c.ground
    .filter((g) => g.surface === "crossing")
    .map((g) => {
      const pts = pairsOf(g.outline);
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      return { pts, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    }),
);
/** The chunks within a zebra's reach of a point, by its 16 m cell (the reach up to 16 m). */
const zebraChunks = chunksNearPoint(MAP_REACH, 0, 16);

/**
 * Does a car at (x, z), facing yaw, keep off every zebra and out of the 10 m before one? Its body
 * is taken as its axis grown by half its width and the gap (a capsule round the footprint, so no
 * corner slips onto a zebra), the axis drawn on ahead of the front by the banned stretch.
 */
export const clearOfZebras = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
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
  return zebraChunks(x, z, r).every((c) =>
    zebrasOf(c).every(
      ({ pts, minX, maxX, minZ, maxZ }) =>
        x < minX - r || x > maxX + r || z < minZ - r || z > maxZ + r || pts.every((p, i) => segmentsGap(back, front, pts[(i + 1) % pts.length]!, p) >= reach),
    ),
  );
};

/**
 * The farthest a carriageway reaches from its street's axis (m): 7.75 m on the map of 9.12, the
 * widest `half` of the import (tested). A car farther off a street's axis than this and its half
 * width is off that street's carriageway.
 */
export const CARRIAGEWAY_REACH = 10;
/** The widest a parked car is (m), half of it the most `offOtherRoads` adds to a carriageway's reach. */
const WIDEST = Math.max(...Object.values(VEHICLE_SIZE).map((s) => s.width));
/** Edge of the cells the car roads near a point are kept by (m). */
const ROAD_CELL = 16;
/** How far from a car the car roads `offOtherRoads` reads lie at most, along either axis (m): its 16 m cell, grown as `carRoadsNear` grows it. */
export const ROAD_REACH = ROAD_CELL + CARRIAGEWAY_REACH + WIDEST / 2;
const ROADS = new TileMemo<number, readonly LocalChain[]>();
/**
 * The car roads with a piece within `CARRIAGEWAY_REACH` and a car's half width of the 16 m cell of (x, z), in the city's
 * order, each with its pieces there: a road nearer a point of the cell than its carriageway's reach and the car's half
 * width has its nearest segment among them.
 */
const carRoadsNear = (x: number, z: number): readonly LocalChain[] => {
  const [cx, cz] = [Math.floor(x / ROAD_CELL), Math.floor(z / ROAD_CELL)];
  const k = (cx + 2048) * 4096 + (cz + 2048);
  let found = ROADS.get(k);
  if (!found) {
    const box = { minX: cx * ROAD_CELL, maxX: (cx + 1) * ROAD_CELL, minZ: cz * ROAD_CELL, maxZ: (cz + 1) * ROAD_CELL };
    found = localChainsNear(box, CARRIAGEWAY_REACH + WIDEST / 2).filter((c) => c.use === "cars");
    // Made of the chunks `localChainsNear` read (ADR-0115 B3c8b): its reach and the pieces' `JOIN`.
    ROADS.set(k, found, MAP_REACH.near(box, CARRIAGEWAY_REACH + WIDEST / 2 + JOIN));
  }
  return found;
};

/**
 * Is a car of half width `hw` at (x, z) off the carriageway of every car road but its own (the chain `own`, by id)? A
 * street's kerb line is set from how far paving reaches beside it, and beside a street that runs
 * alongside another one (a loop by an avenue) that paving is the other road's: the kerb then
 * falls on its lanes, which a short piece of road without a lane of its own does not guard. A road
 * whose axis no point of comes within `CARRIAGEWAY_REACH` and `hw` of the car is off it.
 */
export const offOtherRoads = (x: number, z: number, hw: number, own: string): boolean =>
  carRoadsNear(x, z).every((c) => {
    if (c.id === own) return true;
    const q = c.nearest(x, z);
    return q.d >= (q.side >= 0 ? c.half[0] : c.left) + hw;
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
/** How far a bus stop's post lies past the bounds of a chunk listing it, at most (m): 24.8 on the map of 9.12 (tested). */
export const STOP_OVERHANG = 30;
/** The farthest from a car's middle a post keeps it out of its stretch (m): the stretch, half the longest car, the street across. */
const STOP_REACH = STOP_CLEAR + Math.max(...Object.values(VEHICLE_SIZE).map((s) => s.length)) / 2 + STOP_ACROSS;
/**
 * How far round a post its street's pieces are read (m): the stretch's reach off the car, the street's off the post, and
 * as much again, so a car's nearest point of the street (no farther than the post's street from the post) lies on them.
 */
const STOP_SIDE_REACH = 2 * STOP_REACH + STOP_STREET;
/**
 * How far from a car the streets of the bus stops it keeps out of are read at most (m): a post `clearOfStops` asks its
 * street of lies within `STOP_REACH` of the car (a farther one it passes by), and its street's pieces within `STOP_SIDE_REACH` of it.
 */
export const STOP_STREET_REACH = STOP_REACH + STOP_SIDE_REACH;
/** A bus stop's post by its street: the nearest car road within `STOP_STREET`, the first in the city's order of those as near. */
interface ByStreet {
  readonly street: LocalChain;
  readonly side: number;
  readonly tx: number;
  readonly tz: number;
}
const byStreet = (x: number, z: number): ByStreet | null => {
  const by = localChainsNear(pointBox(x, z), STOP_SIDE_REACH)
    .filter((s) => s.use === "cars")
    .map((s) => ({ s, q: s.nearest(x, z) }))
    .sort((a, b) => a.q.d - b.q.d)[0];
  if (!by || by.q.d >= STOP_STREET) return null;
  const t = by.s.at(by.q.s)!;
  return { street: by.s, side: Math.sign(by.q.side), tx: t.tx, tz: t.tz };
};
/** A chunk's bus stops, each by its street, read the first time a car comes near it (its street's pieces round it). */
const stopsOf = perChunk((c: LublinChunkData) =>
  pairsOf(c.busStops ?? []).map(([x, z]) => {
    let by: ByStreet | null | undefined;
    return { x, z, by: () => (by === undefined ? (by = byStreet(x, z)) : by) };
  }),
);
/** The chunks whose posts may keep a car out of their stretch, by its 16 m cell. */
const stopChunks = chunksNearPoint(MAP_REACH, STOP_OVERHANG + STOP_REACH, 0);

/** Does a car at (x, z) keep out of every bus stop's banned stretch (`STOP_CLEAR`)? */
export const clearOfStops = (x: number, z: number, model: VehicleModel): boolean => {
  const reach = STOP_CLEAR + VEHICLE_SIZE[model].length / 2;
  return stopChunks(x, z, 0).every((c) =>
    stopsOf(c).every((p) => {
      if (Math.hypot(x - p.x, z - p.z) > reach + STOP_ACROSS) return true;
      const by = p.by();
      return (
        !by ||
        Math.abs((x - p.x) * by.tx + (z - p.z) * by.tz) >= reach ||
        Math.abs((x - p.x) * by.tz - (z - p.z) * by.tx) >= STOP_ACROSS ||
        Math.sign(by.street.nearest(x, z).side) !== by.side
      );
    }),
  );
};

/** How far off a point a car park holding it is listed at most (m): the import lists one in each chunk its box meets, outlines to the decimetre. */
const PARK_SLACK = 0.1;
/** The car parks the chunks round (x, z) list (`PARK_SLACK`), each once: a car park holding the point is among them. */
const parksAt = (x: number, z: number) => MAP_REACH.near(pointBox(x, z), PARK_SLACK).flatMap((c) => c.carParks ?? []);
/** Is (x, z) in a car park the map draws (any kind)? The one holding it is listed in a chunk round it (`parksAt`). */
export const inCarPark = (x: number, z: number): boolean => parksAt(x, z).some((p) => pointInPairRingEvenOdd(x, z, pairsOf(p.outline)));
/** Is (x, z) in a kerb car park? Its bays are `bayCars`', set out as the map draws them, not along the street's median kerb line. */
export const inKerbPark = (x: number, z: number): boolean => parksAt(x, z).some((p) => KERB_PARK_KINDS.has(p.kind) && pointInPairRingEvenOdd(x, z, pairsOf(p.outline)));

/**
 * A street of two lanes or more a way has no room at its kerb: a car parked there stands on the
 * outer lane (G-155). The game drives one lane a way, so nothing else keeps a car off it. A car
 * is by such a kerb when an axis of one runs within this of it (m) and within 20° of its facing.
 */
const MULTI_LANE_REACH = 12;
/** A chunk's segments of the streets of two lanes or more a way: they lie in its bounds (tested). */
const multiLaneOf = perChunk((c: LublinChunkData) =>
  (c.multiLaneWays ?? []).flatMap((w) =>
    Array.from({ length: w.line.length / 2 - 1 }, (_, i) => {
      const a: Pt = [w.line[2 * i]!, w.line[2 * i + 1]!];
      const b: Pt = [w.line[2 * i + 2]!, w.line[2 * i + 3]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { a, b, tx: (b[0] - a[0]) / (len || 1), tz: (b[1] - a[1]) / (len || 1) };
    }),
  ),
);
const multiLaneChunks = chunksNearPoint(MAP_REACH, MULTI_LANE_REACH, 0);

/** Is a car at (x, z), facing yaw, off every multi-lane street's kerb, or in a car park the map draws there? */
export const offMultiLaneKerbs = (x: number, z: number, yaw: number): boolean =>
  multiLaneChunks(x, z, 0).every((c) =>
    multiLaneOf(c).every((s) => Math.abs(s.tx * Math.sin(yaw) + s.tz * Math.cos(yaw)) < Math.cos((20 * Math.PI) / 180) || pairSegmentDistance(x, z, s.a, s.b) >= MULTI_LANE_REACH),
  ) || inCarPark(x, z);

/** The chunk a point lies in: the first in the table whose bounds hold it, "" off the map (by the chunks' bounds alone). */
export const chunkOf = (x: number, z: number): string => MAP_REACH.near(pointBox(x, z), 0)[0]?.id ?? "";
