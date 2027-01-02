import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { liftToes, onToes, putOnToes } from "../toes-up";
import { CROUCH_TURNS } from "./crouch-legs.generated";
import { ankleOf, bootLow, moveAnkle, standOnToes } from "./ground";
import type { FootSteps, TurnSteps } from "./leg-clip";
import { turnTowards, yawOf } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * Turning on the spot crouched (ADR-0145 stage 5a), from the rifle pack's “crouching turn 90”. Down on
 * the knee both feet stay where they stand in the world while the hips turn over them, up to `HOLD`;
 * past it the figure steps round, foot after foot, the one in front first, as in the clip. A step is carried as
 * in the clip and goes down where the figure will face then; its time is its own, shorter the faster she turns, so
 * no foot hangs when the turning stops, and the next one sets off before the hips are far round over the foot that stands.
 * Only the feet's ways are the clip's: the hips stay as high as the kneel has them.
 */

/** How far the hips turn over feet that stand (radians, 25°), and by how much of the turning to come (s) the first step is earlier. */
const HOLD = (25 * Math.PI) / 180;
const EARLY = 0.04;
/** How far behind the hips a foot stays at most (radians): turned faster than she steps, it is taken along. */
const LAG = (72 * Math.PI) / 180;
/** The most of the turning to come that a step is taken for (radians). */
const TO_COME = (60 * Math.PI) / 180;
/** A foot goes down ahead of the turning by as much as it will do in so long (s), and at most so far (radians). */
const AHEAD = 0.08;
const AHEAD_MOST = (20 * Math.PI) / 180;
/** How fast the rate of turning is learnt, per second. */
const LEARN = 15;
/** A step's time (s), slowly turned and turned at `BRISK` (radians a second) or faster, and the fastest a foot goes round (m/s, 7.7 cm in a sixtieth of a second). */
const TAKES = [0.33, 0.18] as const;
/** A step still under way as the turning stops is over in so long (s), hurried by this much at most. */
const ENDS_IN = 0.045;
const HURRIES = 2.5;
const BRISK = 2.6;
const FAST = 4.6;
/** Turned faster as it is on its way, a step takes the longer for it and the foot goes no faster than this (m/s). */
const FASTEST = 4.4;
/** The other foot follows if it stands this far from its place (m), and turned fast it sets off at this share of the step under way. */
const FOLLOWS = 0.14;
const OVER_AT = 0.75;
/** How high the boot is carried half way through its step (m), the left and the one behind the knee: the clip's drags along the ground in some. */
const LIFT = [0.045, 0.065] as const;
/** So much of that it has over the first `UP_BY` of its step already and till the last `DOWN_BY` (shares of its time): going sideways it is off the ground. */
const AT_ONCE = 0.35;
const UP_BY = 0.15;
const DOWN_BY = 0.12;
/** The shares of its step between which a foot goes round, the left and the one behind: that one is up before and comes straight down, or its toes drag. */
const GOES = [[0, 1], [0.04, 0.86]] as const;
/** How much nearer the one behind is carried half way, a share of how far it stands: the knee it kneels on comes off the ground for it. */
const TUCKS = 0.4;

/** The clip's frames in a second. */
const FRAMES = CROUCH_TURNS.crouchTurnLeft.frames / CROUCH_TURNS.crouchTurnLeft.cycle;
/** How far the boot behind comes off its toes half way through its step: lifted flat, its shin had to go up 12 cm for the toes. */
const OFF_TOES = 0.85;

/** Less far down on the knee than this (0..1) the boot behind is not stood on its toes for its step. */
const TOES_TILL = 0.5;

/** One step of a foot in the clip: the frames it lifts after and stands from. */
interface Carry {
  readonly foot: FootSteps;
  readonly from: number;
  readonly to: number;
}
const carriesOf = (foot: FootSteps): readonly Carry[] => {
  const out: Carry[] = [];
  const { round } = foot;
  for (let f = 1; f < round.length; f++) {
    if (round[f]! <= round[f - 1]!) continue;
    const from = f - 1;
    while (f + 1 < round.length && round[f + 1]! > round[f]!) f++;
    out.push({ foot, from, to: f });
  }
  return out;
};
/** The steps of each foot to the left and to the right. */
const CARRIES = [CROUCH_TURNS.crouchTurnLeft, CROUCH_TURNS.crouchTurnRight].map((clip: TurnSteps) => clip.feet.map(carriesOf));

interface FootStep {
  readonly carry: Carry;
  /** Seconds into it and the seconds it takes. */
  t: number;
  readonly takes: number;
}
interface TurnState {
  yaw: number;
  /** How fast it turns (radians a second). */
  rate: number;
  /** For how long it has not turned (s). */
  still: number;
  /** Which way each foot stands in the world (radians about up). */
  readonly feet: [number, number];
  readonly steps: [FootStep | null, FootStep | null];
  /** The steps done since both feet stood, and the foot that made the last. */
  done: number;
  last: 0 | 1;
}
const states = new WeakMap<CharacterRig, TurnState>();

const unwrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
const rowAt = (row: readonly number[], f: number): number => {
  const i = Math.min(row.length - 1, Math.floor(f));
  return row[i]! + ((row[i + 1] ?? row[i]!) - row[i]!) * (f - i);
};
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** How far through its step a foot is (0..1), slow at both ends: the clip's own goes most of the way in a tenth of a second. */
const through = ({ t, takes }: FootStep, side: 0 | 1): number => {
  const [from, to] = GOES[side];
  return smooth(Math.min(1, Math.max(0, (t / takes - from) / (to - from))));
};
/** Where a foot that lands in `left` seconds goes: where the figure will face then, and a little on. */
const goalOf = (s: TurnState, left: number): number => s.yaw + within(s.rate * left, TO_COME) + within(s.rate * AHEAD, AHEAD_MOST);

/** The foot to set off now; null for none. `out`: how far each stands from the root (m). */
const nextFoot = (s: TurnState, out: readonly [number, number]): 0 | 1 | null => {
  const behind = s.feet.map((f) => Math.abs(unwrap(s.yaw - f))) as [number, number];
  const turning = Math.abs(s.rate) * EARLY;
  const air = s.steps.findIndex((step) => step !== null);
  if (air >= 0) {
    const other = air === 0 ? 1 : 0;
    const step = s.steps[air]!;
    return !s.steps[other] && step.t >= step.takes * OVER_AT && behind[other] + turning > HOLD ? other : null;
  }
  if (s.done > 0) {
    const other = s.last === 0 ? 1 : 0;
    if (behind[other] * out[other] > FOLLOWS) return other;
  }
  if (Math.max(...behind) + turning <= HOLD || Math.max(...behind) < HOLD / 2) {
    if (s.done > 0) s.done = 0;
    return null;
  }
  return behind[1] > behind[0] + 1e-3 ? 1 : 0;
};

/** Takes the steps on by `dt`, each foot in the air towards where the figure will face. */
const stepOn = (s: TurnState, out: readonly [number, number], dt: number): void => {
  const next = nextFoot(s, out);
  if (next !== null) {
    const brisk = TAKES[0] + (TAKES[1] - TAKES[0]) * Math.min(1, Math.abs(s.rate) / BRISK);
    // `smooth` is half as fast again as its mean at most; a longer step has further to go.
    let takes = brisk;
    for (let i = 0; i < 3; i++) takes = Math.max(brisk, (1.5 * Math.abs(unwrap(goalOf(s, takes) - s.feet[next])) * out[next]) / (GOES[next][1] - GOES[next][0]) / FAST);
    const carries = CARRIES[unwrap(s.yaw - s.feet[next]) > 0 ? 1 : 0]![next]!;
    s.steps[next] = { carry: carries[Math.min(carries.length - 1, s.done >> 1)]!, t: 0, takes };
    [s.done, s.last] = [s.done + 1, next];
  }
  for (const side of [0, 1] as const) {
    const step = s.steps[side];
    if (!step) continue;
    const hurry = s.still > 0 ? Math.min(HURRIES, Math.max(1, (step.takes - step.t) / Math.max(dt, ENDS_IN - s.still + dt))) : 1;
    const on = dt * hurry;
    const was = through(step, side);
    const left = unwrap(goalOf(s, Math.max(0, step.takes - step.t - on)) - s.feet[side]);
    const goes = (by: number): number => (was < 1 ? (left * (through({ ...step, t: step.t + by }, side) - was)) / (1 - was) : 0);
    const by = on * Math.min(1, (FASTEST * dt) / Math.max(1e-6, Math.abs(goes(on)) * out[side]));
    s.feet[side] += goes(by);
    step.t += by;
    if (step.t >= step.takes - 1e-9) s.steps[side] = null;
  }
};

/** One foot as it is carried: how high its boot is (m), how far out and the knee's swing (`FootSteps`), and how far through the middle of its step it is (0..1). */
const carried = (step: FootStep, side: 0 | 1): { readonly high: number; readonly out: number; readonly knee: number; readonly up: number } => {
  const { foot, from, to } = step.carry;
  const k = through(step, side);
  const share = Math.min(1, step.t / step.takes);
  const f = from + (to - from) * share;
  const up = 4 * k * (1 - k);
  // The clip has a foot and its knee a little aside as it lands already: they come back over the last of the step.
  const ends = smooth(Math.min(1, 3 * (1 - share), 3 * share));
  // Quicker than in the clip, the knee swings the less far for it.
  const swings = Math.min(1, (step.takes * FRAMES) / (to - from)) ** 2;
  const off = smooth(Math.min(1, share / UP_BY)) * smooth(Math.min(1, (1 - share) / DOWN_BY));
  return { high: LIFT[side] * off * (AT_ONCE + (1 - AT_ONCE) * up), out: rowAt(foot.out, f) * ends - TUCKS * up * side, knee: rowAt(foot.knee, f) * ends * swings, up };
};

/** Turns a leg about the line `axis` (the root's frame) through its hip. */
const turnLeg = (rig: CharacterRig, side: 0 | 1, axis: Vector3, by: number): void => {
  const thigh = side === 0 ? rig.legL : rig.legR;
  const body = rotationOf(rig.body);
  turnTowards(thigh, Quaternion.Inverse(body).multiplyInPlace(Quaternion.RotationAxis(axis, by)).multiplyInPlace(body).multiplyInPlace(rotationOf(thigh)), 1);
};

/**
 * Lays the turn on the spot over the kneel (`crouch-clips.ts`), `w` (0..1) of it as the kneel is down.
 * It follows the yaw every frame; up from the knee the feet are under the figure again.
 */
export const stepRound = (rig: CharacterRig, dt: number, w: number): void => {
  const yaw = yawOf(rig);
  const s = states.get(rig);
  if (!s || w < 1e-3) {
    states.set(rig, { yaw, rate: 0, still: 0, feet: [yaw, yaw], steps: [null, null], done: 0, last: 1 });
    return;
  }
  const by = unwrap(yaw - s.yaw);
  s.yaw = yaw;
  s.still = Math.abs(by) > 1e-4 ? 0 : s.still + dt;
  if (dt > 0) s.rate += (by / dt - s.rate) * Math.min(1, LEARN * dt);
  const out = ([0, 1] as const).map((side) => {
    const at = ankleOf(rig, side);
    return Math.hypot(at.x, at.z);
  }) as [number, number];
  stepOn(s, out, dt);
  for (const side of [0, 1] as const) {
    s.feet[side] = yaw + within(unwrap(s.feet[side] - yaw), LAG);
    const step = s.steps[side];
    poseFoot(rig, side, (s.feet[side] - yaw) * w, step && carried(step, side), w);
  }
};

/** Puts a foot of the kneel `turned` (radians) round the root from where it is, and carried in a step. */
const poseFoot = (rig: CharacterRig, side: 0 | 1, turned: number, c: ReturnType<typeof carried> | null, w: number): void => {
  if (Math.abs(turned) < 1e-4 && !c) return;
  // It goes up from where it stands on its toes, and is not brought down onto them till it lands. Off the knee into a walk less and less: that walk's
  // foot may be far ahead and not out of the ground yet, and the shin, turned about its knee for that, threw it 75 cm on in a frame.
  if (c && side === 1) {
    standOnToes(rig, smooth(Math.max(0, w - TOES_TILL) / (1 - TOES_TILL)));
    liftToes(rig, w);
  }
  const to = ankleOf(rig, side).applyRotationQuaternionInPlace(Quaternion.RotationAxis(Vector3.UpReadOnly, turned));
  if (c) {
    const out = 1 + c.out * w;
    to.set(to.x * out, to.y, to.z * out);
  }
  turnLeg(rig, side, Vector3.UpReadOnly, turned);
  moveAnkle(rig, side, to.subtract(ankleOf(rig, side)));
  if (!c) return;
  const hip = (side === 0 ? rig.legL : rig.legR).position.applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position);
  turnLeg(rig, side, to.subtractInPlace(hip).normalize(), c.knee * w);
  // Carried, the boot behind the knee is no more stood on its toes.
  if (side === 1) putOnToes(rig, onToes(rig) * (1 - OFF_TOES * c.up * w));
  // The shin leans otherwise under an ankle put higher, and the boot with it: twice.
  for (let i = 0; i < 2; i++) moveAnkle(rig, side, to.set(0, (c.high - bootLow(rig, side)) * w, 0));
};
