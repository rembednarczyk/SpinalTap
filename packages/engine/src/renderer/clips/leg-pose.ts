import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { layFingers } from "../finger-pose";
import { solesOf } from "../soles";
import { type CrouchFeet, type Over, sampleFeet, setTread } from "./crouch-feet";
import { crouchWeights, strideOf } from "./crouch-walk";
import { sampleFingers } from "./finger-sample";
import { fullLeg, layFeet } from "./full-pose";
import { fullShare } from "./full-share";
import { gaitFull, stepsWhole } from "./gait-uppers";
import type { LegClip } from "./leg-clip";
import { LEG_CLIPS } from "./leg-clips.generated";

/*
 * The legs from Mixamo's locomotion clips (ADR-0090). A clip is mixed in by the way the character
 * moves against the way it faces (forward, back, to either side, and between) and by its speed
 * (walk to run); a man's build walks and runs ahead as a man does (`rig.masculine`). Its phase runs with the ground covered, one loop per the mixed clip's stride, so
 * the feet do not slide; crouched, the crouching walks in eight directions (`crouch-walk.ts`). The joints'
 * paths turn into the rig's thigh and knee rotations (each limb's swing from hanging down), on top
 * of which the dressed model is posed as before (`HumanoidRetarget`). An older figure's shorter
 * stride (`pace`) takes the swing towards standing and the steps quicker. Standing still (and so
 * crouched still), in the air, on a ladder and in a death fall the procedural legs stay; between,
 * the two mix.
 */

/** Hip to ankle of the rig at scale 1 (thigh 0.44 m and shin 0.42 m, `humanoid.ts`). */
export const RIG_LEG = 0.86;
/** Below `START` m/s the legs are the procedural rig's; at `FULL` the clips' wholly. */
const START = 0.3;
const FULL = 0.9;
/** Up to `WALK` m/s the walk clips, from `RUN` the run clips, mixed between. */
const WALK = 2;
const RUN = 4;
/**
 * A run faster than its clip's own pace lengthens the stride, as runners do, rather than only
 * quickening the steps: from `STRIDE_FROM` m/s it grows to `STRIDE_GROW` more at `STRIDE_FULL`
 * (the sprint), so a sprint keeps some 210 steps a minute and the footfalls (and their sounds) a
 * runner's, not the clip's 1.6 times quicker (user's notes of 21.11).
 */
const STRIDE_FROM = 3.6;
const STRIDE_FULL = 6;
const STRIDE_GROW = 0.35;
export const strideReach = (speed: number): number => 1 + STRIDE_GROW * Math.min(1, Math.max(0, (speed - STRIDE_FROM) / (STRIDE_FULL - STRIDE_FROM)));
/** How fast the heading eases to the way it moves, per second. */
const TURN = 10;

type Dir = "fwd" | "back" | "left" | "right";
const WALKS: Readonly<Record<Dir, LegClip>> = { fwd: LEG_CLIPS.walk, back: LEG_CLIPS.walkBack, left: LEG_CLIPS.walkLeft, right: LEG_CLIPS.walkRight };
const RUNS: Readonly<Record<Dir, LegClip>> = { fwd: LEG_CLIPS.run, back: LEG_CLIPS.runBack, left: LEG_CLIPS.runLeft, right: LEG_CLIPS.runRight };
/** A man walks and runs ahead as in the Action Adventure pack (the rest is the same for all). */
const WALKS_M: Readonly<Record<Dir, LegClip>> = { ...WALKS, fwd: LEG_CLIPS.walkM };
const RUNS_M: Readonly<Record<Dir, LegClip>> = { ...RUNS, fwd: LEG_CLIPS.runM };
/** Hurt (ADR-0090 point 14): it limps ahead and back and runs holding its side; sideways it steps as ever. */
const HURT_WALKS: Partial<Record<Dir, LegClip>> = { fwd: LEG_CLIPS.walkHurt, back: LEG_CLIPS.walkBackHurt };
const HURT_RUNS: Partial<Record<Dir, LegClip>> = { fwd: LEG_CLIPS.runHurt, back: LEG_CLIPS.runBackHurt };
/** Crouched at a run, and the hands at any pace: to the sides the sneaking ones', whose hands are empty (the rifle pack's hold a gun); the back is a diagonal one to the side it leans to. */
const crouches = (side: number): Readonly<Record<Dir, LegClip>> => ({
  fwd: LEG_CLIPS.crouch,
  back: side >= 0 ? LEG_CLIPS.crouchBackRight : LEG_CLIPS.crouchBackLeft,
  left: LEG_CLIPS.crouchLeft,
  right: LEG_CLIPS.crouchRight,
});

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
/**
 * Hurt this much (0..1), the legs limp wholly (G-1594): lightly hurt the figure keeps a running
 * pace, where a mix as far as hurt left the plain clips most of the step and the limp unseen.
 */
const LIMP_FULL = 0.5;
/** How far a figure hurt this much (0..1) limps and, moving, holds itself as hurt (`hurt-move.ts`). */
export const limpOf = (hurt: number): number => clamp01(hurt / LIMP_FULL);
/** How much of a step at `speed` (m/s) is the run's, 0..1 (the walk's the rest). */
export const runOf = (speed: number): number => (speed - WALK) / (RUN - WALK);

const quarters = (heading: number): readonly [Dir, number][] => {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const sum = Math.abs(c) + Math.abs(s) || 1;
  return [
    ["fwd", Math.max(0, c) / sum],
    ["back", Math.max(0, -c) / sum],
    ["right", Math.max(0, s) / sum],
    ["left", Math.max(0, -s) / sum],
  ];
};

/** The clips of a figure upright and their weights, `1 - crouch` together. */
const uprightWeights = (heading: number, run: number, k: number, masculine: boolean, hurt: number): [LegClip, number][] => {
  const r = clamp01(run) * (1 - k);
  const walks = masculine ? WALKS_M : WALKS;
  const runs = masculine ? RUNS_M : RUNS;
  const h = limpOf(hurt);
  /** The direction's clip, `share` of it hurt where there is a hurt one. */
  const split = (plain: LegClip, hurtClip: LegClip | undefined, x: number): [LegClip, number][] =>
    hurtClip ? [[plain, x * (1 - h)], [hurtClip, x * h]] : [[plain, x]];
  return quarters(heading).flatMap(([d, w]) => [...split(walks[d], HURT_WALKS[d], w * (1 - r) * (1 - k)), ...split(runs[d], HURT_RUNS[d], w * r)]);
};
/** Faster than this crouched (m/s) is a roll's way or a sprint ducking: the legs of before have it wholly from the second on. */
const CROUCHED_RUN = [3, 3.5] as const;
/** How far a crouched figure at `speed` goes about on its feet, in the eight directions' steps (0..1). */
const treads = (speed: number): number => clamp01((CROUCHED_RUN[1] - speed) / (CROUCHED_RUN[1] - CROUCHED_RUN[0]));

/**
 * The clips and their weights (summing to 1) for a heading (radians: 0 the way it faces, +π/2 to
 * its right), a share of running and one of crouching, each 0..1. Crouched, it walks, `tread` (0..1)
 * of it in the eight directions' steps (`crouch-walk.ts`) and the rest in the four of `crouches`.
 */
export const legWeights = (heading: number, run: number, crouch = 0, masculine = false, hurt = 0, tread = 1): [LegClip, number][] => {
  const k = clamp01(crouch);
  const mix = uprightWeights(heading, run, k, masculine, hurt);
  for (const [clip, w] of crouchWeights(heading)) mix.push([clip, w * k * tread]);
  const low = crouches(Math.sin(heading));
  for (const [d, w] of quarters(heading)) mix.push([low[d], w * k * (1 - tread)]);
  return mix.filter(([, x]) => x > 1e-6);
};

/** The 8 leg joints (hipL kneeL ankleL toeL hipR kneeR ankleR toeR) of the mix at `phase` (0..1), x y z relative to the hips, in leg lengths. */
export const sampleLegs = (mix: readonly [LegClip, number][], phase: number): number[] => {
  const out = new Array<number>(24).fill(0);
  const p = ((phase % 1) + 1) % 1;
  for (const [clip, w] of mix) {
    const t = p * clip.frames;
    const f0 = Math.floor(t) % clip.frames;
    const f1 = (f0 + 1) % clip.frames;
    const k = t - Math.floor(t);
    for (let i = 0; i < 24; i++) out[i]! += w * (clip.legs[f0 * 24 + i]! * (1 - k) + clip.legs[f1 * 24 + i]! * k);
  }
  return out;
};

/** The hands' fingers of the mix at `phase` (G-2017); a clip without its own leaves them as `free` has them. */
const stepFingers = (mix: readonly [LegClip, number][], phase: number, free: readonly number[]): number[] => {
  const out = free.map(() => 0);
  const p = ((phase % 1) + 1) % 1;
  for (const [clip, w] of mix) (sampleFingers(clip.legs, clip.frames, p * clip.frames) ?? free).forEach((v, i) => (out[i]! += w * v));
  return out;
};

const DOWN = new Vector3(0, -1, 0);

/** The swing turning a limb that hangs down to point along `dir`. */
export const swing = (dir: Vector3): Quaternion => {
  const q = new Quaternion();
  Quaternion.FromUnitVectorsToRef(DOWN, dir.normalizeToNew(), q);
  return q;
};

/** What a crouched step shows, in rows: the ankles' x y z from the hips, the left's and the right's, and the boots' heights and tips; the knees from the hips and the hips' height. */
interface StepRows {
  readonly feet: readonly number[];
  readonly knees: readonly number[];
}
interface LegState {
  /** How much further on in its loop than `phase` the crouched walk is, and how much of the legs it had last frame. */
  apart: number;
  low: number;
  /** How far down it was last frame and how much of that was in the eight directions' steps. */
  crouch: number;
  tread: number;
  phase: number;
  heading: number;
  at: { x: number; z: number } | null;
  /** The step as last shown and how fast each of it goes (a second). */
  shown: { readonly rows: StepRows; readonly goes: StepRows } | null;
  /** What is left of it in a step that goes on another way (`turnStep`): how far each was off the new one and how much faster it went, and how far over that is, 0..1. */
  left: { readonly off: StepRows; readonly faster: StepRows; readonly over: [number, number]; bent: number } | null;
}
const states = new WeakMap<CharacterRig, LegState>();
/** Where the figure's legs are in their loop (0..1 and on) and the heading they step to, once it has stepped. */
export const gaitOf = (rig: CharacterRig): { readonly phase: number; readonly heading: number } | undefined => states.get(rig);

/** `node`'s rotation mixed `w` of the way towards `q`. */
export const turnTowards = (node: CharacterRig["body"], q: Quaternion, w: number): void => {
  const own = node.rotationQuaternion ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
  const mixed = Quaternion.Slerp(own, q, w);
  if (node.rotationQuaternion) node.rotationQuaternion.copyFrom(mixed);
  else node.rotation.copyFrom(mixed.toEulerAngles());
};

/** Its facing about +Y (0: +Z), whether the root turns by a quaternion or by angles. */
export const yawOf = (rig: CharacterRig): number => rig.root.rotationQuaternion?.toEulerAngles().y ?? rig.root.rotation.y;

/** The heading of a step (dx, dz) in the world against a facing `yaw`: 0 ahead, +π/2 to the right. */
export const headingOf = (dx: number, dz: number, yaw: number): number => {
  const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  return Math.atan2(right, ahead);
};

/** How much of the clips' legs a rig shows at `speed` (m/s), 0..1. */
export const clipShare = (rig: CharacterRig, speed: number): number => {
  if (rig.dying !== null) return 0;
  return clamp01((speed - START) / (FULL - START)) * (1 - rig.airBlend) * (1 - rig.climbBlend);
};

/**
 * Turns one leg's thigh and knee towards the clip's hip, knee and ankle, mixed with the procedural
 * pose by `w`. The clip's frame is the facing's; the thigh hangs from the body, which leans (a run,
 * a crouch): `body` takes that lean back out. `whole`: the same turns with those of the bones about themselves (`fullLeg`).
 */
export const poseLeg = (thigh: CharacterRig["legL"], knee: CharacterRig["kneeL"], j: number[], at: number, w: number, body: Quaternion, pace: number, whole?: (along: { readonly upper: Quaternion; readonly lower: Quaternion }) => { readonly upper: Quaternion; readonly lower: Quaternion }): void => {
  const inBody = (i: number) => new Vector3(j[i]!, j[i + 1]!, j[i + 2]!).applyRotationQuaternion(body);
  const hip = inBody(at);
  const kn = inBody(at + 3);
  const ankle = inBody(at + 6);
  const clipUpper = swing(kn.subtract(hip));
  // The shin in the thigh's frame: the knee turns from the thigh, not from the body.
  const clipLower = swing(ankle.subtract(kn).applyRotationQuaternion(Quaternion.Inverse(clipUpper)));
  // A shorter stride swings less far from standing.
  const upper = pace === 1 ? clipUpper : Quaternion.Slerp(Quaternion.Identity(), clipUpper, pace);
  const lower = pace === 1 ? clipLower : Quaternion.Slerp(Quaternion.Identity(), clipLower, pace);
  const to = whole ? whole({ upper, lower }) : { upper, lower };
  turnTowards(thigh, to.upper, w);
  turnTowards(knee, to.lower, w);
};

/** A figure's leg, hip to ankle: crouched (`k`), the dressed model's own, so its feet stay where they are put. */
const legOf = (rig: CharacterRig, k: number): number => {
  if (k === 0) return RIG_LEG;
  const { thigh, shin } = solesOf(rig).feet[0];
  return RIG_LEG + (thigh + shin.length() - RIG_LEG) * k;
};
/** How much further ahead than in the clip a crouched knee is looked for (leg lengths). */
const KNEES_AHEAD = 0.15;
/** A crouched leg is no straighter than this (a share of its length): with its knee quite in line, which side it bends to next is anyone's guess. */
const STRAIGHTEST = 0.975;
/**
 * Crouched (`k`), the legs of `j` from the rig's hips, which stay level and square, to the clip's ankles: the clip's pelvis
 * tips and turns under them, and by the bones' directions alone a foot came down to the ground a fifth of a second early and slid on. The knees go where
 * the model's own thigh and shin meet.
 */
const ownLegs = (rig: CharacterRig, j: number[]): number[] => {
  const hips = [0, 12].map((at) => Vector3.FromArray(j, at)) as [Vector3, Vector3];
  const middle = Vector3.Center(...hips);
  const apart = Vector3.Distance(...hips) / 2;
  for (const side of [0, 1] as const) {
    const { thigh, shin } = solesOf(rig).feet[side];
    const at = side * 12;
    const share = thigh / (thigh + shin.length());
    const hip = new Vector3(middle.x + (side ? apart : -apart), middle.y, middle.z);
    const knee = Vector3.FromArray(j, at + 3).subtractInPlace(hips[side]);
    const line = Vector3.FromArray(j, at + 6).subtractInPlace(hip);
    const far = Math.min(line.length(), STRAIGHTEST);
    line.normalize();
    line.scale(far).addInPlace(hip).toArray(j, at + 6);
    // A leg nearly in line with its knee has no side to speak of: ahead.
    knee.z += KNEES_AHEAD;
    const out = knee.subtract(line.scale(Vector3.Dot(knee, line))).normalize();
    const along = (share ** 2 - (1 - share) ** 2 + far ** 2) / (2 * far);
    hip.toArray(j, at);
    line.scaleInPlace(along).addInPlace(out.scaleInPlace(Math.sqrt(Math.max(0, share ** 2 - along ** 2)))).addInPlace(hip).toArray(j, at + 3);
  }
  return j;
};

/** Crouched, a way off the last by more than this (radians) is another way to go, not a turn on the way. */
const ANOTHER_WAY = 0.5;
/** What a foot had of the way before is gone in so long (s), once it is off the ground. */
const GOES_OVER = 0.3;
/** Moments of half a loop looked through for where a step goes on. */
const MOMENTS = 30;
/** Where in the loop the left foot comes down; half of it on, the right does, in all eight. */
const LEFT_DOWN = 0.28;
/** How much further on in its loop the crouched walk has the feet nearest to where the upright one has them, an eighth of a turn apart from ahead round to the right. */
const APART = [0.02, -0.01, -0.05, -0.06, -0.02, -0.08, -0.1, -0.01] as const;
const apartAt = (heading: number): number => {
  const at = (((heading / (Math.PI / 4)) % 8) + 8) % 8;
  const i = Math.floor(at) % 8;
  return APART[i]! + (APART[(i + 1) % 8]! - APART[i]!) * (at - Math.floor(at));
};
/** Loops a second in which the two come together again, once it is all the way down. */
const TOGETHER = 0.5;
/** Which foot the crouched step stands on at `phase`: the left (0) or the right (1). */
const standsOn = (phase: number): 0 | 1 => ((((phase - LEFT_DOWN) % 1) + 1) % 1 < 0.5 ? 0 : 1);
/** The ankles in `sampleLegs`, and the knees. */
const ANKLES = [6, 7, 8, 18, 19, 20] as const;
const KNEES = [3, 4, 5, 15, 16, 17] as const;
/** The step of `j` and its `feet` in rows. */
const rowsOf = (j: readonly number[], feet: CrouchFeet): StepRows => ({ feet: [...ANKLES.map((k) => j[k]!), ...feet.lift, ...feet.tip], knees: [...KNEES.map((k) => j[k]! - j[k - 3]!), feet.high] });
/** Whose foot each of the `feet` rows is: the left's (0) or the right's (1). */
const WHOSE = [0, 0, 0, 1, 1, 1, 0, 1, 0, 1] as const;
const joined = (a: StepRows, b: StepRows, by: (x: number, y: number) => number): StepRows => ({ feet: a.feet.map((v, n) => by(v, b.feet[n]!)), knees: a.knees.map((v, n) => by(v, b.knees[n]!)) });
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** What is left of a row `off` the new way's as it was begun and going `faster` than it, `k` (0..1) of the way over: it goes on as it went at first and comes to its end softly. */
const leftOf = (off: number, faster: number, k: number): number => off * (1 - smooth(k)) + faster * GOES_OVER * k * (1 - k) ** 2;
/** The foot in the air counts for so much of the one on the ground. */
const IN_AIR = 0.15;
/**
 * Another way begun in the middle of a crouched step: it goes on with the same foot on the ground, from the moment of the new way's loop that
 * has it nearest to where it is. It stays there till it is lifted, and only then goes over to the new way; the one in the air goes over at once, on from
 * the speed it has. Mixed over by the heading alone, a foot went from one end of its stride to the other at once.
 */
const turnStep = (s: LegState, heading: number, { rows, goes }: NonNullable<LegState["shown"]>, rateOf: (heading: number) => number): void => {
  const mix = legWeights(heading, 0, 1);
  const on = standsOn(s.phase + s.apart);
  let [best, least] = [0, Infinity];
  for (let i = 0; i < MOMENTS; i++) {
    const phase = LEFT_DOWN + (on + i / MOMENTS) / 2;
    const at = sampleLegs(mix, phase);
    const sum = ANKLES.reduce((all, k, n) => all + (rows.feet[n]! - at[k]!) ** 2 * (WHOSE[n] === on ? 1 : IN_AIR), 0);
    if (sum < least) [best, least] = [phase, sum];
  }
  const at = (phase: number): StepRows => rowsOf(sampleLegs(mix, phase), sampleFeet(heading, phase));
  const now = at(best);
  const rate = rateOf(heading) / AHEAD;
  const will = joined(at(best + AHEAD), now, (a, b) => (a - b) * rate);
  const faster = joined(goes, will, (a, b) => a - b);
  // The foot that stands starts over from a stand, once it is lifted.
  const lifted = { ...faster, feet: faster.feet.map((v, n) => (WHOSE[n] === on ? 0 : v)) };
  [s.heading, s.phase, s.left] = [heading, best - s.apart, { off: joined(rows, now, (a, b) => a - b), faster: lifted, over: [0, 0], bent: 0 }];
};
/** How far on in the loop the speed of a step is read. */
const AHEAD = 0.01;
/** Takes `j` and `feet` as far off as the way before has left them. */
const stepLeft = (s: LegState, j: number[], feet: CrouchFeet, dt: number): void => {
  const left = s.left;
  if (!left) return;
  const on = standsOn(s.phase + s.apart);
  left.bent = Math.min(1, left.bent + dt / GOES_OVER);
  for (const side of [0, 1] as const) if (side !== on || left.over[side] > 0) left.over[side] = Math.min(1, left.over[side] + dt / GOES_OVER);
  const more = left.off.feet.map((v, n) => leftOf(v, left.faster.feet[n]!, left.over[WHOSE[n]!]));
  const knees = left.off.knees.map((v, n) => leftOf(v, left.faster.knees[n]!, left.bent));
  ANKLES.forEach((k, n) => (j[k]! += more[n]!));
  KNEES.forEach((k, n) => (j[k]! += knees[n]!));
  for (const side of [0, 1] as const) {
    feet.lift[side] = Math.max(0, feet.lift[side] + more[6 + side]!);
    feet.tip[side] += more[8 + side]!;
  }
  feet.high += knees[6]!;
  if (Math.min(...left.over, left.bent) >= 1) s.left = null;
};

/**
 * Puts the clips' legs on `rig` after `animateRig`, from where its root stands now (`at`, the
 * world) and its speed. Keeps the phase and the heading per rig.
 */
export const poseLegsFromClips = (rig: CharacterRig, at: { x: number; z: number }, speed: number, dt: number, crouch: number): void => {
  // The procedural rig bends the knees about x only: the clips' twist of the last frame goes.
  for (const k of [rig.kneeL, rig.kneeR]) k.rotation.y = k.rotation.z = 0;
  let s = states.get(rig);
  if (!s) {
    s = { apart: 0, low: 0, crouch: 0, tread: 0, phase: 0, heading: 0, at: null, shown: null, left: null };
    states.set(rig, s);
  }
  // Getting up as it sets off at a run, it goes up out of the steps it is in: theirs by the speed too, they were gone in the last third of the way.
  const tread = crouch < s.crouch ? s.tread : treads(speed);
  [s.crouch, s.tread] = [crouch, tread];
  const low = clamp01(crouch) * tread;
  const scale = Math.abs(rig.root.scaling.y) || 1;
  const pace = rig.pace ?? 1;
  /** Loops of the mixed clips a second. */
  const rateOf = (mix: readonly [LegClip, number][]): number => speed / (Math.max(0.5, strideOf(mix) * pace * strideReach(speed)) * legOf(rig, low) * scale);
  const step = s.at && dt > 0 ? { x: at.x - s.at.x, z: at.z - s.at.z } : null;
  s.at = { x: at.x, z: at.z };
  if (step && Math.hypot(step.x, step.z) > 1e-4) {
    const target = headingOf(step.x, step.z, yawOf(rig));
    const d = Math.atan2(Math.sin(target - s.heading), Math.cos(target - s.heading));
    if (s.shown && Math.abs(d) > ANOTHER_WAY) turnStep(s, s.heading + d, s.shown, (h) => rateOf(legWeights(h, 0, 1)));
    else s.heading += d * Math.min(1, TURN * dt);
  }
  const w = clipShare(rig, speed);
  const by = stepsWhole(rig, limpOf(rig.hurt ?? 0), dt) * fullShare(rig);
  if (w <= 0) {
    [s.shown, s.left] = [null, null];
    return;
  }
  const gait = [s.heading, runOf(speed), crouch, rig.masculine ?? false, rig.hurt ?? 0] as const;
  const mix = legWeights(...gait, tread);
  s.phase += rateOf(mix) * dt;
  // Into the crouched walk it goes from where that has the feet nearest to where they are; in it, the two loops come together again.
  if (low > 0 && s.low === 0) s.apart = apartAt(s.heading);
  if (low === 1) {
    const on = Math.sign(s.apart) * Math.min(Math.abs(s.apart), TOGETHER * dt);
    [s.apart, s.phase] = [s.apart - on, s.phase + on];
  }
  s.low = low;
  const legs = low > 0 ? sampleLegs(crouchWeights(s.heading), s.phase + s.apart) : sampleLegs(mix, s.phase);
  const feet = low > 0 ? sampleFeet(s.heading, s.phase + s.apart) : null;
  if (feet) {
    stepLeft(s, legs, feet, dt);
  }
  const rows = feet && low > 0.5 ? rowsOf(legs, feet) : null;
  s.shown = rows && { rows, goes: joined(rows, s.shown?.rows ?? rows, (a, b) => (dt > 0 ? (a - b) / dt : 0)) };
  if (low > 0) ownLegs(rig, legs);
  const rest = low > 0 && low < 1 ? sampleLegs(mix.filter(([c]) => !crouchWeights(s!.heading).some(([x]) => x === c)), s.phase) : null;
  const j = rest ? rest.map((v, i) => v + low * legs[i]!) : legs;
  const b = rig.body;
  const unlean = Quaternion.Inverse(b.rotationQuaternion ?? Quaternion.FromEulerAngles(b.rotation.x, b.rotation.y, b.rotation.z));
  // An older figure's shorter stride swings between standing and the clip: its bones have no turn of their own there.
  const all = by > 0 && pace === 1 ? gaitFull(mix, s.phase) : null;
  const full = all && { chest: all.chest, turns: { ...all.turns, share: all.turns.share * by } };
  layFeet(rig, full && full.turns, w, all?.rise);
  const turn = full && unlean.multiply(full.chest);
  const nodes = [[rig.legL, rig.kneeL], [rig.legR, rig.kneeR]] as const;
  const whole = (side: 0 | 1): Parameters<typeof poseLeg>[7] => (full ? (along) => fullLeg(full.turns, side, turn!, along) : undefined);
  const lay = (from: number[]): void => {
    poseLeg(rig.legL, rig.kneeL, from, 0, w, unlean, pace, whole(0));
    poseLeg(rig.legR, rig.kneeR, from, 12, w, unlean, pace, whole(1));
  };
  let over: Over | null = null;
  if (rest) {
    const read = () => nodes.map((n) => n.map((k) => k.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(k.rotation.x, k.rotation.y, k.rotation.z)) as [Quaternion, Quaternion]);
    const was = read();
    const of = (joints: number[]) => {
      lay(joints);
      const out = read();
      nodes.forEach((n, side) => n.forEach((k, i) => turnTowards(k, was[side]![i]!, 1)));
      return out;
    };
    over = { low, rest: (clamp01(crouch) * (1 - tread)) / (1 - low), legs: of(rest.map((v) => v / (1 - low))), walk: of(legs) };
  }
  lay(j);
  if (feet) setTread(rig, feet, w, over);
  layFingers(rig, stepFingers(low > 0 ? legWeights(...gait, 0) : mix, s.phase, rig.hands.fingers), w, w);
};
