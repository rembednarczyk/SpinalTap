import { type DomainState, type ItemInstance, type WeaponSlot, type WeaponStats, ammoCount, effectiveWeapon, findItem, isWeaponId, setAmmo, updateItem, usesAmmo, weaponStatsOf } from "@seki/core";
import type { Combatant, Entity } from "./components";
import type { SimContext } from "./context";

/** Input slot numbers: 1 primary, 2 secondary, 3 melee. */
export const SLOT_BY_INPUT: readonly (WeaponSlot | null)[] = [null, "primary", "secondary", "melee"];

/** The weapon instance in the player's active slot, if any. */
export const activeWeaponItem = (domain: DomainState, slot: WeaponSlot = domain.equipment.active): ItemInstance | null => {
  const uid = domain.equipment[slot];
  const item = uid === null ? undefined : findItem(domain.inventory, uid);
  return item && isWeaponId(item.def) ? item : null;
};

/** Bare fists (ADR-0125): what the melee slot holds while no melee weapon is equipped in it. */
const FISTS: WeaponStats = effectiveWeapon("fists", "common");

/** Is there something to fight with in `slot`: a weapon, or the fists in an empty melee slot (ADR-0125)? */
export const slotArmed = (domain: DomainState, slot: WeaponSlot): boolean => slot === "melee" || activeWeaponItem(domain, slot) !== null;

/**
 * Refreshes the player's combatant from the domain. A different weapon showing up in hand
 * (a command equipped it into the active slot) is drawn and cancels a reload; the first sync
 * after spawning or loading only arms the player. A weapon that comes into an empty hand (the
 * first pistol from Kaito, a weapon equipped into an empty active slot) goes into the holster:
 * nothing was drawn to hold it. Returns true then, so the caller can report the holstering.
 */
export const syncPlayerWeapon = (domain: DomainState, c: Combatant): boolean => {
  const slot = domain.equipment.active;
  const item = activeWeaponItem(domain, slot);
  const uid = item?.uid ?? null;
  const stats = weaponStatsOf(domain.inventory, uid) ?? (slot === "melee" ? FISTS : null);
  // Raised fists are no empty hand (ADR-0125): a weapon put on their slot comes into the hand.
  const intoEmptyHand = c.uid === null && c.weapon !== "fists" && uid !== null && !c.holstered;
  if (c.uid !== undefined && c.uid !== uid) {
    c.reloading = 0;
    if (intoEmptyHand) c.holstered = true;
    c.drawing = stats && !c.holstered ? stats.drawTime : 0;
  }
  if (c.holstered || stats?.id !== "fists") c.fistFight = 0;
  c.uid = uid;
  c.slot = slot;
  c.weapon = stats?.id ?? null;
  c.stats = stats;
  return intoEmptyHand;
};

/**
 * How long she stays in the fight after her last blow with the fists (s): the user's proposal of
 * 17.12 (ADR-0125 p. 3a). Each blow starts it over; after it the fists are neutral again.
 */
export const FIST_COMBAT_TIME = 15;

/** Is the player in a fist fight: a blow thrown less than `FIST_COMBAT_TIME` ago, the fists still up? */
export const inFistFight = (c: Combatant | undefined): boolean => c?.weapon === "fists" && !c.holstered && (c.fistFight ?? 0) > 0;

/**
 * Does the player show a weapon in hand to those who watch (a disguise, a gang's warning, a
 * witness, a technician)? Raised fists do only in the fight after a blow (ADR-0125, the user's
 * decision of 16.12 and proposal of 17.12); lowered, swapped or `FIST_COMBAT_TIME` after the last
 * blow, they are neutral again.
 */
export const weaponShown = (c: Combatant | undefined): boolean => !!c?.weapon && !c.holstered && (c.weapon !== "fists" || inFistFight(c));

/** Rounds in the magazine: the player's from the weapon instance, an NPC's from the combatant. */
export const loadedOf = (ctx: SimContext, e: Entity): number => {
  const c = e.combatant;
  if (!c) return 0;
  if (!e.player) return c.loaded;
  return (c.uid ? findItem(ctx.state.domain.inventory, c.uid)?.loaded : undefined) ?? 0;
};

/** Rounds of the active weapon's ammo in the player's pouch; NPCs never run dry. */
export const reserveOf = (ctx: SimContext, e: Entity): number => {
  const ammo = e.combatant?.stats?.ammo;
  if (!e.player) return Infinity;
  return ammo ? ammoCount(ctx.state.domain.ammo, ammo) : 0;
};

/** Writes magazine and reserve back (domain for the player, combatant for NPCs). */
export const setRounds = (ctx: SimContext, e: Entity, loaded: number, reserve: number): void => {
  const c = e.combatant;
  if (!c) return;
  if (!e.player) {
    c.loaded = loaded;
    return;
  }
  const uid = c.uid;
  const ammo = c.stats?.ammo;
  if (!uid || !ammo) return;
  const domain = ctx.state.domain;
  ctx.state.domain = {
    ...domain,
    inventory: updateItem(domain.inventory, uid, (i) => ({ ...i, loaded })),
    ammo: setAmmo(domain.ammo, ammo, reserve),
  };
};

/** Takes the round a shot uses. Melee weapons use none. */
export const consumeRound = (ctx: SimContext, e: Entity): void => {
  const stats = e.combatant?.stats;
  if (!stats || !usesAmmo(stats)) return;
  const loaded = loadedOf(ctx, e);
  if (!e.player) {
    if (e.combatant) e.combatant.loaded = Math.max(0, loaded - 1);
    return;
  }
  const uid = e.combatant?.uid;
  if (!uid) return;
  ctx.state.domain = { ...ctx.state.domain, inventory: updateItem(ctx.state.domain.inventory, uid, (i) => ({ ...i, loaded: Math.max(0, loaded - 1) })) };
};

/**
 * May this combatant shoot now? Drawn, not drawing, cooled down, and with a round in the
 * magazine (melee needs none). Reloading blocks the shot, except that a per-round reload
 * with a round already in gives way to the trigger.
 */
export const readyToFire = (c: Combatant, loaded: number): boolean => {
  const stats = c.stats;
  if (!stats || c.holstered || c.drawing > 0 || c.cooldown > 0) return false;
  const needsRound = usesAmmo(stats);
  if (needsRound && loaded <= 0) return false;
  if (c.reloading > 0) return stats.reloadMode === "per-round" && loaded > 0;
  return true;
};

/**
 * Fills the magazine in hand from the pouch at once, whatever its reload mode (the Ghost Reload
 * perk, ADR-0059): a reload under way is done. False when there is nothing to load.
 */
export const fillMagazine = (ctx: SimContext, e: Entity): boolean => {
  const c = e.combatant;
  const stats = c?.stats;
  if (!c || !stats || !usesAmmo(stats)) return false;
  const loaded = loadedOf(ctx, e);
  const reserve = reserveOf(ctx, e);
  if (loaded >= stats.magazine || reserve <= 0) return false;
  const next = Math.min(stats.magazine, loaded + reserve);
  setRounds(ctx, e, next, reserve - (next - loaded));
  c.reloading = 0;
  ctx.bus.emit("ReloadFinished", { entityId: e.id, loaded: next, ready: true, perRound: false });
  return true;
};
