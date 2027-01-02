import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { swingEnd } from "../melee-timing";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { offToes } from "../toes-up";
import { crouchStance, crouchUnder, standOn, stepUnder } from "./ground";
import { RIG_LEG } from "./leg-pose";
import { PIVOT_CLIP, pivotFrame } from "./pivot-clips";
import { type LayOptions, keepLegs, layLegs, layPose, rotationOf } from "./pose-lay";

/*
 * Bare fists from Mixamo clips (ADR-0125 stage 1). With the fists up a figure stands in the fight
 * stance (“Fight Idle”); walking or running its legs stay the walk's and the stance keeps the upper
 * body. A light jab is “Punching”, the heavy cross that ends the combo “Cross Punch”, each played so
 * that its blow lands when the simulation's does (the end of the windup). The aim button's guard
 * holds “Body Block” at its fists' highest (both up before the face). An NPC throws the jab of “Boxing”
 * twice, then the hook of “Fist Fight A” (`npcBlowClip`), both with the left fist. A blow taken unguarded jolts the figure as in
 * “Taking Punch”, the combo's finisher snaps the head back as in “Receive Uppercut To The Face” (`punchTaken`).
 */

const smooth = (t: number): number => t * t * (3 - 2 * t);

/**
 * The way a clip's fighter faces, as a yaw (radians, +Z is 0, towards +X positive): where its head
 * looks on average. Mixamo's fighters stand bladed, the chest turned some 60° off the opponent;
 * the head looks at him, so the clips are turned for it to look along the figure's +Z.
 */
const facingOf = (clip: BodyClip): number => {
  let x = 0;
  let z = 0;
  for (let f = 0; f < clip.frames; f++) {
    const at = (f * clip.cycle) / clip.frames;
    const s = sampleBody(clip, at, false);
    const ahead = Vector3.Forward().applyRotationQuaternion(s.chest.multiply(s.head));
    x += ahead.x;
    z += ahead.z;
  }
  return Math.atan2(x, z);
};
const FACING = new Map<BodyClip, number>();
const facing = (clip: BodyClip): number => {
  let yaw = FACING.get(clip);
  if (yaw === undefined) FACING.set(clip, (yaw = facingOf(clip)));
  return yaw;
};

/**
 * A frame of a fight clip turned to face the figure's +Z (`facingOf`, or by `yaw` given): the chest,
 * the hips and the legs about +Y.
 */
export const fightFrame = (clip: BodyClip, t: number, loop: boolean, yaw = facing(clip)): BodyFrame => {
  const f = sampleBody(clip, t, loop);
  if (yaw === 0) return f;
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const turn = (x: number, z: number): [number, number] => [x * c - z * s, x * s + z * c];
  const legs = [...f.legs];
  for (let i = 0; i + 2 < legs.length; i += 3) [legs[i], legs[i + 2]] = turn(legs[i]!, legs[i + 2]!);
  const [hx, hz] = turn(f.hips.x, f.hips.z);
  return { ...f, chest: Quaternion.RotationAxis(Vector3.Up(), -yaw).multiply(f.chest), hips: new Vector3(hx, f.hips.y, hz), legs };
};

/** How far ahead of the figure the further fist reaches (the wrists' sum of arm directions, forward), and how high both are. */
const reachOf = (clip: BodyClip, t: number): { readonly ahead: number; readonly high: number } => {
  const f = fightFrame(clip, t, false);
  const a = f.arms;
  const dir = (i: number): Vector3 => new Vector3(a[i]!, a[i + 1]!, a[i + 2]!).applyRotationQuaternion(f.chest);
  // Upper arm and forearm, left from 0 and right from 9: the wrist is where they end.
  const left = dir(0).add(dir(3));
  const right = dir(9).add(dir(12));
  return { ahead: Math.max(left.z, right.z), high: left.y + right.y };
};

/** The second of a clip that most has `by`. */
export const mostAt = (clip: BodyClip, by: (t: number) => number): number => {
  let best = 0;
  for (let f = 1; f < clip.frames; f++) {
    const t = (f * clip.cycle) / clip.frames;
    if (by(t) > by(best)) best = t;
  }
  return best;
};

/** Seconds into the clip where the blow lands: the fist furthest ahead. */
export const impactOf = (clip: BodyClip): number => mostAt(clip, (t) => reachOf(clip, t).ahead);
/** The rig's shoulder out from the spine and up from the hips, and its arm's bones (m, `humanoid.ts`). */
const ARM = { out: 0.19, up: 0.52, upper: 0.27, fore: 0.25 };
/**
 * The same for an NPC's blow, whose hips and shoulders drive in with it (their own height is laid,
 * `hipsFrom` “stand”): the left fist furthest ahead of where the figure stands (m, the rig's bones).
 */
export const npcImpactOf = (clip: BodyClip): number =>
  mostAt(clip, (t) => {
    const f = fightFrame(clip, t, false);
    const from = new Vector3(-ARM.out, ARM.up, 0);
    for (const [at, long] of [[0, ARM.upper], [3, ARM.fore]] as const) from.addInPlace(new Vector3(f.arms[at]!, f.arms[at + 1]!, f.arms[at + 2]!).scale(long));
    return from.applyRotationQuaternion(f.chest).z + f.hips.z * RIG_LEG;
  });
const IMPACT = new Map<BodyClip, number>([
  ...[BODY_CLIPS.punch, BODY_CLIPS.punchCross].map((c) => [c, impactOf(c)] as const),
  ...[BODY_CLIPS.npcJab, BODY_CLIPS.npcHook].map((c) => [c, npcImpactOf(c)] as const),
]);
/** The guard's frame: both fists highest. */
export const GUARD_AT = mostAt(BODY_CLIPS.guardBody, (t) => reachOf(BODY_CLIPS.guardBody, t).high);

/** Seconds of a clip played before its blow and after it. */
const LEAD = 0.35;
const TAIL = 0.5;
/** Seconds the swing eases in and out over the stance. */
const EASE = 0.08;

/** The clip of strike `strike` of the combo: the jabs, then the cross. */
export const strikeClipOf = (strike: number): BodyClip => (strike >= 2 ? BODY_CLIPS.punchCross : BODY_CLIPS.punch);

/** Blows of an NPC's turn: jabs, the last of them the hook. */
const NPC_TURN = 3;

/** The clip of an NPC's blow after `nth` others (ADR-0125 4b2b1): the simulation throws its first two strikes in turn, so the third blow is told by the count. */
export const npcBlowClip = (nth: number): BodyClip => (nth % NPC_TURN === NPC_TURN - 1 ? BODY_CLIPS.npcHook : BODY_CLIPS.npcJab);

/**
 * Where in its clip a swing is `elapsed` seconds in: the windup plays the LEAD before the blow
 * (`hit` seconds into the clip), the rest of the swing the TAIL after it.
 */
export const strikeTime = (clip: BodyClip, elapsed: number, windup: number, recovery: number, hit = IMPACT.get(clip) ?? impactOf(clip)): number => {
  const from = Math.max(0, hit - LEAD);
  const to = Math.min(clip.cycle, hit + TAIL);
  if (elapsed < windup) return from + (hit - from) * (elapsed / Math.max(1e-3, windup));
  const after = swingEnd(windup, recovery) - windup;
  return hit + (to - hit) * Math.min(1, (elapsed - windup) / Math.max(1e-3, after));
};

/** How much of the body a drawn weapon's clips have (`fists` the fists' or a melee weapon's): standing on the ground, not climbing or knocked out. */
export const fightWeight = (rig: CharacterRig, fists = true): number =>
  rig.melee && rig.fists === fists && rig.dying === null ? smooth(Math.min(1, Math.max(0, rig.drawn))) * (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout) : 0;

/**
 * The clip's chest `chest` to lay over the body's turn `base` with the figure `still` (1 standing):
 * on the move the stance keeps only its turn about the spine, after the run's lean (G-1593). Its
 * tilt (the stance leans to the side over legs set wide) and the lean turned with it to the side
 * fit the stance's legs, not the walk's: over a stride they tipped the figure some 30° sideways.
 */
const chestOnTheMove = (chest: Quaternion, base: Quaternion, still: number): Quaternion => {
  if (still > 1 - 1e-3) return chest;
  const twist = new Quaternion(0, chest.y, 0, chest.w);
  if (twist.lengthSquared() < 1e-9) return chest;
  twist.normalize();
  const laid = Quaternion.Slerp(base.multiply(twist), chest.multiply(base), still);
  return laid.multiply(Quaternion.Inverse(base));
};

/**
 * A blow's (or a parry's) chest `chest` thrown from the stance's `from` (both laid over `base`, the
 * body `now`): on the move the blow's turn over that stance alone goes on the body, so a blow
 * thrown running leans and tilts the torso as one thrown standing does, over the run's lean and
 * not over the stance's tilt the move leaves out (`chestOnTheMove`).
 */
const blowOnTheMove = (chest: Quaternion, from: Quaternion, base: Quaternion, now: Quaternion, still: number): Quaternion => {
  if (still > 1 - 1e-3) return chest;
  const moving = chest.multiply(Quaternion.Inverse(from)).multiply(now);
  return Quaternion.Slerp(moving, chest.multiply(base), still).multiply(Quaternion.Inverse(base));
};

/** What else a fight frame is laid with: `over` the turns it is laid on (`LayOptions`), `blow` the stance's chest a blow is thrown from (`blowOnTheMove`; a stance has none). */
interface FightLay {
  /** The clip's frame, when it is worked out already (as `fightFrame` has it). */
  readonly frame?: BodyFrame;
  readonly over?: LayOptions["over"];
  readonly blow?: Quaternion;
  /** How much of the right arm goes with the clip (all of it): none keeps the gun it holds. */
  readonly right?: number;
}

/** A move's turns are the figure's own, not laid on the stance's under it (`FightLay.over`). */
export const UPRIGHT = { body: Quaternion.Identity(), head: Quaternion.Identity() };

/**
 * Lays a fight frame at weight `w`: the upper body always (the left arm `left` of it), the legs only
 * as far as the figure stands (`still`) and upright (`upright`, 0 with the hips as low as the full
 * crouch; `yaw` turns the clip, `fightFrame`; `lay` the rest, `FightLay`). Crouched, the hips' height and the legs are the crouch's (G-1334): the stance's legs stand
 * straight, so they fit only hips about upright and come in late on the way up (the cube).
 */
export const layFight = (rig: CharacterRig, clip: BodyClip, t: number, w: number, still: number, upright: number, loop: boolean, left = 1, yaw?: number, lay: FightLay = {}): number => {
  if (w < 1e-3) return 0;
  const { over, blow, right = 1 } = lay;
  const fight = lay.frame ?? fightFrame(clip, t, loop, yaw);
  const body = rotationOf(rig.body).clone();
  const base = over?.body ?? body;
  const chest = blow ? blowOnTheMove(fight.chest, blow, base, body, still) : chestOnTheMove(fight.chest, base, still);
  const f = { ...fight, chest, hips: new Vector3(fight.hips.x, fight.hips.y * upright, fight.hips.z) };
  const x = layPose(rig, f, w, [w * left, w * right], true, over ? { legs: false, over } : { legs: false });
  // Crouched or on the move, the legs hang from a body the stance turns and leans: they keep their way in the root's frame (on the ground).
  const keep = 1 - still * upright;
  if (keep > 1e-3) keepLegs(rig, body, keep);
  const legs = w * still * upright ** 3;
  if (legs > 1e-3) {
    const unlean = Quaternion.Inverse(rotationOf(rig.body));
    layLegs(rig, f, legs, unlean, fight.chest);
    offToes(rig, legs);
  }
  return x * still;
};

/** A figure that shows every bone of its clips throws a blow as its clip does: laid on the stance's turn, the chest came round by both, some 45° too far (G-2252). */
const OWN_TURN: FightLay = { over: UPRIGHT };
/** ... and goes over into it and back this long (s): its feet and hips come from where the stance has them, turned another way. */
const EASE_FULL = 0.12;
/** The fists' layers each go on over the body as the ones before left it: a blow is thrown from the body as it is. */
const OVER_STANCE: FightLay = { blow: Quaternion.Identity() };

/**
 * The fists' clips over the rig: the stance (turning on the spot, the pivot over it), the guard and a parry over it and a swing over all. `still` is
 * 1 standing and 0 on the move (the legs are the walk's then). All of it is laid as standing and then
 * goes down into the crouch under it (`crouchStance`), shown `down` of the way (`crouchShown`). Returns
 * the hips' sideways shift laid on.
 */
export const poseFists = (rig: CharacterRig, still: number, down: number, dt = 0): number => {
  const w = fightWeight(rig);
  // Turned on the spot standing in the stance, the figure pivots (`pivot-clips.ts`); it follows the yaw every frame.
  const pivot = pivotFrame(rig, dt, w > 0.5 ? still : 0);
  if (w < 1e-3) return 0;
  const under = stepUnder(rig, still);
  const crouch = crouchUnder(rig, down);
  let x = layFight(rig, BODY_CLIPS.fightIdle, rig.time, w, still, 1, true);
  if (pivot) x += layFight(rig, PIVOT_CLIP, pivot.t, w * pivot.w, still, 1, false);
  x += layFight(rig, BODY_CLIPS.guardBody, GUARD_AT, w * smooth(Math.min(1, Math.max(0, rig.guard))), still, 1, false);
  const parry = parryOf(rig);
  // A parry and a blow go on over the stance as it stands: laid on the body as it is, their turn over it is theirs.
  if (parry) x += layFight(rig, BODY_CLIPS.parryOut, parry.t, w * parry.w, still, 1, false, 1, undefined, OVER_STANCE);
  const sw = rig.swing;
  // A heavy blow and a kick have clips of their own (`poseMove`), and so has an NPC's blow (`poseNpcBlow`).
  if (sw && !sw.move && sw.nth === undefined) {
    const end = swingEnd(sw.windup, sw.recovery);
    const eases = rig.full ? EASE_FULL : EASE;
    const ease = Math.min(1, sw.elapsed / eases, (end - sw.elapsed) / eases);
    const clip = strikeClipOf(sw.strike);
    x += layFight(rig, clip, strikeTime(clip, sw.elapsed, sw.windup, sw.recovery), w * smooth(Math.max(0, ease)), still, 1, false, 1, undefined, rig.full && still > 1 - 1e-3 ? OWN_TURN : OVER_STANCE);
  }
  // The clips' hips are told from their mean, the knees bent as in a boxer's crouch: standing, the feet
  // go down to the ground (G-2051); on the move the lower one stays as high as the walk had it.
  standOn(rig, under, w * still, still);
  crouchStance(rig, crouch, w * still);
  return x;
};

/** The parry's frame: the lead (left) arm furthest out to the side, knocking the blow away. */
export const PARRY_AT = mostAt(BODY_CLIPS.parryOut, (t) => {
  const f = fightFrame(BODY_CLIPS.parryOut, t, false);
  return -new Vector3(f.arms[0]!, f.arms[1]!, f.arms[2]!).applyRotationQuaternion(f.chest).x;
});
/** The parry comes in this long before its frame (s): the blow is parried when it lands, the arm is already on its way. */
const PARRY_LEAD = 0.1;
/** Seconds the parry fades back into the stance at its end. */
const PARRY_FADE = 0.3;

/**
 * “Outward Block” after bare fists parried (`rig.parriedAt`): where in the clip and how much of it
 * shows, from shortly before its frame (`PARRY_AT`) to the clip's end; null outside it.
 */
export const parryOf = (rig: CharacterRig): { readonly t: number; readonly w: number } | null => {
  if (rig.parriedAt === undefined) return null;
  const clip = BODY_CLIPS.parryOut;
  const elapsed = rig.time - rig.parriedAt;
  const t = Math.max(0, PARRY_AT - PARRY_LEAD) + elapsed;
  if (elapsed < 0 || t >= clip.cycle) return null;
  return { t, w: smooth(Math.min(1, elapsed / EASE, (clip.cycle - t) / PARRY_FADE)) };
};

/** “Taking Punch” from where the head starts back to where it is up again (s); it fades over the last FADE. */
export const PUNCH_TAKEN_FROM = 0.25;
export const PUNCH_TAKEN_TO = 2;
const FADE = 0.5;

/** “Receive Uppercut To The Face” fades over its last UPPERCUT_FADE seconds (the head snaps back in its first 0.3 s). */
const UPPERCUT_FADE = 0.4;

/**
 * A blow taken: the delta of “Taking Punch” `t` seconds after it, and how much of it still shows;
 * `heavy`, the combo's finisher (ADR-0125 etap 3b), “Receive Uppercut To The Face” from its start.
 */
export const punchTaken = (t: number, heavy = false): { readonly frame: BodyFrame; readonly fade: number } | null => {
  if (heavy) {
    const clip = BODY_CLIPS.takeUppercut;
    if (t >= clip.cycle) return null;
    return { frame: sampleBody(clip, t, false), fade: Math.min(1, (clip.cycle - t) / UPPERCUT_FADE) };
  }
  const at = PUNCH_TAKEN_FROM + t;
  if (at >= PUNCH_TAKEN_TO) return null;
  return { frame: sampleBody(BODY_CLIPS.takePunch, at, false), fade: Math.min(1, (PUNCH_TAKEN_TO - at) / FADE) };
};
