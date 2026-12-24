import {
  ENEMY_TYPES,
  type DefenderProfile,
  type EnemyTypeId,
  type HitZone,
  defenseOf,
  outfitDefense,
  WEAR_PER_HIT,
  garmentWearScale,
  wearGarments,
  wornGarments,
  type DerivedStats,
  type DialogueInterruptReason,
  type Vec3,
  terrainHeightAt,
  addBloom,
  angleTo,
  directionFromAngles,
  guardOutcome,
  resolveAttack,
  sampleCone,
  spreadAngle,
  type RandomPort,
  weaponStyle,
} from "@seki/core";
import type { Entity } from "../world/components";
import { meleeWeaponOf } from "../world/bare-fists";
import type { SimContext, System } from "../world/context";
import { crouchOf } from "../world/hitboxes";
import { rollEvades } from "../world/roll";
import { chestOf, clearSight, hitscan, type HitscanResult, shotOrigin } from "../world/hitscan";
import { LEVEL_GAP } from "../world/nav";
import { groundOf } from "../world/ground";
import { solidIndexOf } from "../world/solid-index";
import { groundAt } from "./movement-system";
import { consumeRound, loadedOf, readyToFire } from "../world/player-weapon";
import { playerStatsOf } from "./player-control-system";
import { disturb, offend, playerEngaged } from "../world/street";
import { dealDamage } from "../world/deal-damage";
import { lookAround } from "../world/look-around";
import { dancesBullet, deflectShot, deflects } from "../world/deflect";
import { playerHeld } from "../world/takedown";
import { difficultyOf } from "../world/difficulty";
import { driveByOrigin, firesFromCar } from "../world/vehicle/drive-by";
import { keepShotCars, policeHearShot } from "./police-shots";
import { shootDrones } from "./scout-drone-system";
import { shootParked } from "./vandalism";
import { raiseFlag } from "../world/domain-ops";
import { FIRED_FLAG, tessenOn } from "../world/police-chase";

/** Crit chances of NPC attacks (shots and swings). */
export const NPC_CRIT = { critChance: 0.05, critMultiplier: 1.5, damageBonus: 0 } as const;

/** An enemy firing this close to the player breaks off a conversation (metres). */
export const GUNFIRE_INTERRUPT_RADIUS = 8;
/** A shot passing this close to the player's chest counts as fired at them (metres). */
const NEAR_MISS_RADIUS = 1.5;
/** Armor of each enemy type's fixed outfit, resolved once. */
const OUTFIT_DEFENSE = new Map<EnemyTypeId, DefenderProfile>();
const enemyDefense = (type: EnemyTypeId): DefenderProfile => {
  let d = OUTFIT_DEFENSE.get(type);
  if (!d) OUTFIT_DEFENSE.set(type, (d = outfitDefense(ENEMY_TYPES[type].outfit)));
  return d;
};

export interface ShotRequest {
  readonly shooter: Entity;
  readonly origin: Vec3;
  /** Where the shooter aims; the shot leaves somewhere inside the cone around it. */
  readonly dir: Vec3;
  /** Half-angle of the aim cone in radians (see `aimSpreadOf`). */
  readonly spread: number;
  readonly critChance: number;
  readonly critMultiplier: number;
  readonly damageBonus: number;
}

/**
 * Armor per zone (ADR-0015): the player's implants and memories everywhere plus the clothes on
 * the zone hit; an enemy's fixed outfit; nothing for anyone else.
 */
export const defenderOf = (ctx: SimContext, target: Entity): DefenderProfile => {
  if (target.player) {
    const { inventory, equipment } = ctx.state.domain;
    return defenseOf(playerStatsOf(ctx.state.domain), wornGarments(inventory, equipment));
  }
  return target.enemy ? enemyDefense(target.enemy.type) : { armor: 0 };
};

/**
 * Damage that lands on `target` after its armour: the player takes the difficulty's share of it
 * (`damageTaken`, ADR-0066), in whole points like the attack itself.
 */
export const landedDamage = (ctx: SimContext, target: Entity, amount: number): number =>
  target.player ? Math.round(amount * difficultyOf(ctx).damageTaken) : amount;

/**
 * Half-angle of an NPC's aim cone: its weapon's (`aimSpreadOf`) narrowed by the difficulty's
 * `npcAccuracy` (ADR-0066).
 */
export const npcSpreadOf = (ctx: SimContext, e: Entity): number => aimSpreadOf(e, null) / difficultyOf(ctx).npcAccuracy;

/** A hit on the player wears the clothes covering that zone (half as much with Reinforced Seams, ADR-0059). */
export const wearPlayerClothes = (ctx: SimContext, zone: HitZone): void => {
  const domain = ctx.state.domain;
  const inventory = wearGarments(domain.inventory, domain.equipment, zone, WEAR_PER_HIT * garmentWearScale(domain.progression.perks));
  if (inventory !== domain.inventory) ctx.state.domain = { ...domain, inventory };
};

/**
 * Current aim cone of a combatant: weapon, stance, movement, bloom and (for the player)
 * implants. The HUD crosshair shows the same number.
 */
export const aimSpreadOf = (e: Entity, stats: Pick<DerivedStats, "moveSpeed" | "aimStability"> | null): number => {
  const weapon = e.combatant?.stats;
  if (!e.combatant || !weapon) return 0;
  const speed = e.velocity ? Math.hypot(e.velocity.x, e.velocity.z) : 0;
  return spreadAngle(weapon.spread, {
    crouch: crouchOf(e),
    moving: stats ? speed / stats.moveSpeed : 0,
    sprinting: e.posture?.sprinting ?? false,
    bloom: e.combatant.bloom,
    aimStability: stats?.aimStability ?? 0,
    aim: e.posture?.aim ?? 0,
    aimMultiplier: weapon.ads?.spread ?? 1,
  });
};

/** Distance from a point to the segment a-b. */
const pointSegmentDistance = (p: Vec3, a: Vec3, b: Vec3): number => {
  const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const len2 = ab.x * ab.x + ab.y * ab.y + ab.z * ab.z;
  const t = len2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y + (p.z - a.z) * ab.z) / len2));
  return Math.hypot(a.x + ab.x * t - p.x, a.y + ab.y * t - p.y, a.z + ab.z * t - p.z);
};

/**
 * Violence near the player: remembered as the last threat (the app waits for calm before a
 * flashback) and, during a conversation or at the shop counter, ends it (ADR-0016).
 */
export const threaten = (ctx: SimContext, reason: DialogueInterruptReason, sourceId: number): void => {
  ctx.session.lastThreat = { tick: ctx.tick, sourceId };
  if (!ctx.session.dialogueActive || ctx.session.gameOver) return;
  ctx.session.dialogueActive = false;
  ctx.bus.emit("DialogueInterrupted", { reason, sourceId });
};

/**
 * Fires one trigger pull: every pellet (one for most weapons) gets its own direction in the cone
 * (two random numbers), ray and, on a hit, `resolveAttack` (one more). Uses a round, sets the
 * cooldown, adds bloom, emits events. Shared by player and AI. The result is the first pellet's.
 */
export const fireShot = (ctx: SimContext, shot: ShotRequest, rng: RandomPort): HitscanResult => {
  const combatant = shot.shooter.combatant;
  const weapon = combatant?.stats;
  if (!combatant || !weapon) throw new Error("fireShot: shooter has no weapon");
  combatant.cooldown = weapon.interval;
  consumeRound(ctx, shot.shooter);
  // Fire opened outside a fight is a crime once someone sees it (ADR-0029); judged before the shot alerts anyone.
  const crime = !!shot.shooter.player && !playerEngaged(ctx, shot.shooter);
  const atWheel = !!shot.shooter.player && ctx.session.driving !== null;
  let first: HitscanResult | null = null;
  let hurtPlayer = false;
  let farthest: Vec3 = shot.origin;
  const ends: Vec3[] = [];
  const bare: Vec3[] = [];
  for (let i = 0; i < weapon.pellets; i++) {
    const dir = sampleCone(shot.dir, shot.spread, rng);
    const result = hitscan(ctx.world, shot.origin, dir, weapon.range, shot.shooter.id);
    if (!first) {
      first = result;
      ctx.bus.emit("ShotFired", { shooterId: shot.shooter.id, from: shot.origin, to: result.point, hitEntity: result.entity?.id ?? null, look: weapon.look });
    }
    farthest = result.point;
    ends.push(result.point);
    // A line that ended on the street's geometry, not on someone (ADR-0116 stage 8d2: a car hit, not a man by it).
    if (!result.entity) bare.push(result.point);
    const target = result.entity;
    if (!target?.health || !result.zone) continue;
    if (hitWithPellet(ctx, shot, weapon, { target, point: result.point, zone: result.zone }, rng)) hurtPlayer = true;
  }
  combatant.bloom = addBloom(weapon.spread, combatant.bloom);
  alertNearbyGangers(ctx, shot.origin, weapon.alertRadius, shot.shooter);
  disturb(ctx, "gunshot", shot.origin, weapon.alertRadius, shot.shooter.id);
  // Tessen's patrol cars hear her shot, or take it (ADR-0116 §5 point 5): fight or no fight. A crewed car a drive-by hit is its witness (8c2).
  const crew = shot.shooter.player ? policeHearShot(ctx, shot.shooter, shot.origin, ends, weapon.alertRadius, crime && atWheel) : null;
  // From behind the wheel it is a drive-by (ADR-0116 stage 8c): heat 2, and a patrol car's crew sees it too.
  if (crime && atWheel) offend(ctx, "driveBy", shot.origin, undefined, undefined, { atWheel, ...(crew === null ? {} : { crew }) });
  else if (crime) offend(ctx, "gunfire", shot.origin);
  // And Tessen's scout drones take it (ADR-0116 stage 7b).
  if (shot.shooter.player) shootDrones(ctx, shot.origin, ends);
  // And a parked car a line of hers ends on is smashed (stage 8d2).
  if (shot.shooter.player) shootParked(ctx, bare);
  // Fired with Tessen on her (or bringing it on): its cars may fire from their windows (stage 6c2).
  if (shot.shooter.player && tessenOn(ctx.state.domain.heat)) raiseFlag(ctx, FIRED_FLAG);
  const result = first ?? { distance: 0, point: farthest, entity: null, zone: null };
  if (!shot.shooter.player) warnPlayer(ctx, shot, hurtPlayer, result.point);
  return result;
};

/**
 * One pellet hits `target` in `zone`: a raised melee guard takes some of a shot from the front
 * (ADR-0019), `resolveAttack` draws the crit (one random number), the damage lands and any AI hit
 * is alerted by hers, set looking around by another's (G-1968). Returns whether the player was
 * hurt. A rolling (ADR-0126) or dashing player is not there for the bullet (with Bullet Dance it
 * flies back, ADR-0059), and a guard with the Tsubame reflex sends it back instead (ADR-0033).
 */
const hitWithPellet = (
  ctx: SimContext,
  shot: ShotRequest,
  weapon: NonNullable<NonNullable<Entity["combatant"]>["stats"]>,
  { target, point, zone }: { target: Entity; point: Vec3; zone: HitZone },
  rng: RandomPort,
): boolean => {
  // The start of a dodge roll (ADR-0126): the bullet passes her by, with no dance.
  if (rollEvades(target)) return false;
  if (target.player && (target.perks?.iframes ?? 0) > 0) {
    // Bullet Dance (ADR-0059): the bullet that meets her dash flies back along her aim.
    if (dancesBullet(ctx, target)) deflectShot(ctx, { shooter: shot.shooter, defender: target, at: point, weapon }, (e) => defenderOf(ctx, e), rng);
    return false;
  }
  const guard = guardAgainst(target, shot.origin, "projectile");
  if (guard.blocked && deflects(ctx, target)) {
    deflectShot(ctx, { shooter: shot.shooter, defender: target, at: point, weapon }, (e) => defenderOf(ctx, e), rng);
    return false;
  }
  const resolved = resolveAttack(
    { damage: weapon.damage * guard.multiplier, zones: weapon.zones, critChance: shot.critChance, critMultiplier: shot.critMultiplier, damageBonus: shot.damageBonus * guard.multiplier },
    defenderOf(ctx, target),
    rng,
    zone,
  );
  const outcome = { ...resolved, damage: landedDamage(ctx, target, resolved.damage) };
  if (guard.blocked) ctx.bus.emit("AttackBlocked", { attackerId: shot.shooter.id, defenderId: target.id, parried: false, kind: "projectile", at: point });
  if (target.player) wearPlayerClothes(ctx, outcome.zone);
  dealDamage(ctx, target, {
    amount: outcome.damage,
    critical: outcome.critical,
    by: shot.shooter.id,
    cause: "shot",
    style: shot.shooter.player ? weaponStyle(weapon.id) : null,
    zone: outcome.zone,
    at: point,
    noteAssault: !!shot.shooter.player,
    // Her shot provokes any AI, whatever it thought of her before; another's has it look around (G-1968).
    alert: shot.shooter.player ? "fight" : "search",
  });
  return !!target.player;
};

/** An NPC's shot that hurt the player, was fired close by or passed near their chest is a threat (ADR-0016). */
const warnPlayer = (ctx: SimContext, shot: ShotRequest, hurtPlayer: boolean, impact: Vec3): void => {
  const player = ctx.world.with("player").first;
  if (hurtPlayer) threaten(ctx, "damage", shot.shooter.id);
  else if (player) {
    const close = Math.hypot(player.position.x - shot.origin.x, player.position.z - shot.origin.z) <= GUNFIRE_INTERRUPT_RADIUS;
    const nearMiss = pointSegmentDistance(chestOf(player), shot.origin, impact) <= NEAR_MISS_RADIUS;
    if (close || nearMiss) threaten(ctx, "gunfire", shot.shooter.id);
  }
};

/** Feet within this of the floor under them stand on it (m); in the air, as high as a jump lifts them (some 1.2 m). */
const ON_FLOOR = 0.5;
const OFF_FLOOR_JUMP = 1.4;
/** A floor within this of the terrain is the ground (m): the paving's lift and a kerb's step, not a slab or a deck. */
const FLOOR_IS_TERRAIN = 0.3;

/**
 * Does a body at `p` stand on the ground, or jump off it: the floor under it (`groundAt`, the
 * movement's own: the terrain, a deck or the top of a solid within a step) is the terrain, not a
 * slab, a deck or a cellar's floor, and its feet are on it or a jump over it. By the floor, not by
 * the feet over the terrain: under the shelter's hatch the chunk's terrain lies a metre under the
 * shelter's floor, so a jump there read as the street's ground (G-1024's fourth review).
 */
const onGround = (ctx: SimContext, p: Vec3, airborne = false): boolean => {
  const grid = ctx.streamer.ground.gridAt(p.x, p.z);
  if (grid === null) return false;
  const solids = solidIndexOf(ctx.world).collidersNear(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5);
  const floor = groundAt(solids, groundOf(ctx.world), p.x, p.z, p.y);
  if (Math.abs(floor - terrainHeightAt(grid, p.x, p.z)) >= FLOOR_IS_TERRAIN) return false;
  const over = p.y - floor;
  return over > -ON_FLOOR && over < (airborne ? OFF_FLOOR_JUMP : ON_FLOOR);
};

/**
 * Gangers within `radius` of a shot or a blow of `source`'s at `at` hear it. A gang's own member who is not
 * fighting (a mugger at its victim, G-938) alerts none of its gang: they know what the noise is,
 * and taking it for the player's would set a whole territory on a player who only watched. Once
 * the member fights (alerted), its noise calls its gang as before.
 *
 * Her noise turns them on her, and so does their own side's fight. Another side's (Tessen's shot, a
 * rival gang's) tells nobody who fired at whom, so they look around where they stand, as one it hits
 * does (`lookAround`), and fight once they see her (the user's decision of 23.12, G-2024). One on its
 * way to where she was goes on there first (G-2068).
 *
 * The noise carries on the level of whoever made it (`source`'s feet) through the walls
 * there, as before, but not through a floor or a ceiling: a ganger a storey up or down hears it only
 * along an open line from `at` to its chest (down a stair's well, from a roof to the street). Before,
 * the radius was flat whatever the storey, and the ambush in P-2's cutting woke to a shot in the
 * shelter 3 m under it (G-1024). One level is feet within `LEVEL_GAP` of each other, or both on
 * the ground: on a sloping street, or from a terrace down into an open cutting, both hear as before
 * (the gang of Ruska's market, 1.9 m down the street from a shot, G-1024's review). The height over
 * the terrain alone will not do: the terrain under Alchemia's flat floors steps by 3-6 m.
 */
export const alertNearbyGangers = (ctx: SimContext, at: Vec3, radius: number, source: Entity): void => {
  const ownBusiness = !source.player && source.ai !== undefined && !source.ai.alerted ? source.faction : undefined;
  const from = source.position;
  const fromGround = onGround(ctx, from, source.fall !== undefined);
  for (const g of ctx.world.with("ai")) {
    // Someone knocked out hears nothing (ADR-0065).
    if (g.unconscious || (ownBusiness !== undefined && g.faction === ownBusiness)) continue;
    if (Math.hypot(g.position.x - at.x, g.position.z - at.z) > radius) continue;
    const level = Math.abs(g.position.y - from.y) < LEVEL_GAP || (fromGround && onGround(ctx, g.position, g.fall !== undefined));
    if (!level && !clearSight(ctx.world, at, chestOf(g))) continue;
    if (source.player || source.faction === g.faction) g.ai.alerted = true;
    else lookAround(g);
  }
};

/**
 * What the target's guard does with an attack from `from`: its melee weapon's block profile,
 * whether the guard is up and the parry window, against the angle off its facing.
 */
export const guardAgainst = (target: Entity, from: Vec3, kind: "melee" | "projectile") => {
  // Its own melee weapon, or the fists of an NPC whose gun ran dry (ADR-0125 stage 4a).
  const block = meleeWeaponOf(target)?.melee?.block ?? null;
  const m = target.melee;
  return guardOutcome(block, m?.guard ?? false, m?.parry ?? 0, kind, angleTo({ x: target.position.x, z: target.position.z, yaw: target.yaw }, from.x, from.z));
};

/** The player's trigger. Timers, holster, slots and reloads are handled by `weapon` just before. */
export const combatSystem: System = {
  name: "combat",
  run(ctx) {
    // After the traffic and Tessen's calls of the step: a patrol car shot that left the street is forgotten (G-1809).
    keepShotCars(ctx);
    if (playerHeld(ctx) || !ctx.input.fire) return;
    for (const p of ctx.world.with("player", "combatant")) {
      // Melee weapons swing in the melee system; nobody fires while staggered or on a ladder.
      if (p.combatant.stats?.melee || (p.melee?.stagger ?? 0) > 0 || p.climb || p.mantle) continue;
      // At the wheel (ADR-0097 §3) only a one-handed gun fires, out of the driver's window.
      const car = ctx.session.driving === null ? undefined : ctx.world.with("car").entities.find((c) => c.id === ctx.session.driving)?.car;
      if (ctx.session.driving !== null && (!car || ctx.session.carAct || !firesFromCar(p.combatant.weapon))) continue;
      if (!readyToFire(p.combatant, loadedOf(ctx, p))) continue;
      // A shotgun with a shell in gives way to the trigger mid-reload.
      p.combatant.reloading = 0;
      const stats = playerStatsOf(ctx.state.domain);
      fireShot(
        ctx,
        {
          shooter: p,
          origin: car ? driveByOrigin(p, car) : shotOrigin(ctx.world, p, ctx.state.domain.preferences.cameraMode, ctx.input.leftShoulder === true),
          dir: directionFromAngles(p.yaw, p.pitch),
          spread: aimSpreadOf(p, stats),
          critChance: stats.critChance,
          critMultiplier: stats.critMultiplier,
          damageBonus: stats.damageBonus,
        },
        ctx.rng,
      );
    }
  },
};
