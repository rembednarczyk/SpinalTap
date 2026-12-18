import { CIVILIAN_SIGHT, INTIMIDATE_CONE, INTIMIDATE_RANGE, angleTo } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { chestOf, clearSight, eyeOf } from "../world/hitscan";
import { weaponShown } from "../world/player-weapon";

/*
 * The civilians as witnesses of the player's crimes (ADR-0029): who sees her and phones it in, and the aim
 * that scares one off the phone. Split off the crime system, which steps the calls (ADR-0031).
 */

/** Does a civilian see the player (all round, close enough, nothing solid in between)? */
const civilianSees = (ctx: SimContext, c: Entity, player: Entity): boolean =>
  Math.hypot(player.position.x - c.position.x, player.position.z - c.position.z) <= CIVILIAN_SIGHT && clearSight(ctx.world, eyeOf(c), chestOf(player));

/** A civilian that saw the player commit it and starts a call. */
export const civilianWitness = (ctx: SimContext, c: Entity, player: Entity): boolean => {
  const mind = c.civilian?.crowd;
  // Background passers-by (ADR-0040) run like anyone but never phone it in: they are not saved. A
  // technician of a job reports to the job's alarm instead (ADR-0082 stage 3b, `sabotage-witness.ts`).
  return !c.passerby && !c.staff && !c.unconscious && (c.health?.current ?? 1) > 0 && !mind?.call && (mind?.scared ?? 0) <= 0 && civilianSees(ctx, c, player);
};

/** The player aims a drawn weapon at a civilian from close by: it drops the phone and cowers. */
export const aimedAt = (player: Entity, c: Entity): boolean => {
  const w = player.combatant;
  if (!weaponShown(w)) return false;
  if (Math.hypot(c.position.x - player.position.x, c.position.z - player.position.z) > INTIMIDATE_RANGE) return false;
  return Math.abs(angleTo({ x: player.position.x, z: player.position.z, yaw: player.yaw }, c.position.x, c.position.z)) <= INTIMIDATE_CONE;
};
