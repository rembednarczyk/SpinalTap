import {
  woundedGait,
  PARRY_COOLDOWN,
  STAGGER_MOVE,
  clamp,
  deriveStats,
  type DerivedStats,
  type CharacterState,
  type DomainState,
  type Health,
  type InputFrame,
  garmentModifiers,
  wornGarments,
  buffModifiers,
  BUFF_CATALOG,
  adsTimeScale,
  perkAdsTimeScale,
  progressionModifiers,
  carrySpeedBonus,
  crouchSpeedBonus,
  workingCyberware,
} from "@seki/core";
import type { Entity } from "../world/components";
import { playerHeld } from "../world/takedown";
import { CARRY_SPEED } from "./carry-system";
import { knockbackVelocity } from "../world/knockback";
import type { SimContext, System } from "../world/context";
import { overFootprint } from "../world/collision";
import { restingLevel } from "./elevator-system";
import { roomToStand } from "./movement-system";
import { holdSeated } from "../world/cinema-seat";
import { ROLL_DOWN_TIME, rollVelocity, stepRoll } from "../world/roll";
import { dodgeVelocity, stepDodge } from "../world/sidestep";
import { difficultyOf } from "../world/difficulty";

export const PITCH_LIMIT = 1.25;
/** The sprint over the run: 6 m/s (21.6 km/h) from the base 3.5, a fit runner's sprint (user's notes of 21.11). */
export const SPRINT_MULTIPLIER = 1.7;
/** Walk speed multiplier while crouched. Crouching also rules out sprinting. */
export const CROUCH_SPEED_MULTIPLIER = 0.5;
/** Seconds to get fully down or back up. */
export const CROUCH_TIME = 0.22;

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

/** Take-off speed of a jump, m/s: about 1.2 m of clearance under GRAVITY (ADR-0021). */
export const JUMP_SPEED = 7;
/** Seconds after leaving an edge in which a jump still counts (coyote time). */
export const COYOTE_TIME = 0.12;
/** Seconds a jump pressed too early waits for the ground (jump buffer). */
export const JUMP_BUFFER = 0.12;
/** How fast the player can change horizontal velocity in the air, m/s². On the ground it is instant. */
export const AIR_ACCEL = 7;
/** Walk speed multiplier for the moment after a hard landing. */
export const LANDING_SLOW_MULTIPLIER = 0.4;

/** Standing on a lift platform that is on its way: riders hold still (ADR-0020), so no jump either. */
const ridingMovingLift = (ctx: SimContext, p: Entity): boolean => {
  for (const l of ctx.world.with("elevator", "solid")) {
    if (restingLevel(l) === null && overFootprint(l.solid, p.position.x, p.position.z) && Math.abs(p.position.y - l.solid.max.y) < 0.05) return true;
  }
  return false;
};

/**
 * The jump button (ADR-0021): a press is kept for JUMP_BUFFER, and it takes off while the
 * player is on the ground or left it without a jump less than COYOTE_TIME ago. One jump per
 * time in the air: no double jump. Not on a ladder (the ladder lets go instead), not while
 * staggered, not on a moving lift.
 */
const updateJump = (ctx: SimContext, p: Entity, frozen: boolean): void => {
  const j = (p.jump ??= { coyote: 0, buffer: 0 });
  const grounded = p.fall === undefined && !p.climb && !p.mantle;
  j.coyote = grounded ? COYOTE_TIME : Math.max(0, j.coyote - ctx.dt);
  j.buffer = ctx.input.jump && !frozen && !p.climb && !p.mantle ? JUMP_BUFFER : Math.max(0, j.buffer - ctx.dt);
  if (j.buffer <= 0 || j.coyote <= 0 || frozen || (p.melee?.stagger ?? 0) > 0) return;
  if (ridingMovingLift(ctx, p)) return;
  j.buffer = 0;
  j.coyote = 0;
  p.fall = JUMP_SPEED;
  p.airPeak = p.position.y;
  ctx.bus.emit("Jumped", { entityId: p.id, at: p.position });
};

/** Seconds to aim when the weapon has no ADS profile (never used by the catalog's firearms). */
const DEFAULT_ADS_TIME = 0.2;

/** The weapon is out and ready in the hands: drawn, not being drawn, not reloading. */
const weaponReady = (p: Entity): boolean => {
  const c = p.combatant;
  return !!c?.stats && !c.holstered && c.drawing === 0 && c.reloading === 0;
};

/**
 * The aim button (ADR-0019): with a firearm it eases the aim down sights in and out over the
 * weapon's `ads.time` (shorter with Reflex, ADR-0059); with a melee weapon it raises the guard, which opens a parry window
 * unless the guard went up less than PARRY_COOLDOWN ago. Neither while staggered, a swing is
 * on its way or the weapon is not ready. Frozen (dialogue, death) both drop.
 */
const updateAimAndGuard = (p: Entity, wantsAim: boolean, frozen: boolean, dt: number, scale: { ads: number; parry: number }): void => {
  const weapon = p.combatant?.stats ?? null;
  const posture = p.posture;
  const melee = p.melee;
  const staggered = (melee?.stagger ?? 0) > 0;
  const able = wantsAim && !frozen && !staggered && weaponReady(p);
  if (posture) {
    posture.aiming = able && !!weapon?.ads;
    const step = dt / ((weapon?.ads?.time ?? DEFAULT_ADS_TIME) * scale.ads);
    const target = posture.aiming ? 1 : 0;
    posture.aim = posture.aim < target ? Math.min(target, posture.aim + step) : Math.max(target, posture.aim - step);
  }
  if (melee) {
    const guard = able && !!weapon?.melee && melee.phase === "idle";
    if (guard && !melee.guard) {
      // The difficulty lengthens or shortens the weapon's window (`parryWindow`, ADR-0066 stage 3).
      melee.parry = melee.parryCooldown <= 0 && weapon?.melee ? weapon.melee.block.parryWindow * scale.parry : 0;
      melee.parryCooldown = PARRY_COOLDOWN;
    }
    if (!guard) melee.parry = 0;
    melee.guard = guard;
  }
};

/** The camera toggle flips the preferred mode between first and third person. */
const toggleCameraMode = (ctx: SimContext): void => {
  const mode = ctx.state.domain.preferences.cameraMode === "FPP" ? "TPP" : "FPP";
  ctx.state.domain = { ...ctx.state.domain, preferences: { ...ctx.state.domain.preferences, cameraMode: mode } };
  ctx.bus.emit("CameraModeChanged", { mode });
};

/** Eases the crouch towards the held input over `time`. Frozen (dialogue, death) the stance stays as it was. */
const updateCrouch = (posture: NonNullable<Entity["posture"]>, crouch: boolean, frozen: boolean, dt: number, time = CROUCH_TIME): void => {
  if (!frozen) posture.crouched = crouch;
  const target = posture.crouched ? 1 : 0;
  const step = dt / time;
  posture.amount = posture.amount < target ? Math.min(target, posture.amount + step) : Math.max(target, posture.amount - step);
  posture.sprinting = false;
};

/** Counts the slow walk after a hard landing down; true while it lasted into this step. */
const tickLanding = (p: Entity, dt: number): boolean => {
  const landingSlow = (p.landing ?? 0) > 0;
  if (p.landing !== undefined) {
    p.landing -= dt;
    if (p.landing <= 0) delete p.landing;
  }
  return landingSlow;
};

interface Gait {
  /** Speed multiplier of the crouched walk. */
  readonly crouch: number;
  /** Speed multiplier with a body on the shoulder; 1 without one. */
  readonly carry: number;
}

/** The crouch and carry speeds, with the Prowler and Mule perks (ADR-0059). */
const gaitOf = (ctx: SimContext): Gait => {
  const perks = ctx.state.domain.progression.perks;
  return {
    crouch: CROUCH_SPEED_MULTIPLIER + (1 - CROUCH_SPEED_MULTIPLIER) * crouchSpeedBonus(perks),
    carry: ctx.session.carrying !== null ? CARRY_SPEED + carrySpeedBonus(perks) : 1,
  };
};

/**
 * The velocity the stick asks for on the ground, along the player's facing: walk, crouch, aim,
 * guard or sprint speed, slowed by a stagger, a hard landing or a body on the shoulder
 * (`CARRY_SPEED`, ADR-0065), plus any knockback. Sets the sprint flag of the posture.
 */
const wantedVelocity = (p: Entity, input: InputFrame, stats: DerivedStats, landingSlow: boolean, gait: Gait): { x: number; z: number } => {
  const posture = p.posture;
  const len = Math.hypot(input.moveX, input.moveZ);
  const nx = len > 1 ? input.moveX / len : input.moveX;
  const nz = len > 1 ? input.moveZ / len : input.moveZ;
  const crouched = posture?.crouched ?? false;
  const weapon = p.combatant?.stats ?? null;
  const guarding = p.melee?.guard ?? false;
  const staggered = (p.melee?.stagger ?? 0) > 0;
  // Wounds slow her, and badly hurt she cannot run (user notes of 18.11).
  const wounds = woundedGait(p.health ? p.health.current / p.health.max : 1);
  // No sprint while aiming down sights, guarding, off balance or badly hurt.
  const sprinting = input.sprint && nz > 0 && !crouched && !(posture?.aiming ?? false) && !guarding && !staggered && wounds.sprint;
  if (posture) posture.sprinting = sprinting;
  // Speed follows the eased crouch and aim, so getting down or aiming slows the step smoothly.
  const crouchSlow = 1 + (gait.crouch - 1) * (posture?.amount ?? 0);
  const aimSlow = 1 + ((weapon?.ads?.move ?? 1) - 1) * (posture?.aim ?? 0);
  const guardSlow = guarding && weapon?.melee ? weapon.melee.block.move : 1;
  const speed =
    stats.moveSpeed *
    (sprinting ? SPRINT_MULTIPLIER : crouchSlow * aimSlow * guardSlow) *
    (staggered ? STAGGER_MOVE : 1) *
    (landingSlow ? LANDING_SLOW_MULTIPLIER : 1) *
    gait.carry *
    wounds.pace;
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  // Forward = (sin, cos); right = (cos, -sin).
  const knock = knockbackVelocity(p);
  return { x: (sin * nz + cos * nx) * speed + knock.x, z: (cos * nz - sin * nx) * speed + knock.z };
};

/** On the ground the player moves as wanted; in the air the take-off momentum carries on and the stick only nudges it (ADR-0021). */
const steer = (p: Entity & { velocity: NonNullable<Entity["velocity"]> }, want: { x: number; z: number }, dt: number): void => {
  if (p.fall === undefined) {
    p.velocity = { x: want.x, y: 0, z: want.z };
    return;
  }
  const dx = want.x - p.velocity.x;
  const dz = want.z - p.velocity.z;
  const change = Math.hypot(dx, dz);
  const k = change > AIR_ACCEL * dt ? (AIR_ACCEL * dt) / change : 1;
  p.velocity = { x: p.velocity.x + dx * k, y: 0, z: p.velocity.z + dz * k };
};

/** Turns the InputFrame into player look angles, desired velocity and the camera mode toggle. */
export const playerControlSystem: System = {
  name: "player-control",
  run(ctx) {
    const { input } = ctx;
    // At the wheel the chase camera is the car's (ADR-0097 §3): the toggle leaves her camera on foot as it was.
    if (input.toggleCamera && ctx.session.driving === null) toggleCameraMode(ctx);
    const stats = playerStatsOf(ctx.state.domain);
    for (const p of ctx.world.with("player", "velocity")) {
      if (p.health) p.health = withPlayerMaxHp(p.health, ctx.state.domain);
      const ads = adsTimeScale(ctx.state.domain.progression.attributes) * perkAdsTimeScale(ctx.state.domain.progression.perks);
      const scale = { ads, parry: difficultyOf(ctx).parryWindow };
      // At the wheel (ADR-0097) the car takes the input; her body sits still in it, up from a crouch, her aim and guard down (G-1933).
      if (ctx.session.driving !== null) {
        p.velocity = { x: 0, y: 0, z: 0 };
        if (p.posture) updateCrouch(p.posture, false, false, ctx.dt);
        updateAimAndGuard(p, false, true, ctx.dt, scale);
        continue;
      }
      // In the cinema's lounger (ADR-0111) she sits still and looks round; a step or a jump stands her up.
      if (holdSeated(ctx, p)) {
        p.yaw += input.lookYaw;
        p.pitch = clamp(p.pitch + input.lookPitch, -PITCH_LIMIT, PITCH_LIMIT);
        continue;
      }
      const frozen = playerHeld(ctx);
      // A new crouch on the run is a dodge roll (ADR-0126): down fast and low all through it.
      const roll = stepRoll(ctx, p, frozen);
      // The jump at a raised fist guard with the stick to a side is a sidestep (ADR-0125 4b1).
      const dodge = stepDodge(ctx, p, frozen);
      // Let go under a ceiling too low to stand (the culvert, ADR-0082), the crouch holds.
      if (p.posture) updateCrouch(p.posture, roll || input.crouch || (p.posture.amount > 0 && !roomToStand(ctx.world, p)), frozen, ctx.dt, roll ? ROLL_DOWN_TIME : CROUCH_TIME);
      updateAimAndGuard(p, input.aim, frozen, ctx.dt, scale);
      // No jump out of a roll (she is on her back half of it) or a dodge (the press was the dodge).
      updateJump(ctx, p, frozen || roll || dodge);
      const landingSlow = tickLanding(p, ctx.dt);
      if (frozen) {
        p.velocity = { x: 0, y: 0, z: 0 };
        continue;
      }
      p.yaw += input.lookYaw;
      p.pitch = clamp(p.pitch + input.lookPitch, -PITCH_LIMIT, PITCH_LIMIT);
      // The roll keeps its way and the clip's pace: the stick does not steer it.
      if (roll && p.roll) p.velocity = rollVelocity(p.roll, ctx.dt);
      else if (dodge && p.dodge) p.velocity = dodgeVelocity(p.dodge, ctx.dt);
      else steer(p, wantedVelocity(p, input, stats, landingSlow, gaitOf(ctx)), ctx.dt);
    }
  },
};
