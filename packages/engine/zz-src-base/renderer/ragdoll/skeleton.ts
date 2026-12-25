import type { CharacterRig } from "../character-rig";
import { type Link, type Particles, particles } from "./verlet";

/*
 * The ragdoll's body (ADR-0075 §4): 14 particles at the rig's joints (the head, the neck between
 * the shoulders, the hips, shoulders, elbows, hands, knees and feet) and 27 links: the bones, the
 * torso braced into a rigid box, the neck stiffened, and the joints' limits as least distances
 * (a knee or an elbow folds no further than `FOLD`, the knees and the feet keep apart). Lengths
 * from the rig the ragdoll drives, so its standing template satisfies every link.
 */

export const J = { head: 0, neck: 1, hipL: 2, hipR: 3, shL: 4, shR: 5, elL: 6, elR: 7, haL: 8, haR: 9, knL: 10, knR: 11, ftL: 12, ftR: 13 } as const;
export const PARTICLES = 14;

/** Relative masses (a person's parts, kg) and radii (m) against the ground and the walls. */
const MASS = [5, 18, 12, 12, 4, 4, 2, 2, 1, 1, 5, 5, 3, 3] as const;
const RADIUS = [0.11, 0.1, 0.1, 0.1, 0.07, 0.07, 0.05, 0.05, 0.04, 0.04, 0.06, 0.06, 0.05, 0.05] as const;
/** The least angle a knee or an elbow closes to (rad between its two bones). */
const FOLD = 0.5;
/** The neck sits this far ahead of the shoulders' line (m), off the torso's plane so the box cannot fold flat. */
const NECK_AHEAD = 0.05;
/** The knees and the feet keep this far apart (m). */
const APART = 0.12;

/** The rig's measures the ragdoll is made of (m): the joints over the feet and the bones' lengths. */
export interface Build {
  readonly hipX: number;
  readonly hipY: number;
  readonly thigh: number;
  readonly shin: number;
  readonly shX: number;
  readonly shY: number;
  readonly upper: number;
  readonly fore: number;
  readonly headY: number;
}

export const buildOf = (rig: CharacterRig): Build => {
  const thigh = Math.abs(rig.kneeL.position.y) || 0.44;
  return {
    hipX: Math.abs(rig.legL.position.x) || 0.09,
    hipY: rig.legL.position.y || 0.92,
    thigh,
    shin: thigh * (0.42 / 0.44),
    shX: Math.abs(rig.armL.position.x) || 0.18,
    shY: rig.armL.position.y || 1.42,
    upper: Math.abs(rig.elbowL.position.y) || 0.28,
    fore: (Math.abs(rig.wristL.position.y) || 0.26) + 0.06,
    headY: (rig.head.position.y || 1.6) + 0.04,
  };
};

/** The standing body in its own frame (x right, y up, z ahead), the hips' middle at the origin. */
export const standing = (b: Build): readonly (readonly [number, number, number])[] => {
  const sh = b.shY - b.hipY;
  const elbow = sh - b.upper;
  const hand = elbow - b.fore;
  return [
    [0, b.headY - b.hipY, NECK_AHEAD * 0.5],
    [0, sh, NECK_AHEAD],
    [-b.hipX, 0, 0],
    [b.hipX, 0, 0],
    [-b.shX, sh, 0],
    [b.shX, sh, 0],
    [-b.shX - 0.02, elbow, -0.02],
    [b.shX + 0.02, elbow, -0.02],
    [-b.shX - 0.03, hand, 0.02],
    [b.shX + 0.03, hand, 0.02],
    [-b.hipX, -b.thigh, 0.02],
    [b.hipX, -b.thigh, 0.02],
    [-b.hipX, -b.thigh - b.shin, 0],
    [b.hipX, -b.thigh - b.shin, 0],
  ];
};

const RODS: readonly (readonly [number, number])[] = [
  // The bones.
  [J.hipL, J.knL],
  [J.knL, J.ftL],
  [J.hipR, J.knR],
  [J.knR, J.ftR],
  [J.neck, J.head],
  [J.neck, J.shL],
  [J.neck, J.shR],
  [J.shL, J.elL],
  [J.elL, J.haL],
  [J.shR, J.elR],
  [J.elR, J.haR],
  // The torso a rigid box: the hips, the shoulders and the neck, with the diagonals.
  [J.hipL, J.hipR],
  [J.shL, J.shR],
  [J.hipL, J.neck],
  [J.hipR, J.neck],
  [J.hipL, J.shL],
  [J.hipR, J.shR],
  [J.hipL, J.shR],
  [J.hipR, J.shL],
  // The neck held: the head braced to the shoulders.
  [J.head, J.shL],
  [J.head, J.shR],
];

/** The least distance of a joint's two ends folded to `FOLD` (the law of cosines). */
const folded = (a: number, b: number): number => Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(FOLD));

const span = (t: readonly (readonly [number, number, number])[], a: number, b: number): number => {
  const p = t[a]!;
  const q = t[b]!;
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** The links of a body of build `b`. */
export const linksOf = (b: Build): Link[] => {
  const t = standing(b);
  const rods = RODS.map(([a, c]) => ({ a, b: c, len: span(t, a, c), min: false }));
  const limits: Link[] = [
    { a: J.hipL, b: J.ftL, len: folded(b.thigh, b.shin), min: true },
    { a: J.hipR, b: J.ftR, len: folded(b.thigh, b.shin), min: true },
    { a: J.shL, b: J.haL, len: folded(b.upper, b.fore), min: true },
    { a: J.shR, b: J.haR, len: folded(b.upper, b.fore), min: true },
    { a: J.knL, b: J.knR, len: APART, min: true },
    { a: J.ftL, b: J.ftR, len: APART, min: true },
  ];
  return [...rods, ...limits];
};

/** A body's particles with their masses and radii, all at the origin. */
export const bodyParticles = (): Particles => {
  const p = particles(PARTICLES);
  for (let i = 0; i < PARTICLES; i++) {
    p.inv[i] = 1 / MASS[i]!;
    p.radius[i] = RADIUS[i]!;
  }
  return p;
};

/** An orthonormal frame in the world: the body's right, up and ahead. */
export interface Frame {
  readonly right: readonly [number, number, number];
  readonly up: readonly [number, number, number];
  readonly ahead: readonly [number, number, number];
}

/** Standing upright facing `yaw` (0: +Z, as the figures do). */
export const uprightAt = (yaw: number): Frame => ({ right: [Math.cos(yaw), 0, -Math.sin(yaw)], up: [0, 1, 0], ahead: [Math.sin(yaw), 0, Math.cos(yaw)] });

/** On its back with the head toward `yaw`. */
export const lyingAt = (yaw: number): Frame => {
  const h: [number, number, number] = [Math.sin(yaw), 0, Math.cos(yaw)];
  // right = up × ahead of the body, the body's up along the ground and its ahead to the sky.
  return { right: [-h[2], 0, h[0]], up: h, ahead: [0, 1, 0] };
};

/** Lays the body of build `b` in `frame` with the hips' middle at (x, y, z), at rest. */
export const layOut = (p: Particles, b: Build, frame: Frame, x: number, y: number, z: number): void => {
  standing(b).forEach(([u, v, w], i) => {
    const o = i * 3;
    p.pos[o] = x + frame.right[0] * u + frame.up[0] * v + frame.ahead[0] * w;
    p.pos[o + 1] = y + frame.right[1] * u + frame.up[1] * v + frame.ahead[1] * w;
    p.pos[o + 2] = z + frame.right[2] * u + frame.up[2] * v + frame.ahead[2] * w;
  });
  p.prev.set(p.pos);
};
