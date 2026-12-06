import { type Build, J, standing } from "./skeleton";
import type { Particles } from "./verlet";

/*
 * The torso held rigid by shape matching (Müller, Heidelberger, Teschner and Gross 2005, “Meshless
 * Deformations Based on Shape Matching”): its particles go where the standing template has them,
 * turned by the rotation that fits them best (the rotational part of their deformation, found by
 * Müller, Bender, Chentanez and Macklin 2016, “A Robust Method to Extract the Rotational Part of
 * Deformations”, warm-started from the last one) about their centre of mass. The rods alone let
 * the shoulders fold over to the box's mirror image, the neck being so near the plane of the hips
 * and the shoulders: a fifth of a turn hunched. A best fit, not a frame read off a few particles,
 * so a push on one of them (the ground under a bump) turns the whole only by its share.
 */

type V3 = [number, number, number];
/** A unit quaternion (x, y, z, w). */
type Q = [number, number, number, number];

/** The torso's particles. */
const TORSO = [J.hipL, J.hipR, J.shL, J.shR, J.neck] as const;
/** Passes of the rotation's search each hold. */
const FIT = 4;

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 | null => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l];
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const mul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
/** `v` turned by `q`. */
const turn = (q: Q, v: V3): V3 => {
  const u: V3 = [q[0], q[1], q[2]];
  const t = cross(u, v).map((c) => 2 * c) as V3;
  const ut = cross(u, t);
  return [v[0] + q[3] * t[0] + ut[0], v[1] + q[3] * t[1] + ut[1], v[2] + q[3] * t[2] + ut[2]];
};

export interface Axes {
  readonly right: V3;
  readonly up: V3;
  readonly ahead: V3;
}

/**
 * The torso's frame read off its box: up from the hips' middle to the neck, right across the hips
 * and the shoulders (square to up), ahead their cross. Null when they have folded flat.
 */
export const torsoAxes = (hipL: V3, hipR: V3, shL: V3, shR: V3, neck: V3): Axes | null => {
  const mid: V3 = [(hipL[0] + hipR[0]) / 2, (hipL[1] + hipR[1]) / 2, (hipL[2] + hipR[2]) / 2];
  const up = unit(sub(neck, mid));
  if (!up) return null;
  const across: V3 = [hipR[0] - hipL[0] + shR[0] - shL[0], hipR[1] - hipL[1] + shR[1] - shL[1], hipR[2] - hipL[2] + shR[2] - shL[2]];
  const k = dot(across, up);
  const right = unit([across[0] - up[0] * k, across[1] - up[1] * k, across[2] - up[2] * k]);
  if (!right) return null;
  return { right, up, ahead: cross(right, up) };
};

/** The standing template's torso about its centre of mass. */
const rests = new WeakMap<Build, V3[]>();
const restOf = (b: Build, p: Particles): V3[] => {
  let rest = rests.get(b);
  if (!rest) {
    const t = standing(b);
    const c = centre(p, (i) => t[i] as V3);
    rest = TORSO.map((i) => sub(t[i] as V3, c));
    rests.set(b, rest);
  }
  return rest;
};

/** The centre of mass of the torso's particles at `at`. */
const centre = (p: Particles, at: (i: number) => V3): V3 => {
  let mass = 0;
  const c: V3 = [0, 0, 0];
  for (const i of TORSO) {
    const m = 1 / p.inv[i]!;
    const x = at(i);
    mass += m;
    for (let k = 0; k < 3; k++) c[k] = c[k]! + m * x[k]!;
  }
  return [c[0] / mass, c[1] / mass, c[2] / mass];
};

/** The last fit of each body: the next search starts there. */
const fits = new WeakMap<Particles, Q>();

/** The rotation whose matrix has the columns `x`, `y`, `z` (Shepperd's method). */
const fromColumns = (x: V3, y: V3, z: V3): Q => {
  const tr = x[0] + y[1] + z[2];
  let q: Q;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  } else if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  } else if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  } else {
    const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
    q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  }
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};

/** A first guess of the fit, from the box's frame now against the template's (the search then needs few passes). */
const guess = (p: Particles, b: Build): Q => {
  const t = standing(b) as readonly V3[];
  const rest = torsoAxes(t[J.hipL]!, t[J.hipR]!, t[J.shL]!, t[J.shR]!, t[J.neck]!);
  const at = (i: number): V3 => [p.pos[i * 3]!, p.pos[i * 3 + 1]!, p.pos[i * 3 + 2]!];
  const now = torsoAxes(at(J.hipL), at(J.hipR), at(J.shL), at(J.shR), at(J.neck));
  if (!rest || !now) return [0, 0, 0, 1];
  // R = Now · Restᵀ: its columns are Now applied to the template's unit axes.
  const col = (k: 0 | 1 | 2): V3 => [0, 1, 2].map((r) => now.right[r]! * rest.right[k]! + now.up[r]! * rest.up[k]! + now.ahead[r]! * rest.ahead[k]!) as V3;
  return fromColumns(col(0), col(1), col(2));
};

/** The rotation fitting `rest` onto the particles about `c` best (the search of Müller et al. 2016 from `q`). */
const bestTurn = (p: Particles, rest: readonly V3[], c: V3, q: Q): Q => {
  // A = Σ m (x − c) restᵀ, by columns.
  const a: V3[] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  TORSO.forEach((i, n) => {
    const m = 1 / p.inv[i]!;
    const x: V3 = [p.pos[i * 3]! - c[0], p.pos[i * 3 + 1]! - c[1], p.pos[i * 3 + 2]! - c[2]];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) a[j]![k] = a[j]![k]! + m * x[k]! * rest[n]![j]!;
  });
  let r = q;
  for (let it = 0; it < FIT; it++) {
    const cols = [turn(r, [1, 0, 0]), turn(r, [0, 1, 0]), turn(r, [0, 0, 1])];
    const num = cols.reduce<V3>((s, col, j) => {
      const x = cross(col, a[j]!);
      return [s[0] + x[0], s[1] + x[1], s[2] + x[2]];
    }, [0, 0, 0]);
    const den = Math.abs(cols.reduce((s, col, j) => s + dot(col, a[j]!), 0)) + 1e-9;
    const w: V3 = [num[0] / den, num[1] / den, num[2] / den];
    const angle = Math.hypot(w[0], w[1], w[2]);
    if (angle < 1e-9) break;
    const s = Math.sin(angle / 2) / angle;
    const step: Q = [w[0] * s, w[1] * s, w[2] * s, Math.cos(angle / 2)];
    const next = mul(step, r);
    const l = Math.hypot(...next);
    r = [next[0] / l, next[1] / l, next[2] / l, next[3] / l];
  }
  return r;
};

/** Holds the torso of the body of build `b` rigid: its particles on the template turned by the best fit, about their centre of mass. */
export const holdTorso = (p: Particles, b: Build): void => {
  const rest = restOf(b, p);
  const c = centre(p, (i) => [p.pos[i * 3]!, p.pos[i * 3 + 1]!, p.pos[i * 3 + 2]!]);
  const q = bestTurn(p, rest, c, fits.get(p) ?? guess(p, b));
  fits.set(p, q);
  TORSO.forEach((i, n) => {
    const g = turn(q, rest[n]!);
    for (let k = 0; k < 3; k++) p.pos[i * 3 + k] = c[k]! + g[k]!;
  });
};
