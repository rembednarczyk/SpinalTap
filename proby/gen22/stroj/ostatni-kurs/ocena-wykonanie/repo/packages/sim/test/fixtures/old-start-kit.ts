import { type DomainState, newInstance } from "@seki/core";

/**
 * The kit a new game started with before the decision of 5.12, now Kaito's pistol of the first
 * job (`find_fixer`) worn with the starting clothes: Unity-9 i1 loaded with 12 in the secondary
 * slot, the jacket i2 and the cargo pants i3, 48 rounds of 9 mm. The uids are the old start's, so
 * the tests that name the pieces (and the state hashes of whole runs) read as before. Only for a
 * fresh game: the bag must hold the starting clothes and nothing else, or it throws.
 */
export const withOldStartKit = (d: DomainState): DomainState => {
  if (d.inventory.items.length !== 2 || d.equipment.secondary !== null) throw new Error("withOldStartKit: not a fresh game's kit");
  return {
    ...d,
    inventory: {
      ...d.inventory,
      items: [{ ...newInstance("i1", "unity9", "common"), loaded: 12 }, newInstance("i2", "seki_jacket", "common"), newInstance("i3", "cargo_pants", "common")],
      nextUid: 4,
    },
    equipment: { ...d.equipment, secondary: "i1", torso: "i2", legs: "i3" },
    ammo: { ...d.ammo, "9mm": 48 },
  };
};
