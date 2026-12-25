import {
  type DefenderProfile,
  ENEMY_TYPES,
  type EnemyTypeId,
  type HitZone,
  WEAR_PER_HIT,
  defenseOf,
  garmentWearScale,
  outfitDefense,
  wearGarments,
  wornGarments,
} from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { difficultyOf } from "./difficulty";
import { playerStatsOf } from "./player-stats";

/** Armor of each enemy type's fixed outfit, resolved once. */
const OUTFIT_DEFENSE = new Map<EnemyTypeId, DefenderProfile>();
const enemyDefense = (type: EnemyTypeId): DefenderProfile => {
  let d = OUTFIT_DEFENSE.get(type);
  if (!d) OUTFIT_DEFENSE.set(type, (d = outfitDefense(ENEMY_TYPES[type].outfit)));
  return d;
};

/**
 * Armor per zone (ADR-0015): the player's implants and memories everywhere plus the clothes on
 * the zone hit; an enemy's fixed outfit; nothing for anyone else.
 */
export const defenderOf = (ctx: SimContext, target: Entity): DefenderProfile => {
  if (target.player) {
    const { inventory, equipment } = ctx.state.domain;
    return defenseOf(playerStatsOf(ctx.state.domain), wornGarments(inventory, equipment));
  }
  return target.enemy ? enemyDefense(target.enemy.type) : { armor: 0 };
};

/**
 * Damage that lands on `target` after its armour: the player takes the difficulty's share of it
 * (`damageTaken`, ADR-0066), in whole points like the attack itself.
 */
export const landedDamage = (ctx: SimContext, target: Entity, amount: number): number =>
  target.player ? Math.round(amount * difficultyOf(ctx).damageTaken) : amount;

/** A hit on the player wears the clothes covering that zone (half as much with Reinforced Seams, ADR-0059). */
export const wearPlayerClothes = (ctx: SimContext, zone: HitZone): void => {
  const domain = ctx.state.domain;
  const inventory = wearGarments(domain.inventory, domain.equipment, zone, WEAR_PER_HIT * garmentWearScale(domain.progression.perks));
  if (inventory !== domain.inventory) ctx.state.domain = { ...domain, inventory };
};
