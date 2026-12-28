import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { turnToes } from "../toes-up";
import type { BodyClip } from "./body-clip";
import { ankleOf, hipsAt, legOver, levelToes, moveAnkle } from "./ground";
import { smooth } from "./lay-frame";

/*
 * The legs of a figure in a death clip (ADR-0090) against the ground. The clip's own legs are thin
 * lines between joints: laid down with them, the shins and the boots of a dressed body were 3 to 11 cm
 * in the ground, a trouser leg thinned to a point and the boot stood apart from it (G-2155).
 */

/** A boot no higher over the ground than this (m) stands on it. */
const STOOD = 0.05;
/** A foot of the clip is up while both its ankle and its toes are this much higher than it stands on them (leg lengths). */
const UP = 0.05;
/** The fastest a foot makes up for the way its figure was held back (m/s), in the air and slipping out from under the hips. */
const MAKES_UP = 2.5;

/** A foot the hips come down on slips out from under them: its ankle is at least this far from its hip joint (leg lengths), if the clip's own is. */
const CLEAR = 0.5;

/** A foot that goes over the ground by itself, by this share of `MAKES_UP` and faster, is this high over it (m). */
const STEPS = { from: 0.5, high: 0.08 } as const;

/** How far off a foot is to be (x and z) and how high its boot at the least, a frame of the clip after another (m). */
interface Plan {
  readonly off: Float32Array;
  readonly lift: Float32Array;
}
/** The share of `off` (x, z) an ankle at `v` from its hip joint can be off, and stay so far (`clear`) from it. */
const shareClear = (v: readonly [number, number, number], x: number, z: number, clear: number): number => {
  const far = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - clear ** 2;
  if (far <= 0) return 0;
  const [a, b] = [x * x + z * z, v[0] * x + v[2] * z];
  const cut = b * b - a * far;
  return b >= 0 || cut <= 0 ? 1 : Math.min(1, (-b - Math.sqrt(cut)) / a);
};

/** A fall as the feet need it: its clip, the metres of a leg length and the share of the hips' way along the ground that is kept. */
export interface Carried {
  readonly clip: BodyClip;
  readonly leg: number;
  readonly share: number;
}

/**
 * How far an ankle is to be off where the clip's leg has it under hips carried only `share` of their way (m; x and z,
 * a frame of the clip after another), `off` up to the frame `first`. The hips are held back, the feet are not (G-1153): one
 * on the ground goes as the clip's own does under its whole carry, still while it stands on it, and one in the air
 * comes down where the clip has it under the hips.
 */
export const planFoot = ({ clip, leg, share }: Carried, side: 0 | 1, first: number, off: Vector3): Plan => {
  const out = new Float32Array(clip.frames * 2);
  /** A coordinate of the hips and of a joint of a leg from them (leg lengths). */
  const hips = (f: number, i: number): number => clip.hips[f * 3 + i]!;
  const joint = (f: number, j: number, i: number): number => clip.legs[f * 24 + j * 3 + i]!;
  const [ankle, toe] = [side * 4 + 2, side * 4 + 3];
  const up = (f: number): boolean => [ankle, toe].every((j) => hips(f, 1) + joint(f, j, 1) - joint(0, j, 1) - hips(0, 1) > UP);
  const clearAt = (f: number, x: number, z: number): number => {
    const v = [0, 1, 2].map((i) => (joint(f, ankle, i) - joint(f, side * 4, i)) * leg) as [number, number, number];
    return shareClear(v, x, z, Math.min(Math.hypot(...v) * 0.999, CLEAR * leg));
  };
  const put = (f: number, x: number, z: number): void => void ([out[f * 2], out[f * 2 + 1]] = [x, z]);
  /** The furthest it makes up for in a frame of the clip (m), and how far it goes in it anyway (x, z). */
  const most = (MAKES_UP * clip.cycle) / clip.frames;
  const goes = new Float32Array(clip.frames * 2);
  let [x, z] = [off.x, off.z];
  put(first, x, z);
  for (let f = first + 1; f < clip.frames; f++) {
    if (!up(f)) {
      // Of a foot that rolls over its toes, or stands on its heel, the point that stays.
      const [wentX, wentZ] = [ankle, toe].map((j) => [0, 2].map((i) => hips(f, i) + joint(f, j, i) - hips(f - 1, i) - joint(f - 1, j, i)) as [number, number]).reduce((a, b) => (Math.hypot(...b) < Math.hypot(...a) ? b : a));
      const under = (i: number): number => share * (hips(f, i) - hips(f - 1, i)) + joint(f, ankle, i) - joint(f - 1, ankle, i);
      [goes[f * 2], goes[f * 2 + 1]] = [(wentX - under(0)) * leg, (wentZ - under(2)) * leg];
      [x, z] = [x + goes[f * 2]!, z + goes[f * 2 + 1]!];
      const clear = clearAt(f, x, z);
      [x, z] = [x * clear, z * clear];
      put(f, x, z);
      continue;
    }
    let down = f;
    while (down < clip.frames && up(down)) down++;
    const steps = down - f + 1;
    const makes = Math.min(1, (most * steps) / Math.max(1e-6, Math.hypot(x, z)));
    for (let [g, was] = [f, 1]; g < down; g++) {
      const part = 1 - makes * smooth((g - f + 1) / steps);
      [goes[g * 2], goes[g * 2 + 1]] = [x * (part - was), z * (part - was)];
      was = part;
      const left = part * clearAt(g, x * part, z * part);
      put(g, x * left, z * left);
    }
    [x, z] = [x * (1 - makes), z * (1 - makes)];
    f = down - 1;
  }
  // The hips come down faster than it slips out: it starts so much sooner, before the start even (`Planted.rest`).
  for (let f = clip.frames - 1; f > first; f--) {
    const slip = [0, 1].map((i) => out[f * 2 + i]! - out[f * 2 - 2 + i]! - goes[f * 2 + i]!) as [number, number];
    const over = 1 - most / Math.max(1e-6, Math.hypot(...slip));
    if (over > 0) put(f - 1, out[f * 2 - 2]! + slip[0] * over, out[f * 2 - 1]! + slip[1] * over);
  }
  for (let f = 0; f < first; f++) put(f, out[first * 2]!, out[first * 2 + 1]!);
  // It goes there off the ground: a step, no slide.
  const goesOver = Float32Array.from({ length: clip.frames }, (_, f) => (f > first ? Math.min(1, Math.hypot(...[0, 1].map((i) => out[f * 2 + i]! - out[f * 2 - 2 + i]! - goes[f * 2 + i]!)) / (STEPS.from * most)) : 0));
  const lift = goesOver.map((by, f) => STEPS.high * Math.max(by, (goesOver[f - 1] ?? 0) / 2, (goesOver[f + 1] ?? 0) / 2));
  return { off: out, lift };
};

/** A foot of a falling figure, from when it stood on the ground first: its plan, and how much further off it stood as the pose it died in had `of` left. What the hips leave it no time for goes with that pose. */
interface Planted {
  readonly plan: Plan;
  readonly rest: Vector3;
  readonly of: number;
}
/** How high over the ground each boot goes (m). */
export type Lifts = readonly [number, number];
export type Feet = [Planted | null, Planted | null];
/** The ankles in the root's frame. */
export const ankles = (rig: CharacterRig): readonly [Vector3, Vector3] => [ankleOf(rig, 0).clone(), ankleOf(rig, 1).clone()];
/** The ankles over the boots that stand on the ground, null for one in the air. */
export type Stands = readonly [Vector3 | null, Vector3 | null];
const stands = (rig: CharacterRig, side: 0 | 1): Vector3 | null => (legOver(rig, side).boot > STOOD ? null : ankleOf(rig, side).clone());
export const standsAt = (rig: CharacterRig): Stands => [stands(rig, 0), stands(rig, 1)];

/**
 * Puts the feet where their plans have them at frame `x` of the clip, `own` the ankles as the clip alone laid them. One
 * that stood as it died (`stood`) stays there, one in the air does from where it comes down in the pose that gives way to the
 * clip (`left` of it), or goes on as that has left it.
 */
export const plantDying = (rig: CharacterRig, fall: Carried, feet: Feet, x: number, own: readonly [Vector3, Vector3], stood: Stands, left: number): Lifts => {
  const lifts: [number, number] = [0, 0];
  const last = fall.clip.frames - 1;
  const f = Math.min(last, Math.max(0, Math.floor(x)));
  const k = Math.min(1, Math.max(0, x - f));
  for (const side of [0, 1] as const) {
    const now = ankleOf(rig, side);
    if (!feet[side]) {
      const at = stood[side] ?? (left > 0 ? stands(rig, side) : now);
      if (!at) continue;
      const [off, first] = [at.subtract(own[side]), Math.min(last, Math.ceil(x))];
      const plan = planFoot(fall, side, first, off);
      feet[side] = { plan, rest: off.subtractFromFloats(plan.off[first * 2]!, 0, plan.off[first * 2 + 1]!), of: Math.max(1e-6, left) };
    }
    const { plan, rest, of } = feet[side]!;
    const off = (i: number): number => plan.off[f * 2 + i]! * (1 - k) + plan.off[Math.min(last, f + 1) * 2 + i]! * k;
    // The pose it died in still takes the foot along at the fastest: it comes up as that goes, or it went 16 cm in a frame.
    lifts[side] = (plan.lift[f]! * (1 - k) + plan.lift[Math.min(last, f + 1)]! * k) * (1 - left) ** 2;
    const w = left / of;
    moveAnkle(rig, side, new Vector3(own[side].x + off(0) + rest.x * w - now.x, 0, own[side].z + off(1) + rest.z * w - now.z), 1);
  }
  return lifts;
};

/** A trouser leg over the ankle is this thick from the shin (m): so far over the ground the shin lies. */
const CALF = 0.07;
/** The feet are flat to the ground while the hips are over the first share of their standing height, stiff on the shins under the second. */
const FEET = { flat: 0.75, stiff: 0.45 } as const;

/** Brings each shin and boot up out of the ground, as far as it has to, a boot on its way as high as `lifts` has it. */
export const legsOnGround = (rig: CharacterRig, lifts: Lifts): void => {
  const upright = Math.min(1, Math.max(0, (hipsAt(rig) / rig.legL.position.y - FEET.stiff) / (FEET.flat - FEET.stiff)));
  turnToes(rig, 0, 0);
  levelToes(rig, upright);
  for (const side of [0, 1] as const) {
    const { ankle, boot, lies } = legOver(rig, side);
    const under = Math.max(CALF * lies - ankle, lifts[side] - boot);
    if (under > 0) moveAnkle(rig, side, new Vector3(0, under, 0), 1);
  }
};
