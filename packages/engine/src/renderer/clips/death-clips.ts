import type { Vec3 } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import { clearFallingArms } from "../arm-clear";
import { deathLift } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { putOnToes } from "../toes-up";
import type { BodyClip } from "./body-clip";
import { crouchShown } from "./crouch-clips";
import { type Cut, cutHere, stepCut } from "./cut-blow";
import { type Fall, fallFrame, fallFrom, onSide, overAt, slipAt, turnedOver } from "./death-falls";
import { type Ankles, type Lies, ONE_BY_ONE, sitFeet, type Stood, type LastShown, bearOnGround, bootsBear, crouchedBear, giveWay, handsUp, heelDown, legsOnGround, letFeet, letsToes, liesAt, seatBear, settles, sinkEvenly, stepFeet, swingHands } from "./death-feet";
import { sunkBy } from "./full-feet";
import { backOf, keepBack } from "./full-pose";
import { fullClears } from "./full-share";
import { ankleOf, hipsAt, legOver } from "./ground";
import { diedDown } from "./knockdown-clips";
import { hipsOver, legOf, smooth } from "./lay-frame";
import { raiseLying } from "./lying-lift";
import { poseLeg } from "./leg-pose";
import { poseArms, rotationOf } from "./pose-lay";
import { solesOf } from "../soles";
import { dropUpper } from "./upper-clips";

/*
 * Deaths from Mixamo clips (ADR-0090, the user's clips of 18.11) in place of the procedural fall
 * backwards: hit from the front a figure falls on its back (“Death”), from behind on its face
 * (“Death From The Back”), in the head on its back and over to the side (“Death From Front
 * Headshot”). The way comes from the last hit before the death (`noteHit`, the flinch's `at`
 * and `head`); none, the front. The clip lays the whole body (the torso turned about the hips,
 * the hips carried as in the clip, along the ground at most `Fall.carry`), the root stays upright;
 * the procedural fall still sets where the root lies and its sinking out of view at the end.
 */

export { DEATH_CARRY } from "./death-falls";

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

/** The death clip of the figure's last hit, by the way it came (also without a hit, from the front) and whether the figure is crouched. */
export const deathClipOf = (rig: CharacterRig): BodyClip => fallFrom(rig, lastHitOf(rig), crouchShown(rig) > CROUCHED).clip;
/** Crouched from this much of the crouch on (`crouchShown`). */
const CROUCHED = 0.5;

/** Seconds the pose it died in gives way to the fall over. */
const FROM_HERE = 0.2;
/** The same of one crouched, whose folded legs have further to go: a joint went 16 cm in a frame. */
const UNFOLDS = 0.33;
/** None of it is left this long after, however far he had to go. */
const GONE = 0.4;
/** The pose each figure died in. */
interface Died {
  readonly cut: Cut;
  /** How high its hips were in it but for what its walk had them lower (`sunk`, m), and how much of its clip's back showed: the fall goes on from there. */
  readonly hips: number;
  readonly sunk: number;
  readonly back: readonly number[];
  /** Where the hips and the feet were in it, in the root's frame, and whether it was crouched. */
  readonly at: Vector3;
  readonly stood: Stood;
  readonly crouched: boolean;
  /** How high the model's own hips were (m). */
  readonly high: number;
  readonly last: LastShown;
}
const from = new WeakMap<CharacterRig, Died>();
/** Where the hips' middle is in the root's frame. */
const hipsIn = (rig: CharacterRig): Vector3 => new Vector3(0, rig.legL.position.y, 0).applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position);
/**
 * The figure dies as it is posed now: ask before its death starts. The clips fall from an upright
 * stand; killed as he reeled, he was stood up straight in a frame and fell from there (G-2071).
 */
export const dieFromHere = (rig: CharacterRig): void => {
  if (rig.dying !== null || rig.knockout > 0 || rig.carried > 0) return;
  chosen.delete(rig);
  const sunk = fullClears(rig) ? sunkBy(rig) : 0;
  const hips = hipsAt(rig) + sunk;
  const crouched = crouchShown(rig) > CROUCHED;
  from.set(rig, { cut: { ...cutHere(rig, crouched ? UNFOLDS : FROM_HERE, GONE), struck: hips }, hips, sunk, back: fullClears(rig) ? backOf(rig) : [], at: hipsIn(rig), stood: { ankles: [ankleOf(rig, 0).clone(), ankleOf(rig, 1).clone()], boots: [legOver(rig, 0).boot, legOver(rig, 1).boot], first: null }, crouched, high: liesAt(rig).hips, last: { hips: liesAt(rig).hips, arms: null } });
};
/**
 * A walk with every bone of its clip has the hips 5 cm lower, which is no giving way: taken for it, the fall began a third
 * of a second in, 3 m/s to the side, and a hand went 12 cm in a frame. They come up again over so long, and the knees with them.
 */
const COMES_UP = 0.6;
/** He gives further than he was already down by this share of it, in the same fade: from as low as he was the knees took 6 frames to go. */
const GIVES = 0.5;
/** The idles stand with the hips up to so far down (m): nobody in them is low yet, and his clip is played from its beginning. */
const IDLES = 0.08;
/** How far the clip's hips are to be down as the fall begins (m), of a figure whose own are `low` down. */
const givenAt = (low: number): number => (1 + GIVES) * Math.max(0, low - IDLES * Math.max(0, 1 - low / (3 * IDLES)));
/** Seconds into the clip its hips have come down to `hips` (m over the ground, `stand` upright). */
const downTo = ({ clip, downFrom }: Fall, hips: number, stand: number): number => {
  let f = Math.round((downFrom * clip.frames) / clip.cycle);
  while (f < clip.frames - 1 && hipsOver(clip.hips[f * 3 + 1]!, stand) > hips) f++;
  return (f * clip.cycle) / clip.frames;
};

/** One crouched goes down over its knees at this pace of its clip's for so long (s): it is a short way, and it was on its face in a third of a second. */
const [SINKS, SINKING] = [0.5, 0.4] as const;
/** Seconds into its clip a figure is, so long after its death. */
const clipAt = ({ fall, skip, at }: Falling, dying: number): number => skip + dying - (at && fall.kneels ? (1 - SINKS) * Math.min(dying, SINKING) : 0);

/** A figure's own fall. */
export interface Falling {
  readonly fall: Fall;
  /** Seconds of the clip left out: he is that low already. */
  readonly skip: number;
  /** Where the hips of one crouched were along the ground (m, the root's frame): it falls from there; null: from where the clip stands. */
  readonly at: { readonly x: number; readonly z: number } | null;
}
const chosen = new WeakMap<CharacterRig, Falling>();
/** The other foot further ahead than this (m), the clip is turned over: it starts with the left one ahead. */
const OTHER_FOOT = 0.06;
const fallOf = (rig: CharacterRig): Falling => {
  // Killed while knocked down it settles as the knockdown has it, over as long as the whole clip.
  const died = diedDown(rig) ? undefined : from.get(rig);
  const fall = fallFrom(rig, lastHitOf(rig), died?.crouched ?? false);
  if (!died) return { fall, skip: 0, at: null };
  const stand = rig.legL.position.y;
  const low = Math.max(0, stand - died.hips);
  // One crouched goes down by a crouched clip from as low as it is: any further, it was on its face in a tenth of a second.
  const skip = downTo(fall, stand - (fall.downFrom > 0 ? low : givenAt(low)), stand);
  const [left, right] = died.stood.ankles;
  return { fall: fall.way !== "side" && right.z - left.z > OTHER_FOOT ? turnedOver(fall) : fall, skip, at: died.crouched ? { x: died.at.x, z: died.at.z } : null };
};

/** How high the hips of the figure's own legs are: a dressed model's may be a third longer than the rig's (G-2211). */
const ownHips = (rig: CharacterRig): number => solesOf(rig).feet[0].hip.y;

/** The clip's hips (x and z, m, unmirrored) on legs of `leg`, from where the fall begins, and how much too far over the ground they are at its end: what is over its `carry` from the root. */
const carryOf = ({ fall: { clip, mirror, carry }, skip, at }: Falling, leg: number): { readonly from: readonly [number, number]; readonly over: readonly [number, number] } => {
  const [a, b] = [Math.round((skip * clip.frames) / clip.cycle) * 3, (clip.frames - 1) * 3];
  const from = at ? ([clip.hips[a]! * leg, clip.hips[a + 2]! * leg] as const) : ([0, 0] as const);
  const [x, z] = [clip.hips[b]! * leg - from[0] + (mirror ? -1 : 1) * (at?.x ?? 0), clip.hips[b + 2]! * leg - from[1] + (at?.z ?? 0)];
  const over = Math.max(0, 1 - carry / Math.hypot(x, z));
  return { from, over: [x * over, z * over] };
};

/** Lying, the hips are as high as a clip has them on any legs (`hipsOver`); over the second share of their standing height they are as high as the figure's own legs carry them. */
const CARRIES = { lying: 0.3, own: 0.5 } as const;
/** Down on its face it lies with its head back (radians, at the neck): a stooped back has the head of an old one 7 cm in the ground. */
const CHIN = 0.35;
/** The trunk lies under the first cosine of its lean, and over the second it is up. */
const SITS = { lying: 0.3, up: 0.6 } as const;

/** Seconds from the death to the last frame of the rig's death clip, the pose it died in gone (shorter than the linger: nothing has sunk yet). */
export const deathClipEnd = (rig: CharacterRig): number => {
  const falling = chosen.get(rig) ?? fallOf(rig);
  const whole = falling.fall.clip.cycle - falling.skip;
  return Math.max(whole + (falling.skip + whole - clipAt(falling, whole)), from.has(rig) ? GONE : 0);
};

/** The death clip has played to its last frame: the body lies still in it (ADR-0119 E0 holds it there). */
export const deathPosed = (rig: CharacterRig): boolean => rig.dying !== null && rig.dying >= deathClipEnd(rig);

/** The fall of the figure, chosen as it is first asked for; null for one killed while knocked down. */
export const fallingOf = (rig: CharacterRig): Falling | null => {
  if (diedDown(rig)) return null;
  if (!chosen.has(rig)) chosen.set(rig, fallOf(rig));
  return chosen.get(rig)!;
};

/** The whole figure as its fall has it `t` seconds into the clip, for its build: nothing of the pose it died in, the feet with the hips. Returns where the clip has the ankles, and how much the feet carry the hips yet (0..1). */
export const layDeathClip = (rig: CharacterRig, falling: Falling, t: number): { readonly feet: Ankles; readonly carried: number } => {
  const { fall, at } = falling;
  const f = fallFrame(fall, t);
  const [stand, stands] = [rig.legL.position.y, ownHips(rig)];
  const leg = legOf(stands);
  const b = rig.body;
  const hip = new Vector3(0, stand, 0);
  b.rotation.copyFrom(f.chest.toEulerAngles());
  const up = hip.applyRotationQuaternion(f.chest);
  // About the hips, carried as far as the clip carries them from where it begins, but for what is too far.
  const { from: began, over } = carryOf(falling, leg);
  const slipped = slipAt(fall, t, falling.skip);
  const high = hipsOver(f.hips.y, stand);
  const carry = new Vector3((at?.x ?? 0) + f.hips.x * leg - (fall.mirror ? -1 : 1) * (began[0] + over[0] * slipped), high, (at?.z ?? 0) + f.hips.z * leg - began[1] - over[1] * slipped);
  b.position.copyFrom(carry.subtract(up));
  const carried = smooth((high / stand - CARRIES.lying) / (CARRIES.own - CARRIES.lying));
  // The model's own hips are where the clip has them, not the rig's under them: leaning, they were 10 cm further on, and a kneeling leg bent after its foot.
  // Sitting down to the ground as well: with its trunk still up, one hit from the front hung 30 cm over it for a fifth of a second.
  const above = (stands - stand) / stand;
  const sits = fall.levels ? 1 : Math.max(carried, smooth((up.y / stand - SITS.lying) / (SITS.up - SITS.lying)));
  b.position.addInPlaceFromFloats(-above * up.x, carried * (hipsOver(f.hips.y, stands) - high) - sits * above * up.y, -above * up.z);
  raiseLying(rig, fall.lies);
  const face = fall.kneels ? Quaternion.RotationAxis(Vector3.RightReadOnly, -CHIN * (1 - carried)) : Quaternion.Identity();
  rig.head.rotation.copyFrom(face.multiply(f.head).toEulerAngles());
  const unlean = Quaternion.Inverse(f.chest);
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, 1, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, 1, unlean, 1);
  for (const e of [rig.elbowL, rig.elbowR]) e.rotation.y = e.rotation.z = 0;
  poseArms(rig, f, 1, 1);
  putOnToes(rig, 0);
  // Down over its knees the foot ahead is from the first where it will kneel, and the one behind comes there as it drags after the hips.
  const first = fall.kneels ? 1 - slipped : 0;
  const ankle = (i: number): Vector3 => {
    const early = i < 12 === fall.mirror ? 0 : first;
    return new Vector3(carry.x + f.legs[i]! * leg - (fall.mirror ? -1 : 1) * over[0] * early, 0, carry.z + f.legs[i + 2]! * leg - over[1] * early);
  };
  return { feet: [ankle(6), ankle(18)], carried };
};

const ends = new WeakMap<Falling, Lies>();
/** How the trunk lies once the fall is over. Poses the figure as it lies: ask before it is posed for the frame. */
const endOf = (rig: CharacterRig, falling: Falling): Lies => {
  let lies = ends.get(falling);
  if (!lies) {
    layDeathClip(rig, falling, falling.fall.clip.cycle);
    ends.set(falling, (lies = liesAt(rig)));
  }
  return lies;
};

/** How high the feet go over the ground while a fall is shortened, by `SHORTER` (m) and more. */
const [SLIPS_OVER, SHORTER] = [0.05, 0.2];
/** How high they go as one crouched falls (m). */
const LETS_OVER = 0.065;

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
  const falling = fallingOf(rig)!;
  const t = clipAt(falling, rig.dying);
  // The root stays upright: the clip turns the body down instead of the procedural tip of the root,
  // and lies on the ground without the lift that tip needed.
  rig.root.rotation.x = 0;
  rig.root.position.y -= deathLift(rig.dying);
  const { kneels, way } = falling.fall;
  const [aside, back] = [way === "side", way === "crouchFront"];
  const lies = kneels || aside || back ? endOf(rig, falling) : null;
  const { feet, carried } = layDeathClip(rig, falling, t);
  const died = from.get(rig);
  const cut = died?.cut;
  // The hips never come up over where they were.
  if (died) rig.body.position.y -= Math.max(0, hipsAt(rig) - died.hips);
  if (died) rig.body.position.y -= died.sunk * (1 - smooth(rig.dying / COMES_UP));
  if (cut && cut.w > 0) stepCut(rig, cut, dt);
  if (lies && died?.crouched && kneels) sinkEvenly(rig, died.high, lies, died.last, rig.dying);
  // One crouched is down before a foot could step: but for the knee it goes down over, both are off the ground while the pose it died in goes.
  const lets = LETS_OVER * 4 * (cut?.w ?? 0) * (1 - (cut?.w ?? 0));
  const steps = !died ? [0, 0] : died.crouched ? (kneels ? letFeet(rig, died.stood, feet, rig.dying) : back ? sitFeet(rig, died.stood, rig.dying) : [lets, lets]) : stepFeet(rig, died.stood, feet, rig.dying, carried, aside ? ONE_BY_ONE : undefined);
  // Down over its knees it slips on them, and aside not before it sits: with its feet up it hung in the air.
  const slips = kneels || back ? 0 : (aside ? onSide(rotationOf(rig.body)) : 1) * SLIPS_OVER * overAt(falling.fall, t) * Math.min(1, Math.hypot(...carryOf(falling, legOf(ownHips(rig))).over) / SHORTER);
  if (lies) bearOnGround(rig, lies, aside || back ? seatBear(rig) : died?.crouched ? crouchedBear(rig.dying) : bootsBear(rig), kneels, died?.crouched && kneels ? settles(rig.dying) : 1);
  if (died?.crouched && dt > 0) giveWay(rig, died.last, dt);
  legsOnGround(rig, 1, [Math.max(slips, steps[0]!), Math.max(slips, steps[1]!)], !kneels ? 0 : died?.crouched ? letsToes(rig.dying) : 1);
  if (aside) {
    heelDown(rig, seatBear(rig));
    handsUp(rig, onSide(rotationOf(rig.body)));
  }
  // On its face a hand under it had its thumb 7 cm in the ground.
  if (kneels) handsUp(rig, 1 - carried);
  if (died) keepBack(rig, died.back, 1 - smooth(rig.dying / FROM_HERE));
  // Out of the thigh that comes ahead past a hand swinging back (G-2160): it has the arms while the pose it died in
  // goes, then lets them go; at once, a hand went 17 cm in a frame.
  if (cut && rig.dying < GONE) clearFallingArms(rig, 1 - smooth((rig.dying - FROM_HERE) / (GONE - FROM_HERE)), dt);
  if (died?.crouched && dt > 0 && rig.dying < 2 * GONE) swingHands(rig, died.last, dt);
};
