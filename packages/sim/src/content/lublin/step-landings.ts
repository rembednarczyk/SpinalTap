import type { GroundPoint } from "@seki/core";

/**
 * The landings of a steps way at its bends (G-2278). Two flights that meet at an angle lie over each
 * other by it, and each level across they had two heights there: the ground of one over the other's
 * treads, or a ledge between them. Where they overlap both are level at the bend's own height, and
 * climb over the rest of their length. Pattern: the landing a turning stair has by the building norms, as deep as its flight is wide.
 */
export interface StepRun {
  readonly a: GroundPoint;
  readonly b: GroundPoint;
  /** Half the width of its steps (m). */
  readonly half: number;
}

/** How a run's ground is told from the map's on its axis: how far from `a` and from `b` it is level (m), and its height at each. */
export interface RunGround {
  readonly level: readonly [number, number];
  readonly ends: readonly [number, number];
}

/** The steepest a run is made by its landings (rise over run): under what a walker climbs (`MAX_WALK_SLOPE`), as the ground's triangles are steeper than its axis here and there. */
export const STEEPEST = 0.55;
/** The sharpest bend whose overlap is told (radians): past it two flights lie side by side and not end to end. */
const SHARPEST = 2.2;
/** The least bend with an outer corner to fill (radians): at less the notch is under a hand wide. */
const STRAIGHT = 0.2;
/** The most a bend is moved off the map's height for a run short of room (m): by more its treads, laid by the norm, stood over 0.45 m over the ground (`steps-over-ground`). */
const MOVED = 0.05;

const lengthOf = (r: StepRun): number => Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z);

/** How far from their bend two runs lie over each other (m), 0 for two that go on straight. */
const overlap = (p: StepRun, q: StepRun): number => {
  const cos = ((p.b.x - p.a.x) * (q.b.x - q.a.x) + (p.b.z - p.a.z) * (q.b.z - q.a.z)) / (lengthOf(p) * lengthOf(q));
  return Math.max(p.half, q.half) * Math.tan(Math.min(SHARPEST, Math.acos(Math.max(-1, Math.min(1, cos)))) / 2);
};

/** The ground of a way's runs, end to end in order, from the map's `corners`: its height at the start of the first and at the end of each. */
export const bendGround = (runs: readonly StepRun[], corners: readonly number[]): RunGround[] => {
  const at = [...corners];
  const bends = runs.slice(1).map((q, i) => overlap(runs[i]!, q));
  const levels = runs.map((_, i) => [bends[i - 1] ?? 0, bends[i] ?? 0] as const);
  const climb = (i: number, from: number, to: number) => Math.abs(to - from) / Math.max(1e-6, lengthOf(runs[i]!) - levels[i]![0] - levels[i]![1]);
  runs.forEach((r, i) => {
    // A run as short as its bends' landings is one landing: the way's first or last at its free end's ground,
    // one between two bends at the end the runs by it climb to more gently.
    if (lengthOf(r) > levels[i]![0] + levels[i]![1]) return;
    const steep = (y: number) => Math.max(climb(i - 1, at[i - 1]!, y), climb(i + 1, y, at[i + 2]!));
    const [from, to] = [at[i]!, at[i + 1]!];
    const y = i === 0 ? from : i === runs.length - 1 || steep(to) < steep(from) ? to : from;
    [at[i], at[i + 1]] = [y, y];
  });
  // What a run's landings leave it to climb in over what it takes at `STEEPEST` (m): below 0 they are cut short.
  const spare = (i: number) => lengthOf(runs[i]!) - levels[i]![0] - levels[i]![1] - Math.abs(at[i + 1]! - at[i]!) / STEEPEST;
  // Such a run's sharper bend is moved towards its other end's height by what the run past the bend has to spare. Cut short there,
  // the landing left it climbing on top of the other's fall by the corner between them: a walker going up stopped at that bank.
  // A run that is one landing has its ends level, and nothing to spare.
  runs.forEach((_, i) => {
    const [first, last] = levels[i]!;
    const [k, next, far] = first > last ? [i, i - 1, i + 1] : [i + 1, i + 1, i];
    if (!runs[next]) return;
    const by = Math.min(MOVED, Math.min(-spare(i), spare(next)) * STEEPEST);
    if (by > 0) at[k]! += by * Math.sign(at[far]! - at[k]!);
  });
  return runs.map((r, i) => {
    const [p, q] = levels[i]!;
    const ends = [at[i]!, at[i + 1]!] as const;
    // No longer than leaves the rest of the run a grade to climb.
    const room = Math.max(0, lengthOf(r) - Math.abs(ends[1] - ends[0]) / STEEPEST);
    const share = Math.min(1, room / Math.max(1e-6, p + q));
    return { level: [p * share, q * share], ends };
  });
};

/** The height `t` m along a run `len` long, `on` the map's there: level by its bends and past them, the climb between them. */
export const runHeight = ({ level: [p, q], ends }: RunGround, len: number, on: (t: number) => number | null, t: number): number | null => {
  const rest = len - p - q;
  // A landing as long as the run: level past its free end too, for the ground there is told every half a metre.
  if ((p > 0 && t <= p) || rest < 1e-6) return ends[0];
  if (q > 0 && t >= len - q) return ends[1];
  if (t < 0 || t > len) return on(t);
  const share = (t - p) / rest;
  const moved = on(0) !== ends[0] || on(len) !== ends[1];
  return moved ? ends[0] + (ends[1] - ends[0]) * share : on(share * len);
};

/** How far a landing's outer corner may stick out of its bend, over half the steps' width: at a right angle 1.41, past it the bank's. */
const CORNER = 1.6;

/**
 * The outer corner of the landing where the run `q` goes off the end of `p` at a bend: from the bend to the ends of the two
 * runs' outer sides and the point their sides meet at. The steps are cut square there, and in the notch between them the ground
 * fell to the map's, 1 m deep: whoever took the bend wide stood in it. Null where the runs go on nearly straight.
 */
export const outerCorner = (p: StepRun, q: StepRun): GroundPoint[] | null => {
  const turn = 2 * Math.atan(overlap(p, q) / Math.max(p.half, q.half, 1e-6));
  if (turn < STRAIGHT) return null;
  const [lp, lq] = [lengthOf(p), lengthOf(q)];
  const [px, pz, qx, qz] = [(p.b.x - p.a.x) / lp, (p.b.z - p.a.z) / lp, (q.b.x - q.a.x) / lq, (q.b.z - q.a.z) / lq];
  const side = px * qz - pz * qx > 0 ? -1 : 1;
  const half = Math.min(p.half, q.half);
  const at = (x: number, z: number, d: number): GroundPoint => ({ x: Math.round((p.b.x + x * d) * 1000) / 1000, z: Math.round((p.b.z + z * d) * 1000) / 1000 });
  const [nx, nz] = [-(pz + qz) * side, (px + qx) * side];
  const n = Math.hypot(nx, nz) || 1;
  return [p.b, at(-pz * side, px * side, half), at(nx / n, nz / n, half * Math.min(CORNER, 1 / Math.cos(turn / 2))), at(-qz * side, qx * side, half)];
};
