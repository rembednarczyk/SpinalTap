import type { MeleeMove, Transform } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig, Swing } from "../character-rig";
import { closeHand } from "../finger-pose";
import { npcBlowEase, swingEnd } from "../melee-timing";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mirrorFrame, sampleBody } from "./body-sample";
import { UPRIGHT, fightFrame, fightWeight, layFight, mostAt, npcBlowClip, strikeTime } from "./fist-clips";
import { offToes } from "../toes-up";
import { footUnder, standOn } from "./ground";
import { freeHips } from "./full-pose";
import { poseLeg } from "./leg-pose";
import { layPose, rotationOf } from "./pose-lay";
import { outOfLanding } from "./roll-at";
import { rollWeight } from "./roll-clips";
import { endTaunt } from "./taunt-clip";

/*
 * The blows outside the combo and the sidestep dodge from Mixamo clips (ADR-0125 4b2a). The heavy
 * blow of a held button is the uppercut that ends “Knee Jabs To Uppercut”; her kick is “Flying Kick”,
 * off the ground and at a sprint alike (the user's choice of 1.01.2027, G-2368), and an NPC's from
 * where it stands “Roundhouse Kick”. Each is cut to its blow (`tools/animations/manifest.json`), strikes along +Z in
 * its file and is timed for the limb to be furthest out when the simulation lands it. A kick has
 * the legs, so it plays on whoever kicks, a gunner whose magazine ran dry too: its arms keep the gun.
 */

export type MoveClipId = "uppercut" | "kickRound" | "kickFlying";

/** The clip of a move: `own` the player's (she kicks at a sprint), `air` begun off the ground. */
export const moveClipOf = (move: MeleeMove, own: boolean, air: boolean): MoveClipId => {
  if (move === "heavy") return "uppercut";
  return own || air ? "kickFlying" : "kickRound";
};

/** A leg joint of a frame in the figure's frame, the hips' shift with it (leg lengths). */
const legAt = (f: BodyFrame, joint: number): Vector3 => new Vector3(f.legs[joint * 3]!, f.legs[joint * 3 + 1]!, f.legs[joint * 3 + 2]!).addInPlace(f.hips);
const ANKLE_L = 2;

/** The right fist of a frame against its shoulder (each of the arm's bones 1 long), in the figure's frame. */
const rightFist = (id: MoveClipId, t: number): Vector3 => {
  const f = fightFrame(BODY_CLIPS[id], t, false, 0);
  const dir = (i: number): Vector3 => new Vector3(f.arms[i]!, f.arms[i + 1]!, f.arms[i + 2]!).applyRotationQuaternion(f.chest);
  return dir(9).addInPlace(dir(12));
};

/** How far out ahead the striking limb is `t` seconds into its clip: the left foot, the right fist on its way up (after it, it only comes back to the guard). */
const strikeOut = (id: MoveClipId, t: number): number => {
  if (id === "uppercut") {
    const fist = rightFist(id, t);
    const step = BODY_CLIPS.uppercut.cycle / BODY_CLIPS.uppercut.frames;
    return fist.y > rightFist(id, t - step).y ? fist.z : -Infinity;
  }
  const at = fightFrame(BODY_CLIPS[id], t, false, 0);
  // The flying kick's own way ahead is not played (`poseMove`): the leg alone tells.
  const f = id === "kickFlying" ? { ...at, hips: Vector3.Zero() } : at;
  return legAt(f, ANKLE_L).z;
};

/** Seconds into each clip where its blow lands: the limb furthest out. */
export const MOVE_IMPACT: Readonly<Record<MoveClipId, number>> = {
  uppercut: mostAt(BODY_CLIPS.uppercut, (t) => strikeOut("uppercut", t)),
  kickRound: mostAt(BODY_CLIPS.kickRound, (t) => strikeOut("kickRound", t)),
  kickFlying: mostAt(BODY_CLIPS.kickFlying, (t) => strikeOut("kickFlying", t)),
};

/**
 * Where in its clip a move is `elapsed` seconds in: the windup plays the clip up to the blow, the
 * recovery the rest of it, so the blow lands at `windup`, as the simulation's does.
 */
export const moveTime = (id: MoveClipId, elapsed: number, windup: number, recovery: number): number => {
  const clip: BodyClip = BODY_CLIPS[id];
  const hit = MOVE_IMPACT[id];
  if (elapsed < windup) return hit * (elapsed / Math.max(1e-3, windup));
  const after = swingEnd(windup, recovery) - windup;
  return hit + (clip.cycle - hit) * Math.min(1, (elapsed - windup) / Math.max(1e-3, after));
};

/** What the body is in that leaves it no move of its own: a takedown's grab, a ladder, a car, a knockout, death, a throw by a car. */
const taken = (t: Transform): boolean =>
  t.grab !== undefined || t.climb !== undefined || t.car !== undefined || t.seat !== undefined || !!t.unconscious || !!t.dead || t.struck !== undefined;

/**
 * What ends a swing on screen: the simulation has none under way (a conversation, the weapon put away, a shop: whatever
 * `melee-system` ends it for), or the body is `taken`. A stagger says so itself, `startStagger`.
 */
export const endsSwing = (t: Transform): boolean => t.moves?.blow === false || taken(t);

/** The dodge under way per figure (`Transform.moves.dodge`): the seconds into it and its side; none outside one. */
const dodges = new WeakMap<CharacterRig, { readonly t: number; readonly side: 1 | -1 }>();

/** The figure's dodge from its transform (the side it began to kept, however she turns in it), and the swing the state it is in ends. */
export const takeMoves = (rig: CharacterRig, t: Transform): void => {
  const dodge = t.moves?.dodge;
  if (dodge && !taken(t)) dodges.set(rig, { t: dodge.t, side: dodges.get(rig)?.side ?? dodge.side });
  else dodges.delete(rig);
  if (endsSwing(t)) rig.swing = null;
  if (taken(t)) endTaunt(rig);
};

/** Seconds a move takes to come in over the pose under it, and to give way at its end. */
const EASE_IN = 0.1;
/** Her kick at a sprint, from a stride far off its first pose: in the tenth of a second a leg went 30 cm in a frame (G-2368). */
const HOP_IN = 0.2;
/** How long a move takes to come in (s): a kick begun off the ground (`air`) has the jump's pose under it, not the stride's. */
export const moveInto = (id: MoveClipId, air: boolean | undefined): number => (id === "kickFlying" && !air ? HOP_IN : EASE_IN);
const EASE_OUT = 0.22;
/** The uppercut gives way sooner: its fist up over the blow, she goes back to the stance all the rest of the recovery. */
const UPPERCUT_OUT = 0.5;
/** A flying kick lands: seconds after its blow from which only as much of it stays as she is off the ground. */
const AIR_OUT = 0.1;

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** How much of the figure a move has `elapsed` seconds in (0..1), `air` of the way off the ground (0..1). */
export const moveEase = (id: MoveClipId, elapsed: number, windup: number, recovery: number, air: number, into = EASE_IN): number => {
  const left = swingEnd(windup, recovery) - elapsed;
  const ease = smooth(Math.min(elapsed / into, left / (id === "uppercut" ? UPPERCUT_OUT : EASE_OUT)));
  return ease * (id === "kickFlying" ? Math.max(air, 1 - smooth((elapsed - windup) / AIR_OUT)) : 1 - air);
};

/** Her kick at a sprint pushes off the ground, for the eye alone: this long after it begins, down again this long after the blow (s), so high (m). */
const HOP = { from: 0.06, after: 0.24, high: 0.16 } as const;
/** How far up that has her `elapsed` seconds into the kick (0..1), the most as the blow lands. */
export const hopAt = (elapsed: number, windup: number): number => {
  const k = (elapsed - HOP.from) / (windup + HOP.after - HOP.from);
  return k > 0 && k < 1 ? 4 * k * (1 - k) : 0;
};
/** The same in metres of a swing: none of one begun off the ground, whose jump is the simulation's. */
export const hopOf = (sw: { readonly move?: MeleeMove; readonly own?: boolean; readonly air?: boolean; readonly elapsed: number; readonly windup: number } | null): number =>
  sw?.move === "kick" && sw.own && !sw.air ? HOP.high * hopAt(sw.elapsed, sw.windup) : 0;

/** None in a dodge's roll, whose clip has all of her: a heavy blow begun in one comes as she comes up (G-2371); the simulation begins no kick in it. */
const moveWeight = (rig: CharacterRig, sw: Swing, id: MoveClipId): number => {
  if (rig.dying !== null) return 0;
  return moveEase(id, sw.elapsed, sw.windup, sw.recovery, Math.max(rig.airBlend, hopOf(sw) / HOP.high), moveInto(id, sw.air)) * (1 - rig.climbBlend) * (1 - rig.knockout) * (1 - rollWeight(rig.roll, rig.full));
};

/**
 * Brings the lower foot up to the ground from under it, as far as he stands (`still`): the rig's legs are not the clip's
 * figure's, whose bent knees leave it some centimetres under. All of what the move put it there by, from its first frame:
 * the stance under it has the hips down already (`before`, the `footUnder` of the pose it is laid on).
 */
const plant = (rig: CharacterRig, before: number, w: number, still: number): void => {
  rig.body.position.y += Math.max(0, footUnder(rig) - Math.max(0, before) * (1 - w)) * still;
};

/** How much of the clip's lean an NPC's kick on the run keeps: kicked from a stand it leans far back, as nobody who runs on does. */
const RUN_LEAN = 0.35;

/**
 * The heavy blow or the kick under way, over the stance (`poseFists`) or a gunner's pose. `still` is
 * 1 standing and 0 on the move, `down` how far down the crouch has the hips. An NPC
 * kicking on the run has only the kicking leg of the clip: the other runs on under it. Returns the hips' sideways shift.
 */
export const poseMove = (rig: CharacterRig, still: number, down: number): number => {
  const sw = rig.swing;
  if (!sw?.move) return 0;
  // Off the ground or on it for good at its start: a kick landed mid-way stays the flying one.
  sw.air ??= rig.lastAir !== null;
  const id = moveClipOf(sw.move, sw.own ?? false, sw.air);
  const w = moveWeight(rig, sw, id);
  if (w < 1e-3) return 0;
  const t = moveTime(id, sw.elapsed, sw.windup, sw.recovery);
  const under = footUnder(rig);
  if (id === "uppercut") {
    const shift = layFight(rig, BODY_CLIPS.uppercut, t, w, still, 1 - Math.min(1, Math.max(0, down)), false, 1, 0, { over: UPRIGHT });
    plant(rig, under, w, still);
    return shift;
  }
  const flying = id === "kickFlying";
  const f = fightFrame(BODY_CLIPS[id], t, false, 0);
  const chest = flying ? f.chest : Quaternion.Slerp(Quaternion.Identity(), f.chest, RUN_LEAN + (1 - RUN_LEAN) * still);
  // The simulation's jump carries the hips; a gun in the hands stays there.
  const arms = rig.melee ? 1 : 0;
  const x = layPose(rig, { ...f, chest, hips: flying ? Vector3.Zero() : f.hips }, w, [arms, arms], true, { legs: false, over: UPRIGHT });
  const unlean = Quaternion.Inverse(rotationOf(rig.body));
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, w, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, w * (flying ? 1 : still), unlean, 1);
  if ((flying && !sw.air) || outOfLanding.has(sw)) freeHips(rig, w);
  offToes(rig, w * (flying ? 1 : still));
  if (!flying) plant(rig, under, w, still);
  rig.body.position.y += hopOf(sw) * (1 - rig.airBlend);
  return x;
};

/**
 * An NPC's blow of the fists (ADR-0125 4b2b1, `npcBlowClip`) over its stance or its gunner's pose: a
 * gunner whose magazine ran dry throws it with the left fist off the gun, which the right hand keeps,
 * lowered (`poseWeaponArms`). His legs come in only as he stops (`still`), the hips' drop at once, so
 * the lower foot is kept on the ground however fast he came.
 * Returns the hips' sideways shift.
 */
export const poseNpcBlow = (rig: CharacterRig, still: number, down: number): number => {
  const sw = rig.swing;
  if (!sw || sw.nth === undefined || rig.dying !== null) return 0;
  const free = (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout);
  // A baton or a blade has clips of its own (`poseMelee`): `fightWeight` gives it none.
  const w = npcBlowEase(sw.elapsed, sw.windup, sw.recovery) * (rig.melee ? fightWeight(rig) : rig.aiming ? free : 0);
  if (w < 1e-3) return 0;
  const clip = npcBlowClip(sw.nth);
  const under = Math.max(0, footUnder(rig));
  const x = layFight(rig, clip, strikeTime(clip, sw.elapsed, sw.windup, sw.recovery), w, still, 1 - Math.min(1, Math.max(0, down)), false, 1, undefined, { over: UPRIGHT, right: rig.melee ? 1 : 0 });
  closeHand(rig, 0, 1, w);
  // Under the ground the lower foot comes up by all the blow put it there; over it (the clip's hop) it comes down as he stands in the blow.
  const now = footUnder(rig);
  rig.body.position.y += now < 0 ? now * w * still : Math.max(0, now - under);
  return x;
};

/** The simulation's `DODGE_TIME` (s): the clip is played to fit it. */
export const DODGE_TIME = 0.35;
/** Seconds the dodge comes in and gives way to the guard it began from. */
const DODGE_IN = 0.07;
const DODGE_OUT = 0.12;

/** How much of the figure the dodge has, `t` seconds into it: all of it gone when the simulation's ends. */
export const dodgeWeight = (t: number): number => smooth(Math.min(t / DODGE_IN, (DODGE_TIME - t) / DODGE_OUT));

/** How far each foot goes out to its side half way through the dodge (leg lengths): the clip ducks on the spot, the simulation takes her 1.2 m. */
const STRIDE = 0.3;

/** “Dodging”, `t` seconds into the simulation's step: ducked under a blow to the right as in the file, mirrored to the left, the feet stepping apart and together again. */
export const dodgeFrame = (t: number, side: 1 | -1): BodyFrame => {
  const clip = BODY_CLIPS.sidestep;
  const share = Math.min(DODGE_TIME, t) / DODGE_TIME;
  const f = sampleBody(clip, share * clip.cycle, false);
  const out = STRIDE * Math.sin(Math.PI * share);
  // Per leg the hip, the knee, the ankle and the toes, the left leg first: the knee goes half as far out as the foot.
  const legs = f.legs.map((v, i) => (i % 3 === 0 ? v + (i < 12 ? -1 : 1) * out * ([0, 0.5, 1, 1][(i % 12) / 3] ?? 0) : v));
  return side > 0 ? { ...f, legs } : mirrorFrame({ ...f, legs });
};

/** The sidestep dodge (`takeMoves`) over the whole figure; returns the hips' sideways shift. */
export const poseDodge = (rig: CharacterRig): number => {
  const dodge = dodges.get(rig);
  if (!dodge || rig.dying !== null) return 0;
  const w = dodgeWeight(dodge.t) * (1 - rig.airBlend) * (1 - rig.knockout);
  if (w < 1e-3) return 0;
  const under = footUnder(rig);
  const x = layPose(rig, dodgeFrame(dodge.t, dodge.side), w, [1, 1], true, { over: UPRIGHT });
  // The feet apart, the hips come down for them to stay on the ground.
  standOn(rig, under, w);
  return x;
};
