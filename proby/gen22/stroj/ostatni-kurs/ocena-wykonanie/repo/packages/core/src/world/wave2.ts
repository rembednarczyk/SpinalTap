/**
 * Shared vocabulary of wave 2 (ADR-0032): metro, buffs, disguises and contract variations.
 * Kept free of other imports so events, commands and rules can name these without a cycle.
 */

/** One platform per district (ADR-0032). The ride covers the streaming of the destination. */
export type MetroStationId = "shinsekai" | "kanal" | "targ" | "doki";

export const METRO_STATION_IDS: readonly MetroStationId[] = ["shinsekai", "kanal", "targ", "doki"];

/** Short timed effects from food, drinks and implants. */
export type BuffId = "regen" | "quick_cooldown" | "steady";

/**
 * Who the player passes for while wearing a disguise. Only enforcers (a shift boss, someone from
 * the same unit) see through it; anyone sees a forbidden act (a drawn weapon, running, a barrier).
 */
export type DisguiseRole = "hebi" | "tessen_guard" | "tessen_staff";

/** What changes the plan of a templated contract, not just its look (ADR-0032). */
export type ContractModifier = "night_only" | "time_limit" | "bodyguards" | "ambush" | "twin";

/** How hard the site is guarded. */
export type SecurityProfile = "light" | "standard" | "lockdown";

/** A habit or a trait of the target that a hook can reveal and the player can use. */
export type TargetTrait = "paranoid" | "drinker" | "creature_of_habit" | "armored";

/** The plan-changing parts of a contract, rolled once at acceptance from `RandomPort`. */
export interface ContractVariation {
  readonly modifiers: readonly ContractModifier[];
  readonly security: SecurityProfile;
  readonly trait?: TargetTrait;
  /** A rare turn of events: the target is someone else, the client sets the player up. */
  readonly twist?: "wrong_target" | "setup";
}

/**
 * A street encounter (ADR-0032): a short ink scene that starts when the player comes near `at`
 * between `fromHour` and `toHour` (wrapping past midnight). Content lists them as data; the
 * simulation runs them, the narrative holds `knot`.
 */
export interface EncounterDef {
  readonly id: string;
  /** District id as the simulation's content names it (e.g. "kanal"). */
  readonly district: string;
  readonly knot: string;
  readonly fromHour: number;
  readonly toHour: number;
  readonly at: { readonly x: number; readonly z: number };
  readonly radius: number;
  /** Key of the NPC who plays it, spawned by the encounter if absent from the world. */
  readonly npcKey?: string;
  /** Plays once per game (most) or each night. */
  readonly once: boolean;
}

/** Contract kinds as `CONTRACT_KINDS` names them; repeated here to keep this file import-free. */
export type HookContractKind = "eliminate" | "delivery" | "retrieve" | "protect" | "escort" | "infiltrate" | "hack" | "sabotage";

/**
 * An observation hook (ADR-0032): something overheard, read or found during a contract of `kind`
 * that reveals another way through. `source` says how the player meets it.
 */
export interface ContractHookDef {
  readonly id: string;
  readonly kind: HookContractKind;
  /** On site (a bark, a mail, a shard), or `brief`: the giver tells it when the job is taken (ADR-0082). */
  readonly source: "bark" | "terminal" | "shard" | "brief";
  /** Ink knot with the bark or the mail. */
  readonly knot: string;
  /** Catalog key of the tracker's line once found (ADR-0056: `core` holds keys, not sentences). */
  readonly text: string;
}

/**
 * What a character is doing where it stands (ADR-0037): the renderer plays a matching idle
 * animation, the simulation picks it from the character's daily plan or an activity spot.
 */
export type ActivityId =
  | "idle"
  | "smoke"
  | "phone"
  | "lean"
  | "sit"
  | "eat"
  | "drink"
  | "cook"
  | "sweep"
  | "talk"
  | "sleep"
  | "terminal"
  | "guard"
  // The street's artists and their audience (ADR-0111): before Centrum Kultury by the time of day.
  | "perform_music"
  | "perform_circus"
  | "paint"
  | "dance"
  | "watch"
  // Carrying (ADR-0128): shopping in the hands, a crate held before the chest; only passers-by carry (17.12).
  | "carry_bag"
  | "carry_box"
  // The market's trade (ADR-0128 stage 3): a seller behind the stall, a shopper looking over the goods.
  | "sell"
  | "browse"
  // The new game's first waking (decision of 17.12): the player on the clinic's mattress, then up ("Stand Up").
  | "wake";

/**
 * The first waking's timing (s, decision of 17.12): she lies `lie` while the picture comes back from a blur
 * over `blur`, then gets up over `stand` (the clip, cut where she stands); after `total` Mori speaks.
 */
export const WAKE_SCENE = { lie: 2, blur: 3.5, stand: 6.5, total: 8.5 } as const;

export const ACTIVITY_IDS: readonly ActivityId[] = ["idle", "smoke", "phone", "lean", "sit", "eat", "drink", "cook", "sweep", "talk", "sleep", "terminal", "guard", "perform_music", "perform_circus", "paint", "dance", "watch", "carry_bag", "carry_box", "sell", "browse"];

/** Radio stations (ADR-0036): Neon Drift 88.1, Yoru FM 76.5, Tessen Info 24. */
export type RadioStationId = "drift" | "yoru" | "tessen";

export const RADIO_STATION_IDS: readonly RadioStationId[] = ["drift", "yoru", "tessen"];

/**
 * Who rides in the metro car (ADR-0117 §6): the archetypes the speakers of a scene and the extras
 * are cast as. The renderer draws each with one of the game's character models; the women are the
 * mother, the old woman, the student and the night worker, the child is either.
 */
export const METRO_ARCHETYPES = ["mother", "child", "docker", "ganger", "corpo", "granny", "student", "busker", "preacher", "night_worker", "commuter"] as const;
export type MetroArchetype = (typeof METRO_ARCHETYPES)[number];

/** What a rider does on the way (ADR-0040): sits, stands (by the door), on the phone, asleep; the busker plays, the preacher talks. */
export type MetroRiderActivity = Extract<ActivityId, "sit" | "idle" | "phone" | "sleep" | "talk" | "perform_music">;

/** Activities on a bench; the others stand. */
export const METRO_SEATED_ACTIVITIES: readonly MetroRiderActivity[] = ["sit", "sleep"];

/**
 * The places of the car a rider takes, all in view of the seat the player rides on: four on the
 * bench opposite (nearest the middle of the view first), three standing (by the far door, in the aisle).
 */
export const METRO_CAR_PLACES = ["bench", "bench_far", "bench_near", "bench_end", "door", "aisle", "aisle_far"] as const;
export type MetroCarPlace = (typeof METRO_CAR_PLACES)[number];
export const METRO_BENCH_PLACES: readonly MetroCarPlace[] = ["bench", "bench_far", "bench_near", "bench_end"];
export const METRO_STANDING_PLACES: readonly MetroCarPlace[] = ["door", "aisle", "aisle_far"];

/** One rider of the car: who, doing what, where; `look` seeds which model of the archetype. */
export interface MetroRider {
  readonly archetype: MetroArchetype;
  readonly activity: MetroRiderActivity;
  readonly place: MetroCarPlace;
  readonly look: number;
}

/** A metro ride on screen: the renderer shows the car while the destination streams in. */
export interface MetroRideView {
  readonly from: MetroStationId;
  readonly to: MetroStationId;
  /** Length of the ride in seconds. */
  readonly seconds: number;
  /**
   * The riders of the car (ADR-0117 §6): the speakers of the ride's scene and the extras of the hour,
   * each in a place of its own. Without it (a renderer's own test, an app before the cast) the
   * renderer seats its stock riders of the trip.
   */
  readonly cast?: readonly MetroRider[];
}
