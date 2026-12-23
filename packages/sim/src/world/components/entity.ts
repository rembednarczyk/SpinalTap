import type { ActivityId, CarPose, CorpseCause, EnemyTypeId, EntityId, FactionId, Health, LevelBand, Slope, StyleKind, Vec3, VehicleModel, ViewDescriptor } from "@seki/core";
import type { CarState } from "../vehicle/state";
import type { EjectedDriver } from "../vehicle/thrown-types";
import type { Struck } from "../vehicle/thrown-types";
import type { Passerby } from "../activity-types";
import type { Aabb } from "../collision";
import type { Prism } from "../prism";
import type { CivilianAi, DownedBody, EscortAi, GangerAi, HideKind, SniperState, WalkProgress } from "./ai";
import type { CharacterBody, Combatant, CoverHold, MeleeState, Posture } from "./body";
import type { Device, HackEffects } from "./devices";
import type { DoorLeaf, Elevator, ElevatorGate, Interactable, LadderDef, Shuttle } from "./interaction";
import type { Climbing, JumpState, LadderOff, Mantle, RollState } from "./movement";
import type { PerkState } from "./perks";
import type { PoliceUnit, ScoutDrone } from "./police";
import type { Scheduled } from "./schedule";
import type { VehicleState } from "./vehicle";

/**
 * One ECS entity. Components are optional fields; systems query the ones they need.
 * Hot-path components are mutated in place for performance (see ADR-0002).
 */
export interface Entity {
  readonly id: EntityId;
  /** Stable identity across saves. Only dynamic entities have one. */
  key?: string;
  /** Quest tag reported in EntityKilled. */
  tag?: string;
  /** Streaming chunk the entity belongs to; it leaves the world when that chunk unloads. */
  chunk?: string;
  position: Vec3;
  prevPosition: Vec3;
  yaw: number;
  prevYaw: number;
  pitch: number;
  velocity?: Vec3;
  view?: ViewDescriptor;
  /**
   * A cheap picture of it from afar (ADR-0101: a seller as one of the crowd's figures, drawn in
   * bulk): `RenderSync` draws `view` only while the player is near and this one past that. The
   * presentation's choice alone; no system reads it.
   */
  standIn?: { readonly view: ViewDescriptor };
  /** Geometry: collides, blocks line of sight and is walked on (ADR-0020). Moves only on lifts and gates. */
  solid?: Aabb;
  /**
   * The solid is made of convex prisms (ADR-0043): a building from map data. `solid` is then
   * their bounding box, the broad phase; collision, rays and the AI's raster use the prisms.
   * Static only: lifts, gates and doors stay boxes.
   */
  prisms?: readonly Prism[];
  /**
   * A piece of street furniture (ADR-0050): a solid for bodies, bullets and the AI, but the TPP
   * camera looks past it (a lamp post between the camera and the player does not pull it in).
   */
  seeThrough?: true;
  /** A solid no foot holds on (a shrub's leaves, G-1060): a body stops at it and neither steps nor pulls up onto it. */
  noFoothold?: true;
  /**
   * A fence or a hedge of the map (ADR-0077): a solid for bodies, shots and the AI's walking, but
   * the eye sees through it (`clearSight`): an enemy notices the player behind it, and goes round
   * it for a clear shot. Only the walls stop the eye.
   */
  sightThrough?: true;
  /**
   * A still figure of the map standing (G-1035): a solid for bodies and the AI's walking alone. A
   * shot, the eye and the TPP camera pass it (`RayChannel`): nobody takes cover behind a passer-by.
   */
  bodyOnly?: true;
  /** Sloped top of the solid (stairs, ramps, stair railings). */
  slope?: Slope;
  /** Vertical speed while airborne (a fall, or a jump while positive), m/s. Saved for the player (`stance`, G-883). */
  fall?: number;
  /** Highest feet height of the current time in the air, for fall damage (ADR-0021). Saved like `fall`. */
  airPeak?: number;
  /** Seconds left of the slow walk after a hard landing (ADR-0021). Saved like `fall`. */
  landing?: number;
  jump?: JumpState;
  /** The dodge roll and its cooldown (ADR-0126), the player only. */
  roll?: RollState;
  /** The sidestep dodge at a raised fist guard and its cooldown (ADR-0125 4b1), the player only. */
  dodge?: RollState;
  /** Dash and deflection (ADR-0033), the player only. */
  perks?: PerkState;
  climb?: Climbing;
  /** Pulling up onto a ledge (mantle). Transient, not saved: a game saved mid-mantle loads on the ground below. */
  mantle?: Mantle;
  /** The drop from a ladder let go of high over the floor (ADR-0127 stage 2). Transient, not saved, as `mantle`. */
  ladderOff?: LadderOff;
  ladder?: LadderDef;
  elevator?: Elevator;
  gate?: ElevatorGate;
  door?: DoorLeaf;
  /** A solid running to and fro by the clock (P-2's robots, ADR-0074 stage 5b). */
  shuttle?: Shuttle;
  /** The lock panel of a coded door (ADR-0038): the door's key. */
  doorPanel?: string;
  body?: CharacterBody;
  posture?: Posture;
  /** In cover (ADR-0129), a gunner holding a cover point of ADR-0089 stage 7a. Transient, not saved. */
  cover?: CoverHold;
  player?: true;
  health?: Health;
  /**
   * The content's own maximum health of a hostile NPC before the difficulty's `npcHealth`
   * (ADR-0066). Transient: rebuilt by `toughen` whenever the entity is made again.
   */
  baseHp?: number;
  /** Who dealt the last damage. Transient (never saved): death is resolved in the same step. */
  lastHitBy?: EntityId;
  /**
   * What the player's last blow on it was (ADR-0059 stage 6: her style), set with `lastHitBy` by
   * her hits and cleared by anyone else's and by her car. Transient, like it.
   */
  lastHitStyle?: StyleKind;
  /**
   * What dealt the last damage (ADR-0119 §1): a shot, a blow, a car, a fall, a blast, a hack, a
   * takedown; the death system makes it its corpse's `death.cause`. Transient, like `lastHitBy`.
   */
  lastHitCause?: CorpseCause;
  /**
   * Its fight is already in her style (ADR-0059 stage 6): one enemy is one fight, whether she
   * hacks it, knocks it out again after it woke or kills it after that. Saved (`EntitySnapshot.fought`).
   */
  fought?: true;
  faction?: FactionId;
  combatant?: Combatant;
  melee?: MeleeState;
  ai?: GangerAi;
  /** A ganger's stuck check (ADR-0025), once it has run its tree. Saved (G-208). */
  walk?: WalkProgress;
  /**
   * Enemy type (ADR-0015): weapon, outfit and loot table come from it. Its level (ADR-0059) and
   * what made it, its district's band and the difficulty's `npcHealth`, are set by `toughen` and,
   * on the player's level-up, by `regradeEnemies`. Transient: rebuilt whenever the entity is made.
   */
  enemy?: { readonly type: EnemyTypeId; readonly level?: number; readonly band?: LevelBand | null; readonly npcHealth?: number };
  civilian?: CivilianAi;
  /**
   * A technician of a job's site (ADR-0082 §3.6): seconds it has watched Seki do what she should
   * not; at the limit it reports her to the job's alarm, not to the street. Transient, as the
   * crowd's fear: a save forgets it.
   */
  staff?: { seen: number };
  sniper?: SniperState;
  escort?: EscortAi;
  schedule?: Scheduled;
  interactable?: Interactable;
  /** A bag in the world; its contents live in `domain.loot` under this key. `style` "weapon": a fallen weapon, picked up on the spot (ADR-0119 E3). */
  lootBag?: { readonly key: string; readonly style?: "weapon" };
  /** A camera or a hackable device (ADR-0029). */
  device?: Device;
  /** Quickhack effects (ADR-0029). */
  hackFx?: HackEffects;
  /**
   * Sent in by the district's security because of the heat (ADR-0029); unkeyed, saved on its own
   * (G-179). `n`: which of the heat's it is, from 1; its id is another after a load. `since`: the
   * tick it came in at, saved: `n` counts again from 1 in the next heat, the pair never (G-202).
   */
  security?: { readonly n: number; readonly since: number };
  /** The player hurt it while it was not fighting them: its death is a crime (ADR-0029). Transient. */
  wronged?: true;
  /**
   * Knocked out by a takedown (ADR-0065): lies still, sees and hears nothing, does not fight and
   * is nobody's target. A body killed in a takedown is `unconscious` too, for good. Saved with
   * `downed` (stage 3 of the ADR).
   */
  unconscious?: true;
  /** The finding, the waking, the carrying and the hiding of a body (ADR-0065), with `unconscious`. */
  downed?: DownedBody;
  /**
   * A character of the story (ADR-0119 E5, `ActorDef.corpse: "keep"`): its corpse is out of the
   * pool and of the 45 m rule, and sleeps with its chunk. Content's, made with the entity, not saved.
   */
  keepCorpse?: true;
  /** Woken from a knockout and getting up off its chest (ADR-0125 etap 3c): seconds left, doing nothing meanwhile. Saved (v67). */
  rising?: number;
  /** A hiding place for a body (ADR-0065): a container, a dumpster, a locker of the content. */
  hide?: HideKind;
  /**
   * What the character does where it stands (ADR-0040), set by the activity system from its
   * plan, its spot or its role. Derived from the clock and the content every step: not saved.
   */
  activity?: ActivityId;
  /** A background passer-by (ADR-0040): unkeyed, not saved, rebuilt from the seed and the clock. */
  passerby?: Passerby;
  /** A vehicle of the traffic (ADR-0050): unkeyed, not saved, rebuilt from the seed and the clock. */
  vehicle?: VehicleState;
  /** The car the player sits in (ADR-0097), on the player. Not saved. */
  seated?: EntityId;
  /** What the player does at her car, or a taken car's driver out of it, for the renderer's clips (ADR-0097, clips of 21.11). Not saved. */
  carPose?: CarPose;
  /** A taken street car's driver, pulled out, thrown down and running off (ADR-0097). Unkeyed, not saved. */
  ejected?: EjectedDriver;
  /** Thrown onto the road by a car and getting up (ADR-0097): held in place meanwhile. Not saved. */
  struck?: Struck;
  /** A car with its physics (ADR-0097): the player's, or one she left. Not saved. */
  car?: CarState;
  /** A patrol car of Tessen's on a call (ADR-0116 stage 5a): its unit, whose driver sets its controls. Not saved. */
  police?: PoliceUnit;
  /** Tessen's scout drone over her at the top of the hunt (ADR-0116 stage 7b). Not saved. */
  scoutDrone?: ScoutDrone;
  /** A parked car's solid (ADR-0050) she can break into (ADR-0097): which, its body and facing. A static prop, not saved. */
  parkedCar?: ParkedCarRef;
}

export interface ParkedCarRef {
  /** Its place on the map, as its flag names it (`parkedPlace`, G-978; ADR-0115 B3c4: no index of the whole city's list). */
  readonly place: string;
  readonly model: VehicleModel;
  readonly tint: number;
  readonly yaw: number;
}
