import type { TrafficDensity } from "../content/traffic";
import { type PoliceDispatch, type PoliceUnit, freshDispatch } from "./police-unit";
import type { BoardCrime } from "./street-crime-types";
import type { CameraMode, CrimeKind, DifficultyProfile, DisturbanceKind, DrivingAssist, DomainEvents, DomainState, EntityId, EventBus, HeatLevel, InputFrame, MicroEventKind, Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { CarActState } from "./vehicle/car-act";
import type { SeededRandom } from "../rng/seeded-random";
import type { Entity, HideKind, VehicleState } from "./components";
import type { WorldStreamer } from "./streaming";

/** Transient per-session flags that are not part of the domain model. */
export interface SessionState {
  dialogueActive: boolean;
  gameOver: boolean;
  /**
   * The game has a panel up that takes the controls (the phone, a breach): the world goes on, but no street scene
   * starts over it (G-2018). The game says so before each step. Transient, not saved.
   */
  panelUp?: boolean;
  focusId: EntityId | null;
  /** Prompt shown for the focused entity; it can change while focus stays (a stall closing). */
  focusPrompt: string | null;
  /**
   * Whom the open conversation is with (the focus is cleared when it opens): the partner turns to talk (ADR-0040), Ren
   * gets up from his box under the tarp. Read only while `dialogueActive`. Transient, not saved.
   */
  talkingTo?: EntityId | null;
  /** The last shot that hurt or nearly hit the player, or was fired close by; null if none. */
  lastThreat: { readonly tick: number; readonly sourceId: EntityId } | null;
  /** Noise and crimes of the current step, for the crime system at its end (ADR-0029). */
  street: StreetLog;
  /** Transient memory of the contract layer and the phone (ADR-0029). */
  watch: SessionWatch;
  /** The player while riding the metro, out of the world (ADR-0034); null on foot. */
  passenger: Entity | null;
  /** Street encounters and micro-events of this session (ADR-0034). */
  street2: StreetScenes;
  /**
   * The interior the player is in (ADR-0061): its id, null outside, undefined until the first
   * step of a new game has read it from the position; a load reads it from the saved one (G-174).
   * Not saved.
   */
  interior: string | null | undefined;
  /** The takedown under way (ADR-0065), null when none. Transient, not saved. */
  takedown: TakedownRun | null;
  /**
   * Whom the interact key would take down now, null when nobody. The takedown system names the
   * candidate; the interaction system keeps it only when the takedown holds the prompt (nothing
   * nearer to talk to, open or climb), so the HUD and the key agree.
   */
  takedownTarget: { readonly id: EntityId; readonly distance: number } | null;
  /**
   * The attack button held through the end of a takedown (ADR-0065): it fires nothing until it is
   * let go. Transient, not saved.
   */
  attackLock: boolean;
  /** The body on the player's shoulder (ADR-0065), null when none. Saved on the body (`downed.carried`). */
  carrying: EntityId | null;
  /**
   * The body the interact key would pick up now, null when none: named by the carry system, kept
   * by the interaction system only when it holds the prompt, like `takedownTarget`.
   */
  bodyTarget: { readonly id: EntityId; readonly distance: number } | null;
  /**
   * The interact key held down on a body with loot in it (ADR-0119 E3): its id and the seconds held.
   * Let go before `CARRY_HOLD_SECONDS` it searches the body, held that long it picks it up. Transient, not saved.
   */
  bodyHold: { readonly id: EntityId; readonly held: number } | null;
  /** The free hiding place (or trunk) in reach of the carried body, null when none: the key stows it there. */
  hideSpot: EntityId | null;
  /** What `hideSpot` is (ADR-0119 E4: its prompt names it), null with none. Transient, not saved. */
  hideKind: HideKind | null;
  /** Room beside the player to put the carried body down (G-479); recomputed every step, not saved. */
  dropRoom: boolean;
  /**
   * A difficulty asked for during a fight (ADR-0066): it takes effect when the fight is over.
   * Transient, not saved.
   */
  pendingDifficulty: DifficultyProfile | null;
  /**
   * The car the player drives (ADR-0097), null on foot. Transient, not saved: a game saved at the
   * wheel loads with her on foot beside it (the car's save comes with ADR-0097 stage 6).
   */
  driving: EntityId | null;
  /** Getting into or out of the car (ADR-0097, clips of 21.11), null otherwise. Transient, not saved. */
  carAct: CarActState | null;
  /** The player's driving assists (ADR-0097 §4), from her settings through `set-driving-assist`. Not saved. */
  drivingAssist: DrivingAssist;
  /**
   * Her camera on foot when she got into the car (its mode and her look up or down), given back when she gets out
   * (user's notes of 21.11 and 22.11: out of the car the camera is the one she had). Null on foot. Transient, not saved.
   */
  onFoot: { readonly mode: CameraMode; readonly pitch: number } | null;
  /**
   * Background figures (passers-by, the crowd) a car hit (ADR-0118): full characters since, their
   * systems never make them again this session. Not saved: the background is not, a load brings them back.
   */
  runDown: Set<EntityId>;
  /** Calls to Tessen and its patrol cars on them (ADR-0116 stage 5a). Transient, not saved: a load puts every patrol back on its beat. */
  police: PoliceDispatch;
}

/**
 * A takedown in progress (ADR-0065, ADR-0075): the player holds `target` in a grab until she
 * chooses (or `left` runs out: a knock-out), then both stand still for the end chosen.
 */
export interface TakedownRun {
  readonly target: EntityId;
  /** `grab`: waiting for the choice; `finish`: the knock-out or the kill under way. */
  phase: "grab" | "finish";
  /** Seconds left of the phase. */
  left: number;
  /** The choice: a kill, a knock-out (false), or null while the grab waits for it. */
  lethal: boolean | null;
  /** How long the end lasts once chosen, seconds (Quick Takedown shortens it). */
  readonly finish: number;
  /** The player's health when it began: any damage below it breaks the hold. */
  readonly health: number;
}

/** A street encounter whose dialogue is open, and the micro-event under way (ADR-0034). */
export interface StreetScenes {
  encounter: string | null;
  /** Passers-by put at an encounter's point, by encounter id. */
  npcs: Readonly<Record<string, EntityId>>;
  micro: MicroEventRun | null;
  /** District at the end of the last step, for entries. */
  district: string | null;
  /** The stage's acts the player has tipped an artist of (ADR-0111, `stageTipKey`): once an act. Not saved. */
  tipped?: Set<string>;
  /** The cinema's show the player has a ticket for (ADR-0111, `cinemaShowKey`): a seat again in it is free. Not saved. */
  ticket?: string;
  /** She sits in a lounger of the cinema (ADR-0111): its show and the lounger's spot. Not saved: a loaded game stands her by it. */
  seated?: { readonly show: string; readonly seat: string };
}

/** A micro-event in progress: who is in it, where, and what ends it. Transient, not saved. */
export interface MicroEventRun {
  readonly id: string;
  readonly kind: MicroEventKind;
  /** The board's crime it is (ADR-0091 stage 5). */
  readonly crime: BoardCrime;
  readonly at: Vec3;
  /** The passer-by (the one robbed, squeezed, kidnapped or to help); none at a deal or a drone. */
  readonly victim: EntityId | null;
  /** The gang of it (muggers, dealers, thieves, kidnappers); empty for an aid. */
  readonly attackers: readonly EntityId[];
  /** Its thing of the street (ADR-0091 stage 5b: the crate, the drone, the van), gone with it. */
  readonly props?: readonly EntityId[];
  /** The tick it started: the drone's and the van's clock. */
  readonly since?: number;
  /** One of its gang was alerted: a deal no longer pays its quiet bonus. */
  readonly alarmed?: boolean;
  /** The player took the gang's side (ADR-0091 stage 5c): she keeps watch, the gang pays. */
  readonly side?: "assist";
  /** Steps of her watch within reach so far (the extortion's, the deal's). */
  readonly watched?: number;
}

/** Something the street noticed this step (the payload of `Disturbance`). */
export interface StreetDisturbance {
  readonly kind: DisturbanceKind;
  readonly at: Vec3;
  readonly radius: number;
  readonly sourceId: EntityId;
}

/** Something the player did this step that is a crime if someone sees it (ADR-0029). */
export interface Offence {
  readonly crime: CrimeKind;
  readonly at: Vec3;
  readonly incident: number;
  /**
   * Someone knocked out by it (ADR-0065): once reported, its unconscious body brings no second call;
   * its corpse is its murder's (G-447).
   */
  readonly body?: EntityId;
  /** Whom it was done to (an assault, a murder): one deed costs the street once (ADR-0070). */
  readonly victim?: EntityId;
  /** The heat a patrol of Tessen seeing it brings at once: its patrol car taken before its crew's eyes (ADR-0116 §6). */
  readonly seenBySecurity?: HeatLevel;
  /** A car taken (ADR-0116 stage 8a): the crew of a patrol car of Tessen seeing it reports it too. */
  readonly carTheft?: true;
  /** The theft of a car whose break-in was reported (ADR-0116 stage 8d2): the same deed carried on, it raises the heat no higher than a theft alone. */
  readonly followsBreakIn?: true;
  /** The car broken into (ADR-0116 stage 8d2, `carBreakIn`): its report marks its break-in seen. */
  readonly brokenCar?: EntityId;
  /** Done by her at the wheel (ADR-0116 stage 8c): a drive-by, a pedestrian struck; the crew of a patrol car of Tessen seeing it reports it too. */
  readonly atWheel?: true;
  /** The patrol car of Tessen whose crew took it (ADR-0116 stage 8c2): rammed, or shot through from her car. Its crew reports it, seeing her or not. */
  readonly crew?: EntityId;
}

export interface StreetLog {
  disturbances: StreetDisturbance[];
  offences: Offence[];
  /** Incidents so far (ids of offences); transient, a loaded game counts from 0 again. */
  incidents: number;
  /**
   * What the reported assaults on each victim have cost the street so far (ADR-0070), until
   * its murder is reported. Not saved, like `wronged`: after a load the bodies get new ids, so
   * a reported murder costs a whole −2 without the assaults reported before the save, up to −2
   * more (two camera knockouts, it wakes, killed unseen and found: −2 in a run, −4 after a
   * load; knocked out in sight of a patrol, saved, finished in sight of one: −2 in a run, −3
   * after a load, heat 1→2 in both, G-334). Accepted (ADR-0070, „Zapis”).
   */
  charged: Map<EntityId, number>;
  /**
   * Tessen's patrol cars she shot with their crew in them (ADR-0116 stage 6): the assault costs once a
   * car. Not saved, as `charged`: after a load another hit on the same car is a fresh assault. By id, each as it
   * is on the street now (G-1809): a patrol's state on its beat, a unit's on a call; one off the street and back
   * with the same id is another car (`keepShotCars`).
   */
  shotCars: Map<EntityId, VehicleState | PoliceUnit>;
  /**
   * Tessen's patrol cars she rammed (ADR-0116 stage 8c2): one report a car, not one a step while she pushes it, each
   * as it drives now (its state, G-1809, as `smashedOnRoad`). Not saved, as `shotCars`.
   */
  rammedCars: WeakSet<VehicleState>;
  /** Parked cars and cameras she smashed (ADR-0116 stage 8d2): one report each, not one a blow or a shot. Not saved, as `shotCars`. */
  smashed: Set<EntityId>;
  /**
   * The street's vehicles she smashed at the wheel (ADR-0130 stage 6), each as it drives now (its state, G-1788): one
   * gone out of sight comes back whole with the same id from its timetable, another car, and smashed again is a deed
   * again. Not saved, as `smashed`.
   */
  smashedOnRoad: WeakSet<VehicleState>;
  /**
   * The damage of the parked cars she crashed into (ADR-0130 §4, 0..1), by their place on the map (`parkedPlace`): a
   * chunk streamed out and back keeps it. Not saved (the user's decision 4 of 18.12): a load forgets it.
   */
  parkedDamage: Map<string, number>;
}

export interface SessionWatch {
  /** District the player was in at the end of the last step (offers on entering). */
  district: string | null;
  /** The player's health at the end of the last step (the `untouched` badge). */
  playerHp: number | null;
  /** Scanner focus at the end of the last step. */
  focus: EntityId | null;
  /** Whole RAM last reported. */
  ram: number | null;
  /** Seconds until the next reinforcement may come in. */
  reinforce: number;
  /** Reinforcements sent in since the heat came up (G-179): the last one's `n`; 0 once all have gone. */
  sent: number;
  /**
   * The entity the upload in progress went into in this session (G-194). Not saved: a loaded game
   * gives other ids, so an upload saved by `#<id>` is cut off instead of going into another one.
   */
  uploadId: EntityId | null;
}

export const freshSession = (): SessionState => ({
  dialogueActive: false,
  gameOver: false,
  focusId: null,
  focusPrompt: null,
  lastThreat: null,
  street: { disturbances: [], offences: [], incidents: 0, charged: new Map(), shotCars: new Map(), rammedCars: new WeakSet(), smashed: new Set(), smashedOnRoad: new WeakSet(), parkedDamage: new Map() },
  watch: { district: null, playerHp: null, focus: null, ram: null, reinforce: 0, sent: 0, uploadId: null },
  passenger: null,
  street2: { encounter: null, npcs: {}, micro: null, district: null },
  interior: undefined,
  takedown: null,
  takedownTarget: null,
  attackLock: false,
  carrying: null,
  bodyTarget: null,
  bodyHold: null,
  hideSpot: null,
  hideKind: null,
  dropRoom: true,
  pendingDifficulty: null,
  driving: null,
  carAct: null,
  drivingAssist: "full",
  onFoot: null,
  runDown: new Set(),
  police: freshDispatch(),
});

/** Mutable holder for the immutable domain state, plus a dirty marker for quest evaluation. */
export interface DomainHolder {
  domain: DomainState;
  flagsDirty: boolean;
}

export interface SimContext {
  readonly world: World<Entity>;
  readonly state: DomainHolder;
  readonly session: SessionState;
  readonly rng: SeededRandom;
  /** Game seed, for streams derived from it (loot). */
  readonly seed: number;
  readonly streamer: WorldStreamer;
  readonly bus: EventBus<DomainEvents>;
  /** Most residents of the crowd per chunk (ADR-0041): follows the graphics quality, 0 for none. */
  readonly crowdCap: number;
  /** Most corpses in the world (ADR-0119 §3, E2): `CORPSE_POOL`, `CORPSE_POOL_LOW` on the "low" setting. Never saved. */
  readonly corpsePool?: number;
  /** How much traffic drives round the player (ADR-0050): follows the crowd's density unless set. */
  readonly traffic: TrafficDensity;
  /**
   * Passers-by choose the way of an escape down the safety map (ADR-0113, `flee-descent.ts`) instead
   * of `fleeTurn`'s probes, which stay the way off the map. On by default since the switch of 2.12
   * (`FLEE_DESCENT`); off is the emergency switch back to the probes everywhere. Never saved.
   */
  readonly fleeDescent?: boolean;
  readonly dt: number;
  readonly tick: number;
  input: InputFrame;
}

export interface System {
  readonly name: string;
  run(ctx: SimContext): void;
}
