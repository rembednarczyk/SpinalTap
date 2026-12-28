import { type DomainState, type FactionId, WEAPON_CATALOG, type WeaponDefinition, factionStance, hasFlag, isWeaponId } from "@seki/core";
import type { Entity } from "../../world/components";
import type { System } from "../../world/context";
import { raiseFlag } from "../../world/domain-ops";

/**
 * Rules of engagement before the story lets a gang fight her (G-1120, decision of 5.12): a new game
 * starts unarmed (Kaito hands over the first pistol), and until the flag a gang's men off their own
 * ground do not start a fight with an unarmed player; they watch her, as a tolerant patrol does.
 * Per faction, by the story's flag: whoever of the gang stands there is covered, with no list of keys.
 */
export const SPARES_UNARMED_UNTIL: Readonly<Partial<Record<FactionId, string>>> = { hebi: "met_fixer" };

/**
 * The gang's memory that she struck one of its men before its flag (a grudge, as the territories
 * keep one): a domain flag, so it is saved and a load goes on the same, and the whole gang knows.
 */
export const struckFlag = (faction: FactionId): string => `struck:${faction}`;

/** A gun anywhere on her, in a slot (drawn or holstered) or in the bag: she can fight back. A melee weapon does not count. */
export const carriesGun = (d: Pick<DomainState, "inventory">): boolean =>
  d.inventory.items.some((i) => isWeaponId(i.def) && !(WEAPON_CATALOG[i.def] as WeaponDefinition).melee);

/** Whether the gang is still in its restraint: its flag not set and she has not struck one of it. */
const restrained = (d: DomainState, faction: FactionId): boolean => {
  const flag = SPARES_UNARMED_UNTIL[faction];
  return flag !== undefined && !hasFlag(d.flags, flag) && !hasFlag(d.flags, struckFlag(faction));
};

/**
 * Whether `g` spares the player for now: its gang is in its restraint (`restrained`) and does not
 * hold her a threat (ADR-0070: a hostile stance spares nobody), it is off its gang's ground (a
 * territory's member or a street crime's man has its own tolerance, ADR-0091; one whose crime is over, `turf`,
 * needs no word here, as the street has no crimes before the flag) and not sent after anyone, she carries no gun and the district's security is not hunting her for its gang (`hunted`).
 * Once alerted (by her blow, her noise, a gang mate's shot) it fights anyway: the caller only asks
 * this of one not fighting.
 */
export const sparesUnarmed = (d: DomainState, g: Entity, hunted: boolean): boolean => {
  const faction = g.faction ?? "hebi";
  if (hunted || !restrained(d, faction) || factionStance(d.reputation, faction) === "hostile") return false;
  if (!g.ai || g.ai.territory || g.ai.crime || g.ai.victim) return false;
  return !carriesGun(d);
};

/**
 * Notes the gang's grudge the step she hurts one of its men (a blow, a shot, a car, a Short Circuit,
 * a kill: `lastHitBy`) or knocks one out (`unconscious`). Before the dead leave the world.
 */
export const restraintSystem: System = {
  name: "restraint",
  run(ctx) {
    const player = ctx.world.with("player").first;
    const pending = (Object.keys(SPARES_UNARMED_UNTIL) as FactionId[]).filter((f) => restrained(ctx.state.domain, f));
    if (!player || pending.length === 0) return;
    for (const e of ctx.world.with("faction")) {
      if (pending.includes(e.faction) && (e.lastHitBy === player.id || e.unconscious)) raiseFlag(ctx, struckFlag(e.faction));
    }
  },
};
