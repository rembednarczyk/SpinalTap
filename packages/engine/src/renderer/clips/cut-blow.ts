import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig, Swing } from "../character-rig";
import { legLengths } from "../soles";
import { onToes, putOnToes } from "../toes-up";
import { ankleOf, footUnder, hipsAt, moveAnkle, standOnToes } from "./ground";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";
import { weaponFeetAt } from "./melee-clips";
import { type Steps, layStep, stepsFrom, stepsThroughFrom } from "./stop-steps";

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
/** When a blow's pose has all of the figure at the latest (`readyIn`): seconds before it lands, and the share of a short windup. */
const BLOW = 0.2;
const READY = 0.75;
/** The player's windups, up to this long (s), are over before that: hers thrown on the run took the head 23 cm aside in a frame. They go over as long as the windup but its last, slower at first. */
const SHORT = 0.25;
const SHORT_READY = 0.95;
const LATE = 1.25;
/** A blow stepped through into: its arms go over by this share of the rest's. With all of it the weapon was hardly drawn back. */
const WOUND = 0.6;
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
  /** How far under the ground the lower foot is (`footUnder`). */
  readonly under: number;
}
const poseOf = (rig: CharacterRig): Pose => ({
  turns: nodesOf(rig).map((n) => rotationOf(n).clone()),
  body: rig.body.position.clone(),
  gun: rig.gunHold.position.clone(),
  fist: [...rig.hands.fist],
  hold: [...rig.hands.hold],
  toes: onToes(rig),
  under: footUnder(rig),
});

/** The pose a figure was last shown in, as its nodes have it: written over every frame, so with no turns worked out. */
interface Shown {
  /** Per node of `nodesOf` its turn: three angles or a quaternion. */
  readonly turns: Float64Array;
  /** Where the body and the long gun's hold are, then what the hands do and how far the boot behind stands on its toes. */
  readonly rest: Float64Array;
}
const keep = (rig: CharacterRig, nodes: readonly CharacterRig["body"][], { turns, rest }: Shown): void => {
  for (let i = 0, at = 0; i < nodes.length; i++, at += 4) {
    const n = nodes[i]!;
    const q = n.rotationQuaternion;
    turns[at] = q ? q.x : n.rotation.x;
    turns[at + 1] = q ? q.y : n.rotation.y;
    turns[at + 2] = q ? q.z : n.rotation.z;
    turns[at + 3] = q ? q.w : NaN;
  }
  const [b, g] = [rig.body.position, rig.gunHold.position];
  rest[0] = b.x;
  rest[1] = b.y;
  rest[2] = b.z;
  rest[3] = g.x;
  rest[4] = g.y;
  rest[5] = g.z;
  for (let side = 0; side < 2; side++) {
    rest[6 + side] = rig.hands.fist[side]!;
    rest[8 + side] = rig.hands.hold[side]!;
  }
  rest[10] = onToes(rig);
};
const poseFrom = ({ turns, rest }: Shown): Pose => ({
  turns: Array.from({ length: turns.length / 4 }, (_, i) => {
    const [x, y, z, w] = turns.subarray(i * 4, i * 4 + 4) as unknown as [number, number, number, number];
    return Number.isNaN(w) ? Quaternion.FromEulerAngles(x, y, z) : new Quaternion(x, y, z, w);
  }),
  body: new Vector3(rest[0], rest[1], rest[2]),
  gun: new Vector3(rest[3], rest[4], rest[5]),
  fist: [rest[6]!, rest[7]!],
  hold: [rest[8]!, rest[9]!],
  toes: rest[10]!,
  under: 0,
});

/** The first of `nodesOf` that is an arm's: all after it are, and what they hold. */
const ARMS_FROM = 6;

/** Lays `pose` over the figure's own, `w` of the way, the arms and what they hold `arms` of it. */
const layOver = (rig: CharacterRig, pose: Pose, w: number, arms = w): void => {
  nodesOf(rig).forEach((n, i) => (i >= ARMS_FROM || w > 0) && turnTowards(n, pose.turns[i]!, i < ARMS_FROM ? w : arms));
  rig.body.position.addInPlace(pose.body.subtract(rig.body.position).scale(w));
  rig.gunHold.position.addInPlace(pose.gun.subtract(rig.gunHold.position).scale(arms));
  putOnToes(rig, onToes(rig) + (pose.toes - onToes(rig)) * w);
  for (const side of [0, 1] as const) {
    rig.hands.fist[side] += (pose.fist[side]! - rig.hands.fist[side]) * arms;
    rig.hands.hold[side] += (pose.hold[side]! - rig.hands.hold[side]) * arms;
  }
};

/** The rig's shin (m, `humanoid.ts`): the ankle hangs that far under the knee. */
const ANKLE = new Vector3(0, -0.42, 0);
/** Where the joints and the ankles are in the figure's frame. */
const jointsOf = (rig: CharacterRig): Vector3[] => {
  const home = rig.root.computeWorldMatrix(true).clone().invert();
  rig.body.computeWorldMatrix(true);
  const at = nodesOf(rig).map((n) => n.computeWorldMatrix(true));
  const ankles = [at[4]!, at[5]!].map((m) => Vector3.TransformCoordinates(ANKLE, m));
  return [...at.map((m) => m.getTranslation()), ...ankles].map((p) => Vector3.TransformCoordinates(p, home));
};

/** The last of the torso's and the head's, which come first. */
const HEAD = 1;

/** Which of them are the arms' and what they hold; the ankles come last. */
const isArm = (i: number): boolean => i >= ARMS_FROM && i <= ARMS_FROM + 6;

export interface Cut {
  readonly pose: Pose;
  readonly fade: number;
  /** Seconds after which none of it is left, however fast the joints go: a blow lands in its own pose. */
  readonly until: number;
  /** A blow took over; `down`, from one standing still: he stands on the ground at once, whatever stride he was stopped in. */
  readonly blow: boolean;
  readonly down: boolean;
  /** A blow with a short windup: its arms go at their own speed, the head and the legs no faster than out of anything else. */
  readonly quick: boolean;
  /** A blow under way as its legs stopped or set off: its arms are its own again this long after (s), or it landed half a metre off. Infinity: they go with the rest. */
  readonly armsBy: number;
  /** The end of a baton's or a blade's swing: its arms alone, the torso comes back slower (`weaponEaseOut`). */
  readonly arms: boolean;
  /** A blow felled him with his hips this high (m): he gives at once and is slower at the end, not at both, and his hips never rise. Null: none did. */
  readonly struck: number | null;
  /** How the pose was off the figure's own as it was cut: one that runs on is laid over with that, its legs not held still. */
  readonly off: Pose | null;
  /** A short windup from the other foot ahead: both step past each other for it, and the arms wind up ahead of the rest (`WOUND`). */
  readonly through: boolean;
  /** The steps to a stand, or through into a blow; null for none. */
  steps: Steps | null;
  t: number;
  w: number;
  /** Where the joints were last shown. */
  shown: Vector3[];
}

interface CutState {
  readonly nodes: readonly CharacterRig["body"][];
  /** The figure as last shown, and whether it was yet. */
  readonly last: Shown;
  seen: boolean;
  /** The swing it was in then, the seconds of stagger it had left and its speed (m/s). */
  swing: Swing | null;
  stagger: number;
  speed: number;
  /** Seconds a new pose asked to come in over (`easeOver`), from the next frame posed; null for none. */
  asked: number | null;
  /** The pose that was cut, and how much of it still shows. */
  cut: Cut | null;
}
const states = new WeakMap<CharacterRig, CutState>();
const stateOf = (rig: CharacterRig): CutState => {
  let s = states.get(rig);
  if (!s) {
    const nodes = nodesOf(rig);
    s = { nodes, last: { turns: new Float64Array(nodes.length * 4), rest: new Float64Array(11) }, seen: false, swing: null, stagger: 0, speed: 0, asked: null, cut: null };
    states.set(rig, s);
  }
  return s;
};

/** The pose the figure has now is not a frame's step from the one it was last shown in: it goes over to it in `seconds`. */
export const easeOver = (rig: CharacterRig, seconds: number): void => {
  stateOf(rig).asked = seconds;
};

/** Lays `w` of the cut's pose over the figure's own (`own`), stands it as far off the ground as the two are and has it step. */
const layCut = (rig: CharacterRig, own: Pose, pose: Pose, w: number, cut: Cut, stride: number): void => {
  layOver(rig, own, 1);
  if (cut.arms) return layOver(rig, pose, 0, w);
  if (cut.steps) cut.steps.stand(rig, cut.t);
  layOver(rig, pose, w, cut.through ? w * WOUND : Math.min(w, Math.max(0, 1 - cut.t / cut.armsBy)));
  rig.body.position.y += footUnder(rig) - own.under * (1 - w) - (cut.down ? own.under : pose.under) * w;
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
  const own = poseOf(rig);
  const pose = cut.off ? putOn(own, cut.off) : cut.pose;
  cut.t += dt;
  const gone = Math.min(1, cut.t / cut.fade);
  const most = Math.max(0, 1 - (cut.t / cut.until) ** (cut.quick ? LATE : 1));
  const wish = Math.min(cut.w, cut.struck !== null ? (1 - gone) ** 2 : 1 - smooth(gone), most);
  const far = (cut.blow ? INTO : FASTEST) * dt;
  const tooFar = (w: number, stride = far): boolean => {
    layCut(rig, own, pose, w, cut, stride);
    return jointsOf(rig).some((p, i) => !(cut.quick && isArm(i)) && Vector3.Distance(p, cut.shown[i]!) > far);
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
  if (tooFar(wish)) {
    // A knee goes further than its foot where the leg is nearly straight: the foot is what waits for it, a little.
    if (cut.steps) {
      const stride = upTo(far * WAITS, far, (at) => tooFar(wish, at));
      const was = cut.w;
      cut.w = wish;
      if (tooFar(wish, stride)) cut.w = upTo(Math.min(was, most), wish, (w) => tooFar(w, stride));
      layCut(rig, own, pose, cut.w, cut, stride);
    } else {
      cut.w = upTo(Math.min(cut.w, most), wish, tooFar);
      layCut(rig, own, pose, cut.w, cut, far);
    }
  } else cut.w = wish;
  cut.shown = jointsOf(rig);
  cut.steps?.shown(rig);
};

/** A cut of the pose the figure has now, that gives way in `fade` seconds, `until` at the latest (`stepCut`, by the caller): a death's (`death-clips.ts`). */
export const cutHere = (rig: CharacterRig, fade: number, until: number): Cut => ({ pose: poseOf(rig), fade, until, blow: false, down: false, quick: false, armsBy: Infinity, arms: false, through: false, struck: hipsAt(rig), off: null, steps: null, t: 0, w: 1, shown: jointsOf(rig) });

/** The figure goes over from the pose it was last shown in to what it does next, as from a cut blow: a man stopped dead from a run. */
export const easeFromHere = (rig: CharacterRig): void => easeOver(rig, FADE);

/** The simulation has just stopped the figure on its feet: it comes to its stand in steps, from the pose it was last shown in. Ask before `easeCuts`. */
export const stopsNow = (rig: CharacterRig, speed: number, feet: number, low: boolean): boolean => {
  const s = stateOf(rig);
  return s.seen && speed < STANDS && s.speed - speed > GAIT && feet > 0.99 && !low && !rig.swing && rig.stagger <= 0;
};

/** A change of speed (m/s) in a frame that is a stop, a start or another gait, not a slide coming to its end. */
const GAIT = 1;
/** What the simulation switched since the last frame that the pose may have to go over for: at once, or a little every frame (one cut goes on through that). */
const switched = (rig: CharacterRig, s: CutState, speed: number, low: boolean): "now" | "on" | null => {
  // A stagger takes free arms out of the idle's or the kneel's at once too, and at its end gives them back (G-2058); a new one starts from upright (G-2074).
  if (rig.stagger > 0 !== s.stagger > 0 || rig.stagger > s.stagger || Math.abs(speed - s.speed) > GAIT) return "now";
  const sw = rig.swing;
  // One on the way up from behind a cover adds to it, and out of a blow the figure comes back no faster than out of anything else (G-2071).
  const goes = Math.abs(speed - s.speed) > 1e-3 || (rig.stagger > 0 && (low || !!rig.cover)) || (sw !== null && sw.elapsed > sw.windup + FOLLOW);
  return goes ? "on" : null;
};
/** Seconds until a blow's pose has all of the figure at the latest, however fast it goes: the last `BLOW` of the windup, or of a short one the last quarter, are the blow's own. */
export const readyIn = ({ windup }: Swing, quick: boolean): number => (quick ? SHORT_READY * windup : Math.min(READY * windup, Math.max(FADE, windup - BLOW)));

/** Where the weapon's blow has the feet, if it lands on the other one ahead than the figure has there now; else null. */
const throughTo = (rig: CharacterRig, sw: Swing): readonly [Vector3, Vector3] | null => {
  if (sw.move) return null;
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
  const swung = rig.stagger > 0 && s.swing !== null && !sw;
  const begun = sw !== null && sw !== s.swing;
  const turn = !swung && !begun && s.asked === null ? switched(rig, s, speed, low) : null;
  const edge = turn !== null;
  const fade = swung || begun || edge ? FADE : s.asked;
  s.asked = null;
  const stopped = stopsNow(rig, speed, feet, low);
  const gait = Math.abs(speed - s.speed) > GAIT;
  // Stopped or off in the middle of a weapon's swing the legs go over, and till it has landed its arms strike on (G-2071).
  const swings = edge && sw !== null && !!rig.melee && !rig.fists && !sw.move;
  const strikes = swings && gait && sw.elapsed < sw.windup + FOLLOW;
  // Crouched and stopped for the blow he is down on his feet at once: half way out of the walk they stood off the ground.
  const squat = begun && low && speed < STANDS && s.speed >= STANDS;
  if (s.seen && fade !== null && !squat && (turn !== "on" || !s.cut)) {
    // Standing, her fists' windup is all the blow's; a longer one leaves no time to go over in either: it does only from a jump, as of a figure whose guard comes up with the blow.
    const short = begun && sw.windup <= SHORT + 1e-6 && !(rig.fists && speed < STANDS);
    const longer = begun && !short && sw.windup <= BLOW + FADE + 1e-6;
    // With a weapon it goes over in none, but out of a run or the steps to a stand: those would go on past the blow.
    const running = longer && !rig.fists && (gait || !!s.cut?.steps);
    const quick = short || running;
    const only = (edge && !stopped) || (longer && !running);
    const [own, now] = [poseOf(rig), only ? jointsOf(rig) : []];
    layOver(rig, poseFrom(s.last), 1);
    const shown = jointsOf(rig);
    const hit = low && rig.stagger > 0 !== s.stagger > 0;
    const arms = swings && !gait;
    /** A run's legs go as far in a frame by themselves, and as a blow begins so do its arms. */
    const strides = (i: number): boolean => (arms ? !isArm(i) : begun && speed >= STANDS && i > HEAD);
    if (!only || hit || (!(longer && !rig.fists) && now.some((p, i) => !strides(i) && Vector3.Distance(p, shown[i]!) > FASTEST * dt))) {
      const pose = poseOf(rig);
      const stops = edge && speed < STANDS && s.speed > speed && feet > 0.99 && !low && (!sw || strikes);
      const runs = edge && speed >= STANDS && s.speed >= STANDS && !sw;
      const through = quick && !rig.fists && speed < STANDS && feet > 0.99 && !low ? throughTo(rig, sw) : null;
      s.cut = { pose, fade: stops && !sw ? STOP_FADE : fade, blow: begun, through: through !== null, struck: null, down: begun && speed < STANDS && feet > 0.99, quick: quick || strikes, armsBy: strikes ? Math.max(dt, SHORT_READY * (sw.windup - sw.elapsed)) : Infinity, arms, until: begun ? Math.max(readyIn(sw, quick), dt) : Infinity, off: runs ? offBy(pose, own) : null, steps: stops ? stepsFrom(rig) : through ? stepsThroughFrom(rig, sw!.windup, through) : null, t: 0, w: 1, shown };
    }
    layOver(rig, own, 1);
  }
  if (s.cut) {
    stepCut(rig, s.cut, dt);
    if (s.cut.w <= 0 && (s.cut.steps?.there(s.cut.t) ?? true)) s.cut = null;
  }
  keep(rig, s.nodes, s.last);
  s.seen = rig.dying === null;
  s.swing = sw;
  s.stagger = rig.stagger;
  s.speed = speed;
  return rig.body.position.x - x;
};
