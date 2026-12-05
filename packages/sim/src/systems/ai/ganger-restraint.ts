import { type DomainState, type FactionId, WEAPON_CATALOG, type WeaponDefinition, hasFlag, isWeaponId } from "@seki/core";
import type { Entity } from "../../world/components";

/**
 * Rules of engagement before the story lets a gang fight her (G-1120, decision of 5.12): a new game
 * starts unarmed (Kaito hands over the first pistol), and until the flag a gang's men off their own
 * ground do not start a fight with an unarmed player; they watch her, as a tolerant patrol does.
 * Per faction, by the story's flag: whoever of the gang stands there is covered, with no list of keys.
 */
export const SPARES_UNARMED_UNTIL: Readonly<Partial<Record<FactionId, string>>> = { hebi: "met_fixer" };

/** A gun anywhere on her, in a slot (drawn or holstered) or in the bag: she can fight back. A melee weapon does not count. */
export const carriesGun = (d: Pick<DomainState, "inventory">): boolean =>
  d.inventory.items.some((i) => isWeaponId(i.def) && !(WEAPON_CATALOG[i.def] as WeaponDefinition).melee);

/**
 * Whether `g` spares the player for now: its gang's flag not yet set, it off its gang's ground (a
 * territory's member or a street crime's man has its own tolerance, ADR-0091) and not sent after
 * anyone, she carries no gun, the district's security is not hunting her for its gang (`hunted`)
 * and she has not struck it (`lastHitBy`). Once alerted (by her blow, her noise, a gang mate's
 * shot) it fights anyway: the caller only asks this of one not fighting.
 */
export const sparesUnarmed = (d: DomainState, g: Entity, hunted: boolean, playerId: number | undefined): boolean => {
  const flag = SPARES_UNARMED_UNTIL[g.faction ?? "hebi"];
  if (flag === undefined || hasFlag(d.flags, flag) || hunted) return false;
  if (!g.ai || g.ai.territory || g.ai.crime || g.ai.victim) return false;
  if (playerId !== undefined && g.lastHitBy === playerId) return false;
  return !carriesGun(d);
};
