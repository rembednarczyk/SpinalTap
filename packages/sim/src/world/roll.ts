import type { InputFrame } from "@seki/core";
import type { Entity, RollState } from "./components";
import type { SimContext } from "./context";

/*
 * The dodge roll (ADR-0126): crouch pressed on the run rolls her forward about 3 m, low as a full
 * crouch, out of reach of shots and blows for its start, then waits a cooldown. Run from the
 * player's control (`playerControlSystem`), before the crouch eases: the press is new only while
 * the posture is not yet crouched. No randomness.
 */

/** Seconds the roll lasts: the clip's 1.07 s from the take-off to the crouch, played a little faster. */
export const ROLL_TIME = 0.9;
/** Metres the roll goes (the clip's hips 2.57 m on Mixamo's figure). */
export const ROLL_DISTANCE = 3;
/** Seconds from its start in which shots pass her by and blows miss: from the take-off to her back on the ground, as the dash's. */
export const ROLL_IFRAMES = 0.3;
/** Seconds from one roll's start to the next. */
export const ROLL_COOLDOWN = 1.5;
/** Running at least this fast (m/s), the crouch is a roll (the run 3.5, the crouched walk 1.75). */
export const ROLL_MIN_SPEED = 2.5;
/**
 * The stick at most 30° off forward (its forward share at least cos 30°): the clip rolls the figure
 * the way it faces, so a strafe or a step back is the plain crouch.
 */
export const ROLL_FORWARD = 0.87;
/** Seconds to get fully down into the roll (the crouch's 0.22). */
export const ROLL_DOWN_TIME = 0.12;
/**
 * Share of the distance gone at each tenth of the roll: the hips of “falling to roll” from 0.1 s
 * to 1.17 s, so the feet on the ground keep to it in the picture.
 */
const ROLL_PATH = [0, 0.04, 0.137, 0.324, 0.494, 0.623, 0.699, 0.768, 0.858, 0.948, 1] as const;

/** Share of the distance gone `t` seconds into the roll. */
export const rollPathAt = (t: number): number => {
  const u = (Math.min(Math.max(t, 0), ROLL_TIME) / ROLL_TIME) * 10;
  const i = Math.min(9, Math.floor(u));
  return ROLL_PATH[i]! + (ROLL_PATH[i + 1]! - ROLL_PATH[i]!) * (u - i);
};

/** Is the entity in the middle of a roll? */
export const rolling = (e: Entity): e is Entity & { roll: RollState } => e.roll !== undefined && e.roll.t < ROLL_TIME;

/** Does a hit pass her by: the start of a roll (ADR-0126 point 4)? */
export const rollEvades = (e: Entity): boolean => rolling(e) && e.roll.t < ROLL_IFRAMES;

/** Can a roll start this step: a new crouch on the run forward, on the ground, hands and feet free, not waiting? */
const canRoll = (ctx: SimContext, p: Entity, input: InputFrame): boolean => {
  const posture = p.posture;
  if (!posture || !input.crouch || posture.crouched || (p.roll?.cooldown ?? 0) > 0) return false;
  if (p.fall !== undefined || p.climb || p.mantle || ctx.session.carrying !== null || (p.perks?.dash ?? 0) > 0) return false;
  if (posture.aiming || p.melee?.guard || (p.melee?.stagger ?? 0) > 0 || (p.melee && p.melee.phase !== "idle")) return false;
  const v = p.velocity;
  const stick = Math.hypot(input.moveX, input.moveZ);
  return !!v && Math.hypot(v.x, v.z) >= ROLL_MIN_SPEED && stick > 0.5 && input.moveZ >= ROLL_FORWARD * stick;
};

/**
 * Ticks the roll of `p` and starts one on a new crouch on the run; returns whether she rolls this
 * step. A roll ends early when she leaves the ground. `frozen` (a dialogue, a grab) starts none.
 */
export const stepRoll = (ctx: SimContext, p: Entity, frozen: boolean): boolean => {
  const r = p.roll;
  if (r) {
    r.cooldown = Math.max(0, r.cooldown - ctx.dt);
    // `t` counts the steps gone before this one; off the ground the roll is over.
    if (r.t < ROLL_TIME) r.t = p.fall !== undefined ? ROLL_TIME : r.t + ctx.dt;
    if (r.t < ROLL_TIME || r.cooldown > 0) return r.t < ROLL_TIME;
    delete p.roll;
  }
  if (frozen || !canRoll(ctx, p, ctx.input)) return false;
  const v = p.velocity!;
  const speed = Math.hypot(v.x, v.z);
  p.roll = { t: 0, dir: { x: v.x / speed, z: v.z / speed }, cooldown: ROLL_COOLDOWN };
  return true;
};

/**
 * The velocity of the roll over this step, from `t` to `t + dt`: along its way by the clip's path,
 * so the distance adds up to ROLL_DISTANCE whatever the step.
 */
export const rollVelocity = (r: RollState, dt: number): { x: number; y: number; z: number } => {
  const speed = (ROLL_DISTANCE * (rollPathAt(r.t + dt) - rollPathAt(r.t))) / dt;
  return { x: r.dir.x * speed, y: 0, z: r.dir.z * speed };
};
