import type { StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { Pt } from "./geometry.ts";
import type { Site } from "./props-site.ts";

/**
 * Pieces whose body keeps off a flight of steps by its reach (m): a shrub's dense middle, a solid
 * since #1227, up to 0.72 m round (G-1055: rows of them along a flight in Stare Miasto narrowed it
 * to about 2 m). Pattern: the clearance of a piece's footprint (as `props-entrances.ts`), here from
 * a surface instead of a door.
 */
export const OFF_STEPS: Readonly<Partial<Record<StreetPropKind, number>>> = { shrubs: 0.72 };

/** Is a flight of steps within `r` of `q`: its point or eight round it? */
export const stepsWithin = (site: Site, q: Pt, r: number): boolean =>
  site.onSteps(q) || Array.from({ length: 8 }, (_, k) => ({ x: q.x + r * Math.cos((k * Math.PI) / 4), z: q.z + r * Math.sin((k * Math.PI) / 4) })).some((p) => site.onSteps(p));

/**
 * Where a piece that keeps off the steps may stand when it steps aside: on the paving or the green
 * beside the flight (a shrub of a bed along it), clear of the steps by its reach; not on a road, in
 * water, on rails or in a building.
 */
export const offStepsFits = (site: Site, q: Pt, reach: number): boolean => {
  const s = site.surfaceAt(q);
  return (s === "walk" || s === "green") && !stepsWithin(site, q, reach);
};

/** A straight run of a steps way: its start, its length and which way it goes (a unit vector). */
interface StepRun {
  readonly ax: number;
  readonly az: number;
  readonly len: number;
  readonly ux: number;
  readonly uz: number;
}

/** The runs of a site's chunks' steps ways, each once, read on the first ask. */
const RUNS = new WeakMap<object, readonly StepRun[]>();
const runsOf = (site: Pick<Site, "chunks">): readonly StepRun[] => {
  const kept = RUNS.get(site);
  if (kept) return kept;
  const runs = [...new Map(site.chunks.flatMap((c) => c.stepRuns ?? []).map((s) => [s.id, s.run])).values()].map(([ax, az, bx, bz]) => {
    const len = Math.hypot(bx! - ax!, bz! - az!);
    return { ax: ax!, az: az!, len, ux: (bx! - ax!) / len, uz: (bz! - az!) / len };
  });
  RUNS.set(site, runs);
  return runs;
};

/** More than half the width of the map's widest flight (m), the castle's stairs' of 10.4 m. */
const STEPS_HALF = 8;

/** The straight runs of steps within `r` of p along them, off their ends too. */
export const stepRunsNear = (site: Pick<Site, "chunks">, p: Pt, r: number): readonly StepRun[] =>
  runsOf(site).filter((s) => {
    const t = (p.x - s.ax) * s.ux + (p.z - s.az) * s.uz;
    return t > -r && t < s.len + r && Math.abs((p.z - s.az) * s.ux - (p.x - s.ax) * s.uz) < STEPS_HALF;
  });

/** How far past a flight's ends its lane goes on (m): over a landing between two flights, for whoever walks straight on. */
export const LANE_PAST = 2.5;
/** Half a lamp's foot (m): its side keeps off the lane too. */
const LAMP_FOOT = 0.3;
/** A lane is read back to its flight every this (m): less than a flight is long. */
const LANE_STEP = 0.25;

/**
 * Is `q` in the lane of a flight of steps: on it, or by its run straight on past an end of it, as
 * wide as the flight (G-2279: a lamp on a landing of the castle's stairs, 1.2 m in from their edge,
 * stopped whoever walked straight up)?
 */
export const inStepsLane = (site: Site, q: Pt): boolean => {
  if (stepsWithin(site, q, LAMP_FOOT)) return true;
  return stepRunsNear(site, q, LANE_PAST).some(({ ux, uz }) => {
    for (let s = LANE_STEP; s <= LANE_PAST + 1e-9; s += LANE_STEP)
      for (const d of [s, -s]) for (const v of [-LAMP_FOOT, 0, LAMP_FOOT]) if (site.onSteps({ x: q.x + ux * d - uz * v, z: q.z + uz * d + ux * v })) return true;
    return false;
  });
};

/** The free-standing lamps, which never stand in the lane of a flight of steps (G-203, G-2279): one with no room beside it goes. */
const LAMP_ON_STEPS: ReadonlySet<StreetPropKind> = new Set(["lamp-road", "lamp-modern-pole", "lamp-pastoral", "lamp-candelabra", "lamp-park"]);

/**
 * The steps' rule for a piece of `prop` placed from a point on `surface`: the ground it may stand on,
 * whether a spot is bad for it (it goes rather than stand there) and whether its own point is (it looks
 * round for another, as one clashing would). A lamp keeps to its own surface, or steps out of a flight's lane onto
 * the paving or the green beside it, and never stands in one;
 * a piece that keeps off the steps may step aside onto the paving or the green beside them, never within
 * its reach of a flight; any other keeps to its own surface.
 */
export const stepsRule = (site: Site, prop: StreetPropKind, surface: ReturnType<Site["surfaceAt"]>, from: Pt) => {
  const reach = OFF_STEPS[prop];
  const own = (q: Pt) => site.surfaceAt(q) === surface;
  if (reach !== undefined) {
    // Only one on the flight may leave its surface (verifier of #1252): a shrub on a lawn bumping another stays on the lawn.
    const leaves = stepsWithin(site, from, reach);
    return { ground: (q: Pt) => (leaves ? offStepsFits(site, q, reach) : own(q) && !stepsWithin(site, q, reach)), bad: (q: Pt) => stepsWithin(site, q, reach), move: (_: Pt) => leaves };
  }
  if (LAMP_ON_STEPS.has(prop)) {
    const leaves = inStepsLane(site, from);
    const beside = (q: Pt) => (site.surfaceAt(q) === "walk" || site.surfaceAt(q) === "green") && !inStepsLane(site, q);
    return { ground: (q: Pt) => (leaves ? beside(q) : own(q)), bad: (q: Pt) => inStepsLane(site, q), move: (_: Pt) => leaves };
  }
  return { ground: own, bad: (_: Pt) => false, move: (_: Pt) => false };
};
