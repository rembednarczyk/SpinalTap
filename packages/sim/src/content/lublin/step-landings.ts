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
export const STEEPEST = 0.6;
/** The sharpest bend whose overlap is told (radians): past it two flights lie side by side and not end to end. */
const SHARPEST = 2.2;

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
    if (runs.length < 2 || lengthOf(r) > levels[i]![0] + levels[i]![1]) return;
    const steep = (y: number) => Math.max(i > 0 ? climb(i - 1, at[i - 1]!, y) : 0, i + 1 < runs.length ? climb(i + 1, y, at[i + 2]!) : 0);
    const [from, to] = [at[i]!, at[i + 1]!];
    const y = i === 0 ? from : i === runs.length - 1 || steep(to) < steep(from) ? to : from;
    [at[i], at[i + 1]] = [y, y];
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
