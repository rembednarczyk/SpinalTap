import { MIN_LEVEL, type WeaponStats, enemyScale, npcWeapon, usesAmmo } from "@seki/core";
import type { Entity } from "./components";

/*
 * Bare fists of NPCs (ADR-0125 stage 4a): what an NPC fights with in melee. A brawler's own melee
 * weapon (the baton, the Hebi thug's fists), or the fists of a gunner whose magazine ran dry. One
 * source for the swing, the blow and the guard, the player's code path (`melee-system`).
 */

/** The fists through the NPC profile: the player's own numbers (ADR-0125 p. 2 and 3). */
export const NPC_FISTS: WeaponStats = npcWeapon("fists");

/** A gunner with an empty magazine starts a punch this near (m): 80% of the fists' reach, as `meleeAttackRange`. */
export const FIST_REACH = NPC_FISTS.range * 0.8;

/** The fists of an enemy at `level`, built once a level: they hit as hard as its gun does (G-1844, ADR-0059). */
const GRADED_FISTS = new Map<number, WeaponStats>();
const fistsAt = (level: number | undefined): WeaponStats => {
  if (level === undefined || level === MIN_LEVEL) return NPC_FISTS;
  let fists = GRADED_FISTS.get(level);
  if (!fists) GRADED_FISTS.set(level, (fists = { ...NPC_FISTS, damage: NPC_FISTS.damage * enemyScale(level) }));
  return fists;
};

/** Does an NPC punch with the fists of an empty gun (not a melee weapon of its own)? */
export const punchesBareHanded = (e: Entity): boolean => {
  const c = e.combatant;
  return !!c?.stats && !c.stats.melee && !e.player && usesAmmo(c.stats) && c.loaded === 0;
};

/**
 * The melee weapon `e` fights with now: its own, the fists of an NPC whose gun is empty (the
 * magazine is saved, so the choice survives a load) at the enemy's level, or null.
 */
export const meleeWeaponOf = (e: Entity): WeaponStats | null => {
  const stats = e.combatant?.stats;
  if (!stats) return null;
  if (stats.melee) return stats;
  return punchesBareHanded(e) ? fistsAt(e.enemy?.level) : null;
};
