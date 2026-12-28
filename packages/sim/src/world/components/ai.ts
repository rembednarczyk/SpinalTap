import type { CityDistrictId, CorpseDeath, CrimeKind, CrowdState, EntityId, TerritoryId, Vec3 } from "@seki/core";
import type { CharacterBody } from "./body";

/**
 * What the street knows about a body (ADR-0065), next to its `unconscious`: someone knocked out,
 * or killed in a takedown and left lying. Saved with the entity (`BodySnapshot`) but for the
 * finder and the waking, which start again after a load.
 */
export interface DownedBody {
  /** Where the player stood when she took it down: what it knows once woken. */
  readonly playerAt: Vec3;
  /** It was fighting her (ADR-0029: no crime): its body sends the security looking, with no report and no heat. */
  readonly fought: boolean;
  /** Somebody (an NPC, a camera) has noticed it: the street around it took fright once. */
  found: boolean;
  /** The district's security has been told (a guard of its or a camera saw it). */
  reported: boolean;
  /** The NPC walking over to wake it, null when nobody is. */
  finder: EntityId | null;
  /** Seconds the finder has spent at its side; at `WAKE_TIME` it wakes. */
  wake: number;
  /** Killed, not knocked out: nobody wakes it, the finder only looks and starts the search. */
  dead: boolean;
  /** How, when and by whom it was killed (ADR-0119 §1), only on the dead. Saved. */
  readonly death?: CorpseDeath;
  /**
   * Who has looked at it dead already, or found no way to it (an NPC walks over only once): the
   * others still may, so a passer-by does not keep the security from finding it. Not saved.
   */
  lookedBy: readonly EntityId[];
  /** On the player's shoulder (stage 3): it follows her and nobody sees it lie. */
  carried: boolean;
  /** In a hiding place: out of everybody's sight for good. */
  hidden: boolean;
  /** Its own body while carried or hidden (it pushes nobody then), put back when it is dropped. */
  frame: CharacterBody | null;
}

/**
 * What a hiding place for bodies is (ADR-0065); one body fits in each, for good (ADR-0119 E4). A
 * freezer of a venue's kitchen and a car's trunk since E4; `trunk` is a car's, never content's.
 */
export type HideKind = "container" | "dumpster" | "locker" | "freezer" | "trunk";

export interface GangerAi {
  readonly home: Vec3;
  readonly aggroRange: number;
  readonly attackRange: number;
  /** Nearer than this to the player it steps back while it fires (ADR-0089 stage 2, its weapon's band); none for melee. */
  readonly keepOff?: number;
  /** Shots of its weapon's burst before it pauses (ADR-0089 stage 3); none for melee and the sniper's. */
  readonly burst?: number;
  /** Its burst and sidestep under way (ADR-0089 stage 3), made when it first fires. Saved (`EntitySnapshot.tactic`). */
  tactic?: GunTactic;
  /**
   * Set once the ganger has decided to fight the player; never resets. Gangers friendly to
   * the player only set it when provoked (gunfire nearby or a hit).
   */
  alerted: boolean;
  /**
   * Key of the NPC this ganger was sent to kill (a protection job's wave, an escort's ambush).
   * It goes for the victim, and turns on the player only once alerted and with the player in
   * sight and range. Gone once that NPC is dead (`forgetDeadVictims`, G-1889).
   */
  readonly victim?: string;
  /**
   * How sure it is that it saw someone, 0..1; at 1 it is alerted (ADR-0069: every type, by its
   * sight profile). Saved while above 0 (G-174).
   */
  suspicion?: number;
  /** A guard on a post looks around: its facing sweeps around `yaw` (ADR-0024). */
  readonly watch?: { readonly yaw: number; readonly phase: number; readonly period?: number };
  /**
   * A guard on a patrol route (ADR-0082 §3): it walks the loop by the clock in place of holding
   * its post. Fixed by content at spawn, so it needs no saving.
   */
  readonly route?: { readonly points: readonly [Vec3, ...Vec3[]]; readonly phase: number };
  /**
   * Where it last saw the player, or a lead it was given (a noise, a camera, a trace) (ADR-0029).
   * An alerted AI chases it once the player is out of sight; an unalerted one walks there to
   * look. Saved with the entity.
   */
  lastKnown?: Vec3 | null;
  /**
   * Seconds it still looks around `lastKnown` before going back to its post. Below zero, before
   * that: the seconds it has got nowhere on its way there (G-1890), dropped by a new lead or an
   * alarm as the rest of a search is. Saved.
   */
  search?: number;
  /**
   * Seconds the player has been out of its sight while alerted. Below zero, unalerted: the way it
   * faced before it looked around, to turn back to (`keepFacing`, G-2079). Saved (`EntitySnapshot.lost`, since v11).
   */
  lost?: number;
  /**
   * Pinned in the world while its chunk sleeps (G-188): seconds it has spent outside every loaded
   * chunk, 0 in a loaded one. Absent while its chunk is loaded. Saved (`EntitySnapshot.away`).
   */
  away?: number;
  /**
   * It saw the player this step (read by the heat after the AI ran). Transient: perception sets it
   * every step before it is read, so it is not saved.
   */
  sees?: boolean;
  /**
   * Sees through disguises (ADR-0033): a Tessen shift boss, every third Hebi. Fixed at spawn
   * from the key, so it needs no saving.
   */
  readonly enforcer?: true;
  /**
   * A Tessen shift boss's post whose guard does not see through disguises (W-3's hall patrol P1,
   * G-907): still a boss in rank (ADR-0059). Fixed at spawn, so it needs no saving.
   */
  readonly boss?: true;
  /**
   * Keeps to its floor (W-3's shift manager on the mezzanine, G-929): a lead off it (a trace, a
   * call of the security, a noise in the hall below) does not take it down or up; it looks that
   * way from where it stands and goes on with its round. Fighting, it goes anywhere as any guard.
   * Fixed at spawn, so it needs no saving.
   */
  readonly keepsFloor?: true;
  /**
   * A member of a gang's territory (ADR-0091; the street patrols of ADR-0048 hold the Rynek's):
   * while its gang tolerates the player in the district (no heat, no provocation, the grudge below
   * the threshold, no disguise of its seen through) it keeps an eye on her instead of attacking.
   * Fixed by content, so it needs no saving.
   */
  readonly territory?: TerritoryId;
  /**
   * One of a gang's crime in progress in this district (ADR-0091 stage 5c): it tolerates the player
   * as a member of the district's territory does, so she may walk up and talk to it (the gang's
   * side), until she goes for it or one of its own (`alerted`). Transient, as the crime's people.
   */
  readonly crime?: CityDistrictId;
  /**
   * The district of the gang's crime it was in, once that is over and its people stay (G-1891): it tolerates the player
   * there as its territory's members do, and is one of the gang like any other in all else. Not saved: nor is he.
   */
  readonly turf?: CityDistrictId;
}

/** A gunner's fight between two steps (ADR-0089 stage 3), as `TacticSnapshot`. */
export interface GunTactic {
  /** Shots left of the burst; after the last it pauses and starts the next one whole. */
  shots: number;
  /** The side of the player it goes round: 1 one way, -1 the other. */
  side: 1 | -1;
  /** Metres left of the sidestep under way, 0 standing. */
  stride: number;
  /** Seconds it still stands before the next sidestep. */
  rest: number;
  /**
   * Its attack token (ADR-0089 stage 4): the tick it took it and the last tick it fired on it.
   * Without one it holds its fire and spreads out round the player. Absent when it has none.
   */
  token?: { since: number; last: number };
  /** Its fight from a cover point (ADR-0089 stage 7a); absent out of cover and not waiting to look for one. */
  cover?: CoverTactic;
}

/**
 * A gunner's fight from cover (ADR-0089 stage 7a), as `CoverTacticSnapshot`: `go` walks to the
 * point, `hide` crouches behind it, `peek` stands and fires a burst with an attack token, `wait`
 * holds no point and counts down to looking for one again.
 */
export interface CoverTactic {
  /** The cover point it holds (`CoverPoint.id`); none while it waits. */
  point?: string;
  phase: CoverPhase;
  /** Seconds: walked to the point (`go`), left to hide (`hide`), without a line (`peek`), left to wait (`wait`). */
  timer: number;
  /** Its crouch, 0 standing .. 1 crouched, eased over `CROUCH_TIME`; its `posture` mirrors it. */
  crouch: number;
}
export type CoverPhase = "go" | "hide" | "peek" | "wait";

/**
 * The stuck check of a walking ganger (ADR-0025): where it stood when the current stretch began,
 * and until when it is getting unstuck. Saved (`EntitySnapshot.walk`, G-208); asleep with its
 * chunk it wakes without, as a new stretch.
 */
export interface WalkProgress {
  x: number;
  z: number;
  since: number;
  unstickUntil: number;
  /** Side of the sidestep, flipped every time it gets stuck again. */
  side: 1 | -1;
  /**
   * The repath made when it got stuck, round the static obstacles and the other characters: what
   * it is made of (the way itself is made again from that), null without one.
   */
  plan: WalkPlan | null;
  /**
   * The goal of a chase's wide way (G-625), kept until the target moves away from it: the way
   * itself is made again from that. Null without one.
   */
  chase?: Vec3 | null;
  /**
   * The next wide way of the chase while it is made, a slice a step (G-643): its goal and the tick
   * it is ready at, when it takes the place of `chase`. Null without one.
   */
  chaseNext?: ChaseNext | null;
}

export interface ChaseNext {
  readonly goal: Vec3;
  readonly ready: number;
}

/** What a repath is made of: from where, to where, round which characters. */
export interface WalkPlan {
  readonly from: Vec3;
  readonly goal: Vec3;
  readonly avoid: readonly Vec3[];
}

/**
 * A sniper (ADR-0024): no behaviour tree, a small state machine. It keeps to a perch high up,
 * aims for `AIM_TIME` with the laser on (the telegraph), fires, waits, and walks to the perch
 * farthest from the player once the player gets close. Saved (`EntitySnapshot.sniper`, G-185):
 * a game loaded mid-aim fires when the saved one would; asleep with its chunk it wakes idle.
 */
export interface SniperState {
  readonly perches: readonly Vec3[];
  phase: "idle" | "aim" | "rest" | "move";
  /** Seconds left of the aim or the rest. */
  timer: number;
  /** Perch it holds or walks to (index into `perches`). */
  perch: number;
  /**
   * Loaded mid-aim (G-185): the laser, drawn from `SniperAimed` only, is turned on again in its
   * first step. Transient, never saved.
   */
  relight?: true;
}

/** A defector walked to the boat (ADR-0024): follows `route` while the player is close. */
export interface EscortAi {
  readonly route: readonly [Vec3, ...Vec3[]];
}

/**
 * A bystander that keeps to its spot (or its daily plan), runs from a player the street fears
 * and reacts to disturbances (ADR-0029). `crowd` is transient: a loaded game starts calm.
 */
export interface CivilianAi {
  readonly home: Vec3;
  crowd?: CrowdMind;
}

/** A bystander's reaction to the street (ADR-0029). Transient, not saved. */
export interface CrowdMind {
  state: CrowdState;
  /** Seconds left of the state; at 0 it calms down one step (cowering, then fleeing, then calm). */
  timer: number;
  /** What it reacts to (runs away from it, looks at it). */
  from: Vec3;
  /** A call to the security in progress. */
  call: WitnessCall | null;
  /** Seconds left of being too scared to phone (the player aimed at it). */
  scared: number;
}

export interface WitnessCall {
  readonly crime: CrimeKind;
  readonly at: Vec3;
  /** The incident it saw; several witnesses of one incident make one report. */
  readonly incident: number;
  /**
   * Someone knocked out in it (ADR-0065): still unconscious, it is marked reported when the call goes
   * through; a corpse only by its murder's report (G-447).
   */
  readonly body?: EntityId;
  /** Whom it was done to (ADR-0070, `Offence.victim`). */
  readonly victim?: EntityId;
  /** The theft of a car she broke into (`Offence.followsBreakIn`). */
  readonly followsBreakIn?: true;
  /** The car broken into (`Offence.brokenCar`). */
  readonly brokenCar?: EntityId;
  left: number;
}
