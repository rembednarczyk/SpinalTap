import type { Vec3 } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import { clearFallingArms } from "../arm-clear";
import { deathLift } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { putOnToes } from "../toes-up";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { sampleBody } from "./body-sample";
import { type Cut, cutHere, stepCut } from "./cut-blow";
import { type Feet, type Stands, ankles, legsOnGround, plantDying, standsAt } from "./death-feet";
import { hipsAt } from "./ground";
import { diedDown } from "./knockdown-clips";
import { smooth } from "./lay-frame";
import { RIG_LEG, poseLeg } from "./leg-pose";
import { poseArms } from "./pose-lay";
import { dropUpper } from "./upper-clips";

/*
 * Deaths from Mixamo clips (ADR-0090, the user's clips of 18.11) in place of the procedural fall
 * backwards: hit from the front a figure falls on its back (“Death”), from behind on its face
 * (“Death From The Back”), in the head on its back and over to the side (“Death From Front
 * Headshot”). The way comes from the last hit before the death (`noteHit`, the flinch's `at`
 * and `head`); none, the front. The clip lays the whole body (the torso turned about the hips,
 * the hips carried as in the clip, along the ground at most `DEATH_CARRY`), the root stays upright;
 * the procedural fall still sets where the root lies and its sinking out of view at the end.
 */

/**
 * The farthest the clip carries the hips along the ground (m). The clips' own carry ends 1.11 m
 * (“Death”) and 1.14 m (“Death From The Back”) from where the figure stood, 0.38 m in the head:
 * a body the simulation keeps (ADR-0119 §4) must lie with its hips within 0.6 m of its entity, so
 * that picking it up and finding it go with the picture. Longer carries are shortened to this, the
 * whole way through the fall (the figure goes down a little more in place).
 */
export const DEATH_CARRY = 0.5;

export interface Hit {
  readonly at: Vec3;
  readonly head: boolean;
}
const hits = new WeakMap<CharacterRig, Hit>();

/** A hit landed on the figure at `at` (world), `head` when in the head. */
export const noteHit = (rig: CharacterRig, at: Vec3, head: boolean): void => {
  hits.set(rig, { at, head });
};

/** The figure's last hit, null without one (the weapon it lets fall goes the hit's way, `dropped-weapons.ts`). */
export const lastHitOf = (rig: CharacterRig): Hit | null => hits.get(rig) ?? null;

/** The death clip of the figure's last hit: in the head, from behind or (also without a hit) from the front. */
export const deathClipOf = (rig: CharacterRig): BodyClip => {
  const hit = hits.get(rig);
  if (!hit) return BODY_CLIPS.deathFront;
  if (hit.head) return BODY_CLIPS.deathHead;
  rig.root.computeWorldMatrix(true);
  const ahead = rig.root.getDirection(Vector3.Forward());
  const p = rig.root.position;
  return ahead.x * (hit.at.x - p.x) + ahead.z * (hit.at.z - p.z) < 0 ? BODY_CLIPS.deathBack : BODY_CLIPS.deathFront;
};

/** Seconds the pose it died in gives way to the fall over. */
const FROM_HERE = 0.2;
/** None of it is left this long after, however far he had to go. */
const GONE = 0.4;
/** The pose each figure died in, how high its hips were in it (m) and where it stood: the fall goes on from there. */
const from = new WeakMap<CharacterRig, { readonly cut: Cut; readonly hips: number; readonly feet: Stands }>();
const NOWHERE: Stands = [null, null];
/**
 * The figure dies as it is posed now: ask before its death starts. The clips fall from an upright
 * stand; killed as he reeled, he was stood up straight in a frame and fell from there (G-2071).
 */
export const dieFromHere = (rig: CharacterRig): void => {
  if (rig.dying !== null || rig.knockout > 0 || rig.carried > 0) return;
  chosen.delete(rig);
  from.set(rig, { cut: cutHere(rig, FROM_HERE, GONE), hips: hipsAt(rig), feet: standsAt(rig) });
};
/** He gives further than he was already down by this share of it, in the same fade: from as low as he was the knees took 6 frames to go. */
const GIVES = 0.5;
/** Seconds into the clip its hips have come down to `hips` (m over the ground, `stand` upright). */
const downTo = (clip: BodyClip, hips: number, stand: number): number => {
  let f = 0;
  while (f < clip.frames - 1 && hipsOver(clip.hips[f * 3 + 1]!, stand) > hips) f++;
  return (f * clip.cycle) / clip.frames;
};

/** The hips over the ground (m) of the build the clips are made for (`body-clip.ts`: legs of `RIG_LEG`), standing, and of any build lying: a body is as thick on short legs as on long ones. */
const [CLIP_STAND, LYING_HIPS] = [0.92, 0.11];
/** The hips' height a clip's `y` (leg lengths under standing) gives a build that stands `stand` high: as far down for its legs, and lying on the ground, not in it (G-2155). */
const hipsOver = (y: number, stand: number): number => LYING_HIPS + ((CLIP_STAND + y * RIG_LEG - LYING_HIPS) * (stand - LYING_HIPS)) / (CLIP_STAND - LYING_HIPS);
/** Metres of one leg length of the clip on a build that stands `stand` high. */
const legOf = (stand: number): number => (RIG_LEG * stand) / CLIP_STAND;

interface Fall {
  readonly clip: BodyClip;
  /** Seconds of the clip left out: he is that low already. */
  readonly skip: number;
  readonly feet: Feet;
}
const chosen = new WeakMap<CharacterRig, Fall>();
const fallOf = (rig: CharacterRig): Fall => {
  const clip = deathClipOf(rig);
  // Killed while knocked down it settles as the knockdown has it, over as long as the whole clip.
  const died = diedDown(rig) ? undefined : from.get(rig);
  const stand = rig.legL.position.y;
  return { clip, feet: [null, null], skip: died ? downTo(clip, died.hips - GIVES * Math.max(0, stand - died.hips), stand) : 0 };
};

/** How far `clip` carries the hips along the ground at its end, in leg lengths. */
const endCarry = (clip: BodyClip): number => {
  const k = (clip.frames - 1) * 3;
  return Math.hypot(clip.hips[k]!, clip.hips[k + 2]!);
};

/** The share of the clip's carry along the ground kept by a build that stands `stand` high: all of it up to `DEATH_CARRY`. */
const carryShare = (clip: BodyClip, stand: number): number => Math.min(1, DEATH_CARRY / (endCarry(clip) * legOf(stand)));

/** Seconds from the death to the last frame of the rig's death clip, the pose it died in gone (shorter than the linger: nothing has sunk yet). */
export const deathClipEnd = (rig: CharacterRig): number => {
  const { clip, skip } = chosen.get(rig) ?? fallOf(rig);
  return Math.max(clip.cycle - skip, from.has(rig) ? GONE : 0);
};

/** The death clip has played to its last frame: the body lies still in it (ADR-0119 E0 holds it there). */
export const deathPosed = (rig: CharacterRig): boolean => rig.dying !== null && rig.dying >= deathClipEnd(rig);

/** The clip the figure falls with, chosen as its fall is first asked for; null for one killed while knocked down. */
export const fallClipOf = (rig: CharacterRig): BodyClip | null => {
  if (diedDown(rig)) return null;
  if (!chosen.has(rig)) chosen.set(rig, fallOf(rig));
  return chosen.get(rig)!.clip;
};

/** The whole figure as `clip` has it `t` seconds in, for its build: nothing of the pose it died in, the feet with the hips. */
export const layDeathClip = (rig: CharacterRig, clip: BodyClip, t: number): void => {
  const f = sampleBody(clip, t, false);
  const stand = rig.legL.position.y;
  const [share, leg] = [carryShare(clip, stand), legOf(stand)];
  const b = rig.body;
  const hip = new Vector3(0, stand, 0);
  b.rotation.copyFrom(f.chest.toEulerAngles());
  // About the hips, carried as far as the clip carries them.
  const carry = new Vector3(f.hips.x * share * leg, hipsOver(f.hips.y, stand) - stand, f.hips.z * share * leg);
  b.position.copyFrom(hip.subtract(hip.applyRotationQuaternion(f.chest)).add(carry));
  rig.head.rotation.copyFrom(f.head.toEulerAngles());
  const unlean = Quaternion.Inverse(f.chest);
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, 1, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, 1, unlean, 1);
  for (const e of [rig.elbowL, rig.elbowR]) e.rotation.y = e.rotation.z = 0;
  poseArms(rig, f, 1, 1);
  putOnToes(rig, 0);
};

/** Lays the death clip on a dying rig, after `animateRig` (which played the procedural fall). */
export const poseDeathFromClip = (rig: CharacterRig, dt = 0): void => {
  if (rig.dying === null) return;
  dropUpper(rig, dt);
  // Killed while knocked down (ADR-0125 etap 3b): it lies as the knockdown laid it (`poseKnockdown`), upright root and no lift.
  if (diedDown(rig)) {
    rig.root.rotation.x = 0;
    rig.root.position.y -= deathLift(rig.dying);
    return;
  }
  const clip = fallClipOf(rig)!;
  const { skip, feet } = chosen.get(rig)!;
  const stand = rig.legL.position.y;
  // The root stays upright: the clip turns the body down instead of the procedural tip of the root,
  // and lies on the ground without the lift that tip needed.
  rig.root.rotation.x = 0;
  rig.root.position.y -= deathLift(rig.dying);
  layDeathClip(rig, clip, rig.dying + skip);
  const own = ankles(rig);
  const died = from.get(rig);
  const cut = died?.cut;
  if (cut && cut.w > 0) stepCut(rig, cut, dt);
  const lifts = plantDying(rig, { clip, leg: legOf(stand), share: carryShare(clip, stand) }, feet, ((rig.dying + skip) / clip.cycle) * clip.frames, own, died?.feet ?? NOWHERE, cut?.w ?? 0);
  legsOnGround(rig, lifts);
  // Last: put where the feet stand, a thigh comes into a hand turned out of it before (G-2160).
  // It has the arms while the pose it died in goes, then lets them go: at once, a hand went 17 cm in a frame.
  if (cut && rig.dying < GONE) clearFallingArms(rig, 1 - smooth((rig.dying - FROM_HERE) / (GONE - FROM_HERE)), dt);
};
