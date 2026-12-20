import { type WeaponStats, npcWeapon, usesAmmo } from "@seki/core";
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

/**
 * The melee weapon `e` fights with now: its own, the fists of an NPC whose gun is empty (the
 * magazine is saved, so the choice survives a load), or null.
 */
export const meleeWeaponOf = (e: Entity): WeaponStats | null => {
  const c = e.combatant;
  const stats = c?.stats;
  if (!c || !stats) return null;
  if (stats.melee) return stats;
  return !e.player && usesAmmo(stats) && c.loaded === 0 ? NPC_FISTS : null;
};

/** Does an NPC punch with the fists of an empty gun (not a weapon of its own)? */
export const punchesBareHanded = (e: Entity): boolean => meleeWeaponOf(e) === NPC_FISTS;
