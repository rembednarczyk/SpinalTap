import { type AmmoPouch, type Equipment, type InventoryState, grantWeapon, starterKit } from "../src";

/**
 * The starting kit with Kaito's pistol as the first job hands it over (`find_fixer`, decision of
 * 5.12): jacket i1 and cargo pants i2 worn, a medkit, Unity-9 i3 in the secondary slot with 12 in
 * the magazine and 48 rounds of 9 mm. For tests of a player who already has the gun.
 */
export const armedKit = (): { inventory: InventoryState; equipment: Equipment; ammo: AmmoPouch } => {
  const g = grantWeapon(starterKit(), "unity9", 12, 48);
  return { inventory: g.inventory, equipment: g.equipment, ammo: g.ammo };
};

/** Uids of the armed kit's pieces. */
export const KIT = { jacket: "i1", pants: "i2", pistol: "i3" } as const;
