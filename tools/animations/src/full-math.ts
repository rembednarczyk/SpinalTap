import { type Quat, inv, mul, rotate } from "./body-math.ts";

/*
 * Every bone of a Mixamo clip (G-2252), beside the directions a body clip keeps: a direction says where a limb points, not
 * how it is turned about itself, and the shoulders, the back, the feet and the toes had no turn at all. A bone's turn is
 * counted from the bind pose (the T-pose, everything upright and both feet flat), in the frame of the clip's torso, so
 * whatever turns the torso carries them. This is what retargeters do: Unity's Humanoid keeps "muscles" from a common
 * T-pose, and Unreal's IK Retargeter takes the rotation from the source's retarget pose to the target's, then brings the
 * feet and the hands to the ground by IK.
 */

/** The bones, in the order of the table (`FULL_BONES` of the engine), and their Mixamo names. */
export const FULL_NODES = {
  pelvis: "Hips",
  spine: "Spine",
  chest: "Spine1",
  upperChest: "Spine2",
  neck: "Neck",
  head: "Head",
  clavicleL: "LeftShoulder",
  upperL: "LeftArm",
  foreL: "LeftForeArm",
  handL: "LeftHand",
  clavicleR: "RightShoulder",
  upperR: "RightArm",
  foreR: "RightForeArm",
  handR: "RightHand",
  thighL: "LeftUpLeg",
  shinL: "LeftLeg",
  footL: "LeftFoot",
  toesL: "LeftToeBase",
  thighR: "RightUpLeg",
  shinR: "RightLeg",
  footR: "RightFoot",
  toesR: "RightToeBase",
} as const;
export type FullBone = keyof typeof FULL_NODES;
export const FULL_BONES = Object.keys(FULL_NODES) as FullBone[];

export type Vec = readonly [number, number, number];
const DOWN: Vec = [0, -1, 0];
const len = (v: Vec): number => Math.hypot(...v) || 1;
const unit = (v: Vec): Vec => [v[0] / len(v), v[1] / len(v), v[2] / len(v)];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** The shortest turn from one unit vector to another. */
export const shortest = (a: Vec, b: Vec): Quat => {
  const w = 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (w < 1e-8) return [0, 0, 1, 0];
  const q: Quat = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], w];
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};

/** Where each limb goes on to, to tell which way it points in the bind pose. */
const ALONG: Partial<Record<FullBone, FullBone>> = { upperL: "foreL", foreL: "handL", upperR: "foreR", foreR: "handR", thighL: "shinL", shinL: "footL", thighR: "shinR", shinR: "footR" };

/**
 * What a bone's turn from the bind pose is told against: a limb hanging straight down (the engine's rest), so that its turn
 * takes straight down to where the clip's limb points; a hand as its arm hangs, palm to the thigh; the rest as bound.
 */
export const restOf = (bone: FullBone, bind: Readonly<Record<FullBone, Vec>>): Quat => {
  const on = ALONG[bone];
  if (on) return shortest(DOWN, unit(sub(bind[on], bind[bone])));
  if (bone === "handL") return shortest(DOWN, [-1, 0, 0]);
  if (bone === "handR") return shortest(DOWN, [1, 0, 0]);
  return [0, 0, 0, 1];
};

/** A foot's points it stands on, in the bind pose, the ankle at nought: the heel and the ball go with the foot, the tip with the toes. */
export interface FootPoints {
  readonly heel: Vec;
  readonly ball: Vec;
  readonly tip: Vec;
}
export const footPoints = (ankle: Vec, ball: Vec, tip: Vec): FootPoints => ({
  heel: [0, -ankle[1], -0.3 * Math.hypot(ball[0] - ankle[0], ball[2] - ankle[2])],
  ball: [ball[0] - ankle[0], -ankle[1], ball[2] - ankle[2]],
  tip: [tip[0] - ankle[0], -ankle[1], tip[2] - ankle[2]],
});
/** The height of the foot's lowest point with its ankle at `ankle` and the turns of the foot and the toes since the bind pose. */
export const lowestOf = (p: FootPoints, ankle: Vec, foot: Quat, toes: Quat): number => {
  const ball = add(ankle, rotate(foot, p.ball));
  const tip = add(ball, rotate(toes, sub(p.tip, p.ball)));
  return Math.min(add(ankle, rotate(foot, p.heel))[1], ball[1], tip[1]);
};

/** One turn in four bytes: the largest component left out (its number in the top two bits), the rest in ten bits each: under a fifth of a degree. */
export const packTurn = (q: Quat): number => {
  let big = 0;
  for (let i = 1; i < 4; i++) if (Math.abs(q[i]!) > Math.abs(q[big]!)) big = i;
  const s = q[big]! < 0 ? -1 : 1;
  let out = big;
  for (let i = 0; i < 4; i++) if (i !== big) out = out * 1024 + Math.max(0, Math.min(1023, Math.round((q[i]! * s * Math.SQRT2 + 1) * 511.5)));
  return out;
};

export interface FullClip {
  readonly frames: number;
  /** Per frame the turns of `FULL_BONES` in the torso's frame, each `packTurn` little endian, base64. */
  readonly turns: string;
  /** Per frame how high the lowest points of the left and the right foot are over the ground, in thousandths of a leg. */
  readonly low: readonly number[];
  /** Per frame how much of the body's weight the left and the right hand carry on the ground (0..100); absent when they never do. */
  readonly holds?: readonly number[];
}

/** The turns of one frame in the torso's frame, `world` each bone's since the bind pose. */
export const inTorso = (world: Readonly<Record<FullBone, Quat>>, rest: Readonly<Record<FullBone, Quat>>, torso: Quat): Quat[] => FULL_BONES.map((b) => mul(inv(torso), mul(world[b], rest[b])));

export const packFrames = (frames: readonly (readonly Quat[])[]): string => {
  const bytes = new DataView(new ArrayBuffer(frames.length * FULL_BONES.length * 4));
  frames.forEach((f, i) => f.forEach((q, b) => bytes.setUint32((i * FULL_BONES.length + b) * 4, packTurn(q), true)));
  return Buffer.from(bytes.buffer).toString("base64");
};

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** One hand of a frame: where its elbow, wrist and middle knuckle are (m), and how fast the wrist goes (m/s). */
export interface HandAt {
  readonly elbow: Vec;
  readonly wrist: Vec;
  readonly knuckle: Vec;
  readonly speed: number;
}
/** How much a hand carries (0..1): low over the ground, still on it and under its own elbow. */
export const holdOf = ({ elbow, wrist, knuckle, speed }: HandAt): number =>
  (1 - smooth(0.16, 0.24, wrist[1])) * (1 - smooth(0.06, 0.13, knuckle[1])) * (1 - smooth(0.35, 0.8, speed)) * smooth(0.02, 0.1, elbow[1] - wrist[1]);

/** Frames a hand may let go for in between and still be leant on, and those it comes down and up over. */
const [GAP, EASE] = [8, 4];
/** One hand's weights over a clip that is played through: short gaps closed, and no jump from none to all. */
export const steadyHold = (holds: readonly number[]): number[] => {
  const over = (a: readonly number[], n: number, f: (v: readonly number[]) => number): number[] => a.map((_, i) => f(a.slice(Math.max(0, i - n), i + n + 1)));
  const closed = over(over(holds, GAP, (v) => Math.max(...v)), GAP, (v) => Math.min(...v));
  return over(closed, EASE, (v) => v.reduce((sum, x) => sum + x, 0) / v.length);
};

export const fullClipsModule = (clips: Readonly<Record<string, FullClip>>, sources: Readonly<Record<string, string>>): string =>
  [
    "// Generated by tools/animations (`src/full.ts`, G-2252) from Mixamo clips; do not edit by hand.",
    `// Sources: ${Object.entries(sources).map(([k, v]) => `${k} <- ${v}`).join("; ")}.`,
    'import type { FullClip } from "./body-clip";',
    "",
    "export const FULL_CLIPS = {",
    ...Object.entries(clips).map(([k, c]) => `  ${k}: ${JSON.stringify(c)},`),
    "} as const satisfies Readonly<Record<string, FullClip>>;",
    "",
  ].join("\n");
