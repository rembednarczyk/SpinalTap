import { type AppearanceDescriptor, type CarPose, type DomainState, ENEMY_TYPES, type EntityId, type GrabPhase, type RenderPort, type Transform, WOUND_CRITICAL, WOUND_FROM, appearanceOf, appearanceOfEnemy, lerp, lerpAngle, sameAppearance } from "@seki/core";
import { carTilt, carWheels } from "../world/vehicle/world-car";
import { struckPose } from "../world/vehicle/strike-run";
import type { World } from "miniplex";
import type { Entity } from "../world/components";
import type { SceneryItem } from "../content/lublin/city";
import { activitySeatOf } from "../world/activity";
import { Arrivals } from "./arrivals";
import { StandIns } from "./stand-in";
import { type SceneryCatalog, sceneryCatalog } from "./scenery-catalog";
import { type ContentIn, ScenerySync } from "./scenery-sync";
import { rolling } from "../world/roll";
import { dodgeSide, dodging } from "../world/sidestep";
import { inFistFight } from "../world/player-weapon";
import { STOOD } from "../systems/ai/ganger-cover";

export { SCENERY_ID_BASE, isSceneryViewId } from "./scenery-catalog";

type AimFields = Pick<Transform, "aim" | "aimZoom" | "guard">;

/**
 * Her pose at the car between two steps (ADR-0097): the car's heading, her seat and the floor moved
 * as her own place and heading are between the steps, so she, the car and the chase camera go
 * together (the car is drawn between its steps; a pose from the step's end shook against it).
 */
const betweenSteps = (e: Entity, pose: CarPose, alpha: number): CarPose => {
  if (!e.velocity) return pose;
  const at = lerp(e.prevPosition, e.position, alpha);
  const [dx, dy, dz] = [at.x - e.position.x, at.y - e.position.y, at.z - e.position.z];
  const turn = lerpAngle(e.prevYaw, e.yaw, alpha) - e.yaw;
  return { ...pose, yaw: pose.yaw + turn, seat: { x: pose.seat.x + dx, y: pose.seat.y + dy, z: pose.seat.z + dz }, floor: pose.floor + dy };
};

/** The crouch between two steps, 0 standing .. 1 crouched. */
const crouchAt = ({ prevAmount, amount }: NonNullable<Entity["posture"]>, alpha: number): number => prevAmount + (amount - prevAmount) * alpha;

/**
 * Aim and guard for the presentation (ADR-0019): the player's eased aim down sights with the
 * zoom of the weapon in hand, an NPC's weapon up while it fights, the guard of either.
 */
const aimOf = (e: Entity, alpha: number): AimFields => {
  const out: { aim?: number; aimZoom?: number; guard?: number } = {};
  if (e.posture) {
    // A gunner's posture is its crouch behind a cover: it brings its weapon up as it stands up for a burst (G-2120).
    const up = e.ai?.tactic?.cover?.phase === "peek" && e.combatant?.engaged;
    out.aim = up ? Math.min(1, (1 - crouchAt(e.posture, alpha)) / (1 - STOOD)) : e.posture.prevAim + (e.posture.aim - e.posture.prevAim) * alpha;
    out.aimZoom = e.combatant?.stats?.ads?.zoom ?? 1;
  } else if (e.combatant?.engaged) out.aim = 1;
  if (e.melee?.guard) out.guard = 1;
  return out;
};

/**
 * A car's speed in its own time beside the one it is seen at (`Transform.speed`): a street car's always; a car's with
 * physics only while the world is slowed over it (`realVelocity`, ADR-0136 stage 4a), so the one she drives, in her own
 * time, never has it. Read off `speed`, the rear lamps took the world's slowing for braking (G-1773).
 */
const ownSpeedOf = (e: Entity): Pick<Transform, "ownSpeed"> => {
  if (e.vehicle) return { ownSpeed: e.vehicle.v };
  if (!e.car || !e.velocity || (e.velocity.x === e.car.vel.x && e.velocity.z === e.car.vel.z)) return {};
  return { ownSpeed: Math.hypot(e.car.vel.x, e.car.vel.z) };
};

/** The takedown under way as far as the picture goes (the session's `TakedownRun`, ADR-0075). */
export interface GrabView {
  readonly target: EntityId;
  readonly phase: "grab" | "finish";
  readonly lethal: boolean | null;
}

/** The grab's phase for the renderer: holding while it waits for the choice, then the chosen end. */
const grabPhaseOf = (run: GrabView): GrabPhase => (run.phase === "grab" ? "hold" : run.lethal ? "kill" : "choke");

/**
 * Mirrors the ECS world into a RenderPort: spawns new views, despawns removed ones and
 * pushes interpolated transforms for moving entities. Entities listed in `streamedOut`
 * (asleep in an unloaded chunk) are despawned as "unloaded", everything else as "removed".
 */
/** Health share below which a character starts to limp, and the share at which it limps fully (ADR-0090 point 14). */
export const HURT_FROM = WOUND_FROM;
export const HURT_FULL = WOUND_CRITICAL;

/** How hurt `e` is for the picture, 0..1 from its health; nothing while it is unhurt, dead or knocked out. */
const hurtOf = (e: Entity): { hurt?: number } => {
  const h = e.health;
  if (!h || h.max <= 0 || h.current <= 0 || e.unconscious) return {};
  const share = h.current / h.max;
  if (share >= HURT_FROM) return {};
  return { hurt: Math.min(1, (HURT_FROM - share) / (HURT_FROM - HURT_FULL)) };
};

/** The move `e` is in the middle of: the dodge roll (ADR-0126), the sidestep dodge and the side of her facing it goes to, a fighter's blow (ADR-0125 4b2a). */
const movesOf = (e: Entity): Pick<Transform, "moves"> => {
  const roll = rolling(e) ? { roll: e.roll.t } : null;
  const dodge = dodging(e) ? { dodge: { t: e.dodge.t, side: dodgeSide(e.dodge, e.yaw) } } : null;
  const blow = e.melee ? { blow: e.melee.phase !== "idle" } : null;
  return roll || dodge || blow ? { moves: { ...roll, ...dodge, ...blow } } : {};
};

export class RenderSync {
  private readonly spawned = new Set<EntityId>();
  private cameraTarget: EntityId | null = null;
  /** Last appearance sent per entity; a new one goes out only when it differs (ADR-0015). */
  private readonly looks = new Map<EntityId, AppearanceDescriptor>();
  /** Last activity sent per entity (ADR-0040) with its seat of the scene, if any; a change goes out once, null when it stops. */
  private readonly activities = new Map<EntityId, string>();
  /** Grab phase sent last per entity (ADR-0075), so a still one gets its change too. */
  private readonly grabbed = new Map<EntityId, GrabPhase>();
  /** The player's bare fists as last sent (`syncFists`): up in the fight, down neutral, null with no fists or put away. */
  private fists: boolean | null = null;
  /** The Hebi thugs whose fists are up (`syncThugFists`). */
  private readonly thugsUp = new Set<EntityId>();
  private playerLook: { inv: unknown; eq: unknown; cyber: unknown; look: AppearanceDescriptor } | null = null;
  /** Who is drawn near as a full character and far as one of the crowd (ADR-0101). */
  private readonly standIns = new StandIns();
  /** Who of those that came is drawn in a later picture (G-2249). */
  private readonly arrivals = new Arrivals();

  /** The scenery round the player (ADR-0115): the map's terrain, surfaces, buildings and furniture. */
  private readonly scenery: ScenerySync;

  /**
   * `scenery`: views the port draws outside the entities (ADR-0045), by chunk in two rings round
   * the player (ADR-0115), again after a reset. A list is one chunk always in the rings (tests).
   */
  constructor(
    private readonly port: RenderPort,
    scenery: SceneryCatalog | readonly SceneryItem[] = [],
  ) {
    this.scenery = new ScenerySync(port, Array.isArray(scenery) ? sceneryCatalog(scenery) : (scenery as SceneryCatalog));
  }

  /** The scenery's chunk × ring slots in now (ADR-0115; for the tests). */
  scenerySlots(): readonly string[] {
    return this.scenery.slots();
  }

  /**
   * `takedown`: the grab under way (ADR-0075); the player and its target get its phase in `grab`.
   * Only the picture reads it: nothing here feeds back into the simulation. `rider`: the player off
   * the street on a metro ride, already on the destination's platform (ADR-0034): the scenery's
   * rings go there while the ride lasts, so the arrival finds them in (#1349). `parkedDamage`: the session's
   * damage of the parked cars by place (`street.parkedDamage`, ADR-0130 §4), drawn as their smoke (stage 7).
   */
  sync(world: World<Entity>, alpha: number, streamedOut?: ReadonlySet<EntityId>, domain?: DomainState, takedown?: GrabView | null, rider?: Entity | null, parkedDamage?: ReadonlyMap<string, number>, contentIn?: ContentIn): void {
    const player = world.with("player").first?.position ?? null;
    this.scenery.sync(player ?? rider?.position ?? null, domain?.flags, parkedDamage, contentIn);
    const seen = new Set<EntityId>();
    const phase = takedown ? grabPhaseOf(takedown) : null;
    const waiting = this.arrivals.waiting(world.with("view"), player, (id) => this.spawned.has(id));
    for (const e of world.with("view")) {
      if (waiting.has(e.id)) continue;
      seen.add(e.id);
      const grab = phase !== null && (e.player || e.id === takedown?.target) ? phase : null;
      // A grab's start and end go out to a still entity too (a sniper at its post).
      const moving = e.velocity !== undefined || grab !== (this.grabbed.get(e.id) ?? null);
      if (grab) this.grabbed.set(e.id, grab);
      else this.grabbed.delete(e.id);
      const transform: Transform = {
        position: e.velocity ? lerp(e.prevPosition, e.position, alpha) : e.position,
        yaw: e.velocity ? lerpAngle(e.prevYaw, e.yaw, alpha) : e.yaw,
        pitch: e.pitch,
        speed: e.velocity ? Math.hypot(e.velocity.x, e.velocity.z) : 0,
        // Its speed in its own time (G-1773, G-1863), where the one it is seen at is another.
        ...ownSpeedOf(e),
        ...(e.posture ? { crouch: crouchAt(e.posture, alpha) } : {}),
        // A bystander cowering from a shot (ADR-0029) is drawn down on its haunches (ADR-0041).
        ...(e.civilian?.crowd?.state === "cowering" ? { crouch: 1 } : {}),
        ...aimOf(e, alpha),
        // In cover (ADR-0129): the clips of the way in and out; a gunner of W-3 keeps to its point.
        ...(e.cover ? { cover: { amount: e.cover.t, lateral: 0, low: e.cover.low } } : {}),
        ...movesOf(e),
        // Jumps, falls and ladders (ADR-0021).
        ...(e.fall !== undefined ? { air: e.fall } : {}),
        ...(e.climb ? { climb: e.climb.speed } : {}),
        // A pull-up onto a ledge borrows the ladder pose: arms up, the body rising.
        ...(e.mantle ? { climb: 1.5 } : {}),
        // The way out over a ladder's top (ADR-0127): its clip, from the seconds gone.
        ...(e.mantle?.ladderTop ? { ladderOut: { kind: "top" as const, t: e.mantle.t } } : {}),
        // The drop from a ladder let go of high (ADR-0127), while she is in the air.
        ...(e.ladderOff && e.fall !== undefined ? { ladderOut: { kind: "off" as const, t: e.ladderOff.t } } : {}),
        // Knocked out by a takedown (ADR-0065): the renderer's knockout poses (G-449).
        ...(e.unconscious ? { unconscious: true } : {}),
        // A body left lying dead (ADR-0119 E0): the renderer holds its death pose while it is here.
        ...(e.downed?.dead ? { dead: true as const } : {}),
        // Hurt (ADR-0090 point 14): the renderer's injured walk and stance, from the health left.
        ...hurtOf(e),
        // In a takedown's grab (ADR-0075 stage 2): the renderer's grab clips.
        ...(grab ? { grab } : {}),
        // At the wheel and the car's tilt (ADR-0097).
        ...(e.seated !== undefined ? { seat: "driver" as const } : {}),
        ...(e.carPose ? { car: betweenSteps(e, e.carPose, alpha) } : {}),
        // Thrown by a car (ADR-0118): the planned throw for the ragdoll, the clip above meanwhile.
        ...(e.struck?.run ? { struck: struckPose(e.struck.run) } : {}),
        // A vehicle of the traffic hit (ADR-0130 §3): its damage for the smoke from under its bonnet, as a car's.
        ...(e.vehicle && e.vehicle.damage > 0 ? { damage: e.vehicle.damage } : {}),
        // Its turn signal (ADR-0134 stage 3): the indicators the renderer flashes.
        ...(e.vehicle?.signal ? { signal: e.vehicle.signal } : {}),
        ...(e.car ? { tilt: carTilt(e.car), wheels: carWheels(e.car), ...(e.car.damage > 0 ? { damage: e.car.damage } : {}), ...(e.car.door > 0 ? { door: e.car.door } : {}), ...(e.car.doorR > 0 ? { doorRight: e.car.doorR } : {}) } : {}),
      };
      const view = this.standIns.pick(e, player);
      if (this.spawned.has(e.id) && this.standIns.changed(e.id, view)) {
        // Near or far now (ADR-0101), or a struck resident of the crowd a full character (ADR-0118): the other picture, at once (no fall), with its activity again.
        this.port.despawn(e.id, "unloaded");
        this.spawned.delete(e.id);
        this.activities.delete(e.id);
      }
      const fresh = !this.spawned.has(e.id);
      if (fresh) {
        this.spawned.add(e.id);
        this.standIns.spawned(e, view);
        this.port.spawn(e.id, view, transform);
      } else if (moving) {
        this.port.updateTransform(e.id, transform);
      }
      const look = this.appearanceFor(e, domain);
      if (look && !sameAppearance(this.looks.get(e.id) ?? null, look)) {
        this.looks.set(e.id, look);
        this.port.setAppearance(e.id, look);
      }
      this.syncActivity(e);
      if (e.player && this.cameraTarget !== e.id) {
        this.cameraTarget = e.id;
        this.port.attachCamera(e.id);
      }
      if (fresh) this.syncHolster(e);
      if (e.player) this.syncFists(e, fresh);
      else if (e.ai && e.combatant?.weapon === "fists") this.syncThugFists(e, e.ai.alerted || !!e.ai.victim, fresh);
    }
    for (const id of [...this.spawned]) {
      if (seen.has(id)) continue;
      this.spawned.delete(id);
      this.looks.delete(id);
      this.activities.delete(id);
      this.grabbed.delete(id);
      this.thugsUp.delete(id);
      this.standIns.forget(id);
      this.port.despawn(id, streamedOut?.has(id) ? "unloaded" : "removed");
    }
  }

  /** Despawns everything, e.g. before swapping in a freshly loaded world. */
  reset(): void {
    this.port.clear();
    this.scenery.reset();
    this.spawned.clear();
    this.looks.clear();
    this.activities.clear();
    this.grabbed.clear();
    this.thugsUp.clear();
    this.standIns.clear();
    this.arrivals.clear();
    this.playerLook = null;
    this.fists = null;
    this.cameraTarget = null;
  }

  /**
   * A rig and the FPP camera are built with the weapon drawn and hear of the holster only from
   * `WeaponToggled` (G-1324): a character brought in (a load, back from the metro, near again) gets
   * its state at once (`instant`), after the camera, which keeps the one of the game before a load, is on the player.
   */
  private syncHolster(e: Entity): void {
    const c = e.combatant;
    if (c && (e.player || c.holstered)) this.port.playEffect({ kind: "weapon", entityId: e.id, drawn: !c.holstered, instant: true });
  }

  /**
   * Bare fists (ADR-0125 p. 3a, the user's proposal of 17.12): the fight stance while she fights
   * (`FIST_COMBAT_TIME` after a blow, the guard, a swing), lowered as an unarmed hand when neutral.
   * Sent as the weapon drawn or put away when it changes, after `WeaponSwitched` and `WeaponToggled`
   * drew them; a blow raises them at once, so the punch shows from its windup.
   */
  private syncFists(e: Entity, fresh: boolean): void {
    const c = e.combatant;
    const m = e.melee;
    const up = c?.weapon === "fists" && !c.holstered ? inFistFight(c) || !!m?.guard || (m !== undefined && m.phase !== "idle") : null;
    if (up === this.fists && !fresh) return;
    this.fists = up;
    if (up !== null) this.port.playEffect({ kind: "weapon", entityId: e.id, drawn: up, ...(fresh || (up && m?.phase !== "idle") ? { instant: true } : {}) });
  }

  /** A thug's bare fists (ADR-0125 4b2b2): up while he fights, down on his round, where he walked the Rynek in a boxer's guard all day. */
  private syncThugFists(e: Entity, up: boolean, fresh: boolean): void {
    if (up === this.thugsUp.has(e.id) && !fresh) return;
    if (up) this.thugsUp.add(e.id);
    else this.thugsUp.delete(e.id);
    this.port.playEffect({ kind: "weapon", entityId: e.id, drawn: up, ...(fresh ? { instant: true } : {}) });
  }

  /** What the character does where it stands (ADR-0040), sent when it changes. */
  private syncActivity(e: Entity): void {
    const next = e.activity ?? null;
    const seat = next === null ? undefined : activitySeatOf(e);
    const key = next === null ? null : seat ? `${next}@${seat}` : next;
    if ((this.activities.get(e.id) ?? null) === key) return;
    if (key === null) this.activities.delete(e.id);
    else this.activities.set(e.id, key);
    if (seat) this.port.setActivity?.(e.id, next, { seat });
    else this.port.setActivity?.(e.id, next);
  }

  /** The player's look follows the equipment; an enemy's comes from its type. */
  private appearanceFor(e: Entity, domain: DomainState | undefined): AppearanceDescriptor | null {
    if (e.player && domain) {
      const p = this.playerLook;
      if (p && p.inv === domain.inventory && p.eq === domain.equipment && p.cyber === domain.character.cyberware) return p.look;
      const look = appearanceOf(domain.inventory, domain.equipment, domain.character.cyberware);
      this.playerLook = { inv: domain.inventory, eq: domain.equipment, cyber: domain.character.cyberware, look };
      return look;
    }
    if (!e.enemy) return null;
    const look = appearanceOfEnemy(ENEMY_TYPES[e.enemy.type]);
    // A dead enemy's weapon lies beside it as an item of its own (ADR-0119 E3): none on the body, so none drawn twice.
    return e.key && e.downed?.dead ? { ...look, weapons: { primary: null, secondary: null, melee: null, active: look.weapons.active } } : look;
  }
}
