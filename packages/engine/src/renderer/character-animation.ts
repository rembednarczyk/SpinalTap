import { MELEE_KNOCKDOWN } from "@seki/core";
import { outBy } from "./arm-out";
import { armLean, easeJog, freeArm, jogOf, pacedArm } from "./arm-room";
import type { CharacterRig, Swing } from "./character-rig";
import { nextBlow, noteStagger } from "./fight-notes";
import { closeHand, easeHands } from "./finger-pose";
import { type LadderRungs, reachForRungs } from "./ladder-hands";
import { AIM_HOLD, applyStagger, pointPistol, poseWeaponArms, smooth } from "./character-poses";
import { turnToes } from "./toes-up";
import { beginReload, hurryReload, reloadDown, reloadReach } from "./reload-motion";
import { applySwingBody, poseMeleeArms, stepSwing } from "./melee-poses";
import { clearFull, dipFull } from "./clips/full-pose";
import { limpOf } from "./clips/leg-pose";
import { bladeOf, holdLongGun, holdWeight } from "./two-hand-hold";

const DEATH_FALL = 0.65;
const DEATH_LINGER = 5.5;

/** Thigh angle from vertical when fully crouched (negative: knee forward and up). */
export const CROUCH_THIGH = -0.9;
/** Knee bend when fully crouched. */
export const CROUCH_KNEE = 1.88;
/** Knees out when fully crouched (radians each way), clear of the middle of a skirt. */
export const CROUCH_SPREAD = 0.25;
/** Share of the stride left when fully crouched: short, careful steps. */
const CROUCH_STRIDE = 0.25;
/**
 * Forward lean of the body when fully crouched. Thigh and lean together keep the hips bent by
 * under 65°: past that a short skirt weighted to the hips (VRoid) is cut by the thighs.
 */
export const CROUCH_LEAN = 0.15;
/** Speeds (m/s) where the walk starts turning into a run and where the run is full. */
const RUN_FROM = 5;
const RUN_FULL = 6.6;
/** Forward lean of the body at a full run (radians). */
const RUN_LEAN = 0.24;
/** Run knee: the fold at mid swing, how far past mid swing it peaks, and the knee in stance (radians). */
const RUN_TUCK = 2.1;
const RUN_KNEE_LAG = 0.35;
const RUN_STANCE_KNEE = 0.45;
/**
 * Stride swing of the thighs: walking, and what a full run adds. The run also reaches a little
 * further forward than back (radians), so the thigh in front stays under 65° from the hips.
 */
const WALK_SWING = 0.7;
const RUN_SWING = 0.1;
const RUN_REACH = 0.05;

export interface CrouchOffset {
  /** Body drop (negative) and shift along Z that keep the feet planted at the root. */
  readonly y: number;
  readonly z: number;
}

/**
 * Where the body has to go so that, with the hips leaning `lean` forward and the legs at the
 * given thigh angle and knee bend, the feet stay on the ground under the root. Measured from
 * the rig's own segments, so it fits every build.
 */
export const crouchOffset = (rig: CharacterRig, thigh: number, knee: number, lean: number, spread = 0): CrouchOffset => {
  const hip = rig.legL.position.y;
  const thighLen = -rig.kneeL.position.y;
  const shinLen = thighLen * (0.42 / 0.44);
  // The bent leg in the thigh's frame: along the thigh (shortened by opening it sideways by
  // `spread`) and the shin's fold back across it; then the thigh turns by θ around X.
  const along = (thighLen + shinLen * Math.cos(knee)) * Math.cos(spread);
  const across = shinLen * Math.sin(knee);
  const legHeight = along * Math.cos(thigh) - across * Math.sin(thigh);
  const footZ = -along * Math.sin(thigh) - across * Math.cos(thigh);
  return {
    y: legHeight - (thighLen + shinLen) - hip * (Math.cos(lean) - 1),
    z: -(hip * Math.sin(lean) + footZ),
  };
};

/** Slight knee bend of the standing pose. */
const KNEE_REST = 0.04;

/** Crouch offset relative to the standing pose (which already has the rest knee bend). */
const crouchDelta = (rig: CharacterRig, thigh: number, knee: number, lean: number, spread: number): CrouchOffset => {
  const rest = crouchOffset(rig, 0, KNEE_REST, 0);
  const pose = crouchOffset(rig, thigh, knee + KNEE_REST, lean, spread);
  return { y: pose.y - rest.y, z: pose.z - rest.z };
};

/** How far the body drops (negative) fully crouched, as the walk's crouch lays it: the height a crouch clip is scaled to (`clips/crouch-clips.ts`). */
export const fullCrouchDrop = (rig: CharacterRig): number => crouchDelta(rig, CROUCH_THIGH, CROUCH_KNEE, CROUCH_LEAN, CROUCH_SPREAD).y;
/** How far a crouch of `crouch` (0..1) takes the hips down (m), the lean's share with it. */
export const crouchSinks = (rig: CharacterRig, crouch: number): number => {
  const c = smooth(Math.min(1, Math.max(0, crouch)));
  const lean = CROUCH_LEAN * c;
  return rig.legL.position.y * (1 - Math.cos(lean)) - crouchDelta(rig, CROUCH_THIGH * c, CROUCH_KNEE * c, lean, CROUCH_SPREAD * c).y;
};

/** Aim and guard from the simulation (`Transform.aim`, `Transform.guard`), 0..1. */
export interface RigCombat {
  readonly aim?: number;
  readonly guard?: number;
}

/** Jumps, falls and ladders from the simulation (`Transform.air`, `Transform.climb`, ADR-0021). */
export interface RigMotion {
  /** Vertical speed while airborne, m/s; absent on the ground. */
  readonly air?: number;
  /** Climbing speed on a ladder, m/s; absent off it. */
  readonly climb?: number;
  /** The rungs of that ladder; without them the hands take rungs as the content spaces them, ahead. */
  readonly rungs?: LadderRungs | null;
  /** Seconds the idle clock (breathing, flinch, stagger rock) moves on; `dt` when absent. */
  readonly clock?: number;
}

/** Take-off speed the jump pose is scaled to (the simulation's JUMP_SPEED). */
const AIR_REF = 7;
/** Blend speeds of the jump and ladder poses, per second. */
const AIR_BLEND_IN = 14;
const AIR_BLEND_OUT = 10;
const CLIMB_BLEND = 8;
/** How long a landing dip lasts (1 / rate), and how deep it goes at full strength (as a crouch amount). */
const LANDING_RECOVER = 3.2;
export const LANDING_DIP = 0.6;
/** A drop landing at this speed (m/s) gives the full dip. */
const LANDING_FULL = 14;

/** Thigh and knee of the jump pose: tucked on the way up, reaching for the ground on the way down. */
export const jumpLegs = (air: number): { thigh: number; knee: number } => {
  const up = Math.max(0, Math.min(1, air / AIR_REF));
  const down = Math.max(0, Math.min(1, -air / AIR_REF));
  return { thigh: -0.75 * up - 0.3 * down, knee: 1.25 * up + 0.35 * down + 0.2 };
};

/** Foot over foot at the phase the hands set (`reachForRungs`). */
const climbLegs = (rig: CharacterRig, w: number): void => {
  const s = Math.sin(rig.climbPhase);
  const mix = (from: number, to: number) => from + (to - from) * w;
  rig.legL.rotation.x = mix(rig.legL.rotation.x, -0.55 - 0.5 * Math.max(0, s));
  rig.legR.rotation.x = mix(rig.legR.rotation.x, -0.55 - 0.5 * Math.max(0, -s));
  rig.kneeL.rotation.x = mix(rig.kneeL.rotation.x, 0.9 + 0.7 * Math.max(0, s));
  rig.kneeR.rotation.x = mix(rig.kneeR.rotation.x, 0.9 + 0.7 * Math.max(0, -s));
};

/** Turns only the long-gun hold gives back to rest: the arms' twist, the wrists; the fingers at ease, a run's loosely closed. */
const relaxHands = (rig: CharacterRig, run = 0): void => {
  rig.armL.rotation.y = 0;
  rig.armR.rotation.y = 0;
  rig.wristL.rotationQuaternion?.set(0, 0, 0, 1);
  rig.wristR.rotationQuaternion?.set(0, 0, 0, 1);
  easeHands(rig, run);
};

/** Knees give, then the body drops backwards onto the street; after lying still it sinks out of view. */
const animateDeath = (rig: CharacterRig, dying: number): void => {
  relaxHands(rig);
  const t = Math.min(1, dying / DEATH_FALL);
  const ease = t * t * (3 - 2 * t);
  rig.kneeL.rotation.x = rig.kneeR.rotation.x = 1.1 * ease;
  rig.legL.rotation.x = rig.legR.rotation.x = -0.5 * ease;
  // The crouch (or an activity) spread the knees; they close as the body goes over, not with a snap.
  rig.legL.rotation.z *= 1 - ease;
  rig.legR.rotation.z *= 1 - ease;
  rig.root.rotation.x = -1.45 * ease * ease;
  rig.armL.rotation.z = outBy(0, 0.9 * ease);
  rig.armR.rotation.z = outBy(1, 0.9 * ease);
  rig.armR.rotation.x = -0.4 * (1 - ease) - 0.2 * ease;
  rig.root.position.y = rig.deathGround + deathLift(dying) - deathSink(dying);
};

/** How far a body lying dead has sunk out of view `dying` seconds after its death (m): from the end of the fall and the linger on. */
export const deathSink = (dying: number): number => Math.max(0, dying - DEATH_FALL - DEATH_LINGER) * 0.5;

/** How far the procedural fall lifts the root so the tipped body lies on the ground, not in it (m); the death clips take it off (ADR-0090). */
export const deathLift = (dying: number): number => {
  const t = Math.min(1, dying / DEATH_FALL);
  return 0.12 * t * t * (3 - 2 * t);
};

/**
 * Airborne and on ladders (ADR-0021): eases the jump and ladder blends and starts a landing dip,
 * deeper after a long drop. Returns how far the walk cycle gives way to those poses (0..1).
 */
const updateAirAndClimb = (rig: CharacterRig, dt: number, motion: RigMotion): number => {
  const air = motion.air;
  const climbing = motion.climb !== undefined;
  if (air === undefined && rig.lastAir !== null && !climbing) rig.landing = Math.min(1, 0.3 + Math.max(0, -rig.lastAir) / LANDING_FULL);
  rig.lastAir = climbing ? null : (air ?? null);
  rig.landing = Math.max(0, rig.landing - dt * LANDING_RECOVER);
  const airTarget = air !== undefined && !climbing ? 1 : 0;
  rig.airBlend += (airTarget - rig.airBlend) * Math.min(1, dt * (airTarget > rig.airBlend ? AIR_BLEND_IN : AIR_BLEND_OUT));
  rig.climbBlend += ((climbing ? 1 : 0) - rig.climbBlend) * Math.min(1, dt * CLIMB_BLEND);
  return Math.max(rig.airBlend, rig.climbBlend);
};

/** The walk, run and crouch of this frame, shared by the legs, arms and body. */
interface Gait {
  /** 0 standing .. 1 fully down, the landing dip included. */
  readonly c: number;
  /** 0 walking .. 1 sprinting. */
  readonly run: number;
  /** 0 not jogging .. 1 the arms a jogger's. */
  readonly jog: number;
  readonly lean: number;
  readonly thigh: number;
  readonly knee: number;
  readonly amount: number;
  /** Stride swing of the legs and arms. */
  readonly swing: number;
}

/** How fast the arms go over into a jog's and out of them (per second): the speed is there within a frame. */
const JOG_EASE = 3;

/** How fast the body leans into a sprint and out of it (of `RUN_FULL - RUN_FROM` per second): it takes the hips 14 cm and the head 24 cm ahead. Upright within 0.1 s, she went on at half a run's speed and her hair flew over her face (G-2070). */
const SPRINT_IN = 2.4;
const SPRINT_OUT = 1.3;
/** Below this speed (m/s) it is a stand, which the figure comes to in steps (`clips/cut-blow.ts`). */
const STANDS = 0.9;
const sprints = new WeakMap<CharacterRig, number>();
const easeSprint = (rig: CharacterRig, speed: number, dt: number): number => {
  const to = Math.min(1, Math.max(0, (speed - RUN_FROM) / (RUN_FULL - RUN_FROM)));
  const from = speed < STANDS ? to : (sprints.get(rig) ?? to);
  const shown = Math.max(from - SPRINT_OUT * dt, Math.min(from + SPRINT_IN * dt, to));
  sprints.set(rig, shown);
  return shown;
};

/** Advances the stride phase and works out the gait at `speed`. */
const gaitOf = (rig: CharacterRig, speed: number, dt: number, crouch: number): Gait => {
  const c = smooth(Math.min(1, Math.max(0, Math.max(crouch, rig.landing * LANDING_DIP))));
  // 0 walking .. 1 sprinting: longer stride, forward lean, pumping arms, a flight phase.
  const run = smooth(easeSprint(rig, speed, dt)) * (1 - c);
  const jog = smooth(easeJog(rig, jogOf(speed) * (1 - c), dt * JOG_EASE));
  const lean = CROUCH_LEAN * c + RUN_LEAN * run;
  const thigh = CROUCH_THIGH * c;
  const knee = CROUCH_KNEE * c;
  const amount = Math.min(1, speed / 4.2);
  rig.phase += dt * (4 + speed * 1.9) * (amount > 0.05 ? 1 : 0);
  // Shorter steps for an older figure (ADR-0076 decision 7).
  const swing = Math.sin(rig.phase) * (WALK_SWING + RUN_SWING * run) * amount * (1 - (1 - CROUCH_STRIDE) * c) * (rig.pace ?? 1);
  return { c, run, jog, lean, thigh, knee, amount, swing };
};

/** Knee of a leg at stride phase `phase` (its thigh swings forward while cos(phase) < 0). */
const legKnee = (swing: number, phase: number, { run, amount, c }: Gait): number => {
  // Walking, the knee bends as the thigh comes forward.
  const walk = Math.max(0, -swing) * 1.3;
  // Running, the heel folds up while the thigh passes under the hips and opens again as it reaches
  // forward, so the shin does not tuck behind a raised thigh (into a skirt); a soft knee in stance.
  const lagged = Math.cos(phase - RUN_KNEE_LAG);
  const stride = amount * (1 - (1 - CROUCH_STRIDE) * c);
  const sprint = (Math.max(0, -lagged) * RUN_TUCK + Math.max(0, lagged) * RUN_STANCE_KNEE) * stride;
  return walk * (1 - run) + sprint * run;
};

const poseLegs = (rig: CharacterRig, gait: Gait): void => {
  const { swing, thigh, lean, knee } = gait;
  // Leg angles are relative to the leaning body: take the lean back out.
  const reach = RUN_REACH * gait.run;
  rig.legL.rotation.x = swing + thigh - lean - reach;
  rig.legR.rotation.x = -swing + thigh - lean - reach;
  // The rig's left is -X: a negative turn about Z opens the left leg.
  rig.legL.rotation.z = -CROUCH_SPREAD * gait.c;
  rig.legR.rotation.z = CROUCH_SPREAD * gait.c;
  rig.kneeL.rotation.x = legKnee(swing, rig.phase, gait) + KNEE_REST + knee;
  rig.kneeR.rotation.x = legKnee(-swing, rig.phase + Math.PI, gait) + KNEE_REST + knee;
};

/** How far a running arm turns in over the chest as it comes forward, by the square of its swing (radians). */
const RUN_IN = 0.68;
/** A run's arm coming forward, in instead of further out along its lean (G-2095), `w` of the way. */
const swingIn = (rig: CharacterRig, side: 0 | 1, swing: number, run: number, w: number): void => {
  (side === 0 ? rig.armL : rig.armR).rotation.y += outBy(side, -RUN_IN * Math.max(0, swing) ** 2 * run * w);
};

/** Takes an arm posed as `freeArm` over into a jog's, or a limping one's as fast, as far as it is free (0..1). */
const jogIn = (rig: CharacterRig, side: 0 | 1, swing: number, { run, jog }: Gait, free: number): void => {
  const from = freeArm(swing, run);
  // Hands that hold someone are not a limping one's (G-1594).
  const to = pacedArm(swing, jog, rig.handsBusy ? 0 : limpOf(rig.hurt ?? 0));
  const w = to.share * free;
  const [arm, elbow] = side === 0 ? [rig.armL, rig.elbowL] : [rig.armR, rig.elbowR];
  arm.rotation.x += (to.armX - from.armX) * w;
  arm.rotation.y += outBy(side, to.turn * w);
  elbow.rotation.x += (to.elbowX - from.elbowX) * w;
};

const poseArms = (rig: CharacterRig, gait: Gait, dt: number, combat: RigCombat): void => {
  const { swing, run, jog, amount, lean } = gait;
  relaxHands(rig, run);
  if (rig.leftHold) {
    rig.armL.rotation.x = rig.leftHold[0];
    rig.elbowL.rotation.x = rig.leftHold[1];
  } else {
    const { armX, elbowX } = freeArm(swing, run);
    rig.armL.rotation.x = armX;
    rig.elbowL.rotation.x = elbowX;
  }
  const out = armLean(rig, run);
  rig.armL.rotation.z = outBy(0, out);
  if (rig.aiming && rig.melee) poseMeleeArms(rig, swing, dt, run, combat.guard ?? 0);
  else if (rig.aiming) {
    // A gunner whose magazine ran dry punches and kicks too (ADR-0125 4a).
    stepSwing(rig, dt);
    if (rig.swing) hurryReload(rig, dt);
    poseWeaponArms(rig, swing, amount, dt, run, combat.aim ?? 0);
  } else {
    const { armX, elbowX } = freeArm(-swing, run);
    rig.armR.rotation.x = armX;
    rig.armR.rotation.z = outBy(1, out);
    rig.elbowR.rotation.x = elbowX;
  }
  // The arm swings against the leg of its side; one that holds something stays with it.
  if (run > 0 || jog > 0) {
    const left = rig.leftHold ? 0 : rig.aiming ? 1 - rig.drawn * (rig.melee || rig.grip ? 1 : smooth(rig.aim)) : 1;
    // Not on its way to the holster, which is beside the hip.
    const right = rig.aiming ? Math.max(0, 1 - 3 * rig.drawn) : 1;
    swingIn(rig, 0, swing, run, left);
    swingIn(rig, 1, -swing, run, right);
    // A hand after a magazine is the reload's.
    jogIn(rig, 0, swing, gait, left * (1 - reloadDown(rig)));
    jogIn(rig, 1, -swing, gait, right);
  }
  // Arms hang and aim in world terms, so the lean is taken out of them too.
  rig.armL.rotation.x -= lean;
  rig.armR.rotation.x -= lean;
  if (rig.aiming && rig.drawn >= 0.5) {
    closeHand(rig, 1, 1, 1);
    // The support hand under a raised pistol half closes round the other.
    // Bare fists are both closed.
    if (rig.fists) closeHand(rig, 0, 1, 1);
    else if (!rig.melee && !rig.leftHold) closeHand(rig, 0, 0.5, smooth(Math.min(1, Math.max(0, rig.aim))));
  }
  const w = holdWeight(rig);
  if (w <= 0) pointPistol(rig);
  if (w > 0) {
    const left = rig.leftHold ? 0 : w;
    holdLongGun(rig, rig.grip!, rig.stoop + lean, w, left, reloadReach(rig));
    closeHand(rig, 0, 0.6, left);
  }
};

/** One knee leads: the jump reads as a step into the air, not a hop on both feet. */
const applyAirPose = (rig: CharacterRig, air: number | undefined): void => {
  const legs = jumpLegs(air ?? rig.lastAir ?? 0);
  const w = rig.airBlend;
  rig.legL.rotation.x += w * legs.thigh;
  rig.legR.rotation.x += w * legs.thigh * 0.55;
  rig.kneeL.rotation.x += w * legs.knee;
  rig.kneeR.rotation.x += w * legs.knee * 0.7;
  // Arms out for balance; a weapon arm stays where it aims.
  if (holdWeight(rig) <= 0) {
    rig.armL.rotation.x -= w * 0.45;
    rig.armL.rotation.z += outBy(0, w * 0.35);
  }
  if (!rig.aiming) {
    rig.armR.rotation.x -= w * 0.45;
    rig.armR.rotation.z += outBy(1, w * 0.35);
  } else if (!rig.melee && holdWeight(rig) <= 0) {
    // A pistol carried low comes up over the thigh that leads (G-2011).
    rig.armR.rotation.x -= w * 0.45 * (1 - rig.aim);
  }
};

/** Drop and lean with the feet planted, bob and breathing; the head keeps looking ahead. */
const poseBody = (rig: CharacterRig, { c, thigh, knee, lean, run, amount }: Gait, dt: number): void => {
  const offset = c > 0 ? crouchDelta(rig, thigh, knee, lean, CROUCH_SPREAD * c) : { y: 0, z: 0 };
  const breathe = Math.sin(rig.time * 1.7) * 0.006;
  // Bob: a soft dip at a walk, a push-off and flight at a run.
  const bob = Math.abs(Math.cos(rig.phase)) * (0.04 + 0.05 * run) * amount * (1 - 0.5 * c) - 0.03 * run;
  rig.body.position.y = bob + breathe + offset.y;
  dipFull(rig, offset.y);
  rig.body.position.z = offset.z;
  rig.body.rotation.x = rig.stoop + lean;
  // A hit's jolt is the hit reaction clip's, laid on after (`clips/body-pose.ts`); here it only fades.
  rig.flinch = Math.max(0, rig.flinch - dt * 5);
  rig.body.rotation.z = 0;
  // The head keeps looking ahead over the lean.
  rig.head.rotation.x = -lean * 0.8;
  // With a long gun the body stands bladed; the head looks ahead past it and the legs keep
  // stepping the way the character goes (they turn back under the hips).
  const blade = bladeOf(rig, holdWeight(rig));
  rig.body.rotation.y = blade;
  rig.head.rotation.y = -blade;
  rig.legL.rotation.y = -blade;
  rig.legR.rotation.y = -blade;
};

/**
 * Procedural animation: walk cycle with knees and elbows, crouch, idle breathing, hit flinch,
 * death fall. `crouch` is 0 standing .. 1 fully down (already eased by the simulation): hips
 * and knees bend, the body drops and leans in with the feet planted, the head and arms keep
 * looking and aiming forward. `combat` holds the weapon up while aiming (ADR-0019) and raises
 * a melee guard; melee swings and staggers come from `startSwing` and `startStagger`.
 */
export const animateRig = (rig: CharacterRig, speed: number, dt: number, crouch = 0, combat: RigCombat = {}, motion: RigMotion = {}): void => {
  rig.time += motion.clock ?? dt;
  turnToes(rig, 0, 0);
  clearFull(rig);
  if (rig.dying !== null) {
    rig.dying += dt;
    animateDeath(rig, rig.dying);
    return;
  }
  const still = updateAirAndClimb(rig, dt, motion);
  const gait = gaitOf(rig, speed * (1 - still), dt, crouch);
  poseLegs(rig, gait);
  poseArms(rig, gait, dt, combat);
  if (rig.airBlend > 0.001) applyAirPose(rig, motion.air);
  poseBody(rig, gait, dt);
  if (motion.climb !== undefined) rig.ladder = motion.rungs ?? null;
  if (rig.climbBlend > 0.001) {
    reachForRungs(rig, rig.climbBlend, rig.ladder);
    climbLegs(rig, rig.climbBlend);
  }
  // Bare fists take the body from their clips (ADR-0125), and so does a baton or blade while its
  // clips hold the figure (stage 2; `meleeGrip` is set by the last frame's `poseMelee`): no
  // procedural swing twists it under the clip's chest.
  if (rig.aiming && rig.melee && !rig.fists && rig.meleeGrip === null) applySwingBody(rig);
  applyStagger(rig, dt);
};

/**
 * Plays a melee swing (strike `strike` of the combo, or `move.move` outside it, ADR-0125 4b2a; `move.own`
 * the player's) over the simulation's windup and recovery.
 */
export const startSwing = (rig: CharacterRig, strike: number, windup: number, recovery: number, move: Pick<Swing, "move" | "own"> = {}): void => {
  const nth = move.own === false && !move.move ? { nth: nextBlow(rig) } : {};
  rig.swing = { strike, windup: Math.max(0, windup), recovery: Math.max(0, recovery), elapsed: 0, ...move, ...nth };
  rig.guard = 0;
};

/** Plays a stagger for `seconds`; it also cuts a swing short. */
export const startStagger = (rig: CharacterRig, seconds: number): void => {
  rig.stagger = rig.staggerTotal = Math.max(0.1, seconds);
  noteStagger(rig);
  rig.swing = null;
  // As long as a knockdown (ADR-0125 etap 3b): he goes down (`poseKnockdown`).
  if (seconds >= MELEE_KNOCKDOWN - 1e-6) rig.knockedAt = rig.time;
};

/** Holsters or draws the pistol, animated unless `instant` (a character brought in, G-1324). */
export const setWeaponDrawn = (rig: CharacterRig, drawn: boolean, instant = false): void => {
  rig.drawTarget = drawn;
  // Settled by the next `easeDrawn`, to its target: an empty hand or busy hands draw nothing even then.
  if (instant) rig.snapDraw = true;
};

/** Plays a reload step of `seconds`; `perRound` for one round of a shotgun's run of rounds. */
export const startReload = (rig: CharacterRig, seconds: number, perRound = false): void => {
  beginReload(rig, seconds, perRound);
};

/** Brings the weapon up to aim for a moment, e.g. on a shot. */
export const raiseWeapon = (rig: CharacterRig): void => {
  rig.aimHold = AIM_HOLD;
  // A shot cuts a reload short (a shotgun with a round in fires mid-reload): the weapon comes up.
  rig.reload = 0;
};

/** Starts the death fall; the renderer disposes the rig when `deathFinished` says so. */
export const startDeath = (rig: CharacterRig): void => {
  if (rig.dying !== null) return;
  rig.dying = 0;
  // The blow under way dies with it (ADR-0125 4b2a).
  rig.swing = null;
  // The root stands where the views put the living figure (terrain height plus lift); the fall is relative to it.
  rig.deathGround = rig.root.position.y;
};

export const deathFinished = (rig: CharacterRig): boolean => rig.dying !== null && rig.dying > DEATH_FALL + DEATH_LINGER + 1.2;
