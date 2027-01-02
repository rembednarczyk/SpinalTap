import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig, Swing } from "../character-rig";
import { legLengths } from "../soles";
import { onToes, putOnToes, tipsOf } from "../toes-up";
import { ankleOf, bootLow, footUnder, hipsAt, moveAnkle, standOnToes } from "./ground";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";
import { inLandingRoll, landingRollAt, landsInRoll } from "./roll-at";
import { weaponFeetAt } from "./melee-clips";
import { type Shown, type Skeleton, apart, blankJoints, blankShown, jointsIn, keep, layShown, skeletonOf } from "./shown-pose";
import { type Steps, layStep, stepsFrom, stepsThroughFrom } from "./stop-steps";
import { type KneelSteps, kneelSteps } from "./kneel-stop";
import { fullClears } from "./full-share";
import { type FullKept, keepFull, layKept } from "./full-pose";

/*
 * One pose cut short for another. A stagger ends a swing at once, and with it went all of its clip in
 * one frame: the fist, the foot and the head jumped up to 1.4 m (G-2052). So did a figure that starts
 * down on its knee (G-2059) or turns back half way out of a cover (G-2062), or a thug stopped for his challenge (ADR-0125 4b2b2): they ask for it
 * (`easeOver`). The figure goes on from the pose it was last shown in to the new one instead. A gait
 * the simulation changes at once does the same (G-2070): stopped, it comes to its stand in steps
 * (`stop-steps.ts`), and so do a hit on a figure still staggered (G-2074) and a blow's start and end (G-2071).
 */

/** How soon a cut swing's pose gives way (s), as an NPC's blow does. */
const FADE = 0.1;
/** The fastest it carries a joint (m/s), some 14 cm a frame: a kicking foot, 1.3 m from where it stands staggered, takes longer. */
const FASTEST = 8.4;

/** Into a blow, that little faster: it is all the blow's by the time it can be read. */
const INTO = 8.9;

/** Below this speed (m/s) the figure stands: the legs are not all the walk's any more (`leg-pose.ts`). */
const STANDS = 0.9;
/** A stop's torso goes over as long as its feet take (s). */
const STOP_FADE = 0.3;
/** Come to a stand, the head of a body that is not the heroine's goes no faster than this (m/s): the men's idles lean further than hers, and in the middle of the going over it went 4 cm in a frame. The torso takes a little longer for it, the feet do not. */
const HEAD_CALM = 1.2;
/** A pose far from the next one (`calmOver`: a roll, a cover) gives way so soon at the earliest (s). */
const CALM_FADE = 0.2;
/** Stopped or struck in a landing's roll, the head and the hips go over into it no faster than this (m/s): a little faster than the roll has them go. */
const ROLL_IN = 7.2;
/** How much of what has given way may come back in a frame, tried one after the other. */
const BACK = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
/** When a blow's pose has all of the figure at the latest (`readyIn`): seconds before it lands, and the share of a short windup. */
const BLOW = 0.2;
const READY = 0.75;
/** The player's windups, up to this long (s), are over before that: hers thrown on the run took the head 23 cm aside in a frame. They go over as long as the windup but its last, slower at first. */
const SHORT = 0.25;
const SHORT_READY = 0.95;
const LATE = 1.25;
/** A blow stepped through into: its arms go over by this share of the rest's. With all of it the weapon was hardly drawn back. */
const WOUND = 0.6;
/** The player's own blow, begun over the flight of a run, brings her down to the ground no faster than this (m/s): at once, it took all of her 19 cm down in a frame. */
const FALLS = 6;
/** The blow itself goes at its own speed this long after it lands (s). */
const FOLLOW = 0.06;

/** The least of its way a foot goes on by in a frame while its knee holds it back. */
const WAITS = 0.2;

const smooth = (t: number): number => t * t * (3 - 2 * t);

const nodesOf = (rig: CharacterRig): CharacterRig["body"][] => [rig.body, rig.head, rig.legL, rig.legR, rig.kneeL, rig.kneeR, rig.armL, rig.armR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR, rig.gunHold];

interface Pose {
  /** The turns of `nodesOf` and the places of those that move: the body and the long gun's hold. */
  readonly turns: readonly Quaternion[];
  readonly body: Vector3;
  readonly gun: Vector3;
  readonly fist: readonly number[];
  readonly hold: readonly number[];
  /** How far the boot behind stands on its toes (`onToes`). */
  readonly toes: number;
  /** How far under the ground the lower foot is (`footUnder`), and with the boots tipped as a crouched step has them, as far as it showed that (`tips`, 0..1). */
  readonly under: number; readonly tipped: number; readonly tips: number;
}
const poseOf = (rig: CharacterRig): Pose => ({
  turns: nodesOf(rig).map((n) => rotationOf(n).clone()),
  body: rig.body.position.clone(),
  gun: rig.gunHold.position.clone(),
  fist: [...rig.hands.fist],
  hold: [...rig.hands.hold],
  toes: onToes(rig),
  under: footUnder(rig), tipped: tipsOf(rig).w > 0 ? -Math.min(bootLow(rig, 0), bootLow(rig, 1)) : footUnder(rig), tips: stateOf(rig).tips,
});

/** The first of `nodesOf` that is a leg's (the thighs, then the shins), and that is an arm's: all after it are, and what they hold. */
export const [LEGS_FROM, ARMS_FROM] = [2, 6] as const;

/** The turn from `from` to `to`, round the nearer way: round the other one, a leg that had hardly moved swung 57 degrees aside in a frame (G-2303). */
export const shortWay = (from: Quaternion, to: Quaternion): Quaternion => {
  const by = Quaternion.Inverse(from).multiplyInPlace(to);
  return by.w < 0 ? by.scaleInPlace(-1) : by;
};

/** Turns `node` `w` of the way to `q`, round the way `way` goes, and keeps in it how that goes now: a chest upside down is as near by either, and half way over it went round the other one; so did what was left of a run over a landing's roll, turned right round since it was cut (G-2303). */
export const turnOn = (node: CharacterRig["body"], q: Quaternion, w: number, way: Quaternion): void => {
  const own = rotationOf(node);
  const by = Quaternion.Inverse(own).multiplyInPlace(q);
  if (Quaternion.Dot(by, way) < 0) by.scaleInPlace(-1);
  way.copyFrom(by);
  const half = Math.acos(Math.max(-1, Math.min(1, by.w)));
  const k = half < 1e-6 ? w : Math.sin(half * w) / Math.sin(half);
  const turned = own.multiply(new Quaternion(by.x * k, by.y * k, by.z * k, Math.cos(half * w)));
  if (node.rotationQuaternion) node.rotationQuaternion.copyFrom(turned);
  else node.rotation.copyFrom(turned.toEulerAngles());
};

/** Where the hips are of a body at `at` turned by `turn`. */
const hipsOn = (at: Vector3, turn: Quaternion, rig: CharacterRig): Vector3 => new Vector3(0, rig.legL.position.y, 0).applyRotationQuaternion(turn).addInPlace(at);

/** Lays `pose` over the figure's own, `w` of the way, the arms and what they hold `arms` of it; `ways`: the way round for each (`turnOn`), the body about the hips and not its origin at the feet. */
const layOver = (rig: CharacterRig, pose: Pose, w: number, arms = w, ways: readonly Quaternion[] | null = null, legs?: readonly Quaternion[]): void => {
  const hips = ways && hipsOn(rig.body.position, rotationOf(rig.body), rig).scaleInPlace(1 - w).addInPlace(hipsOn(pose.body, pose.turns[0]!, rig).scaleInPlace(w));
  stateOf(rig).nodes.nodes.forEach((n, i) => {
    const [k, way] = [i < ARMS_FROM ? w : arms, ways?.[i] ?? legs?.[i - LEGS_FROM]];
    if (k <= 0) return;
    if (way) turnOn(n, pose.turns[i]!, k, way);
    else turnTowards(n, pose.turns[i]!, k);
  });
  if (hips) rig.body.position.addInPlace(hips.subtractInPlace(hipsOn(rig.body.position, rotationOf(rig.body), rig)));
  else rig.body.position.addInPlace(pose.body.subtract(rig.body.position).scale(w));
  rig.gunHold.position.addInPlace(pose.gun.subtract(rig.gunHold.position).scale(arms));
  putOnToes(rig, onToes(rig) + (pose.toes - onToes(rig)) * w);
  for (const side of [0, 1] as const) {
    rig.hands.fist[side] += (pose.fist[side]! - rig.hands.fist[side]) * arms;
    rig.hands.hold[side] += (pose.hold[side]! - rig.hands.hold[side]) * arms;
  }
};

/** Where the joints and the ankles are in the figure's frame, into `into`. */
const jointsOf = (rig: CharacterRig, into = blankJoints(JOINTS)): Float64Array => {
  const { nodes, now } = stateOf(rig);
  keep(rig, nodes, now);
  return jointsIn(nodes, now, into);
};
/** How many nodes `nodesOf` has. */
const JOINTS = 13;

/** The last of the torso's and the head's, which come first. */
const HEAD = 1;
/** The head and the thighs' joints. */
const HEAD_HIPS = [HEAD, 2, 3];

/** Which of them are the arms' and what they hold; the ankles come last. */
const isArm = (i: number): boolean => i >= ARMS_FROM && i <= ARMS_FROM + 6;

export interface Cut {
  readonly pose: Pose;
  readonly fade: number;
  /** Seconds after which none of it is left, however fast the joints go: a blow lands in its own pose. */
  readonly until: number;
  /** A blow took over; `down`, from one standing still: he stands on the ground at once, whatever stride he was stopped in; `falls`: the player to it (`FALLS`). */
  readonly blow: boolean;
  readonly down: boolean;
  readonly falls: boolean;
  /** A blow with a short windup: its arms go at their own speed, the head and the legs no faster than out of anything else. */
  readonly quick: boolean;
  /** A blow under way as its legs stopped or set off: its arms are its own again this long after (s), or it landed half a metre off. Infinity: they go with the rest. */
  readonly armsBy: number;
  /** The end of a baton's or a blade's swing: its arms alone, the torso comes back slower (`weaponEaseOut`). */
  readonly arms: boolean;
  /** A blow felled him with his hips this high (m): he gives at once and is slower at the end, not at both, and his hips never rise. Null: none did. */
  readonly struck: number | null;
  /** How the pose was off the figure's own as it was cut: one that runs on is laid over with that, its legs not held still. */
  off: Pose | null;
  /** A short windup from the other foot ahead: both step past each other for it, and the arms wind up ahead of the rest (`WOUND`). */
  readonly through: boolean;
  /** The steps to a stand, or through into a blow; null for none. */
  steps: Steps | null;
  /** The way from a crouched walk down onto the knee (`kneelsNow`); null for none. */
  readonly kneel: KneelSteps | null;
  /** The most the head and the hips go (m/s), Infinity: as the rest. Such a one has what of every bone it showed go with it, and each joint its way round (`turnOn`). */
  readonly calm: number;
  readonly ways: readonly Quaternion[] | null; /** The way round of its thighs and its shins alone, for a death (`death-clips.ts`). */ legs?: readonly Quaternion[];
  readonly full: FullKept | null;
  /** She has gone faster since it began: its steps do not stop her any more, however slowly she goes on. */
  offAgain: boolean;
  t: number;
  w: number;
  /** Where the joints were last shown. */
  readonly shown: Float64Array;
}

interface CutState {
  readonly nodes: Skeleton;
  /** The figure as last shown, and whether it was yet. */
  readonly last: Shown;
  /** Its own pose this frame, and whatever is being measured. */
  readonly own: Shown;
  readonly now: Shown;
  readonly at: readonly [Float64Array, Float64Array];
  seen: boolean;
  /** The swing it was in then, the seconds of stagger it had left, how long that was in all, and its speed (m/s). */
  swing: Swing | null;
  stagger: number;
  total: number;
  speed: number;
  /** Seconds a new pose asked to come in over (`easeOver`), from the next frame posed; null for none. */
  asked: number | null;
  /** It goes from a crouched walk down onto its knee this frame (`kneelsNow`), and for how long it has not slowed down (s). */
  kneels: boolean;
  steady: number;
  /** The same, calmly (`calmOver`): the most the head and the hips go (m/s). */
  calm: number;
  /** What of every bone it last showed, and how far its boots were tipped (`tipsOf`). */
  full: FullKept | null; tips: number;
  /** The pose that was cut, and how much of it still shows. */
  cut: Cut | null;
}
const states = new WeakMap<CharacterRig, CutState>();
const stateOf = (rig: CharacterRig): CutState => {
  let s = states.get(rig);
  if (!s) {
    s = { nodes: skeletonOf(nodesOf(rig)), last: blankShown(JOINTS), own: blankShown(JOINTS), now: blankShown(JOINTS), at: [blankJoints(JOINTS), blankJoints(JOINTS)], seen: false, swing: null, stagger: 0, total: 0, speed: 0, asked: null, kneels: false, steady: 0, calm: Infinity, full: null, tips: 0, cut: null };
    states.set(rig, s);
  }
  return s;
};

/** The pose the figure has now is not a frame's step from the one it was last shown in: it goes over to it in `seconds`. */
export const easeOver = (rig: CharacterRig, seconds: number): void => {
  stateOf(rig).asked = seconds;
};
/**
 * The same from a pose far from the next one: as long as the head and the hips take at `most` (m/s). Ask before the frame
 * is posed: the figure is as it was drawn then, with what goes over its poses after them (the ground, the clothes).
 */
export const calmOver = (rig: CharacterRig, most: number): void => {
  const s = stateOf(rig);
  Object.assign(s, { asked: CALM_FADE, calm: most });
  keep(rig, s.nodes, s.last);
  s.full = keepFull(rig);
};
/** How much of a pose that gives way calmly still shows (0..1). */
export const calmLeft = (rig: CharacterRig): number => {
  const cut = states.get(rig)?.cut;
  return cut && cut.calm < Infinity ? cut.w : 0;
};

/** Lays `w` of the cut's pose over the figure's own (kept in its state, its lower foot `under` the ground), stands it as far off the ground as the two are and has it step. */
const layCut = (rig: CharacterRig, under: number, pose: Pose, w: number, cut: Cut, stride: number): void => {
  const { nodes, own } = stateOf(rig);
  layShown(rig, nodes, own);
  if (cut.arms) return layOver(rig, pose, 0, w);
  if (cut.steps) cut.steps.stand(rig, cut.t);
  // A boot cut short on its heel or its toes comes flat, and the figure down with it; one that was not stays as high (off the ground in a sprint as she crouches, her hips fell 6 cm in a frame).
  const stood = pose.tipped + (pose.under - pose.tipped) * (pose.tips > 0 ? Math.min(1, tipsOf(rig).w / pose.tips) ** 2 : 1);
  layOver(rig, pose, w, cut.through ? w * WOUND : Math.min(w, Math.max(0, 1 - cut.t / cut.armsBy)), cut.ways, cut.legs);
  if (cut.ways) {
    // Going over, its feet are where they are: they are only kept out of the ground.
    rig.body.position.y += Math.max(0, footUnder(rig) - Math.max(0, under * (1 - w) + stood * w));
    return standOnToes(rig);
  }
  rig.body.position.y += footUnder(rig) - under * (1 - w) - (cut.falls ? Math.min(under, stood + FALLS * cut.t) : cut.down ? under : stood) * w;
  if (cut.steps) layStep(rig, cut.steps, cut.t, stride);
  const up = cut.struck === null ? 0 : hipsAt(rig) - cut.struck;
  if (up > 0) {
    // Over legs half way from a crouch into the fall he half stood up: they bend for it instead.
    rig.body.position.y -= up;
    for (const side of [0, 1] as const) moveAnkle(rig, side, new Vector3(0, up, 0));
  }
  standOnToes(rig);
};

/** `a` off `b`, and `b` with that put back on. */
const offBy = (a: Pose, b: Pose): Pose => ({ ...a, turns: a.turns.map((q, i) => Quaternion.Inverse(b.turns[i]!).multiply(q)), body: a.body.subtract(b.body), gun: a.gun.subtract(b.gun) });
const putOn = (b: Pose, off: Pose): Pose => ({ ...off, turns: b.turns.map((q, i) => q.multiply(off.turns[i]!)), body: b.body.add(off.body), gun: b.gun.add(off.gun) });

/** Lays the next frame of the cut: as much of the pose gone as its fade wants, but no joint faster than `FASTEST`. */
export const stepCut = (rig: CharacterRig, cut: Cut, dt: number): void => {
  const s = stateOf(rig);
  keep(rig, s.nodes, s.own);
  if (cut.kneel) {
    cut.t += dt;
    cut.kneel.stand(rig);
    cut.w = cut.kneel.left(cut.t);
    layOver(rig, cut.pose, cut.w);
    cut.kneel.lay(rig, cut.t);
    return standOnToes(rig);
  }
  const under = footUnder(rig);
  const own = cut.off && poseOf(rig);
  let pose = own ? putOn(own, cut.off!) : cut.pose;
  cut.t += dt;
  const gone = Math.min(1, cut.t / cut.fade);
  const most = Math.max(0, 1 - (cut.t / cut.until) ** (cut.quick ? LATE : 1));
  let wish = Math.min(cut.w, cut.struck !== null ? (1 - gone) ** 2 : 1 - smooth(gone), most);
  const far = (cut.blow ? INTO : FASTEST) * dt;
  /** What is laid now. */
  let [laid, strode] = [NaN, NaN];
  const lay = (w: number, stride: number): void => {
    if (w !== laid || stride !== strode) layCut(rig, under, pose, w, cut, stride);
    [laid, strode] = [w, stride];
  };
  const tooFar = (w: number, stride = far): boolean => {
    lay(w, stride);
    const now = jointsOf(rig, s.at[0]);
    for (let i = 0; i < JOINTS + 2; i++) if (!(cut.quick && isArm(i)) && apart(now, cut.shown, i) > far) return true;
    return false;
  };
  /** The largest of what goes between `from` and `to` that is not too far, `from` at the least; `to` is. */
  const upTo = (from: number, to: number, isFar: (at: number) => boolean): number => {
    let [near, off] = [from, to];
    for (let i = 0; i < 6; i++) {
      const at = (near + off) / 2;
      if (isFar(at)) off = at;
      else near = at;
    }
    return near;
  };
  if (cut.calm < Infinity || (cut.steps && !cut.blow && fullClears(rig))) {
    const [parts, most] = cut.calm < Infinity ? [HEAD_HIPS, cut.calm * dt] : [[HEAD], HEAD_CALM * dt];
    /** The most one of `parts` goes this frame (m) with `w` of the pose. */
    const goes = (w: number): number => {
      lay(w, far);
      const now = jointsOf(rig, s.at[0]);
      return Math.max(...parts.map((i) => apart(now, cut.shown, i)));
    };
    const nods = (w: number): boolean => goes(w) > most;
    if (nods(wish)) {
      // A kick in a landing's roll has its body only some frames into it, and that turns over under the pose then: more of the pose again holds the head back (G-2303).
      const held = cut.calm === ROLL_IN && nods(cut.w) ? BACK.map((share) => cut.w + (1 - cut.w) * share) : null;
      wish = held ? held.reduce((best, w) => (goes(w) < goes(best) ? w : best)) : upTo(cut.w, wish, nods);
    }
  }
  // Going over calmly its feet go as far round as the head and the hips let them.
  if (cut.ways) {
    lay(wish, far);
    cut.w = wish;
  } else if (tooFar(wish)) {
    // A knee goes further than its foot where the leg is nearly straight: the foot is what waits for it, a little.
    if (cut.steps) {
      const stride = upTo(far * WAITS, far, (at) => tooFar(wish, at));
      const was = cut.w;
      cut.w = wish;
      if (tooFar(wish, stride)) cut.w = upTo(Math.min(was, most), wish, (w) => tooFar(w, stride));
      lay(cut.w, stride);
    } else {
      if (own) {
        // The run it is laid over changed that much by itself, slowed a little less than a gait: on from where she was shown, which is never too far.
        layShown(rig, s.nodes, s.last);
        pose = poseOf(rig);
        cut.off = offBy(pose, own);
        cut.w = 1;
      }
      cut.w = upTo(Math.min(cut.w, most), wish, tooFar);
      lay(cut.w, far);
    }
  } else cut.w = wish;
  jointsOf(rig, cut.shown);
  cut.steps?.shown(rig);
};

/** A cut of the pose the figure has now, that gives way in `fade` seconds, `until` at the latest (`stepCut`, by the caller): a death's (`death-clips.ts`). */
export const cutHere = (rig: CharacterRig, fade: number, until: number): Cut => ({ pose: poseOf(rig), fade, until, blow: false, down: false, falls: false, quick: false, armsBy: Infinity, arms: false, through: false, struck: hipsAt(rig), off: null, steps: null, kneel: null, calm: Infinity, ways: null, full: null, offAgain: false, t: 0, w: 1, shown: jointsOf(rig) });

/** The figure goes over from the pose it was last shown in to what it does next, as from a cut blow: a man stopped dead from a run. */
export const easeFromHere = (rig: CharacterRig): void => easeOver(rig, FADE);

/** Slowed down over some frames the last of it is less than a gait (a gamepad's stick let go): what a run goes on with, laid over that run, does not hold a stand back (G-2070). */
const halts = (s: CutState, speed: number): boolean => speed < STANDS && !!s.cut?.off;

/** How much faster (m/s) than the frame before a figure is off again. */
const OFF = 1e-3;
const goesOff = (s: CutState, speed: number): boolean => speed > s.speed + OFF;

/** The simulation has just stopped the figure on its feet, or it is in its steps still and not off again (the fight stance goes as slowly as it came then, a knee jumped 20 to 44 cm): it comes to its stand in them, from the pose it was last shown in. Ask before `easeCuts`. */
export const stopsNow = (rig: CharacterRig, speed: number, feet: number, low: boolean): boolean => {
  const s = stateOf(rig);
  return s.seen && speed < STANDS && !goesOff(s, speed) && (s.speed - speed > GAIT || halts(s, speed) || (!!s.cut?.steps && !s.cut.offAgain)) && feet > 0.99 && !low && !rig.swing && rig.stagger <= 0;
};

/** A crouched figure as slow as this (m/s), or to be still within so long (s) at the rate it slows down, goes down onto its knee; one that goes on at a steady pace for so long (s) does not. */
const KNEELS = { slow: 0.3, within: 0.2, steady: 0.1 } as const;
/** The crouched figure comes to a stand, or is on its way down onto the knee still: the kneel has it at once and it steps into it (`kneel-stop.ts`). `free`: on its feet, with nothing else to do. Ask before `easeCuts`. */
export const kneelsNow = (rig: CharacterRig, speed: number, dt: number, free: boolean): boolean => {
  const s = stateOf(rig);
  const slows = s.speed - speed;
  s.steady = slows > OFF ? 0 : s.steady + dt;
  const begins = s.speed >= STANDS * 0.5 && slows > OFF && (speed * dt <= slows * KNEELS.within || speed <= KNEELS.slow);
  const goesOn = !!s.cut?.kneel && !goesOff(s, speed) && (speed <= KNEELS.slow || s.steady < KNEELS.steady);
  return (s.kneels = s.seen && free && !rig.swing && rig.stagger <= 0 && (begins || goesOn));
};

/** A change of speed (m/s) in a frame that is a stop, a start or another gait, not a slide coming to its end. */
const GAIT = 1;
/** What the simulation switched since the last frame that the pose may have to go over for: at once, or a little every frame (one cut goes on through that), or behind a cover for its legs' sake only (its arms bring up a gun as fast as they do, G-2120). */
const switched = (rig: CharacterRig, s: CutState, speed: number, low: boolean): "now" | "on" | "legs" | null => {
  // A stagger takes free arms out of the idle's or the kneel's at once too, and at its end gives them back (G-2058); a new one, a shorter one too, starts from upright (G-2074).
  if (rig.stagger > 0 !== s.stagger > 0 || rig.stagger > s.stagger || (rig.stagger > 0 && rig.staggerTotal !== s.total)) return "now";
  // Once its clip is in, a landing's roll has all of the figure, however fast it goes on: half way over, the way from one run to the other threw the head aside by 34 cm (G-2303).
  if (inLandingRoll(rig) && !landsInRoll(rig)) return null;
  // A dodge goes by fits and starts, and what it came out of goes on giving way through them: begun again at each, it was there still as she went head down (G-2303).
  if (Math.abs(speed - s.speed) > GAIT) return rig.roll !== null ? "on" : "now";
  const sw = rig.swing;
  // One on the way up from behind a cover adds to it, and out of a blow the figure comes back no faster than out of anything else (G-2071).
  const goes = Math.abs(speed - s.speed) > 1e-3 || (rig.stagger > 0 && (low || !!rig.cover)) || (sw !== null && sw.elapsed > sw.windup + FOLLOW);
  // The way in's clip takes a badly wounded man's legs out of his stoop at once (G-2075).
  return goes ? "on" : rig.cover ? "legs" : null;
};
/** Seconds until a blow's pose has all of the figure at the latest, however fast it goes: the last `BLOW` of the windup, or of a short one the last quarter, are the blow's own. Her kick at a sprint comes in slower (`HOP_IN`), and so does what it came out of go: gone in a tenth of a second, a leg went 31 cm in a frame as she stopped for it (G-2368). */
export const readyIn = ({ windup, move, own, air }: Swing, quick: boolean): number =>
  quick ? SHORT_READY * windup : Math.min(READY * windup, move === "kick" && own && !air ? Infinity : Math.max(FADE, windup - BLOW));

/** Where the weapon's blow has the feet, if it lands on the other one ahead than the figure has there now; else null. */
const throughTo = (rig: CharacterRig, sw: Swing): readonly [Vector3, Vector3] | null => {
  const { thigh, shin } = legLengths(rig);
  const to = weaponFeetAt(rig.blade, sw.strike, Math.abs(rig.legL.position.x), thigh, shin);
  return (ankleOf(rig, 0).z - ankleOf(rig, 1).z) * (to[0].z - to[1].z) < 0 ? to : null;
};

/**
 * After all of the frame's poses: keeps the figure's pose as shown, and once a stagger cut a swing, the
 * simulation switched what it does (`switched`) or a new pose asked for it (`easeOver`) gives way from it. `low`: down on the knee or on the way, whose own
 * going the stagger's throw of the arms comes on top of; `feet`: how far it is on its feet. Returns how far the body went sideways, for the
 * caller to keep track of.
 */
export const easeCuts = (rig: CharacterRig, dt: number, low: boolean, speed: number, feet: number): number => {
  const s = stateOf(rig);
  if (rig.dying !== null) {
    s.seen = false;
    s.cut = null;
  }
  const x = rig.body.position.x;
  const sw = rig.swing;
  const kneels = s.kneels && s.asked === null;
  if (s.cut?.kneel && !kneels) [s.cut, s.asked] = [null, s.asked ?? FADE];
  const swung = rig.stagger > 0 && s.swing !== null && !sw;
  const begun = sw !== null && sw !== s.swing;
  const turn = !swung && !begun && s.asked === null ? switched(rig, s, speed, low) : null;
  const edge = turn !== null;
  const fade = swung || begun || edge ? FADE : s.asked;
  /** What is under way calmly stays so whatever is switched meanwhile, a blow or a hit that cuts it short too: only a blow's arms go at its own speed (G-2301). */
  // So is whatever stops or strikes in a landing's roll, or hits her as she goes down into it (G-2303).
  const rolls = landingRollAt(rig) !== null && (begun || speed < STANDS || (rig.stagger > 0 && landsInRoll(rig)));
  const calm = Math.min(s.calm, calmLeft(rig) > 0 ? s.cut!.calm : Infinity, rolls ? ROLL_IN : Infinity);
  s.asked = null;
  s.calm = Infinity;
  const stopped = stopsNow(rig, speed, feet, low);
  if (s.cut && goesOff(s, speed)) s.cut.offAgain = true;
  const gait = Math.abs(speed - s.speed) > GAIT;
  // Stopped or off in the middle of a weapon's swing the legs go over, and till it has landed its arms strike on (G-2071).
  const swings = edge && sw !== null && !!rig.melee && !rig.fists;
  const strikes = swings && gait && sw.elapsed < sw.windup + FOLLOW;
  // A crouched opponent stopped for the blow is down on his feet at once: half way out of the walk his ankles stood 2 to 4 cm too high.
  const squat = begun && low && !sw.own && speed < STANDS && s.speed >= STANDS;
  if (kneels && !s.cut?.kneel) {
    keep(rig, s.nodes, s.own);
    layShown(rig, s.nodes, s.last);
    s.cut = { ...cutHere(rig, FADE, Infinity), struck: null, kneel: kneelSteps(rig) };
    layShown(rig, s.nodes, s.own);
  } else if (!kneels && s.seen && fade !== null && !squat && (turn === null || turn === "now" || !s.cut || halts(s, speed))) {
    // Standing, her fists' windup is all the blow's; a longer one leaves no time to go over in either: it does only from a jump, as of a figure whose guard comes up with the blow.
    const short = begun && sw.windup <= SHORT + 1e-6 && !(rig.fists && speed < STANDS);
    const longer = begun && !short && sw.windup <= BLOW + FADE + 1e-6;
    // With a weapon it goes over in none, but out of a run or the steps to a stand: those would go on past the blow.
    const running = longer && !rig.fists && (gait || !!s.cut?.steps);
    const quick = short || running;
    // Slowed or striking as it goes into a landing's roll it goes over however little it jumps: the clip coming in over that took the head 19 cm in a frame.
    const only = !landsInRoll(rig) && !(begun && rolls) && ((edge && !stopped) || (longer && !running));
    const now = only ? jointsOf(rig, s.at[0]) : null;
    const shown = jointsIn(s.nodes, s.last, s.at[1]);
    const hit = low && rig.stagger > 0 !== s.stagger > 0;
    const arms = swings && !gait;
    /** A run's legs go as far in a frame by themselves, and as a blow begins so do its arms. */
    const strides = (i: number): boolean => (arms ? !isArm(i) : turn === "legs" ? isArm(i) : begun && speed >= STANDS && i > HEAD);
    const jumps = (): boolean => {
      for (let i = 0; i < JOINTS + 2; i++) if (!strides(i) && apart(now!, shown, i) > FASTEST * dt) return true;
      return false;
    };
    if (!only || hit || (!(longer && !rig.fists) && jumps())) {
      const own = poseOf(rig);
      keep(rig, s.nodes, s.own);
      layShown(rig, s.nodes, s.last);
      const pose = poseOf(rig);
      const stops = calm === Infinity && edge && speed < STANDS && s.speed > speed && feet > 0.99 && !low && (!sw || strikes);
      const runs = calm === Infinity && edge && speed >= STANDS && s.speed >= STANDS && !sw;
      const through = quick && !rig.fists && speed < STANDS && feet > 0.99 && !low ? throughTo(rig, sw) : null;
      const down = begun && speed < STANDS && feet > 0.99;
      s.cut = { pose, fade: stops && !sw ? STOP_FADE : fade, blow: begun, through: through !== null, struck: null, down, falls: down && !!sw.own, quick: quick || strikes, armsBy: begun && calm < Infinity ? readyIn(sw, quick) : strikes ? Math.max(dt, SHORT_READY * (sw.windup - sw.elapsed)) : Infinity, arms, until: begun ? Math.max(readyIn(sw, quick), dt) : Infinity, off: runs ? offBy(pose, own) : null, steps: stops ? stepsFrom(rig) : through ? stepsThroughFrom(rig, sw!.windup, through) : null, kneel: null, calm, ways: calm < Infinity ? pose.turns.map((q, i) => shortWay(own.turns[i]!, q)) : null, full: calm < Infinity ? s.full : null, offAgain: false, t: 0, w: 1, shown: shown.slice() };
      layShown(rig, s.nodes, s.own);
    }
  }
  if (s.cut) {
    stepCut(rig, s.cut, dt);
    if (s.cut.full) layKept(rig, s.cut.full, s.cut.w);
    if (s.cut.w <= 0 && (s.cut.steps?.there(s.cut.t) ?? true)) s.cut = null;
  }
  keep(rig, s.nodes, s.last);
  // Asked for by `calmOver` from its own frame; one under way, or a landing's roll, may be cut by the next.
  s.full = calmLeft(rig) > 0 || landingRollAt(rig) !== null ? keepFull(rig) : null;
  s.seen = rig.dying === null;
  s.swing = sw;
  s.stagger = rig.stagger;
  s.total = rig.staggerTotal;
  [s.speed, s.tips] = [speed, tipsOf(rig).w];
  return rig.body.position.x - x;
};
