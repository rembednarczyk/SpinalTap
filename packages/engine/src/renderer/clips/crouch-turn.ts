import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { onToes, putOnToes } from "../toes-up";
import { CROUCH_TURNS } from "./crouch-legs.generated";
import { ankleOf, moveAnkle } from "./ground";
import type { FootSteps, TurnSteps } from "./leg-clip";
import { RIG_LEG, turnTowards, yawOf } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * Turning on the spot crouched (ADR-0145 stage 5a), from the rifle pack's “crouching turn 90”. Down on
 * the knee both feet stay where they stand in the world while the hips turn over them, up to `HOLD`;
 * past it the figure steps round, foot after foot, as in the clip. The clip runs with the angle turned,
 * and a foot goes down where the figure faces, whatever the angle. It goes no slower than in its file
 * (a foot up would hang there when the turning stops) and no faster than `FASTEST` of that.
 * Only the feet's ways are the clip's: the hips stay as high as the kneel has them.
 */

/** How far the hips turn over feet that stand (radians, 25°). */
const HOLD = (25 * Math.PI) / 180;
/** How far behind the hips a foot stays at most (radians): turned faster than she steps, it is taken along. */
const LAG = (65 * Math.PI) / 180;
/** A foot goes down ahead of the turning by as much as it will do in so long (s), and at most so far (radians): in the clip some 20°. */
const AHEAD = 0.3;
const AHEAD_MOST = (20 * Math.PI) / 180;
/** How fast the rate of turning is learnt, per second. */
const LEARN = 12;
const FASTEST = 2;
/** The least a foot is lifted half way through its step (leg lengths): the clip's drags along the ground in some. */
const LIFT = 0.05;

interface Steps {
  readonly clip: TurnSteps;
  /** The frame its first foot lifts after and the one its last stands from. */
  readonly from: number;
  readonly to: number;
}
const standsTill = (f: FootSteps): number => f.round.findIndex((v) => v > 0) - 1;
const standsFrom = (f: FootSteps): number => f.round.findIndex((v) => v >= f.round[f.round.length - 1]!);
const stepsOf = (clip: TurnSteps): Steps => ({ clip, from: Math.min(...clip.feet.map(standsTill)), to: Math.max(...clip.feet.map(standsFrom)) });
const LEFT = stepsOf(CROUCH_TURNS.crouchTurnLeft);
const RIGHT = stepsOf(CROUCH_TURNS.crouchTurnRight);

interface TurnState {
  yaw: number;
  /** How fast it turns (radians a second). */
  rate: number;
  /** Which way each foot stands in the world (radians about up). */
  readonly feet: [number, number];
  /** The steps under way: to the right (1) or the left (-1), how far it has turned since the feet stood, and the clip's frame. */
  turn: { readonly steps: Steps; readonly way: 1 | -1; gone: number; at: number } | null;
}
const states = new WeakMap<CharacterRig, TurnState>();

const unwrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
const rowAt = (row: readonly number[], f: number): number => {
  const i = Math.min(row.length - 1, Math.floor(f));
  return row[i]! + ((row[i + 1] ?? row[i]!) - row[i]!) * (f - i);
};
/** The frame at which the clip's hips have turned `share` of it. */
const frameOf = ({ hips }: TurnSteps, share: number): number => {
  const i = hips.findIndex((v) => v >= share);
  if (i <= 0) return i < 0 ? hips.length - 1 : 0;
  return i - 1 + (share - hips[i - 1]!) / (hips[i]! - hips[i - 1]!);
};
/** The step a foot is in at frame `f`: the frames it lifts after and stands from; null standing. */
const stepAt = ({ round }: FootSteps, f: number): readonly [number, number] | null => {
  let [a, b] = [Math.floor(f), Math.floor(f) + 1];
  if (b >= round.length || round[b]! <= round[a]!) return null;
  while (a > 0 && round[a - 1]! < round[a]!) a--;
  while (b + 1 < round.length && round[b + 1]! > round[b]!) b++;
  return [a, b];
};
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** How far through its step a foot is at `f` (0..1), slow at both ends: the clip's own goes most of the way in a tenth of a second. */
const through = ([a, b]: readonly [number, number], f: number): number => smooth(Math.min(1, Math.max(0, (f - a) / (b - a))));

/** Takes the steps on by `dt`: the clip by the angle turned, each foot in the air towards where the figure faces. */
const stepOn = (s: TurnState, turn: NonNullable<TurnState["turn"]>, dt: number): void => {
  const { clip, from, to } = turn.steps;
  const held = HOLD / clip.turn;
  const done = Math.min(1, Math.max(0, (turn.gone / clip.turn - held) / (1 - held)));
  const pace = (dt * clip.frames) / clip.cycle;
  const before = turn.at;
  turn.at = Math.min(to, before + pace * FASTEST, Math.max(before + pace, frameOf(clip, clip.hips[from]! + (1 - clip.hips[from]!) * done)));
  const goal = s.yaw + within(s.rate * AHEAD, AHEAD_MOST);
  clip.feet.forEach((foot, i) => {
    // The step it is in, or the one this frame has ended.
    const step = stepAt(foot, turn.at) ?? stepAt(foot, before);
    if (!step) return;
    const [was, now] = [through(step, before), through(step, turn.at)];
    if (was < 1) s.feet[i]! += unwrap(goal - s.feet[i]!) * ((now - was) / (1 - was));
  });
  if (turn.at >= to) s.turn = null;
};

/** One foot as it is carried: how high, out and the knee's swing (`FootSteps`), and how far it is off the ground for good (0..1). */
const carried = (foot: FootSteps, f: number): { readonly lift: number; readonly out: number; readonly knee: number; readonly up: number } | null => {
  const step = stepAt(foot, f);
  if (!step) return null;
  const k = through(step, f);
  const up = 4 * k * (1 - k);
  return { lift: Math.max(rowAt(foot.lift, f), LIFT * up), out: rowAt(foot.out, f), knee: rowAt(foot.knee, f), up };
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
    states.set(rig, { yaw, rate: 0, feet: [yaw, yaw], turn: null });
    return;
  }
  const by = unwrap(yaw - s.yaw);
  s.yaw = yaw;
  if (dt > 0) s.rate += (by / dt - s.rate) * Math.min(1, LEARN * dt);
  const behind = s.feet.map((f) => unwrap(yaw - f)).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  if (s.turn) s.turn.gone += by * s.turn.way;
  else if (Math.abs(behind) > HOLD) {
    const steps = behind > 0 ? RIGHT : LEFT;
    s.turn = { steps, way: behind > 0 ? 1 : -1, gone: Math.abs(behind), at: steps.from };
  }
  if (s.turn) stepOn(s, s.turn, dt);
  for (const side of [0, 1] as const) {
    s.feet[side] = yaw + within(unwrap(s.feet[side] - yaw), LAG);
    poseFoot(rig, side, (s.feet[side] - yaw) * w, s.turn && carried(s.turn.steps.clip.feet[side], s.turn.at), w);
  }
};

/** Puts a foot of the kneel `turned` (radians) round the root from where it is, and carried in a step. */
const poseFoot = (rig: CharacterRig, side: 0 | 1, turned: number, c: ReturnType<typeof carried>, w: number): void => {
  if (Math.abs(turned) < 1e-4 && !c) return;
  const to = ankleOf(rig, side).applyRotationQuaternionInPlace(Quaternion.RotationAxis(Vector3.UpReadOnly, turned));
  if (c) {
    const out = 1 + c.out * w;
    to.set(to.x * out, to.y + c.lift * RIG_LEG * w, to.z * out);
  }
  turnLeg(rig, side, Vector3.UpReadOnly, turned);
  moveAnkle(rig, side, to.subtract(ankleOf(rig, side)));
  if (!c) return;
  const hip = (side === 0 ? rig.legL : rig.legR).position.applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position);
  turnLeg(rig, side, to.subtractInPlace(hip).normalize(), c.knee * w);
  // Carried, the boot behind the knee is no more stood on its toes.
  if (side === 1) putOnToes(rig, onToes(rig) * (1 - Math.min(1, 2 * c.up) * w));
};
