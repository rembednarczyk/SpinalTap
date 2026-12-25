import type { EntityId } from "@seki/core";
import { worldTimeScale } from "../../systems/ability-system";
import type { SimContext } from "../context";
import { type V3, scale } from "./frame";
import type { CarState } from "./state";

/*
 * Whose time a car with physics is in (ADR-0136 §1.3, stage 4a, G-1863). The one she drives is in hers, the step's whole
 * `ctx.dt`; every other (Tessen's units, one she left, one pushed or rolling) is in the world's, slowed by the scanner and
 * the overdrive (ADR-0010) as the street's traffic is. `car.vel` is always the car's own speed, in its own time: what its
 * tyres, its brakes and its driver know, unmoved as the world slows. What is seen of it is `realVelocity`.
 */

/** The car's pace: its own seconds in one of hers. */
export const carPace = (ctx: SimContext, id: EntityId): number => (ctx.session.driving === id ? 1 : worldTimeScale(ctx));

/**
 * The world's seconds in one of the car's: what the traffic (`vehicle.v`) and the walkers (`velocity`) go at, in the
 * car's own time times this, as it meets them (ADR-0136 stage 4b). 1 for a car of the world's, in their time itself.
 */
export const worldPaceFor = (ctx: SimContext, id: EntityId): number => (ctx.session.driving === id ? worldTimeScale(ctx) : 1);

/** The car's velocity as it is seen (m/s): the way it makes in one of her seconds. */
export const realVelocity = (ctx: SimContext, e: { readonly id: EntityId; readonly car: CarState }): V3 => scale(e.car.vel, carPace(ctx, e.id));

/**
 * What a driver of the world sees move `real` metres in one of her seconds, by its own seconds (m/s): where a thing will be
 * is foreseen in the time its own car drives in. A world's car comes out at its own `vel`, hers and her walk the faster the
 * slower the world.
 */
export const inWorldTime = (ctx: SimContext, real: { readonly x: number; readonly z: number }): { vx: number; vz: number } => {
  const pace = worldTimeScale(ctx);
  return { vx: real.x / pace, vz: real.z / pace };
};
