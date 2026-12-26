import { BinIndex } from "../mapcity/map-index";
import { type Box2, type P2, boundsOf, pointInRing } from "../mapcity/polygon";
import { type DroneLane, SAMPLES_A_STEP, STEP, joinSteps, resample } from "./drone-lanes";
import type { PatrolAir } from "./patrol-air";
import { type Steps, drain, eachSteps } from "./plan-steps";
import { PATROL_ALTITUDE, PATROL_BOB, PATROL_CEILING, PATROL_POP, PATROL_REACH, PATROL_SIZE, type PatrolLane } from "./patrol-flight";

/**
 * The low patrols' lanes over the pedestrian streets (ADR-0058 stage 7b), from rules on the map's
 * data, no list of places: a lane follows the axis of a pedestrian street or a living street (OSM
 * `highway`) a few metres over its paving, where the air is clear. Pure: the renderer plans from the
 * chunks it holds, again as they come and go (ADR-0115 C1), the glitch scan from the whole scenery.
 *
 * The rules, per sample every `STEP` metres along a joined axis, and metre by metre to the next:
 * - over the street's surfaces `ROOM` metres either side of the axis;
 * - the patrol's height band (its box, bobbing included) `ROOM` metres round clear of the air
 *   (`PatrolAir`: buildings with their facades' room, furniture, poles, cables, curtains, billboards);
 *   over the rows of the full look's curtains it rises (`leapLifts`), so they cut no lane (ADR-0143 P3b-2);
 * - not within `SEPARATION` metres of a lane already planned, so two patrols never meet.
 * Runs of good samples between two samples whose whole column up to their ceiling is clear (where a
 * patrol comes into sight high over everyone, comes down, climbs and goes: clear of the buildings and
 * of the canyon drones' lanes), at least `MIN_LANE` long, make the lanes. Unlike the canyon
 * drones (ADR-0058 stage 7) they may come near the landmarks: the user's decision for the low
 * patrols only.
 */

/** What the lanes are planned from. */
export interface PatrolWorld {
  readonly axes: readonly (readonly P2[])[];
  readonly roads: readonly (readonly P2[])[];
  readonly air: PatrolAir;
  /** Terrain height at (x, z), null off the map. */
  readonly groundAt: (x: number, z: number) => number | null;
  /** The paving's drawn height at (x, z) (the terrain and the paving's lift). */
  readonly surfaceAt: (x: number, z: number) => number;
  /** Over the Old Town (the long pauses). */
  readonly quietAt: (x: number, z: number) => boolean;
  /** On a square's paving (OSM `place=square`, `area:highway`: the Rynek, Plac Litewski); none without. */
  readonly squareAt?: (x: number, z: number) => boolean;
}

/** The clearance round the patrol's box that the planner keeps (m), over the half diagonal. */
export const MARGIN = 0.35;
/** The radius kept clear round a patrol's middle (m). */
export const ROOM = PATROL_REACH + MARGIN;
export const SEPARATION = 12;
export const MIN_LANE = 40;
/** A patrol comes into sight and goes this much over the highest roof (masts included) within `POP_ROOM` of it (m). */
export const ROOF_ROOM = 2;
export const POP_ROOM = 25;
/** Its column's top keeps this far under the lowest canyon drone flying within `CANYON_ROOM` of it (m). */
export const CANYON_GAP = 2;
/** The canyon drones' loops reach `LEG` past their axis and half the widest drone more; with the patrol's reach and a margin (m). */
const CANYON_ROOM = 8;

/** How steeply a patrol rises to a row of curtains and comes down after it (m up a metre along): at its speed slower than it climbs a column. */
export const LEAP_SLOPE = 0.7;

/** How high over its level a patrol flies at each sample: `needs` and the slopes up to them and down after them. */
export const leapLifts = (needs: readonly number[]): number[] => {
  const out = [...needs];
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i]!, out[i - 1]! - LEAP_SLOPE * STEP);
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.max(out[i]!, out[i + 1]! - LEAP_SLOPE * STEP);
  return out;
};

const around = (p: P2, r: number): Box2 => ({ minX: p.x - r, maxX: p.x + r, minZ: p.z - r, maxZ: p.z + r });

/** Boxes put in their bins a step at a time. */
const BOXES_A_STEP = 512;

/** The queries of a plan: the street's surfaces by their 32 m bins, the band and the column; the bins made in steps. */
function* querySteps(world: PatrolWorld, canyon: readonly DroneLane[]) {
  const floors: { p: P2; level: number }[] = canyon.flatMap((l) => l.points.map((p, i) => ({ p, level: l.levels[i] as number })));
  const floorIndex = new BinIndex();
  yield* eachSteps(floors, BOXES_A_STEP, (f, i) => floorIndex.add(i, around(f.p, 0)));
  /** The lowest foot of a canyon drone flying near `p`: its lane's level (the advertisers fly on it, ADR-0058 stage 7). */
  const canyonFloor = (p: P2): number => Math.min(Infinity, ...[...floorIndex.within(around(p, CANYON_ROOM))].map((i) => (floors[i] as { level: number }).level));
  const roads = world.roads.map((ring) => ({ ring }));
  const index = new BinIndex();
  yield* eachSteps(roads, BOXES_A_STEP, (r, i) => index.add(i, boundsOf(r.ring)));
  const onRoad = (p: P2): boolean => [...index.at(p.x, p.z)].some((i) => pointInRing(p, (roads[i] as { ring: readonly P2[] }).ring));
  const band = (p: P2, top: number, lift = 0): boolean => {
    const ground = world.surfaceAt(p.x, p.z) + lift;
    return world.air.clear(p, ground + PATROL_ALTITUDE - PATROL_BOB - MARGIN, ground + top + PATROL_BOB + MARGIN, ROOM);
  };
  return {
    /** How much higher than its level a patrol has to fly from `p` a step on to `q` to pass over the rows of curtains there. */
    need: (p: P2, q: P2): number => {
      let need = 0;
      for (let t = 0; t <= STEP; t++) {
        const c = { x: p.x + ((q.x - p.x) * t) / STEP, z: p.z + ((q.z - p.z) * t) / STEP };
        const top = world.air.leapTop(c, ROOM);
        if (top > -Infinity) need = Math.max(need, top + PATROL_BOB + MARGIN - PATROL_ALTITUDE - world.surfaceAt(c.x, c.z));
      }
      return need;
    },
    /** The band from `p` a step on towards `q`, metre by metre: over the street either side, clear of the air; `up` and `next`, how far over its level it flies at both. */
    band: (p: P2, q: P2, nx: number, nz: number, up: number, next: number): boolean => {
      for (let t = 0; t < STEP; t++) {
        const c = { x: p.x + ((q.x - p.x) * t) / STEP, z: p.z + ((q.z - p.z) * t) / STEP };
        if (!onRoad({ x: c.x + nx * ROOM, z: c.z + nz * ROOM }) || !onRoad({ x: c.x - nx * ROOM, z: c.z - nz * ROOM }) || !onRoad(c)) return false;
        if (!band(c, PATROL_ALTITUDE + PATROL_SIZE.height, up + ((next - up) * t) / STEP)) return false;
      }
      return true;
    },
    /**
     * The column over `p` (the foot's y): its roofs, `ROOF_ROOM` over the roofs round it and
     * `PATROL_CEILING` over the paving at least, and its ceiling, `PATROL_POP` over the paving, where a
     * patrol comes into sight and goes at no size; null where the column up to the ceiling is not clear
     * or reaches a canyon drone.
     */
    column: (p: P2): { readonly roof: number; readonly ceiling: number } | null => {
      const ground = world.surfaceAt(p.x, p.z);
      const roof = Math.max(ground + PATROL_CEILING, world.air.highest(p, POP_ROOM) + ROOF_ROOM);
      const ceiling = Math.max(roof, ground + PATROL_POP);
      const top = ceiling + PATROL_SIZE.height + PATROL_BOB;
      if (top + CANYON_GAP > canyonFloor(p)) return null;
      return band(p, ceiling - ground + PATROL_SIZE.height) ? { roof, ceiling } : null;
    },
  };
}

interface Sample {
  readonly p: P2;
  readonly band: boolean;
  readonly lift: number;
  /** Its column, where a patrol may come down and climb, null where it may not. */
  readonly column: { readonly roof: number; readonly ceiling: number } | null;
}

/** The lanes of the city, in the order of the joined axes; `canyon`, the canyon drones' lanes (ADR-0058 stage 7) the columns keep under. */
export const planPatrolLanes = (world: PatrolWorld, canyon: readonly DroneLane[] = []): PatrolLane[] => drain(patrolLaneSteps(world, canyon));

/**
 * The lanes of the city in steps (ADR-0115 C1: planned again in a slice of the frames): the queries' bins, then the
 * joined axes, `SAMPLES_A_STEP` samples of one a step (C2: a long street's at once took 12-14 ms).
 */
export function* patrolLaneSteps(world: PatrolWorld, canyon: readonly DroneLane[] = []): Steps<PatrolLane[]> {
  const q = yield* querySteps(world, canyon);
  const taken = new BinIndex();
  let takenId = 0;
  const lanes: PatrolLane[] = [];
  for (const line of yield* joinSteps(world.axes)) {
    const pts = resample(line);
    if ((pts.length - 1) * STEP < MIN_LANE) continue;
    const lifts = yield* liftSteps(world, q, pts);
    const samples: Sample[] = [];
    yield* eachSteps(pts, SAMPLES_A_STEP, (p, i) => {
      const a = pts[Math.max(0, i - 1)] as P2;
      const b = pts[Math.min(pts.length - 1, i + 1)] as P2;
      const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / d;
      const nz = (b.x - a.x) / d;
      const free = world.groundAt(p.x, p.z) !== null && [...taken.within(around(p, SEPARATION))].length === 0;
      // The last sample has no step on: only itself.
      const band = free && q.band(p, i + 1 < pts.length ? b : p, nx, nz, lifts[i] ?? 0, lifts[i + 1] ?? lifts[i] ?? 0);
      samples.push({ p, band, lift: lifts[i] ?? 0, column: band ? q.column(p) : null });
    });
    for (const run of runsOf(samples)) {
      const lane = laneOf(run, world);
      lanes.push(lane);
      for (const p of lane.points) taken.add(takenId++, around(p, 0));
    }
    yield;
  }
  return lanes;
}

/** The lifts of an axis' samples over the rows of curtains across it; none where the air has nothing to fly over. */
function* liftSteps(world: PatrolWorld, q: { need(p: P2, q: P2): number }, pts: readonly P2[]): Steps<readonly number[]> {
  if (!world.air.leaps) return [];
  const needs = pts.map(() => 0);
  yield* eachSteps(pts.slice(1), SAMPLES_A_STEP, (b, i) => {
    const need = q.need(pts[i]!, b);
    needs[i] = Math.max(needs[i]!, need);
    needs[i + 1] = need;
  });
  return needs.some((n) => n > 0) ? leapLifts(needs) : [];
}

/** Runs of samples clear in the band, cut to their first and last with a clear column, at least `MIN_LANE` long. */
const runsOf = (samples: readonly Sample[]): Sample[][] => {
  const out: Sample[][] = [];
  let start = -1;
  for (let i = 0; i <= samples.length; i++) {
    const ok = i < samples.length && (samples[i] as Sample).band;
    if (ok && start < 0) start = i;
    if (ok || start < 0) continue;
    let a = start;
    let b = i - 1;
    while (a < b && (samples[a] as Sample).column === null) a++;
    while (b > a && (samples[b] as Sample).column === null) b--;
    if ((b - a) * STEP >= MIN_LANE) out.push(samples.slice(a, b + 1));
    start = -1;
  }
  return out;
};

/** A lane from a run: its points, the paving under them, and its seed from where it starts. */
const laneOf = (run: readonly Sample[], world: PatrolWorld): PatrolLane => {
  const first = (run[0] as Sample).p;
  const points = run.map((s) => s.p);
  return {
    points,
    grounds: points.map((p) => world.surfaceAt(p.x, p.z)),
    ...(run.some((s) => s.lift > 0) ? { lifts: run.map((s) => s.lift) } : {}),
    length: (run.length - 1) * STEP,
    seed: (Math.imul(Math.round(first.x * 10), 83492791) ^ Math.imul(Math.round(first.z * 10), 2654435761)) >>> 0,
    quiet: points.filter((p) => world.quietAt(p.x, p.z)).length * 2 > points.length,
    square: points.filter((p) => world.squareAt?.(p.x, p.z) ?? false).length / points.length,
    ceilings: [(run[0] as Sample).column?.ceiling ?? 0, (run[run.length - 1] as Sample).column?.ceiling ?? 0],
    roofs: [(run[0] as Sample).column?.roof ?? 0, (run[run.length - 1] as Sample).column?.roof ?? 0],
  };
};
