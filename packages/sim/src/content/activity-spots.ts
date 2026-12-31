import type { ActivityId, Vec3 } from "@seki/core";
import type { ActivitySpot, SpotKind } from "../world/activity-types";
import { beforeHatch } from "./alchemia/fumiko-p0";
import { HALL } from "./alchemia/plan";
import { againstWall } from "./lublin/places";
import { MAP_CHUNKS } from "./lublin/sites";
import { w3 } from "./tessen-w3/site";
import { seatGroups } from "./lublin/seats";
import { groundY } from "./lublin/terrain";
import { MAP_REACH } from "./lublin/map-chunks";
import { chunksNearPoint } from "./lublin/chunk-reach";
import { GAME_STREET, type StreetSource } from "./street-props";
import { type SpotSource, spotsIn } from "./crowd-spot";
import { RESIDENT_SPOT_OVERHANG, RESIDENT_SPOT_SHIFT } from "./crowd-reach.generated";
import { lazy, lazyArray, lazyHeight } from "./lazy";

/**
 * Activity spots (smart spots) of the districts (ADR-0040): a bench to sit on, a wall to lean
 * against, a vending machine, a food stall, a bar counter. Background passers-by walk between
 * them on a routine; each spot says where the feet stand and which way the character faces.
 * Kept apart from the district tables, so the districts' own content and ids stay as they were.
 * Every spot stands on the ground floor, clear of solids and of the named characters' places.
 */

/** What a character does at each kind of spot (a spot may narrow it with `only`). */
export const SPOT_ACTIVITIES: Readonly<Record<SpotKind, readonly [ActivityId, ...ActivityId[]]>> = {
  bench: ["sit"],
  wall: ["lean", "smoke", "phone"],
  vending: ["drink"],
  stall: ["eat"],
  bar: ["drink", "talk"],
  stage: ["watch"],
};

/**
 * How much a passer-by wants each kind of spot by the hour: bars at night, vending machines in
 * the morning, the stalls at lunch and in the evening. Weights, not probabilities.
 */
export const SPOT_WEIGHTS: readonly { readonly from: number; readonly weights: Readonly<Record<SpotKind, number>> }[] = [
  { from: 0, weights: { bar: 5, stall: 1, wall: 2, bench: 1, vending: 1, stage: 0 } },
  { from: 5, weights: { bar: 0, stall: 1, wall: 2, bench: 2, vending: 5, stage: 0 } },
  { from: 11, weights: { bar: 0, stall: 4, wall: 2, bench: 2, vending: 2, stage: 0 } },
  { from: 17, weights: { bar: 2, stall: 4, wall: 2, bench: 1, vending: 1, stage: 0 } },
  { from: 20, weights: { bar: 5, stall: 1, wall: 2, bench: 1, vending: 1, stage: 0 } },
];

/** Weights in force at `hour` (0..23). */
export const spotWeightsAt = (hour: number): Readonly<Record<SpotKind, number>> => {
  let out = SPOT_WEIGHTS[0]?.weights ?? { bar: 1, stall: 1, wall: 1, bench: 1, vending: 1, stage: 0 };
  for (const w of SPOT_WEIGHTS) if (w.from <= hour) out = w.weights;
  return out;
};

/** The chunk of Lublin a spot stands in (the first holding it, as streaming does). */
const chunkOf = (x: number, z: number): string =>
  MAP_CHUNKS.find((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ)?.id ?? "";

/** A spot's feet at (x, z), their height read on first use (`lazyHeight`, B3c6d1e step 5): which chunk holds it reads no terrain. */
const onGround = (x: number, z: number): Vec3 => lazyHeight(x, z, () => groundY(x, z));

const spotAt = (id: string, kind: SpotKind, at: Vec3, yaw: number, only?: readonly [ActivityId, ...ActivityId[]]): ActivitySpot => {
  const chunk = chunkOf(at.x, at.z);
  return only ? { id, chunk, kind, at, yaw, only } : { id, chunk, kind, at, yaw };
};

/** Benches of the map's furniture are this close to a hand-placed bench spot to take it over (m). */
const BENCH_SNAP = 12;

/** The middle seat, facing its front, of the map's nearest real bench within `BENCH_SNAP` of (x, z), if any. */
export const benchSeatNear = (street: StreetSource, x: number, z: number): { x: number; z: number; yaw: number } | null => {
  let best: { x: number; z: number; yaw: number } | null = null;
  let bestD = BENCH_SNAP;
  const box = { minX: x - BENCH_SNAP, maxX: x + BENCH_SNAP, minZ: z - BENCH_SNAP, maxZ: z + BENCH_SNAP };
  for (const id of street.chunksNear({ minX: x, maxX: x, minZ: z, maxZ: z }, BENCH_SNAP)) {
    // The pieces within the snap along either axis alone (ADR-0115 B3c6d1e step 3): a bench nearer stands in that box.
    for (const i of street.piecesIn(id, box)) {
      if (i.prop !== "bench") continue;
      const d = Math.hypot(i.x - x, i.z - z);
      if (d >= bestD) continue;
      const seats = seatGroups(i)[0] ?? [];
      const seat = seats[Math.floor(seats.length / 2)];
      if (!seat) continue;
      bestD = d;
      best = seat;
    }
  }
  return best;
};

/** A source of spots by the point (x, z) its place was asked for, made on first use (`SpotSource`, ADR-0115 B3c6d1c). */
type Placed = SpotSource<ActivitySpot>;
const placed = (x: number, z: number, make: () => readonly ActivitySpot[]): Placed => ({ anchor: { x, z }, make: lazy(make) });

/**
 * A bench spot on the map's nearest real bench (ADR-0050): its middle seat, facing its front. With no bench
 * near there is no spot, rather than a passer-by sitting down in the grass (G-1162: the map's benches of Plac
 * Litewski are not where the first hand-placed points were).
 */
const benchSpot = (id: string, x: number, z: number): Placed =>
  placed(x, z, () => {
    const best = benchSeatNear(GAME_STREET, x, z);
    return best ? [{ ...spotAt(id, "bench", onGround(best.x, best.z), best.yaw), seat: "scene" }] : [];
  });

/** A spot against the facade nearest to (x, z), facing away from it. */
const wallSpot = (id: string, kind: SpotKind, x: number, z: number, only?: readonly [ActivityId, ...ActivityId[]], off = 0.55): Placed =>
  placed(x, z, () => {
    const w = againstWall(x, z, off);
    return [spotAt(id, kind, w.at, w.yaw, only)];
  });

/** A spot of W-3 on its floor (ADR-0082). */
const docksSpot = (id: string, kind: SpotKind, x: number, z: number, yaw: number, only?: readonly [ActivityId, ...ActivityId[]]): Placed =>
  placed(x, z, () => [spotAt(id, kind, w3(x, 0, z), yaw, only)]);

/** On the open quay there is nothing to lean on. */
const STANDING: readonly [ActivityId, ...ActivityId[]] = ["smoke", "phone"];

const WEST = -Math.PI / 2;
const EAST = Math.PI / 2;
const NORTH = 0;
const SOUTH = Math.PI;

/**
 * Krakowskie Przedmieście: the shop fronts of the deptak round the clinic and Neon Koi, kept
 * off Kaito's counter, the doors and Ume; the benches of Plac Litewski.
 */
const krakowskie = (): readonly Placed[] => [
  wallSpot("s7-koi-wall", "wall", 309, -93),
  // Neon Koi's doorway shell stands a little proud of the facade.
  wallSpot("s7-tower-wall", "wall", 323, -93, undefined, 0.85),
  wallSpot("s7-hotel-wall", "wall", 335.79, -72.26),
  wallSpot("s7-ramen", "stall", 314, -73.5),
  wallSpot("s7-ramen-bar", "bar", 316.6, -73.5),
  wallSpot("s7-pachinko-vending", "vending", 304, -72.4),
  wallSpot("s7-kusuri-vending", "vending", 300.5, -93),
  // On the square's benches: the first two by the hand-placed points of old, (62, -31) and (80, -33), lay
  // 17 m off any bench of the map, in the grass (G-1162); now the west and the middle row's.
  benchSpot("pl-bench-1", 64, -48.5),
  benchSpot("pl-bench-2", 92.5, -50.6),
  benchSpot("pl-bench-3", 100, -37),
  benchSpot("pl-bench-4", 118, -41),
  // The square before Centrum Kultury (ADR-0111): its benches when no show is on.
  benchSpot("ck-bench-1", -153.5, -179.9),
  benchSpot("ck-bench-2", -150, -170),
  benchSpot("ck-bench-3", -138.2, -172.8),
  benchSpot("ck-bench-4", -127.9, -186.2),
];

/** Stare Miasto: the Rynek round the Trybunał, the corner of Grodzka. */
const kanal = (): readonly Placed[] => [
  wallSpot("kanal-sake-bar", "bar", 541, -68),
  wallSpot("kanal-karaoke-bar", "bar", 557.74, -33.19),
  wallSpot("kanal-south-wall", "wall", 603.58, -96.69),
  // A metre along the wall off the corner Olejna's delivery van turns by (G-2283).
  wallSpot("kanal-north-wall", "wall", 530.38, -50.86),
  wallSpot("kanal-vending", "vending", 594, -17),
  benchSpot("kanal-bench", 585, -88),
];

/** A spot on T1, on the ground at (x, z). */
const onT1 = (id: string, kind: SpotKind, x: number, z: number, yaw: number, only?: readonly [ActivityId, ...ActivityId[]]): Placed =>
  placed(x, z, () => [spotAt(id, kind, onGround(x, z), yaw, only)]);

/** On Fumiko's stools before the hatch of her second place on P0 (ADR-0093 O3): `across` from its middle. */
const stool = (id: string, across: number): Placed => {
  const p = beforeHatch(1.2, across);
  return onT1(id, "bar", p.x, p.z, SOUTH);
};

/**
 * The market in Alchemia (ADR-0074): Fumiko's stools on T1 before the hatch of her second place, and
 * the hall's front of glass to lean on either side of its way in. The units inside have their
 * still crowd (`alchemia/crowd.ts`): passers-by keep to T1.
 */
const targ = (): readonly Placed[] => [
  stool("targ-yatai-bar", -1.6),
  stool("targ-yatai-bar-2", 0),
  onT1("targ-front-wall", "wall", 410, HALL.maxZ + 0.55, NORTH),
  onT1("targ-front-wall-2", "wall", 422.5, HALL.maxZ + 0.55, NORTH, ["smoke", "phone"]),
  // Clear of P0's east door (x 425.6-427.1, ADR-0093 O3): at 427.5 it stood by its jamb.
  onT1("targ-front-wall-3", "wall", 428.5, HALL.maxZ + 0.55, NORTH, ["lean", "phone"]),
];

/** W-3: the vending machine by the tower's office door, the hall's west wall by the quay, the basin's railing, row N's east wall. */
const doki = (): readonly Placed[] => [
  docksSpot("doki-vending", "vending", 2497.4, 440, WEST),
  docksSpot("doki-quay-wall", "wall", 2499.45, 427, WEST, STANDING),
  docksSpot("doki-fence-wall", "wall", 2560, 451.3, SOUTH, STANDING),
  docksSpot("doki-row-wall", "wall", 2572.55, 436, EAST, STANDING),
];

/** Every district's spots by the points they were asked for, in the table's order; making them reads nothing of the map. */
export const ACTIVITY_SPOT_SOURCES = lazy((): readonly Placed[] => [...krakowskie(), ...kanal(), ...targ(), ...doki()]);

/**
 * Every district's spots, made on first use (ADR-0115 B3b3b2b): they stand on the terrain, by the walls and on the
 * map's benches, so the modules importing them (the crowd's seats, the passers-by) load over the tiles not yet in memory.
 */
export const ACTIVITY_SPOTS: readonly ActivitySpot[] = lazyArray(() => ACTIVITY_SPOT_SOURCES().flatMap((s) => s.make()));

const BOUNDS = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
const BY_CHUNK = new Map<string, readonly ActivitySpot[]>();

/**
 * The spots of a chunk, as `ACTIVITY_SPOTS` filtered to it (ADR-0115 B3c6d1c): made from the sources anchored within
 * `RESIDENT_SPOT_SHIFT` of its bounds alone, so they read the map round the chunk and no other. Kept once made whole,
 * when a tile leaves too (ADR-0115 B3c8b): the sources' spots alone, the game's places, which keep their numbers as the
 * lazy points do (`lazy.ts`), so a chunk's made again are the same objects.
 */
export const activitySpotsOf = (chunk: string): readonly ActivitySpot[] => {
  let out = BY_CHUNK.get(chunk);
  if (!out) {
    out = spotsIn(ACTIVITY_SPOT_SOURCES(), chunk, BOUNDS.get(chunk), RESIDENT_SPOT_SHIFT);
    BY_CHUNK.set(chunk, out);
  }
  return out;
};

/** The chunks whose spots may lie within `r` of a point: a spot lies within `RESIDENT_SPOT_OVERHANG` of its chunk's bounds (baked). */
export const residentChunksNear = chunksNearPoint(MAP_REACH, RESIDENT_SPOT_OVERHANG, 2);

/** The spots that may lie within `r` of (x, z) along either axis: those of the chunks round it, more than these, never fewer. */
export const activitySpotsNear = (x: number, z: number, r: number): readonly ActivitySpot[] => residentChunksNear(x, z, r).flatMap((c) => activitySpotsOf(c.id));

/** Most background passers-by a chunk ever holds (ADR-0040's budget). */
export const MAX_PASSERSBY_PER_CHUNK = 3;

/**
 * The chunks whose passers-by take their ids from their own range (`PASSERBY_ID_BASE`), not the
 * allocator: every chunk given passers-by from now on (G-1063). The first ones keep theirs.
 */
export const PASSERSBY_IN_RANGE: ReadonlySet<string> = new Set(["krakowskie-0-0"]);

/** Background passers-by per chunk, in the chunk table's order. Capped by MAX_PASSERSBY_PER_CHUNK. */
export const PASSERSBY: Readonly<Record<string, number>> = {
  // The square before Centrum Kultury: its artists and their audience by the programme (ADR-0111).
  "krakowskie-0-0": 3,
  "krakowskie-1-0": 2,
  "krakowskie-2-0": 3,
  "stare-miasto-0-0": 3,
  "stare-miasto-0-1": 1,
  "krakowskie-2-1": 3,
  "nabrzeze-1-1": 1,
};
