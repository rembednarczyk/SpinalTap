import type { Vec3 } from "../math/vec3";
import type { CameraMode, EntityId } from "../ports/types";
import type { StrikeKind } from "../ports/struck";
import type { CorpseCause } from "../save/corpse-death";
import type { HitZone } from "../combat/combat-rules";
import type { MeleeMove } from "../combat/melee";
import type { FactionId } from "../reputation/reputation";
import type { CyberwareId, CyberwareSlot } from "../cyberware/cyberware";
import type { PurchaseFailure } from "../shop/ripperdoc";
import type { ShopId, ShopItemId } from "../shop/shops";
import type { Contract, ContractFailure } from "../contracts/contracts";
import type { ActThreeEndingId, ActTwoEndingId, EndingId, StoryChoiceId, StoryOption } from "../story/story";
import type { ConsumableId, EquipSlot, ItemDefId, ItemRef, LootLine, ModSlot, Rarity, WeaponId, WeaponLook, WeaponSlot } from "../items/types";
import type { GameClock } from "../time/game-clock";
import type { BreachDaemonId, HackTargetKind, QuickhackFailure, QuickhackId } from "../hacking/quickhacks";
import type { CrimeKind, CrowdState, DisturbanceKind, HeatLevel, PoliceWarningKind, WitnessChannel } from "../crime/heat";
import type { BonusCondition, ContractBadge, ContractRank } from "../contracts/debrief";
import type { BuffId, ContractVariation, DisguiseRole, MetroStationId } from "../world/wave2";
import type { MetroRefusal } from "../world/metro";
import type { TerritoryId } from "../world/territories";
import type { XpSource } from "../progression/xp-sources";

export interface DomainEvents {
  /** `look`: the weapon's kind, for its sound. */
  ShotFired: { shooterId: EntityId; from: Vec3; to: Vec3; hitEntity: EntityId | null; look: WeaponLook };
  /** Weapon holstered (drawn: false) or being drawn (ready after DRAW_TIME). */
  WeaponToggled: { entityId: EntityId; drawn: boolean };
  /** `zone` is the body part the shot landed on (ADR-0016). */
  /** `dir`: the way the blow pushed the target (unit, ADR-0075 §4, ADR-0118), where the source knows it: a car's. */
  DamageDealt: { sourceId: EntityId; targetId: EntityId; amount: number; critical: boolean; zone: HitZone; at: Vec3; dir?: Vec3 };
  /** `killerId`: whoever dealt the last blow, when known (ADR-0028: kill markers, debrief). */
  EntityKilled: { entityId: EntityId; tag: string | null; killerId?: EntityId };
  /** `cause`: how she died, for the death screen's line; nobody sends it yet (ADR-0136 stage 6). */
  PlayerDied: { entityId: EntityId; cause?: CorpseCause };
  InteractionFocusChanged: { targetId: EntityId | null; prompt: string | null };
  /**
   * kind "shop" opens the shopkeeper's ink conversation (`dialogueId`), whose shop line opens the
   * panel of `shopId` (the clinic when absent; ADR-0101, addendum of 13.12); kind "loot" opens the
   * loot panel, and `dialogueId` is then the container key. Kind "metro"
   * (ADR-0034) is a ticket kiosk: the app opens the line map for `station`, sends
   * `travel-metro` or `end-dialogue`.
   */
  InteractionStarted: { targetId: EntityId; dialogueId: string; kind: "dialogue" | "shop" | "loot" | "metro"; shopId?: ShopId; station?: MetroStationId };
  /** The NPC will not deal with the player because of their faction's standing. */
  /**
   * A conversation or the shop was cut short by violence: the player was hurt, or someone
   * fired close by. The sim has already given the player control back.
   */
  DialogueInterrupted: { reason: DialogueInterruptReason; sourceId: EntityId };
  InteractionRefused: { targetId: EntityId; dialogueId: string; faction: FactionId };
  /** An NPC visibly reacted to the player's reputation (presentation cue only). */
  NpcReacted: { entityId: EntityId; faction: FactionId; reaction: NpcReaction };
  CameraModeChanged: { mode: CameraMode };
  QuestAdvanced: { questId: string; stepId: string; objective: string };
  QuestCompleted: { questId: string; title: string };
  /**
   * The summary card of a quest step's pay (ADR-0108, the first pistol): the rate after the fixers'
   * standing, the lines the giver kept back (catalog keys) and what was paid. Sent before QuestCompleted.
   */
  QuestDebrief: { questId: string; title: string; rate: number; deductions: readonly { label: string; amount: number }[]; paid: number };
  /** `source` "loot": picked up from a bag; "sale": paid by a trader (no payment toast for either). */
  EddiesChanged: { balance: number; delta: number; source?: "loot" | "sale" };
  ReputationChanged: { faction: FactionId; value: number; delta: number };
  MemoryUnlocked: { memoryId: string; title: string; description: string };
  /**
   * `fromBag`: fitted from the inventory for a fee (`price`). `stowed`: the replaced implant went
   * into the bag (false when there was no room and it is gone).
   */
  CyberwareInstalled: { cyberwareId: CyberwareId; replaced: CyberwareId | null; price: number; fromBag?: boolean; stowed?: boolean };
  /** Taken out at the clinic, into the bag. */
  CyberwareRemoved: { cyberwareId: CyberwareId; slot: CyberwareSlot };
  /** `qty` is the number of rounds for a box of ammo, otherwise 1. */
  ItemBought: { itemId: ShopItemId; price: number; shopId?: ShopId; qty?: number };
  PurchaseFailed: { reason: PurchaseFailure; shopId?: ShopId };
  ItemSold: { shopId: ShopId; defId: ItemDefId; qty: number; price: number };
  /** A garment mended to 100; `parts` pieces of "Części broni" went into it. */
  ItemRepaired: { uid: string; defId: ItemDefId; price: number; parts: number };
  /** The backpack grew to `capacity` cells. */
  CapacityUpgraded: { capacity: number; price: number };
  ItemUsed: { itemId: ConsumableId; healed: number };
  AbilityActivated: { abilityId: string; duration: number };
  AbilityEnded: { abilityId: string };
  ContractAccepted: { contract: Contract };
  ContractCleared: { contract: Contract };
  ContractCompleted: { contract: Contract; reward: number };
  /** The job fell through (delivery too late, Oyaji killed). The contract is gone; nothing is paid. */
  ContractFailed: { contract: Contract; reason: ContractFailure };
  /** A docks job's second phase began (ADR-0024): the escort's ambush, the hack's wave. */
  ContractAlarm: { contract: Contract };
  /**
   * W-3's sabotage (ADR-0082 stage 3b): the way is chosen by deeds, "quiet" when the virus upload
   * begins, "loud" when the charges are taken or the alarm cuts the server rooms off before the virus is in.
   */
  SabotageRouteChosen: { contract: Contract; route: "quiet" | "loud" };
  /**
   * The virus upload went on, stopped (`paused`: Seki away from the core, or the lockdown) or went
   * on again; also at every whole second of it. `progress` is the share uploaded, 0..1.
   */
  VirusUploadChanged: { contract: Contract; progress: number; paused: boolean };
  /**
   * A sniper (ADR-0024) started aiming at `targetId`: its laser is on and it fires in `duration`
   * seconds unless the target breaks the line. `duration` 0 turns the laser off (shot, lost sight).
   */
  SniperAimed: { entityId: EntityId; targetId: EntityId; duration: number };
  StoryChoiceMade: { choice: StoryChoiceId; option: StoryOption };
  EndingReached: { act: 1 | 2 | 3; endingId: EndingId | ActTwoEndingId | ActThreeEndingId; title: string };
  /** Game time jumped forward (the `wait` command); `clock` is the new time. */
  TimeSkipped: { minutes: number; clock: GameClock };
  // Inventory, weapons and loot (ADR-0015).
  ItemAdded: { ref: ItemRef; defId: ItemDefId; qty: number; source: ItemSource };
  ItemRemoved: { ref: ItemRef; qty: number; reason: "used" | "dropped" | "sold" | "installed" | "repair" };
  ItemEquipped: { uid: string; slot: EquipSlot; replaced: string | null };
  ItemUnequipped: { uid: string; slot: EquipSlot };
  ModInstalled: { weaponUid: string; modUid: string; slot: ModSlot };
  ModRemoved: { weaponUid: string; modUid: string; slot: ModSlot };
  /** Something did not fit: the item stays where it was (loot bag, weapon). */
  InventoryFull: { defId: ItemDefId };
  WeaponSwitched: { entityId: EntityId; slot: WeaponSlot; weapon: WeaponId };
  /** `perRound`: one round into a tube (shotgun), not a whole magazine. */
  ReloadStarted: { entityId: EntityId; duration: number; perRound: boolean };
  /** `ready`: the reload is over (a magazine in, or the last round of a run); `perRound` for a shotgun's run of rounds. */
  ReloadFinished: { entityId: EntityId; loaded: number; ready: boolean; perRound: boolean };
  // Melee (ADR-0019).
  /** A swing started; it lands after `windup` seconds and is followed by `recovery`. `move`: a blow outside the combo (ADR-0125 4b2a), absent for one of it. */
  MeleeSwing: { entityId: EntityId; strike: number; windup: number; recovery: number; move?: MeleeMove };
  /** A swing landed: `hits` bodies taken (0 for a miss); `look`: of what it struck with, the bare fists too. */
  MeleeStrike: { entityId: EntityId; strike: number; hits: number; look: WeaponLook };
  /** A guard met an attack; a parried melee blow did no damage and stunned the attacker. `bare`: one of the two has bare fists, so nothing rings. */
  AttackBlocked: { attackerId: EntityId; defenderId: EntityId; parried: boolean; kind: "melee" | "projectile"; at: Vec3; bare?: boolean };
  /** Knocked off balance: whatever it was doing (a swing, a guard) is cut short. */
  Staggered: { entityId: EntityId; duration: number; cause: "hit" | "parry" };
  // Jumps, falls and ladders (ADR-0021).
  /** Left the ground on a jump. */
  Jumped: { entityId: EntityId; at: Vec3 };
  /**
   * Back on the ground after a jump or a fall from `drop` metres (from the highest point).
   * `hard` landings slow the character for a moment; `damage` is the fall damage, 0 below the
   * threshold. The damage itself also goes out as `DamageDealt` (zone "leg", source = target).
   */
  Landed: { entityId: EntityId; drop: number; hard: boolean; damage: number; at: Vec3 };
  /** Caught a ledge in the air and pulls up onto it, ending at `at`. */
  Mantled: { entityId: EntityId; at: Vec3 };
  /** Got on (`on`) or off a ladder. */
  LadderClimb: { entityId: EntityId; ladder: string; on: boolean };
  LootDropped: { containerKey: string; at: Vec3; best: Rarity | null };
  /** `lines` were moved to the player; `left` lines stayed in the container. */
  LootTaken: { containerKey: string; lines: readonly LootLine[]; left: number };
  LootExpired: { containerKey: string };
  // Crime, crowds and heat (ADR-0028).
  /** Something the street notices, heard or seen up to `radius` metres from `at`. */
  Disturbance: { kind: DisturbanceKind; at: Vec3; radius: number; sourceId: EntityId };
  /** A bystander's reaction changed (presentation: animation, bark, minimap). */
  CrowdReacted: { entityId: EntityId; state: CrowdState };
  /** A vehicle stopped by the player in its way sounds its horn (ADR-0050). Presentation only. */
  VehicleHorned: { vehicleId: EntityId; at: Vec3 };
  /** A Tessen car on a call sounds its siren within the player's earshot: one wail (ADR-0116 stage 5c). Presentation only. */
  PoliceSiren: { vehicleId: EntityId; at: Vec3 };
  /** A Tessen patrol on its beat saw the player while Tessen hunts her and reported in: it joins the hunt (ADR-0116 stage 8b). Presentation only (the radio). */
  PoliceJoined: { vehicleId: EntityId; at: Vec3 };
  /** A Tessen patrol (a guard, or a patrol car's crew) tells her to put her weapon away or to stop (ADR-0116 stage 8d1). Presentation only. */
  PoliceWarning: { by: EntityId; warning: PoliceWarningKind; at: Vec3 };
  /** A civilian started phoning it in; the call lands after `duration` seconds unless cut off. */
  WitnessCalling: { witnessId: EntityId; crime: CrimeKind; duration: number };
  /** A crime reached the district's security. `witnessId` is the civilian, camera or patrol. */
  CrimeReported: { crime: CrimeKind; channel: WitnessChannel; witnessId: EntityId; offenderId: EntityId; at: Vec3 };
  /**
   * The pursuit changed. `searching`: the security lost sight and looks around `lastKnown`;
   * the heat drops one level when `searchLeft` seconds run out with the player unseen.
   * `faction` (ADR-0029): whose security hunts the player; absent at heat 0.
   */
  HeatChanged: { level: HeatLevel; previous: HeatLevel; searching: boolean; lastKnown: Vec3 | null; searchLeft: number; faction?: FactionId };
  /**
   * An enemy's awareness of the player (stealth feedback for the HUD). `level` 0..1 fills the
   * suspicion; `lastKnown` is where it last saw the player (Deus Ex style silhouette).
   */
  AwarenessChanged: { observerId: EntityId; state: AwarenessState; level: number; lastKnown: Vec3 | null };
  // Scanner and quickhacks (ADR-0028).
  /** The scanner focused something that can be scanned (null: nothing). */
  ScanFocusChanged: { targetId: EntityId | null; kind?: HackTargetKind; name?: string; faction?: FactionId | null };
  /** A terminal opened its network: the UI starts the minigame for these daemons. */
  BreachStarted: { terminalKey: string; daemons: readonly BreachDaemonId[] };
  QuickhackStarted: { hackId: QuickhackId; targetId: EntityId; upload: number; ram: number };
  QuickhackApplied: { hackId: QuickhackId; targetId: EntityId; duration: number };
  QuickhackFailed: { hackId: QuickhackId; targetId: EntityId; reason: QuickhackFailure };
  /** The upload was noticed: the target's network knows where the player is. */
  QuickhackTraced: { hackId: QuickhackId; targetId: EntityId };
  /** Chain (ADR-0059): the hack applied on `fromId` also landed on `targetId`, after that one's QuickhackApplied. */
  QuickhackChained: { hackId: QuickhackId; fromId: EntityId; targetId: EntityId };
  RamChanged: { current: number; max: number };
  /** A terminal breach ended (the UI minigame sends the result as a command). */
  BreachCompleted: { terminalKey: string; daemons: readonly BreachDaemonId[] };
  // Contract layer (ADR-0028).
  /** The optional condition of the running contract is still on (`kept`) or lost for good. */
  ContractBonusChanged: { contractId: string; condition: BonusCondition; kept: boolean };
  /** End-of-contract card: what was earned and how it was paid. Sent after ContractCompleted. */
  ContractDebrief: {
    contractId: string;
    badges: readonly ContractBadge[];
    rank: ContractRank;
    reward: number;
    bonus: number;
    styleBonus: number;
    seconds: number;
    /** The plan the job was done under (ADR-0034); absent for a plain job. */
    variation?: ContractVariation;
  };
  /** A text or a call on the phone (ADR-0028); the app renders `knot` from ink. */
  PhoneMessage: { from: string; kind: "text" | "call"; knot: string; priority: PhonePriority };
  // Wave 2 (ADR-0032).
  /** A burst of speed on the ground or in the air (legs cyberware). */
  Dashed: { entityId: EntityId; air: boolean; at: Vec3 };
  /**
   * A guarding blade sent a bullet back towards where the defender looks. `at`: where the guard
   * caught it; `to`: where the bullet went (ADR-0033), `hitEntity` who it hit.
   */
  ProjectileReflected: { defenderId: EntityId; attackerId: EntityId; at: Vec3; to: Vec3; hitEntity: EntityId | null };
  /** Cyberware capacity in use and the limit (installing above the limit is refused). */
  CyberwareCapacityChanged: { used: number; max: number };
  BuffApplied: { buffId: BuffId; duration: number };
  BuffEnded: { buffId: BuffId };
  /** The player now passes for `role`, or for nobody (null). */
  DisguiseChanged: { role: DisguiseRole | null };
  /** An enforcer saw through the disguise, or a forbidden act gave it away. */
  DisguiseBlown: { observerId: EntityId; role: DisguiseRole };
  /** The train left: the destination streams in during `seconds` of ride. */
  MetroDeparted: { from: MetroStationId; to: MetroStationId; seconds: number };
  MetroArrived: { station: MetroStationId };
  /** A street encounter (a short ink scene) began with `npcId`. */
  EncounterStarted: { encounterId: string; knot: string; npcId: EntityId | null };
  EncounterEnded: { encounterId: string; outcome: string };
  /** The player learned something that opens another way through the running contract. */
  ContractHookFound: { contractId: string; hookId: string; text: string };
  // Wave 2, sim B (ADR-0034).
  /** The kiosk did not sell the ticket; nothing was paid. */
  MetroRefused: { reason: MetroRefusal; to: MetroStationId };
  /** A guard said something the player overheard (an observation hook); the app renders `knot`. */
  GuardBark: { entityId: EntityId; knot: string };
  // Character progression (ADR-0059).
  /** Experience earned, already added to the domain's progression. */
  ExperienceGained: { amount: number; source: XpSource };
  /** The character reached `level`; one per level gained, after its ExperienceGained. */
  LevelUp: { level: number };
  /**
   * Mori's respec went through for `price` (ADR-0059, stage 3b): every attribute and perk back
   * at the start, `attribute` and `perk` points now to spend.
   */
  ProgressionReset: { price: number; attribute: number; perk: number };
  // Interiors (ADR-0061).
  /**
   * The player stepped into an interior (`interiorId` of the sim's `INTERIORS`). Not sent when a
   * new game or a load starts inside one: the state is read from the position then.
   */
  InteriorEntered: { interiorId: string };
  /** The player stepped out of the interior `interiorId`. */
  InteriorLeft: { interiorId: string };
  // Takedowns (ADR-0065).
  /**
   * The player got hold of `target` (ADR-0075): both stand still while she chooses, for up to
   * `window` seconds (0: the command chose already), then for the `duration` of the end chosen.
   */
  TakedownStarted: { target: EntityId; duration: number; window: number };
  /**
   * The grab's choice (ADR-0075): `lethal` kills, else a knock-out; `timedOut` when the window
   * ran out without one. The end chosen takes the `duration` of `TakedownStarted`.
   */
  TakedownChosen: { target: EntityId; lethal: boolean; timedOut: boolean };
  /**
   * The takedown ended: `target` is unconscious, or dead with `lethal` (its EntityKilled follows).
   * `witnessed`: a camera, a patrol of the district's security or a civilian saw it, by the rules
   * of witnesses of ADR-0029; on someone not fighting the player it is then an assault.
   */
  TakedownDone: { target: EntityId; lethal: boolean; witnessed: boolean };
  /**
   * The takedown was cut short: the player was hurt (the target broke free and is alerted), or
   * the target is gone (killed by someone else, streamed out).
   */
  TakedownBroken: { target: EntityId; reason: TakedownBreak };
  // Driving (ADR-0097).
  /** The player sat in a car: `from` the street's traffic (a carjacking, its driver thrown out) or a car standing. */
  VehicleEntered: { vehicleId: EntityId; from: "traffic" | "parked" | "own" };
  VehicleExited: { vehicleId: EntityId };
  /** The player pressed the horn of the car she drives (ADR-0097): the sound, the street's notice. */
  VehicleHorn: { vehicleId: EntityId; at: Vec3 };
  /**
   * A vehicle hit something (ADR-0097 §3, ADR-0130 §5): `energy` its own share of the crash's energy (J), `other` what
   * it hit (a vehicle's id, null for a wall), at a world point. Both vehicles of a crash have one: the one struck
   * (`struck`, a vehicle of the traffic hit by a car) first, in the same step, so one sound plays for the two shares.
   */
  VehicleHit: { vehicleId: EntityId; other: EntityId | null; energy: number; at: Vec3; struck?: true };
  /** A vehicle taken past a wreck's worth of hits (ADR-0097 §5, ADR-0130 §3): a car's engine dies, the traffic's stands. */
  VehicleWrecked: { vehicleId: EntityId; at: Vec3 };
  /** A car with physics ran into someone on foot (ADR-0118): the throw's kind, the speed of the contact (m/s) and where. */
  VehicleRanOver: { vehicleId: EntityId; victim: EntityId; speed: number; kind: StrikeKind; at: Vec3 };
  /**
   * A car ran into the player too slowly to throw her: she stumbles (ADR-0136 §1). `speed` of the contact in m/s; a throw
   * is `VehicleRanOver`. Nobody sends it yet (ADR-0136 stage 6).
   */
  VehicleBumped: { vehicleId: EntityId; victim: EntityId; speed: number; at: Vec3 };
  /** A car's wheel went over someone lying on the road (ADR-0118): struck, knocked out or dead; once a wheel and a pass. */
  VehicleRanOverBody: { vehicleId: EntityId; body: EntityId; wheel: number; speed: number; at: Vec3 };
  GearChanged: { vehicleId: EntityId; gear: number };
  /**
   * `finder` (an NPC or a camera) noticed `body`, someone knocked out (ADR-0065): an NPC walks
   * over to wake it, the security or a camera reports it, the street around it takes fright.
   */
  BodyFound: { body: EntityId; finder: EntityId };
  /** The player put `body` into the hiding place `spot` (a container, a dumpster, a locker): nobody finds it there. */
  BodyHidden: { body: EntityId; spot: EntityId };
  /** A member of a tolerating group warns the player (ADR-0091): put the gun away or leave within the warning's seconds. */
  TerritoryWarned: { territory: TerritoryId; entityId: EntityId };
  /** The gang of `territory` is provoked in its district (ADR-0091): its groups stop tolerating the player. */
  TerritoryProvoked: { territory: TerritoryId; cause: TerritoryProvocation };
  /** The provocation ran out and the grudge is below the threshold: the gang's groups in the district tolerate the player again. */
  TerritoryCalmed: { territory: TerritoryId };
}

/** What provoked a gang in its district (ADR-0091 §2). */
export type TerritoryProvocation = "warning" | "alarm" | "kill" | "takedown";

/** Why a takedown did not finish (ADR-0065). */
export type TakedownBreak = "damage" | "gone";

/** Awareness of the player, from not noticing to fighting. */
export type AwarenessState = "unaware" | "suspicious" | "searching" | "alerted";

/** "story" interrupts (a holocall), "contract" queues, "info" waits for a quiet moment. */
export type PhonePriority = "story" | "contract" | "info";

export type ItemSource = "loot" | "shop" | "quest" | "clinic";

/** "damage": the player was hit. "gunfire": a shot was fired close to the player. "struck": a car ran into her; nobody sends it yet (ADR-0136 stage 6). */
export type DialogueInterruptReason = "damage" | "gunfire" | "struck";

/** "warn": a friendly ganger sizes the player up instead of shooting. "flee": a civilian runs away. */
/**
 * A neutral ganger's warning, a bystander's flight, a gunner's call in a fight (reloading, moving round her; ADR-0089
 * stage 6), a thug's challenge to a fist fight (he stands for `TAUNT_TIME`; ADR-0125 4b2b2).
 */
export type NpcReaction = "warn" | "flee" | "reload" | "flank" | "taunt";

export type DomainEventType = keyof DomainEvents;
