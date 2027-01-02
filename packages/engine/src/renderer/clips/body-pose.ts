import { HEAVY_STAGGER } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import { armLean } from "../arm-room";
import type { CharacterRig } from "../character-rig";
import { takeStagger } from "../fight-notes";
import { layFingers } from "../finger-pose";
import { KNEES, restHands } from "../hands-on-thighs";
import type { BodyClip } from "./body-clip";
import { airFrame } from "./air-clips";
import { coverFrames } from "./cover-clips";
import { crouchShown, kneelShown, layCrouch } from "./crouch-clips";
import { treadCrouched } from "./crouch-tread";
import { stepRound } from "./crouch-turn";
import { fightWeight, poseFists, punchTaken } from "./fist-clips";
import { poseMelee } from "./melee-clips";
import { followFeet } from "./kneel-stop";
import { ladderOutFrame } from "./ladder-clips";
import { poseDodge, poseNpcBlow, poseMove } from "./move-clips";
import { footUnder, levelToes, plantFeet, standOn, standOnToes, treadGround, turnOverFeet } from "./ground";
import { goesOver } from "./roll-at";
import { rollFrame } from "./roll-clips";
import { poseTaunt } from "./taunt-clip";
import { turnFrame } from "./turn-clips";
import { keepPelvis, poseUpper } from "./upper-clips";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { RIG_LEG, poseLeg, turnTowards } from "./leg-pose";
import { easeCuts, kneelsNow, stopsNow } from "./cut-blow";
import { HURT_MOVE_LEAN, bendOf, easeStraighten, layHurtMove, straightOf } from "./hurt-move";
import { figureSeed, keepLegs, layPose, rotationOf, turnAboutHips } from "./pose-lay";
import { stepRecoil } from "./recoil";
import { readyStance, reloadFrame } from "./weapon-clips";
import { liftToes, putOnToes } from "../toes-up";

export { type BodyFrame, sampleBody } from "./body-sample";

/*
 * The body from Mixamo clips (ADR-0090 stage 2). Standing, a figure stands as in the idle clip:
 * its weight shifts from leg to leg, the chest breathes and sways, the head turns a little and the
 * free arms hang as a person's do, each figure at its own point of the loop. A hit (a flinch: a
 * bullet, a blocked blow) plays the hit reaction over whatever it does: the chest and the head
 * jolt back and the hips drop, as hard as the hit. The procedural rig stays underneath; walking,
 * crouched, in the air, on a ladder, knocked out, dying or busy with an activity the idle eases out,
 * and arms holding a weapon, a guard or a grip keep theirs. On a ladder the legs climb as in the
 * ladder clip. Crouched still, it goes down on one knee (`crouch-clips.ts`) and steps round on it (`crouch-turn.ts`).
 */

/** Below this many m/s it stands (the leg clips take over from here, `leg-pose.ts`). */
const STANDING = 0.3;
/** How fast the idle eases in and out, per second. */
const IDLE_EASE = 3;
/**
 * Seconds the fight clips take to go over from standing to the move and back (G-1593): the speed
 * on the ground changes in a frame, and the stance's tilt and legs went with it, some 30° of the
 * torso and 60° of the thighs from one frame to the next.
 */
const FIGHT_STILL_EASE = 0.2;
/** Speeds (m/s) the feet of a figure with a blade begin to come down to the ground of a run at, and do wholly. */
const RUNS = [2, 3.2] as const;

interface BodyState {
  idle: number;
  /** How far it is under way and free for the hurt torso on the move (`hurt-move.ts`), eased as the idle. */
  move: number;
  /** Where in its idle loop the figure stands, 0..1 of it (`figureSeed`). */
  readonly offset: number;
  flinch: number;
  hit: number | null;
  hitAmount: number;
  /** The hit is a blow taken unguarded (a stagger came with it): “Taking Punch” instead of the hit reaction (ADR-0125). */
  punched: boolean;
  /** The blow was a combo's finisher (its stagger at least `HEAVY_STAGGER`): “Receive Uppercut To The Face” (ADR-0125 etap 3b). */
  heavy: boolean;
  /** The hips' sideways shift laid on last frame: nothing else sets the body's x each frame (a car's clip does; `restBodyShift`). */
  shift: number;
  /** How far the fight clips have the figure standing (1) or on the move (0), eased (`FIGHT_STILL_EASE`). */
  fightStill: number;
  /** How far it is up and about on its feet, no activity or death having the legs, eased as the idle: the boots go by the ground (`levelToes`). */
  onFeet: number;
  /** How far it runs (0..1), eased as the idle: with a blade a run's feet come down to the ground (`treadGround`). */
  run: number;
}
const states = new WeakMap<CharacterRig, BodyState>();
/** A figure first seen standing stands in the idle from the start (the reference still, G-030, is posed the same however long it took). */
const stateOf = (rig: CharacterRig, idle: number, move: number, fightStill: number, onFeet: number): BodyState => {
  let s = states.get(rig);
  if (!s) {
    s = { idle, move, offset: figureSeed(rig), flinch: rig.flinch, hit: null, hitAmount: 0, punched: false, heavy: false, shift: 0, fightStill, onFeet, run: 0 };
    states.set(rig, s);
  }
  return s;
};

/**
 * How free each arm is for the idle's, left then right: not holding a weapon, a guard, a grip or
 * someone. With the pistol drawn at low ready the left hand hangs free until it comes up to
 * support the aim or to reload.
 */
const freeArms = (rig: CharacterRig): [number, number] => {
  if (rig.grip || rig.handsBusy || rig.swing || rig.stagger > 0) return [0, 0];
  const free = 1 - rig.guard;
  if (!rig.aiming) return [rig.leftHold ? 0 : free, free];
  const support = rig.reload > 0 || rig.reloadHold > 0 ? 1 : Math.min(1, rig.aim * 2);
  return [rig.leftHold ? 0 : free * (1 - rig.drawn * support), free * (1 - rig.drawn)];
};

/** How far the figure stands still and free (not dying, busy, off the ground, on a ladder or knocked out), crouched or not. */
const stillTarget = (rig: CharacterRig, speed: number): number => {
  if (rig.dying !== null || (rig.doing ?? []).some((a) => a !== "idle")) return 0;
  const still = Math.max(0, 1 - speed / STANDING);
  return still * (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout);
};
const idleTarget = (rig: CharacterRig, speed: number, crouch: number): number => stillTarget(rig, speed) * (1 - Math.min(1, Math.max(0, crouch)));
/** How far the figure is under way and free as the idle stands (`stillTarget`), not crouched: the hurt torso goes with it. */
const moveTarget = (rig: CharacterRig, speed: number, crouch: number): number => {
  if (rig.dying !== null || (rig.doing ?? []).some((a) => a !== "idle")) return 0;
  const under = Math.min(1, speed / STANDING);
  return under * (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout) * (1 - Math.min(1, Math.max(0, crouch)));
};

/** Under way and hurt, the torso and the head bend as in the injured walk and a hand holds the wound (`hurt-move.ts`, G-1594). */
const poseHurtMove = (rig: CharacterRig, s: BodyState, target: number, speed: number, dt: number): number => {
  s.move += (target - s.move) * Math.min(1, dt * IDLE_EASE);
  return layHurtMove(rig, s.move, speed, freeArms(rig));
};

/** The idle each figure stands in, its own of two (Adventure's “idle (2)” bent Seki's bust through the ballistic vest, G-870). */
const IDLES = [BODY_CLIPS.idle, BODY_CLIPS.idleShift] as const;
/**
 * A man's build stands as in one of the unarmed idles of the Axe and the Longbow packs, in two of the
 * Action Adventure pack's or shifts its weight. The Adventure idles are a man's: “idle (2)” bent Seki's
 * bust through the vest (G-870), so a woman keeps hers. That pack's “idle” looks round over the shoulder, the
 * chest 99° off, and its “idle (4)” and “(5)” lean on a wall with the back to the front (G-2035): none of them here.
 */
const IDLES_M = [BODY_CLIPS.idleM, BODY_CLIPS.idleShift, BODY_CLIPS.idleM3, BODY_CLIPS.idleM4, BODY_CLIPS.idleM5] as const;
/** Two of a man's idles hold the left fist before the belly, as before a fight: it stood 14 to 17 cm off the clothes (G-2104). Their arms hang as in the calm one of the same packs. */
const ARMS_AT_EASE = new Map<BodyClip, BodyClip>([[BODY_CLIPS.idleM3, BODY_CLIPS.idleM4], [BODY_CLIPS.idleM5, BODY_CLIPS.idleM4]]);
/** The idle's frame at `t`, the arms at ease. */
const idleFrame = (clip: BodyClip, t: number): BodyFrame => {
  const f = sampleBody(clip, t, true);
  const calm = ARMS_AT_EASE.get(clip);
  return calm ? { ...f, arms: sampleBody(calm, t, true).arms } : f;
};
export const idleClipOf = (rig: CharacterRig): BodyClip => {
  const idles = rig.masculine ? IDLES_M : IDLES;
  return idles[Math.floor(figureSeed(rig) * idles.length)]!;
};

/** Hurt (ADR-0090 point 14), it stands bent over the wound or stumbles about, its own of three. */
const IDLES_HURT = [BODY_CLIPS.idleHurt, BODY_CLIPS.idleHurt2, BODY_CLIPS.idleHurt3] as const;
export const hurtIdleOf = (rig: CharacterRig): BodyClip => IDLES_HURT[Math.floor(figureSeed(rig) * IDLES_HURT.length)]!;
/**
 * Two of them bend to the knees and fling the arms about, a wrist up to 11 cm in a frame, through the belly and the
 * thighs (G-2097): their arms hang as in the calm one. In trousers the hands go to the thighs and hold the body up;
 * a wide skirt has no thigh to hold. Of their stoop over the calm one's only so much: bent double, the belly lay on the
 * forearms.
 */
const HALF_BENT = 0.5;
const hurtFrame = (rig: CharacterRig, s: BodyState): BodyFrame => {
  const clip = hurtIdleOf(rig);
  const f = sampleBody(clip, rig.time + s.offset * clip.cycle, true);
  if (clip === BODY_CLIPS.idleHurt) return f;
  const calm = sampleBody(BODY_CLIPS.idleHurt, rig.time + s.offset * BODY_CLIPS.idleHurt.cycle, true);
  return { ...f, chest: Quaternion.Slerp(f.chest, calm.chest, HALF_BENT), arms: calm.arms, fingers: calm.fingers };
};
const bracesHurt = (rig: CharacterRig): boolean => hurtIdleOf(rig) !== BODY_CLIPS.idleHurt && (rig.armsOut.room?.flare ?? 1) < 0.5;

/** The clips of the whole figure under way this frame: they take the idle's place, as each is laid over what is under it (`layPose`). */
interface WholeClips {
  readonly air: ReturnType<typeof airFrame>;
  readonly roll: ReturnType<typeof rollFrame>;
  readonly cover: ReturnType<typeof coverFrames>;
  readonly out: ReturnType<typeof ladderOutFrame>;
}
/** How much of the figure they leave the idle, 0..1. */
const leftBy = ({ air, roll, cover, out }: WholeClips): number => {
  const covered = Math.min(1, cover.reduce((sum, c) => sum + c.w, 0));
  return [air, roll, out].reduce((left, c) => left * (1 - (c?.w ?? 0)), 1 - covered);
};

/** The way the body stands before the clips are laid on it, set by each figure's `poseBodyFromClips` for its crouch. */
const stood = Vector3.Up();

/** How far it is on its feet: not off the ground, on a ladder, in a roll or down. */
const upright = (rig: CharacterRig, { air, roll, out }: WholeClips): number =>
  [air, roll, out].reduce((left, c) => left * (1 - (c?.w ?? 0)), (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout));

const poseIdle = (rig: CharacterRig, s: BodyState, target: number, dt: number, left: number): number => {
  s.idle += (target - s.idle) * Math.min(1, dt * IDLE_EASE);
  const w = s.idle * left;
  // Turning on the spot, the feet step round (`turn-clips.ts`); it follows the yaw every frame.
  const turn = turnFrame(rig, dt, w);
  if (w < 1e-3) return 0;
  const [aimed, looked, under] = [rotationOf(rig.body).clone(), rotationOf(rig.head).clone(), w < 0.9995 ? footUnder(rig) : 0];
  const clip = idleClipOf(rig);
  const t = rig.time + s.offset * clip.cycle;
  // A fight stance is laid over what stands under it: the idle leaves it, or its turn and lean go on top (G-2051).
  const stance = Math.max(fightWeight(rig), fightWeight(rig, false));
  const armsOut = armLean(rig, 0);
  let x = layPose(rig, readyStance(rig, idleFrame(clip, t), t), w * (1 - stance), freeArms(rig), true, { armsOut });
  // Hurt, the injured stance over it as far as it is hurt; the hips' shift is the two mixed.
  const h = rig.hurt ?? 0;
  if (h > 1e-3) {
    const hurtAt = hurtFrame(rig, s);
    // In a fight stance only as much of the lean as on the move: the wound's turn and stoop took the chest and the eyes off the opponent.
    const f = { ...hurtAt, chest: Quaternion.Slerp(hurtAt.chest, bendOf(hurtAt.chest, HURT_MOVE_LEAN), stance), head: Quaternion.Slerp(hurtAt.head, Quaternion.Identity(), stance) };
    x = x * (1 - h) + layPose(rig, f, w * h, freeArms(rig), true, { armsOut });
    if (bracesHurt(rig)) restHands(rig, freeArms(rig).map((free) => w * h * (1 - stance) * free) as [number, number], KNEES);
  }
  if (turn) x += layPose(rig, turn.frame, turn.w, freeArms(rig), true, { armsOut });
  // Aiming, the torso stays as the arms were aimed over it (`animateRig`): the idle's sway, the
  // hurt stance and the turn on the spot carried the gun 3.5-5° off the point with it (G-1610). The
  // head looks where the gun points; the legs stand as in the clip, not turned back with the torso (G-2035).
  const k = straightOf(rig);
  if (k > 0) {
    const turned = rotationOf(rig.body).clone();
    x += turnAboutHips(rig, aimed, k, Vector3.Zero());
    keepLegs(rig, turned, 1);
    turnTowards(rig.head, looked, k);
  }
  standOn(rig, under, w);
  return x;
};

/** A flinch that jumped up since the last frame starts the hit reaction, as hard as the jump; `feet`, how far it stands on them. */
const poseHit = (rig: CharacterRig, s: BodyState, dt: number, feet: number): number => {
  const jump = rig.flinch - s.flinch;
  s.flinch = rig.flinch;
  const fresh = takeStagger(rig);
  if (jump > 0.2) {
    s.hit = 0;
    s.hitAmount = Math.min(1, jump);
    s.punched = rig.stagger > 0;
    // Shot in the stagger of an earlier blow or of a parry (as long as a finisher's), it was not hit by a finisher (G-1366).
    s.heavy = s.punched && fresh && rig.staggerTotal >= HEAVY_STAGGER;
  } else if (s.hit !== null) s.hit += dt;
  if (s.hit === null) return 0;
  const punch = s.punched ? punchTaken(s.hit, s.heavy) : null;
  if ((s.punched && !punch) || (!s.punched && s.hit >= BODY_CLIPS.hit.cycle)) {
    s.hit = null;
    return 0;
  }
  const f = punch ? punch.frame : sampleBody(BODY_CLIPS.hit, s.hit, false);
  const k = s.hitAmount * (punch ? punch.fade : 1);
  const x = turnOverFeet(rig, Quaternion.Slerp(Quaternion.Identity(), f.chest, k).multiply(rotationOf(rig.body)), f.hips.scale(k), feet);
  turnTowards(rig.head, Quaternion.Slerp(Quaternion.Identity(), f.head, k).multiply(rotationOf(rig.head)), 1);
  return x;
};

/** How far ahead of the hips the ladder clip's toes go at most, in leg lengths. */
const LADDER_TOES = (() => {
  const { legs, frames } = BODY_CLIPS.ladder;
  let most = 0;
  for (let f = 0; f < frames; f++) for (const at of [11, 23]) most = Math.max(most, legs[f * 24 + at]!);
  return most;
})();
/** The toes stop this far short of the rungs' line (m). */
const TOE_CLEAR = 0.05;

/** How far ahead of her the rungs are, in leg lengths (from the ladder she climbs; far off without one). */
const ladderReach = (rig: CharacterRig): number => {
  const l = rig.ladder;
  if (!l) return LADDER_TOES;
  const ahead = Math.sin(l.yaw) * (l.x - rig.root.position.x) + Math.cos(l.yaw) * (l.z - rig.root.position.z);
  return (ahead - TOE_CLEAR) / (RIG_LEG * (Math.abs(rig.root.scaling.y) || 1));
};

/**
 * On a ladder the legs and the head climb as in the ladder clip: foot over foot, the left with the
 * right hand's reach, looking up. Its phase is the hands' (`reachForRungs`: the height on the
 * ladder, one loop per two rungs; the clip's left hand reaches over the same part of its loop), so
 * the feet keep time with the hands up or down and stop when she hangs still. The torso stays the
 * procedural pose's: the hands are solved onto the rungs from it.
 */
const poseLadder = (rig: CharacterRig, share: number): void => {
  const w = rig.climbBlend * share;
  if (w < 1e-3) return;
  const clip = BODY_CLIPS.ladder;
  const f = sampleBody(clip, (rig.climbPhase / (2 * Math.PI)) * clip.cycle, true);
  // The game holds her nearer the ladder than Mixamo's figure stands to its own: the legs reach
  // as far ahead as the rungs are, not through them.
  const k = Math.min(1, Math.max(0.3, ladderReach(rig) / LADDER_TOES));
  const legs = f.legs.map((v, i) => (i % 3 === 2 ? v * k : v));
  const unlean = Quaternion.Inverse(rotationOf(rig.body));
  poseLeg(rig.legL, rig.kneeL, legs, 0, w, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, legs, 12, w, unlean, 1);
  turnTowards(rig.head, f.head.multiply(rotationOf(rig.head)), w);
  // Between the rungs a hand opens and closes as the clip's (on one, `reachForRungs` closes it).
  layFingers(rig, f.fingers, w, w);
};

/** Off the ground and after a hard landing (`air-clips.ts`, a roll as the dodge roll is laid); the arms that hold something keep it. */
const poseAir = (rig: CharacterRig, a: WholeClips["air"]): number => {
  if (!a) return 0;
  return a.roll ? layPose(rig, a.frame, a.w, freeArms(rig), false, { hips: "height" }) : layPose(rig, a.frame, a.w, freeArms(rig), true);
};

/** A dodge roll (`roll-clips.ts`, ADR-0126): the whole body, its hips' height only; the arms that hold something keep it. */
const poseRoll = (rig: CharacterRig, r: WholeClips["roll"]): number => (r ? layPose(rig, r.frame, r.w, freeArms(rig), false, { hips: "height" }) : 0);

/** In cover (`cover-clips.ts`, ADR-0129): the way in or out, or the stance along a high wall; its hips' height only. Behind a low one the hips are the crouch's, not the clip's, and its legs hung the feet 9-14 cm over the ground; the feet stand flat on it. */
const poseCover = (rig: CharacterRig, cover: WholeClips["cover"]): number => {
  if (cover.length === 0) return 0;
  const under = footUnder(rig);
  for (const c of cover) layPose(rig, c.frame, c.w, freeArms(rig), false, { hips: "height" });
  const low = cover.reduce((sum, c) => sum + (c.low ? c.w : 0), 0);
  if (low > 0) plantFeet(rig, under, Math.min(1, low));
  // Along a high wall the clips' hips are told from their mean: the feet hung 13 cm over the ground (G-2060).
  else standOn(rig, under, cover[0]!.w);
  return 0;
};

/** The way out over a ladder's top or the drop from it (`ladder-clips.ts`, ADR-0127): the whole body, its hips' sway aside (the rest is the root's); the arms that hold something keep it. */
const poseLadderOut = (rig: CharacterRig, out: WholeClips["out"]): number => (out ? layPose(rig, out.frame, out.w, freeArms(rig), true) : 0);

/**
 * Crouched still, down on one knee (`crouch-clips.ts`), no lower than the crouch: its height and
 * its shift ahead take the place of the procedural crouch's.
 */
const poseCrouch = (rig: CharacterRig, speed: number, dt: number, crouch: number, left: number): number => {
  const c = Math.min(1, Math.max(0, crouch));
  const stops = kneelsNow(rig, speed, dt, c >= 0.5 && left > 0.99 && !rig.cover && stillTarget(rig, 0) > 0.99);
  const x = layCrouch(rig, dt, c, stillTarget(rig, stops ? 0 : speed), freeArms(rig), stood, stops);
  // Turning on the spot down on the knee, the feet step round (`crouch-turn.ts`); it follows the yaw every frame.
  stepRound(rig, dt, kneelShown(rig) * left);
  // The crouch's drop fits its own legs: with the crouching walk's, or the kneel's half way down and up, the feet went up to 8 cm under the ground (G-2051).
  const stands = left * (1 - rig.airBlend) * (1 - rig.climbBlend) * (1 - rig.knockout);
  const low = Math.min(1, 2 * crouchShown(rig)) * stands;
  const up = low > 0 ? Math.max(0, footUnder(rig)) * low : 0;
  rig.body.position.y += up;
  // Under way, the hips and the boots are as high as the walk has them (`crouch-tread.ts`).
  treadCrouched(rig, dt, goesOver(rig) || low <= 0 ? 0 : stands, kneelShown(rig), up, c);
  if (!stops) followFeet(rig, dt, low > 0 && speed > 0);
  return x;
};

/** A move from its first frame (a shot's kick, a reload): the torso and the head turn about the hips, `k` of the way, over the feet (`feet` as in `poseHit`). */
const layMove = (rig: CharacterRig, f: BodyFrame, k: number, feet: number): number => {
  const x = turnOverFeet(rig, Quaternion.Slerp(Quaternion.Identity(), f.chest, k).multiply(rotationOf(rig.body)), f.hips.scale(k), feet);
  turnTowards(rig.head, Quaternion.Slerp(Quaternion.Identity(), f.head, k).multiply(rotationOf(rig.head)), 1);
  return x;
};

/** A shot's kick (`recoil.ts`): the torso and the head jolt back about the hips. */
const poseRecoil = (rig: CharacterRig, dt: number, feet: number): number => {
  const kick = stepRecoil(rig, dt);
  return kick ? layMove(rig, kick.frame, kick.amount, feet) : 0;
};

/** A reload (`weapon-clips.ts`): the torso bends over the gun and the head looks down at it. */
const poseReload = (rig: CharacterRig, dt: number, feet: number): number => {
  const r = reloadFrame(rig, dt);
  return r ? layMove(rig, r.frame, r.w, feet) : 0;
};

/**
 * Puts the body's x back on the shift these clips laid on it, after a pose that set it outright (the car's clips,
 * G-1129): the next frame's shift is laid on from there, over the figure's root.
 */
export const restBodyShift = (rig: CharacterRig): void => {
  rig.body.position.x = states.get(rig)?.shift ?? 0;
};

/** Lays the body clips over the rig after `animateRig` and the leg clips: the idle standing, the hit reaction on a flinch, a shot's kick, the ladder. */
export const poseBodyFromClips = (rig: CharacterRig, speed: number, dt: number, crouch: number): void => {
  const target = idleTarget(rig, speed, crouch);
  const still = Math.max(0, 1 - speed / STANDING);
  const moving = moveTarget(rig, speed, crouch);
  // An activity has its feet on the ground too (`CharacterActivities`); waking on the chair has not.
  const free = rig.dying !== null || (rig.doing ?? []).includes("wake") ? 0 : 1;
  const s = stateOf(rig, target, moving, still, free);
  const by = dt / FIGHT_STILL_EASE;
  s.fightStill += Math.max(-by, Math.min(by, still - s.fightStill));
  // The procedural rig bends the elbows about x only and turns a free hand by no angles: the clips' of the last frame go.
  for (const e of [rig.elbowL, rig.elbowR]) e.rotation.y = e.rotation.z = 0;
  // Nor does it kneel.
  putOnToes(rig, 0);
  liftToes(rig, 0);
  // Nor does it tilt the head sideways (an activity does, after this).
  rig.head.rotation.z = 0;
  for (const h of [rig.wristL, rig.wristR]) if (!h.rotationQuaternion) h.rotation.setAll(0);
  // Dying, the death fall has the body: nothing of the clips stays on it.
  const alive = rig.dying === null;
  restHands(rig, [0, 0], 0);
  if (!alive) {
    s.idle = 0;
    s.move = 0;
    s.hit = null;
  }
  const whole: WholeClips = { air: alive ? airFrame(rig, dt, speed) : null, roll: rollFrame(rig), cover: coverFrames(rig), out: ladderOutFrame(rig, dt) };
  easeStraighten(rig, dt);
  const feet = upright(rig, whole);
  Vector3.UpReadOnly.rotateByQuaternionToRef(rotationOf(rig.body), stood);
  // Coming to a stand in steps, the feet go to where they stay: with the stance still easing in, they slid on 5 to 10 cm (G-2070).
  if (alive && stopsNow(rig, speed, feet, crouchShown(rig) > 0)) [s.idle, s.fightStill] = [target, still];
  const shift = alive
    ? poseIdle(rig, s, target, dt, leftBy(whole)) + poseHurtMove(rig, s, moving, speed, dt) + poseCrouch(rig, speed, dt, crouch, leftBy(whole)) + poseFists(rig, s.fightStill, crouchShown(rig), dt) + poseTaunt(rig, s.fightStill, crouchShown(rig), dt) + poseMelee(rig, s.fightStill, crouchShown(rig)) + poseAir(rig, whole.air) + poseRoll(rig, whole.roll) + poseCover(rig, whole.cover) + poseLadderOut(rig, whole.out) + poseDodge(rig) + poseMove(rig, s.fightStill, crouchShown(rig)) + poseNpcBlow(rig, s.fightStill, crouchShown(rig)) + poseHit(rig, s, dt, feet) + poseReload(rig, dt, feet) + poseRecoil(rig, dt, feet)
    : 0;
  if (alive) standOnToes(rig);
  poseUpper(rig, speed, alive ? moving : 0, dt);
  // The ladder pose under the way out over the top, or the drop, gives way to its clip.
  if (alive) poseLadder(rig, 1 - (whole.out?.w ?? 0));
  rig.body.position.x += shift - s.shift;
  const under = rotationOf(rig.body).clone();
  s.shift = shift + easeCuts(rig, dt, crouchShown(rig) > 0, speed, alive ? feet : 0);
  if (alive && rig.full) keepPelvis(rig, under);
  s.onFeet += (free - s.onFeet) * Math.min(1, dt * IDLE_EASE);
  // Only a figure with a blade: it goes where the boot in its place would, and in a run both feet come down to the ground (body mods, `noga-ploza`).
  s.run += (Math.min(1, Math.max(0, (speed - RUNS[0]) / (RUNS[1] - RUNS[0]))) - s.run) * Math.min(1, dt * IDLE_EASE);
  if (alive) treadGround(rig, s.run, s.onFeet * feet * (1 - crouchShown(rig)));
  if (alive) levelToes(rig, s.onFeet * feet);
};
