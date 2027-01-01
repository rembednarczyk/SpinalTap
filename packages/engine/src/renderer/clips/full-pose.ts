import { Quaternion } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { BONE, type FullAt, type FullTurns, fullTurns } from "./full-clip";
import { fullShare, shouldersHeld } from "./full-share";

/*
 * What a clip has beside the rig's own joints (G-2252): the pelvis, the back, the neck, the shoulders, the feet and the toes,
 * which only a dressed model has (`full-bones.ts` turns them). Laid as the joints are, layer over layer, each `w` of the way:
 * a clip without them takes them back to how the model has them on its own.
 */

/** The bones laid here, in order from the hips out; a foot is told against its shin, the toes against their foot, the rest against the rig's body. */
export const EXTRA = ["pelvis", "spine", "chest", "upperChest", "neck", "clavicleL", "clavicleR", "footL", "footR", "toesL", "toesR"] as const;
const [BACK, CLAVICLE, FOOT, TOES] = [5, 5, 7, 9];

export interface FullShown {
  /** Per bone of `EXTRA`: its turn and how much of it shows. */
  readonly turns: readonly Quaternion[];
  readonly w: number[];
  /** Per side, how high the clip has the foot's lowest point (leg lengths). */
  readonly low: [number, number];
  /** How high the hips of a gait go over their mean (leg lengths). */
  rise: number;
  /** How far down the pose under the clip has the hips, a crouch or a landing (m, down negative). */
  dips: number;
  /** Per side, how much of the body's weight the clip has on the hand (0..1). */
  readonly holds: [number, number];
  /** Per side, how far its fingers are spread (0..1): a hand that is leant on. */
  readonly spread: [number, number];
  /** How far an elbow its file has bent hangs straight (0..1, `HumanoidRetarget.straighten`): in a roll and with a hand down. */
  straight: number;
  /** How far the hips go their own way this frame (0..1, `freeHips`). */
  free: number;
}
const shown = new WeakMap<CharacterRig, FullShown>();
/** What of its clip's bones the figure shows this frame; undefined for one that never had any. */
export const fullShown = (rig: CharacterRig): FullShown | undefined => shown.get(rig);

/** A new frame: nothing laid yet. */
export const clearFull = (rig: CharacterRig): void => {
  const s = shown.get(rig);
  if (!s) return;
  s.w.fill(0);
  s.rise = s.free = 0;
  s.holds[0] = s.holds[1] = s.spread[0] = s.spread[1] = 0;
};

/** The pose the clips are laid on has the hips `by` metres down (negative). */
export const dipFull = (rig: CharacterRig, by: number): void => {
  const s = shown.get(rig);
  if (s) s.dips = by;
};

const stateOf = (rig: CharacterRig): FullShown => {
  let s = shown.get(rig);
  if (!s) shown.set(rig, (s = { turns: EXTRA.map(() => new Quaternion()), w: EXTRA.map(() => 0), low: [0, 0], rise: 0, dips: 0, holds: [0, 0], spread: [0, 0], straight: 0, free: 0 }));
  return s;
};

/** Nothing of it is laid any more, nor asked for. */
export const dropShown = (rig: CharacterRig): void => void shown.delete(rig);

/** Whether a clip has the figure's back and shoulders this frame. */
export const backShown = (rig: CharacterRig): boolean => (shown.get(rig)?.w[1] ?? 0) > 1e-4;

/** What `look` finds with nothing laid but what it lays itself: the frame the figure is in is as it was after it. */
export const aside = <T>(rig: CharacterRig, look: () => T): T => {
  const was = shown.get(rig);
  shown.delete(rig);
  const found = look();
  if (was) shown.set(rig, was);
  else shown.delete(rig);
  return found;
};

/** Bone `i` goes `w` of the way over to a layer, `share` of which has a turn for it (`q`). */
const lay = (s: FullShown, i: number, q: Quaternion | null, w: number, share: number): void => {
  const was = s.w[i]!;
  const now = was * (1 - w) + w * share;
  if (q && now > 1e-6) Quaternion.SlerpToRef(s.turns[i]!, q, was < 1e-6 ? 1 : (w * share) / now, s.turns[i]!);
  s.w[i] = now;
};

/** The bones of a frame for a figure that shows them; null: it goes as before. */
export const fullOf = (rig: CharacterRig, f: { readonly full?: FullAt | undefined }): FullTurns | null => (rig.full && f.full && fullShare(rig) !== 0 ? shareOf(rig, fullTurns(f.full)) : null);

/** As much of the bones as the figure shows (`full-reach.ts`). */
export const shareOf = <T extends FullTurns>(rig: CharacterRig, f: T | null): T | null => {
  const k = fullShare(rig);
  return f && k < 1 ? { ...f, share: f.share * k, holds: [f.holds[0] * k, f.holds[1] * k] } : f;
};

/** The back of a frame, `turnAt` from the chest's frame to the body's for the bone `share` of the way up (none: the body is the chest, as `layPose` lays it). */
export const layBack = (rig: CharacterRig, f: FullTurns | null, w: number, turnAt?: (bone: number, q: Quaternion) => Quaternion): void => {
  if (!rig.full || w <= 0) return;
  const s = stateOf(rig);
  for (let i = 0; i < BACK; i++) lay(s, i, f && (turnAt ? turnAt(i, f.turns[i]!) : f.turns[i]!), w, f?.share ?? 0);
};

/** The shoulder of an arm laid from a frame; `chest`: the chest's turn in the rig's body. */
export const layClavicle = (rig: CharacterRig, side: 0 | 1, f: FullTurns | null, w: number, chest?: Quaternion): void => {
  if (!rig.full || w <= 0) return;
  const s = stateOf(rig);
  const q = f && f.turns[side ? BONE.clavicleR : BONE.clavicleL]!;
  lay(s, CLAVICLE + side, q && (chest ? chest.multiply(q) : q), w, shouldersHeld(rig) ? 0 : (f?.share ?? 0));
  s.holds[side] = s.holds[side] * (1 - w) + w * (f?.holds[side] ?? 0);
};

/** How much of each bone of the back and the shoulders shows, and those again `share` of the way: a death lets go of them with the pose it died in. */
export const backOf = (rig: CharacterRig): readonly number[] => shown.get(rig)?.w.slice(0, FOOT) ?? [];
export const keepBack = (rig: CharacterRig, was: readonly number[], share: number): void => {
  const s = shown.get(rig);
  if (s) was.forEach((w, i) => (s.w[i] = w * share));
};

/** Another pose has the whole body, `w` of the way (a car's seat, the ragdoll). */
export const dropFull = (rig: CharacterRig, w = 1): void => {
  layBack(rig, null, w);
  layFeet(rig, null, w);
  for (const side of [0, 1] as const) layClavicle(rig, side, null, w);
};

const between = (from: Quaternion, to: Quaternion): Quaternion => Quaternion.Inverse(from).multiplyInPlace(to);

/** What the figure showed in a frame, kept for `layKept`. */
export interface FullKept {
  readonly turns: readonly Quaternion[];
  readonly w: readonly number[];
  readonly low: readonly [number, number];
}
export const keepFull = (rig: CharacterRig): FullKept | null => {
  const s = shown.get(rig);
  return s ? { turns: s.turns.map((q) => q.clone()), w: [...s.w], low: [...s.low] } : null;
};
/** Lays that frame over what the figure shows now, `w` of the way: a pose cut short that gives way (`cut-blow.ts`). */
export const layKept = (rig: CharacterRig, kept: FullKept, w: number): void => {
  const s = stateOf(rig);
  kept.turns.forEach((q, i) => lay(s, i, q, w, kept.w[i]!));
  for (const side of [0, 1] as const) s.low[side] += (kept.low[side] - s.low[side]) * w;
};

/** A pose has the hips its own way, `w` of it, not after the feet: under a kick on the run they went down 20 cm to put the boot that kicks on the ground, and took a kick's hop (G-2368) away. */
export const freeHips = (rig: CharacterRig, w: number): void => {
  const s = shown.get(rig);
  if (s) s.free += (1 - s.free) * w;
};

/** The feet and the toes of a frame's legs, and how high a gait has the hips. */
export const layFeet = (rig: CharacterRig, f: FullTurns | null, w: number, rise = 0): void => {
  if (!rig.full || w <= 0) return;
  const s = stateOf(rig);
  s.rise += (rise - s.rise) * w;
  for (const side of [0, 1] as const) {
    const [shin, foot, toes] = side ? [BONE.shinR, BONE.footR, BONE.toesR] : [BONE.shinL, BONE.footL, BONE.toesL];
    const t = f?.turns;
    const was = s.w[FOOT + side]!;
    lay(s, FOOT + side, t ? between(t[shin]!, t[foot]!) : null, w, f?.share ?? 0);
    lay(s, TOES + side, t ? between(t[foot]!, t[toes]!) : null, w, f?.share ?? 0);
    const now = s.w[FOOT + side]!;
    if (f && now > 1e-6) s.low[side] += (f.low[side] - s.low[side]) * (was < 1e-6 ? 1 : (w * f.share) / now);
  }
};

/** `to` in the place of `old` as far as the frame has the bone. */
const over = (old: Quaternion, to: Quaternion, share: number): Quaternion => (share >= 1 ? to : Quaternion.Slerp(old, to, share));

/** An arm's joints as the frame turns them (`armTurns`), the forearm and the hand about themselves too. */
export const fullArm = (f: FullTurns, side: 0 | 1, old: { readonly upper: Quaternion; readonly lower: Quaternion; readonly hand: Quaternion }): { upper: Quaternion; lower: Quaternion; hand: Quaternion } => {
  const [upper, fore, hand] = (side ? [BONE.upperR, BONE.foreR, BONE.handR] : [BONE.upperL, BONE.foreL, BONE.handL]).map((b) => f.turns[b]!) as [Quaternion, Quaternion, Quaternion];
  return { upper: over(old.upper, upper, f.share), lower: over(old.lower, between(upper, fore), f.share), hand: over(old.hand, between(fore, hand), f.share) };
};

/** A leg's thigh and knee as the frame turns them, `chest` from the chest's frame to the one the thigh hangs in. */
export const fullLeg = (f: FullTurns, side: 0 | 1, chest: Quaternion, old: { readonly upper: Quaternion; readonly lower: Quaternion }): { upper: Quaternion; lower: Quaternion } => {
  const [thigh, shin] = side ? [BONE.thighR, BONE.shinR] : [BONE.thighL, BONE.shinL];
  return { upper: over(old.upper, chest.multiply(f.turns[thigh]!), f.share), lower: over(old.lower, between(f.turns[thigh]!, f.turns[shin]!), f.share) };
};
