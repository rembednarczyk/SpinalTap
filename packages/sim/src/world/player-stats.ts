import {
  BUFF_CATALOG,
  type CharacterState,
  type DerivedStats,
  type DomainState,
  type Health,
  buffModifiers,
  deriveStats,
  garmentModifiers,
  progressionModifiers,
  workingCyberware,
  wornGarments,
} from "@seki/core";

let cachedFor: {
  character: CharacterState;
  equipment: DomainState["equipment"];
  inventory: DomainState["inventory"]["items"];
  buffs: string;
  level: number;
  attributes: DomainState["progression"]["attributes"];
  perks: DomainState["progression"]["perks"];
  shards: number;
} | null = null;
let cachedPlayer: DerivedStats | null = null;

/** The buffs that change stats, as a key: their seconds left tick every step, the stats do not. */
const statBuffKey = (domain: DomainState): string =>
  domain.buffs.length === 0 ? "" : domain.buffs.filter((b) => BUFF_CATALOG[b.id].modifiers).map((b) => b.id).join(",");

/**
 * The player's stats with worn garments (a ballistic vest slows her down), running buffs (the
 * stim steadies the aim, ADR-0033), the character's level (health), attributes and perks
 * (ADR-0059); implants over the cyberware pool count for nothing (stage 3c). Memoised on the
 * character, the equipment, the inventory's pieces (a worn garment's traits are read from them,
 * G-386), the stat buffs, the level, the attributes, the perks and the capacity shards, which only
 * change on install, memory, equip, a pick-up, a hit's wear, a buff starting or ending, a level up,
 * a point spent, a shard or a respec.
 */
export const playerStatsOf = (domain: DomainState): DerivedStats => {
  const buffs = statBuffKey(domain);
  const { level, attributes, perks } = domain.progression;
  const stale =
    cachedFor?.character !== domain.character ||
    cachedFor.equipment !== domain.equipment ||
    cachedFor.inventory !== domain.inventory.items ||
    cachedFor.buffs !== buffs ||
    cachedFor.level !== level ||
    cachedFor.attributes !== attributes ||
    cachedFor.perks !== perks ||
    cachedFor.shards !== domain.capacityShards;
  if (!cachedPlayer || stale) {
    cachedFor = { character: domain.character, equipment: domain.equipment, inventory: domain.inventory.items, buffs, level, attributes, perks, shards: domain.capacityShards };
    const worn = garmentModifiers(wornGarments(domain.inventory, domain.equipment));
    // Implants over the pool give nothing (stage 3c): the pool follows the level, Tech, Overclock and the shards.
    const character = { ...domain.character, cyberware: workingCyberware(domain) };
    cachedPlayer = deriveStats(character, [...worn, ...buffModifiers(domain.buffs), ...progressionModifiers(domain.progression)]);
  }
  return cachedPlayer;
};

/**
 * The player's health with her stats' maximum, what is over it cut. Whatever heals her takes it
 * first (G-892): a level up or an implant earlier in the step is not in `health.max` until
 * player-control, which runs after the item system and the commands.
 */
export const withPlayerMaxHp = (health: Health, domain: DomainState): Health => {
  const max = playerStatsOf(domain).maxHp;
  return health.max === max && health.current <= max ? health : { current: Math.min(health.current, max), max };
};
