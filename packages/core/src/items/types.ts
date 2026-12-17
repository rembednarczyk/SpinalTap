import type { CyberwareId } from "../cyberware/cyberware";

/**
 * Item vocabulary shared by the contracts (events, commands, render port) and the item
 * catalogs (ADR-0015). Ids are spelled out here so the contracts do not depend on the
 * catalog contents; every catalog is checked against them with `satisfies`.
 */

/**
 * Fixed multipliers per tier (ADR-0015), and from epic on one or two traits out of a table of
 * data (ADR-0059), so a save stores the tier, the level and the trait ids.
 */
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "unique";

/** Traits of an epic or legendary piece (ADR-0059): data in `traits.ts`, read through the stats. */
export type TraitId =
  | "silenced"
  | "match_barrel"
  | "hot_loads"
  | "quick_draw"
  | "light_trigger"
  | "weighted"
  | "balanced"
  | "long_reach"
  | "padded"
  | "durable"
  | "lightweight";

export type ItemCategory = "weapon" | "ammo" | "consumable" | "garment" | "cyberware" | "mod" | "junk";

export type WeaponId = "unity9" | "oni44" | "hebi_smg" | "raijin12" | "tessen_ar5" | "kagero_dmr" | "baton" | "shirasaya" | "fists";
export type AmmoId = "9mm" | "44" | "12g" | "556";
/**
 * Street food (ADR-0026) heals too, but only from the bag: quick use takes medical kit only.
 * Wave 2 (ADR-0033): synthetic coffee and a stim give buffs, a capacity shard grows the
 * cyberware capacity for good.
 */
export type ConsumableId = "medkit" | "bandage" | "ramen" | "yakitori" | "synth_coffee" | "steady_stim" | "capacity_shard";
export type JunkId = "scrap" | "weapon_parts" | "datachip";
export type GarmentId =
  | "seki_jacket"
  | "cargo_pants"
  | "tactical_visor"
  | "moto_helmet"
  | "hebi_jacket"
  | "ballistic_vest"
  | "kevlar_pants"
  | "tessen_vest"
  | "tessen_helmet"
  | "tessen_uniform"
  | "tessen_overalls";
export type ModId = "suppressor" | "holo_sight" | "extended_mag";

/** Items without state of their own: counted per id. */
export type StackableId = ConsumableId | JunkId;
/** Items with state (magazine, mods, condition, rarity): one record per piece, with a uid. */
export type InstanceDefId = WeaponId | GarmentId | ModId | CyberwareId;
export type ItemDefId = InstanceDefId | StackableId;

export type WeaponSlot = "primary" | "secondary" | "melee";
export type GarmentSlot = "head" | "torso" | "legs";
export type EquipSlot = WeaponSlot | GarmentSlot;
export type ModSlot = "muzzle" | "sight" | "magazine";

/** A piece in the inventory: an instance by uid or a stack by id. */
export type ItemRef = { readonly uid: string } | { readonly stack: StackableId };

/** What the renderer draws for a weapon, in hand or stowed. */
export type WeaponLook = "pistol" | "revolver" | "smg" | "shotgun" | "rifle" | "baton" | "blade" | "fists";

/** Colour slot of the procedural rig that a garment recolours. */
export type PaletteKey = "jacket-seki" | "jacket-hebi" | "jacket-tessen" | "cargo" | "kevlar" | "vest";
export type AttachPoint = "head" | "eyes" | "chest" | "back" | "hipR" | "hipL" | "thighL" | "handR";
/**
 * What a garment hangs on the character (ADR-0015): a rigid add-on on a bone ("visor", "helmet",
 * "vest-plate") or, on an imported VRoid model, a skinned garment asset of its own that bends with
 * the body (ADR-0086, "jacket-techwear"); the procedural rig shows only the tint of the latter.
 */
export type GarmentMeshId = "visor" | "helmet" | "vest-plate" | "jacket-techwear";

export interface GarmentLook {
  readonly tint?: PaletteKey;
  readonly attachments?: readonly { readonly point: AttachPoint; readonly mesh: GarmentMeshId }[];
}

/** One line of a loot container. Eddies go to the wallet, ammo to the pouch, the rest to the inventory. */
export type LootLine =
  | { readonly kind: "eddies"; readonly qty: number }
  | { readonly kind: "ammo"; readonly ammo: AmmoId; readonly qty: number }
  | { readonly kind: "stack"; readonly item: StackableId; readonly qty: number }
  | {
      readonly kind: "item";
      readonly item: InstanceDefId;
      readonly rarity: Rarity;
      readonly qty: 1;
      /** Item level 1..30 of a weapon or garment (ADR-0059); absent on mods and implants. */
      readonly level?: number;
      readonly traits?: readonly TraitId[];
    };
