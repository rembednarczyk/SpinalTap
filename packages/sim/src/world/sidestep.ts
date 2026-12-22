import type { InputFrame } from "@seki/core";
import type { Entity, RollState } from "./components";
import type { SimContext } from "./context";
import { rolling } from "./roll";

/*
 * The sidestep dodge at a raised fist guard (ADR-0125 4b1, the "Dodging" clip): the jump pressed
 * with the guard up and the stick to a side steps her that way instead of a jump, out of reach of
 * blows for its start, then waits a cooldown. Run from the player's control before the jump, like
 * the roll (ADR-0126). The step goes through the movement's collisions, so never through a wall.
 */

/** Seconds the step lasts. */
export const DODGE_TIME = 0.35;
/** Metres it goes to the side. */
export const DODGE_DISTANCE = 1.2;
/** Seconds from its start in which blows miss her (shots do not: a step is no roll). */
export const DODGE_IFRAMES = 0.25;
/** Seconds from one dodge's start to the next. */
export const DODGE_COOLDOWN = 0.8;
/** The stick pushed further than this. */
export const DODGE_STICK = 0.5;
/** Its sideways share at least this (about 45° off the side): forward or back is the plain jump. */
export const DODGE_SIDE = 0.7;

/** Is the entity in the middle of a dodge? */
export const dodging = (e: Entity): e is Entity & { dodge: RollState } => e.dodge !== undefined && e.dodge.t < DODGE_TIME;

/** Does a blow pass her by: the start of a dodge? */
export const dodgeEvades = (e: Entity): boolean => dodging(e) && e.dodge.t < DODGE_IFRAMES;

/** Can a dodge start this step: the jump at a raised fist guard, the stick to a side, on the ground, not waiting? */
const canDodge = (ctx: SimContext, p: Entity, input: InputFrame): boolean => {
  const m = p.melee;
  if (!input.jump || (p.dodge?.cooldown ?? 0) > 0 || !m?.guard || m.stagger > 0 || p.combatant?.weapon !== "fists") return false;
  if (p.fall !== undefined || p.climb || p.mantle || ctx.session.carrying !== null || rolling(p)) return false;
  const stick = Math.hypot(input.moveX, input.moveZ);
  return stick > DODGE_STICK && Math.abs(input.moveX) >= DODGE_SIDE * stick;
};

/**
 * Ticks the dodge of `p` and starts one on the jump at a raised guard; returns whether she dodges
 * this step. Off the ground it ends. `frozen` (a dialogue, a grab) starts none.
 */
export const stepDodge = (ctx: SimContext, p: Entity, frozen: boolean): boolean => {
  const d = p.dodge;
  if (d) {
    d.cooldown = Math.max(0, d.cooldown - ctx.dt);
    // `t` counts the steps gone before this one, as the roll's.
    if (d.t < DODGE_TIME) d.t = p.fall !== undefined ? DODGE_TIME : d.t + ctx.dt;
    if (d.t < DODGE_TIME || d.cooldown > 0) return d.t < DODGE_TIME;
    delete p.dodge;
  }
  if (frozen || !canDodge(ctx, p, ctx.input)) return false;
  // Right of her facing is (cos, -sin) (`wantedVelocity`); `0 +` and `0 -` keep a -0 out of the save.
  const side = Math.sign(ctx.input.moveX);
  p.dodge = { t: 0, dir: { x: 0 + Math.cos(p.yaw) * side, z: 0 - Math.sin(p.yaw) * side }, cooldown: DODGE_COOLDOWN };
  return true;
};

/** The side of a facing `yaw` the dodge goes to: 1 right, -1 left (right of the facing is (cos, -sin)). */
export const dodgeSide = (d: RollState, yaw: number): 1 | -1 => (d.dir.x * Math.cos(yaw) - d.dir.z * Math.sin(yaw) >= 0 ? 1 : -1);

/** The velocity of the dodge over this step, from `t` to `t + dt`: an even pace that adds up to DODGE_DISTANCE. */
export const dodgeVelocity = (d: RollState, dt: number): { x: number; y: number; z: number } => {
  const speed = (DODGE_DISTANCE * (Math.min(DODGE_TIME, d.t + dt) - Math.min(DODGE_TIME, d.t))) / DODGE_TIME / dt;
  return { x: d.dir.x * speed, y: 0, z: d.dir.z * speed };
};
