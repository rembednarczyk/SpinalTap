import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { swingEnd } from "../melee-timing";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { fightFrame, fightWeight, layFight, mostAt, strikeTime } from "./fist-clips";
import { crouchStance, crouchUnder, standOn, stepUnder } from "./ground";
import { RIG_LEG, swing } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * The baton and the blade from Mixamo clips (ADR-0125 stage 2). Drawn, a figure stands as the axe
 * pack's fighter does (“standing idle”), the guard is its “standing block idle”, and the combo's
 * strikes are its swings for the baton (across, rising, overhead) and the sword pack's cuts for the
 * blade (down across, rising back, a wide sweep), without their left arm (it holds a shield there): the left hand keeps the stance's. Each
 * swing lands when the simulation's does (the end of the windup), as the fists' (`fist-clips.ts`).
 * The clips also tell how the fist holds the weapon: the handle along its knuckles (`rig.meleeGrip`).
 */

const smooth = (t: number): number => t * t * (3 - 2 * t);
const dir = (a: readonly number[], i: number): Vector3 => new Vector3(a[i]!, a[i + 1]!, a[i + 2]!);

/** Arm lengths of a weapon past the fist, to its tip (the clips' arms are unit segments, upper arm and forearm). */
const WEAPON = 1.2;

/**
 * How far ahead of the figure the weapon's tip is `t` seconds into a weapon clip. These fighters
 * face +Z as their files do (`fightFrame` with no turn): their swings carry the head round, so the
 * head's mean way (the fists' facing) is no measure of it.
 */
const tipAhead = (clip: BodyClip, t: number): number => {
  const f = fightFrame(clip, t, false, 0);
  const a = f.arms;
  const grip = f.grip ? dir(f.grip, 0) : Vector3.Zero();
  const tip = dir(a, 9).add(dir(a, 12)).add(dir(a, 15).scale(0.5)).add(grip.scale(WEAPON));
  return tip.applyRotationQuaternion(f.chest).z;
};

/** Seconds into a weapon clip where the blow lands: the weapon's tip furthest ahead. */
export const weaponImpactOf = (clip: BodyClip): number => mostAt(clip, (t) => tipAhead(clip, t));

/** The strikes of the combo, light ones then the heavy finisher: the baton's from the axe pack, the blade's from the sword pack. */
const STRIKES = {
  baton: [BODY_CLIPS.batonSide, BODY_CLIPS.batonRise, BODY_CLIPS.batonDown],
  blade: [BODY_CLIPS.bladeCut, BODY_CLIPS.bladeRise, BODY_CLIPS.bladeSweep],
} as const;
const IMPACT = new Map<BodyClip, number>([...STRIKES.baton, ...STRIKES.blade].map((c) => [c, weaponImpactOf(c)]));

/** The clip of strike `strike` of a weapon's combo (the third and later the finisher). */
export const weaponStrikeOf = (blade: boolean, strike: number): BodyClip => {
  const set = blade ? STRIKES.blade : STRIKES.baton;
  return set[Math.min(set.length - 1, Math.max(0, strike))]!;
};

/** Seconds of a weapon clip played after its blow at most. */
const TAIL = 0.3;
/**
 * The most (radians) the chest may have turned from the stance's where a swing's clip stops. The
 * ease back to the stance slerps the short way round; a follow-through turned further (the rising
 * baton's faces back 0.5 s after its blow) would have it flip to the other way mid-ease, or spin on
 * round (PR #1778 review).
 */
const TURN_MOST = 2.6;
const STANCE = Array.from({ length: BODY_CLIPS.meleeIdle.frames }, (_, f) => sampleBody(BODY_CLIPS.meleeIdle, (f * BODY_CLIPS.meleeIdle.cycle) / BODY_CLIPS.meleeIdle.frames, true).chest);
const apart = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b))));

/** Seconds of `clip` played after its blow at `hit`: up to TAIL, and only while its chest stays within TURN_MOST of the stance's. */
export const weaponTailOf = (clip: BodyClip, hit: number): number => {
  const step = clip.cycle / clip.frames;
  let t = 0;
  while (t + step <= TAIL + 1e-9) {
    const chest = sampleBody(clip, hit + t + step, false).chest;
    if (STANCE.some((s) => apart(s, chest) > TURN_MOST)) break;
    t += step;
  }
  return t;
};
const TAILS = new Map<BodyClip, number>([...IMPACT].map(([c, hit]) => [c, weaponTailOf(c, hit)]));
/** Where the ankles stand as strike `strike` of a weapon's combo lands, in the figure's frame (m; left, right), on legs `hip` out from the middle and as long as `thigh` and `shin`. */
export const weaponFeetAt = (blade: boolean, strike: number, hip: number, thigh: number, shin: number): readonly [Vector3, Vector3] => {
  const clip = weaponStrikeOf(blade, strike);
  const { legs, hips, chest } = fightFrame(clip, IMPACT.get(clip) ?? weaponImpactOf(clip), false, 0);
  const bone = (at: number, long: number): Vector3 => dir(legs, at + 3).subtractInPlace(dir(legs, at)).normalize().scaleInPlace(long);
  const foot = (at: number, out: number): Vector3 => bone(at, thigh).addInPlace(bone(at + 3, shin)).addInPlace(hips.scale(RIG_LEG)).addInPlace(new Vector3(out, 0, 0).applyRotationQuaternion(chest));
  return [foot(0, -hip), foot(12, hip)];
};
/** Seconds the swing eases in over the stance, and out at its end (the clips follow through far round). */
const EASE_IN = 0.08;
const EASE_OUT = 0.2;
/** A longer recovery's gives way slower, from this long after the blow, over at most this (s): over 0.2 s a baton's took the wrists back 20 to 26 cm in a frame (G-2071). */
const FOLLOW = 0.06;
const EASE_OUT_MOST = 0.3;
/** Seconds a swing of `recovery` gives way to the stance over. */
export const weaponEaseOut = (recovery: number): number => Math.max(EASE_OUT, Math.min(EASE_OUT_MOST, recovery - FOLLOW));

/**
 * Where in its clip a weapon's swing is `elapsed` seconds in: the windup as the fists'
 * (`strikeTime`), then over the rest of the swing the clip's follow-through as far as
 * `weaponTailOf` lets it go.
 */
export const weaponStrikeTime = (clip: BodyClip, elapsed: number, windup: number, recovery: number): number => {
  const hit = IMPACT.get(clip) ?? weaponImpactOf(clip);
  if (elapsed < windup) return strikeTime(clip, elapsed, windup, recovery, hit);
  const span = Math.max(1e-3, swingEnd(windup, recovery) - windup);
  return hit + (TAILS.get(clip) ?? weaponTailOf(clip, hit)) * Math.min(1, (elapsed - windup) / span);
};

/**
 * The weapon in the fist as a frame of a clip holds it, in the forearm's frame: the handle (the
 * model's -Y at rest, `weapon-mount.ts`) along the knuckles, the edge (its -Z) the way the hand
 * points. Null for a clip without the knuckles.
 */
export const gripTurn = (f: BodyFrame): Quaternion | null => {
  if (!f.grip) return null;
  const a = f.arms;
  const upper = swing(dir(a, 9));
  const lower = swing(dir(a, 12).applyRotationQuaternion(Quaternion.Inverse(upper)));
  const toFore = Quaternion.Inverse(upper.multiply(lower));
  const g = dir(f.grip, 0).applyRotationQuaternion(toFore).normalize();
  const h = dir(a, 15).applyRotationQuaternion(toFore);
  const edge = h.subtract(g.scale(Vector3.Dot(h, g)));
  // A hand straight along the handle (it never is in a fist) leaves the edge where the forearm's frame has it.
  if (edge.lengthSquared() < 1e-6) edge.set(0, 0, -1);
  edge.normalize();
  const y = g.negate();
  const z = edge.negate();
  return Quaternion.RotationQuaternionFromAxis(Vector3.Cross(y, z), y, z);
};

/** The grip being laid this frame: each layer turns it `w` of the way to its own. */
interface GripMix {
  turn: Quaternion | null;
  weight: number;
  /** The body's and the head's turns before the clips: every layer is laid over these (`LayOptions.over`). */
  readonly over: { readonly body: Quaternion; readonly head: Quaternion };
  /** The chest the layers so far turn the body to standing, over `over.body`: a blow is thrown from it (`FightLay.blow`). */
  stance: Quaternion;
}

const layMelee = (rig: CharacterRig, mix: GripMix, clip: BodyClip, t: number, w: number, still: number, loop: boolean, left = 1, blow = false): number => {
  if (w < 1e-3) return 0;
  const f = sampleBody(clip, t, loop);
  const turn = gripTurn(f);
  // As much as the right arm takes of the clip (`layFight` lays the arms at w²).
  if (turn) {
    mix.turn = mix.turn ? Quaternion.Slerp(mix.turn, turn, w * w) : turn;
    mix.weight = Math.max(mix.weight, w * w);
  }
  const x = layFight(rig, clip, t, w, still, 1, loop, left, 0, { frame: f, over: mix.over, blow: blow ? mix.stance.clone() : undefined });
  mix.stance = Quaternion.Slerp(mix.stance, f.chest, w);
  return x;
};

/**
 * The melee weapon's clips over the rig (ADR-0125 stage 2): the stance, the guard over it and a
 * swing over both, as `poseFists`. `still` is 1 standing and 0 on the move; `down` how far down the
 * crouch has the hips. Sets `rig.meleeGrip`; returns the hips' sideways shift laid on.
 */
export const poseMelee = (rig: CharacterRig, still: number, down: number): number => {
  const w = fightWeight(rig, false);
  rig.meleeGrip = null;
  if (w < 1e-3) return 0;
  const under = stepUnder(rig, still);
  const crouch = crouchUnder(rig, down);
  const mix: GripMix = { turn: null, weight: 0, over: { body: rotationOf(rig.body).clone(), head: rotationOf(rig.head).clone() }, stance: Quaternion.Identity() };
  let x = layMelee(rig, mix, BODY_CLIPS.meleeIdle, rig.time, w, still, true);
  x += layMelee(rig, mix, BODY_CLIPS.meleeGuard, rig.time, w * smooth(Math.min(1, Math.max(0, rig.guard))), still, true);
  const sw = rig.swing;
  if (sw) {
    const end = swingEnd(sw.windup, sw.recovery);
    const ease = Math.min(1, sw.elapsed / EASE_IN, (end - sw.elapsed) / weaponEaseOut(sw.recovery));
    const clip = weaponStrikeOf(rig.blade, sw.strike);
    const t = weaponStrikeTime(clip, sw.elapsed, sw.windup, sw.recovery);
    // The sword pack's left arm holds a shield: the blade's cuts leave it to the stance.
    x += layMelee(rig, mix, clip, t, w * smooth(Math.max(0, ease)), still, false, rig.blade ? 0 : 1, true);
  }
  // The clips' hips are told from their mean: standing, the boots hung 3 to 9 cm over the ground (G-2072); down into a crouch as the fists.
  standOn(rig, under, w * still, still);
  crouchStance(rig, crouch, w * still);
  if (mix.turn) rig.meleeGrip = { turn: mix.turn, weight: mix.weight };
  return x;
};
