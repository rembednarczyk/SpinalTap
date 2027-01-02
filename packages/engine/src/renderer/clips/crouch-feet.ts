import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { tipToes } from "../toes-up";
import { CROUCH_LEGS } from "./crouch-legs.generated";
import { crouchWeights } from "./crouch-walk";
import { ankleOf, ankleTipped, bootLow, hipOf, hipsAt, moveAnkle } from "./ground";
import type { LegClip } from "./leg-clip";

/*
 * The boots of the crouched walk (ADR-0145 stage 5a). The clips put a foot down on its heel, the toes some 30 degrees up, and lift it off its
 * toes, and while it is flat it stands. Carried over by the ankle alone with the boot flat, it touched the ground early and slid on for a third
 * of a metre, and the hips, which stood on the lower boot, dropped by 2 cm as the weight went from one to the other. Here the clip
 * tells how high the hips are, how far each boot is off the ground and how it is tipped; the legs reach for that.
 */

/** A frame of the walk's hips and boots: the hip joints over an ankle that stands flat, and each boot's height over the ground (leg lengths) and its tip (radians, toes up positive), left and right. */
export interface CrouchFeet {
  high: number;
  readonly lift: [number, number];
  readonly tip: [number, number];
}
interface FootRows {
  readonly high: readonly number[];
  readonly lift: readonly [readonly number[], readonly number[]];
  readonly tip: readonly [readonly number[], readonly number[]];
}

/** The boot of the clips' figure: how far behind the ankle its heel is and how far under it the sole (leg lengths). */
const HEEL = 0.09;
const SOLE = 0.11;
/** The joint of the clip's toes stays on the ground as its boot rolls over them; ours does not bend there, so it is tipped no further than this (radians). */
const ROLLS = 0.7;
/** The clips drag a foot along the ground in some of the ways. Gone over it faster than the first of these (leg lengths a loop) a boot is off it, over the second by so much (leg lengths). */
const DRAGS = [0.6, 1.8] as const;
const CLEARS = 0.032;
/** Ahead to the right the left one is dragged all of its way. */
const CLEARS_RIGHT = 0.055;

const smooth = (v: number): number => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};
const rowsOf = (clip: LegClip): FootRows => {
  const frames = Array.from({ length: clip.frames }, (_, f) => f);
  const y = (f: number, joint: number): number => clip.legs[f * 24 + joint * 3 + 1]! + clip.bob[f]!;
  const tips = (side: 0 | 1, f: number): number => {
    const at = f * 24 + side * 12;
    const [x, up, z] = [0, 1, 2].map((a) => clip.legs[at + 9 + a]! - clip.legs[at + 6 + a]!) as [number, number, number];
    return Math.atan2(up, Math.hypot(x, z));
  };
  const clears = clip === CROUCH_LEGS.crouchFwdRight ? CLEARS_RIGHT : CLEARS;
  const feet = ([0, 1] as const).map((side) => {
    const ankle = frames.map((f) => y(f, side * 4 + 2));
    const toe = frames.map((f) => y(f, side * 4 + 3));
    const stands = Math.min(...ankle);
    const ground = Math.min(...toe);
    // Standing flat, the line from the ankle to the toes points down by so much.
    const flat = frames.filter((f) => ankle[f]! - stands < 0.003).reduce((sum, f, _, all) => sum + tips(side, f) / all.length, 0);
    const tip = frames.map((f) => tips(side, f) - flat);
    /** How fast the slower of the ankle and the toes goes over the ground. */
    const over = (f: number): number => {
      const [a, b] = [(f + clip.frames - 1) % clip.frames, (f + 1) % clip.frames];
      const goes = (joint: number): number => {
        const [x, z] = [0, 2].map((i) => clip.legs[b * 24 + joint * 3 + i]! - clip.legs[a * 24 + joint * 3 + i]!) as [number, number];
        return (Math.hypot(x + (2 * clip.stride.x) / clip.frames, z + (2 * clip.stride.z) / clip.frames) * clip.frames) / 2;
      };
      return Math.min(goes(side * 4 + 2), goes(side * 4 + 3));
    };
    const lift = frames.map((f) => {
      const heel = ankle[f]! - stands - (HEEL * Math.sin(tip[f]!) - SOLE * (1 - Math.cos(tip[f]!)));
      return Math.max(clears * smooth((over(f) - DRAGS[0]) / (DRAGS[1] - DRAGS[0])), tip[f]! > 0 ? heel : Math.min(heel, toe[f]! - ground));
    });
    return { stands, lift, tip: tip.map((v) => Math.max(-ROLLS, v)) };
  });
  const stands = (feet[0]!.stands + feet[1]!.stands) / 2;
  return { high: frames.map((f) => (y(f, 0) + y(f, 4)) / 2 - stands), lift: [feet[0]!.lift, feet[1]!.lift], tip: [feet[0]!.tip, feet[1]!.tip] };
};
const kept = new Map<LegClip, FootRows>();
const feetOf = (clip: LegClip): FootRows => {
  const had = kept.get(clip);
  if (had) return had;
  const rows = rowsOf(clip);
  kept.set(clip, rows);
  return rows;
};

/** The hips and the boots of the walk to `heading` at `phase` (0..1 and on). */
export const sampleFeet = (heading: number, phase: number): CrouchFeet => {
  const out: CrouchFeet = { high: 0, lift: [0, 0], tip: [0, 0] };
  for (const [clip, w] of crouchWeights(heading)) {
    const rows = feetOf(clip);
    const t = (((phase % 1) + 1) % 1) * clip.frames;
    const [f, k] = [Math.floor(t) % clip.frames, t - Math.floor(t)];
    const row = (r: readonly number[]): number => w * (r[f]! * (1 - k) + r[(f + 1) % clip.frames]! * k);
    out.high += row(rows.high);
    for (const side of [0, 1] as const) {
      out.lift[side] += row(rows.lift[side]);
      out.tip[side] += row(rows.tip[side]);
    }
  }
  return out;
};

interface Tread {
  feet: CrouchFeet;
  /** How much of the pose the walk has (0..1), and how much of its boots' tip is left: it goes away over `TIP_GOES`, not at once. */
  w: number;
  tipped: number;
}
const treads = new WeakMap<CharacterRig, Tread>();
/** A foot caught tipped comes flat in so long (s). */
const TIP_GOES = 0.05;

/** The walk the legs were laid from this frame, `w` of it. */
export const setTread = (rig: CharacterRig, feet: CrouchFeet, w: number): void => {
  const s = treads.get(rig);
  if (s) [s.feet, s.w] = [feet, w];
  else treads.set(rig, { feet, w, tipped: 0 });
};

/** A leg longer than the first of these (shares of its length) reaches less and less further, never over the second: quite straight, its knee jumped 5 cm in a frame as it bent again. */
const REACHES = [0.93, 0.985] as const;
const reach = (share: number): number => {
  const [from, most] = REACHES;
  return share <= from ? share : most - (most - from) * Math.exp(-(share - from) / (most - from));
};
const to = new Vector3();
const hip = new Vector3();
/** Puts the hips as high as the walk has them and the boots as far off the ground, `w` of what the legs have of it. */
export const treadCrouched = (rig: CharacterRig, dt: number, w: number): void => {
  const s = treads.get(rig);
  if (!s) return;
  const k = s.w * w;
  s.tipped = Math.max(k, s.tipped - dt / TIP_GOES);
  s.w = 0;
  tipToes(rig, s.feet.tip, s.tipped);
  if (k < 1e-3) return;
  const soles = solesOf(rig);
  const leg = soles.feet[0].thigh + soles.feet[0].shin.length();
  const flat = (soles.feet[0].ankle + soles.feet[1].ankle) / 2;
  rig.body.position.y += (s.feet.high * leg + flat - hipsAt(rig)) * k;
  for (const side of [0, 1] as const) {
    const { thigh, shin } = soles.feet[side];
    const goes = ankleOf(rig, side);
    hipOf(rig, side, hip);
    // The shin leans otherwise over an ankle put elsewhere, and the boot with it: once more for that.
    for (let i = 0; i < (k === 1 ? 2 : 1); i++) {
      goes.y = s.feet.lift[side] * leg + ankleTipped(rig, side, s.feet.tip[side]);
      goes.subtractToRef(hip, to);
      const far = to.length() / (thigh + shin.length());
      to.scaleInPlace(reach(far) / far).addInPlace(hip);
      moveAnkle(rig, side, to.subtractInPlace(ankleOf(rig, side)).scaleInPlace(k));
    }
    // Between the knee and the walk the boot is neither's: it is kept out of the ground.
    for (let i = 0; k < 1 && i < 2; i++) moveAnkle(rig, side, to.set(0, Math.max(0, -bootLow(rig, side)), 0));
  }
};
