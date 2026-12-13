/*
 * A wheel's spin over a substep on the ground (G-1268): backward Euler of `I·dω/dt = drive − r·F(ω) − brake`,
 * the tyre's force `F` at the slip the new spin gives. Solved to its root, the force the body takes is the
 * one the wheel's spin answered: they trade one impulse. Before, the spin was one step on the tyre's slope
 * at the old slip (held at a tenth of its slope at 0 past the peak) and the force read at the new slip:
 * a free wheel loaded three times its share as a car's back came down nose first gave the body 45-59 N·s
 * a substep its spin never took, and the car rolled back 4-19 m. The force on that slope instead let a
 * wheel spun up in the air spin down ten times too slowly on landing (0.2 m/s half a second on, not 3).
 */

/**
 * The wheel's own: its inertia, radius, the substep, the drive's torque at a spin (N·m, traction control's
 * share of it read at the spin it leaves: read at the old one, a wheel that sheds its spin in a substep
 * swung from no drive to all of it and back) between `drives`, and the brake's (at most, N·m).
 */
export interface Spin {
  readonly inertia: number;
  readonly radius: number;
  readonly dt: number;
  readonly drive: (w: number) => number;
  readonly drives: readonly [number, number];
  readonly brake: number;
}

/** Where the residual of the angular impulse counts as none (kg·m²/s): some 1e-6 N of the force. */
const TOL = 1e-9;
/** A bracket this narrow (rad/s, relative) ends the search. */
const NARROW = 1e-13;
/** Newton's steps, each its bracket's half where Newton leaves it (Numerical Recipes' `rtsafe`). */
const STEPS = 60;

/**
 * The root of `res` between `lo` (res ≤ 0) and `hi` (res ≥ 0), from `guess`: Newton's step on the
 * slope by difference, the bracket's middle where the step leaves the bracket. `res` grows across the
 * bracket, but past the tyre's peak it need not grow everywhere in it: any root of it will do (each
 * trades one impulse).
 */
const root = (res: (w: number) => number, lo: number, hi: number, guess: number): number => {
  let [a, b] = [lo, hi];
  let x = Math.min(b, Math.max(a, guess));
  for (let k = 0; k < STEPS; k++) {
    const f = res(x);
    if (Math.abs(f) <= TOL) return x;
    if (f < 0) a = x;
    else b = x;
    if (b - a <= NARROW * Math.max(1, Math.abs(x))) return f < 0 ? b : a;
    const h = 1e-7 * Math.max(1, Math.abs(x));
    const d = (res(x + h) - res(x - h)) / (2 * h);
    const next = d > 0 ? x - f / d : Number.NaN;
    x = next > a && next < b ? next : 0.5 * (a + b);
  }
  return x;
};

/**
 * The spin at the substep's end from `omega`, the tyre's longitudinal force `force(ω)` (N, along the
 * wheel's way, at most `most` either way) and `guess` to start from. The brake is a friction torque:
 * it holds the wheel still if that takes no more than it gives, else it acts against the spin it leaves.
 */
export const spinAfter = (s: Spin, omega: number, force: (w: number) => number, most: number, guess: number): number => {
  const { inertia: I, radius: r, dt, drive, drives, brake } = s;
  // The residual of the angular impulse with the brake's torque `held` against the spin.
  const res = (held: number) => (w: number) => I * (w - omega) - dt * (drive(w) - r * force(w) - held);
  const reach = (held: number): [number, number] => [omega + (dt * (drives[0] - held - r * most)) / I, omega + (dt * (drives[1] - held + r * most)) / I];
  if (brake <= 0) return root(res(0), ...reach(0), guess);
  // The torque the brake must give to hold the wheel still.
  const hold = drive(0) - r * force(0) + (I * omega) / dt;
  if (Math.abs(hold) <= brake) return 0;
  const held = Math.sign(hold) * brake;
  const [lo, hi] = reach(held);
  return hold > 0 ? root(res(held), Math.max(0, lo), hi, guess) : root(res(held), lo, Math.min(0, hi), guess);
};
