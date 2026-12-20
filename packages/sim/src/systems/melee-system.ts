import {
  type EntityId,
  MELEE_KNOCKDOWN,
  type MeleeMove,
  type MeleeProfile,
  type MeleeStrike,
  type WeaponStats,
  applyDamage,
  knockbackScale,
  meleeReach,
  nextStrike,
  parryStunScale,
  resolveAttack,
  strikeOf,
  strikeZone,
} from "@seki/core";
import type { Entity, MeleeState } from "../world/components";
import type { SimContext, System } from "../world/context";
import { meleeWeaponOf } from "../world/bare-fists";
import { bodyHeightOf } from "../world/hitboxes";
import { chestOf, clearShot, eyeOf } from "../world/hitscan";
import { KNOCKBACK_SPEED, KNOCKBACK_TIME } from "../world/knockback";
import { inCreationOrder } from "../world/ordering";
import { FIST_COMBAT_TIME } from "../world/player-weapon";
import { incapacitated, playerHeld } from "../world/takedown";
import { worldTimeScale } from "./ability-system";
import { disturb, isEngaged, noteViolence } from "../world/street";
import { strikeParked } from "./vandalism";

/** A blow that lands is heard and seen this far (ADR-0029). */
const FIGHT_NOISE = 10;
import { NPC_CRIT, alertNearbyGangers, defenderOf, guardAgainst, landedDamage, threaten, wearPlayerClothes } from "./combat-system";
import { rollEvades } from "../world/roll";
import { dodgeEvades } from "../world/sidestep";
import { playerStatsOf } from "./player-control-system";

/** A phase that ends within float noise of the step counts as over (0.3 s = 18 steps). */
const TIME_EPSILON = 1e-6;
/** Steepest look pitch that still decides where a swing lands (radians). */
const MAX_STRIKE_PITCH = 1;
/** A level swing travels this far below the eye line (metres): at the chest, not the face. */
const STRIKE_DROP = 0.35;
/** Where an NPC's swing lands, as a share of the target's height: the chest. */
const NPC_STRIKE_HEIGHT = 0.7;
/** Seconds the attack button is held from its press for the heavy blow (ADR-0125 4b1): through a jab, which leads into it. */
export const HEAVY_HOLD = 0.3;
/** A blow started this fast on the ground (m/s) is a kick (ADR-0125 4b1): the sprint (6), not the run (3.5). */
export const KICK_MIN_SPEED = 4.5;

/** Reach of `strike` with `weapon` (m): a kick's own, else the weapon's. */
export const strikeRange = (weapon: WeaponStats, strike: MeleeStrike): number => strike.range ?? weapon.range;

type Fighter = Entity & { melee: NonNullable<Entity["melee"]>; combatant: NonNullable<Entity["combatant"]> };

const toIdle = (f: Fighter): void => {
  const m = f.melee;
  m.phase = "idle";
  m.timer = 0;
  m.queued = false;
  delete m.move;
  delete m.hold;
};

/**
 * Starts swing `strike` of the fighter's combo, or the profile's `move` (ADR-0125 4b1), landing
 * after `windup` seconds (the strike's own for the player, the telegraphed `npcWindup` for NPCs).
 * Drops the guard. A move counts as the combo's last strike (the event's index until stage 4b2).
 */
export const startSwing = (ctx: SimContext, entityId: EntityId, m: MeleeState, profile: MeleeProfile, strike: number, windup: number, move?: MeleeMove): void => {
  const index = move ? profile.combo.length - 1 : strike;
  m.phase = "windup";
  m.timer = windup;
  m.strike = index;
  if (move) m.move = move;
  else delete m.move;
  m.queued = false;
  m.guard = false;
  m.parry = 0;
  ctx.bus.emit("MeleeSwing", { entityId, strike: index, windup, recovery: strikeOf(profile, index, move).recovery });
};

/** Knocks an entity off balance: a swing on its way, a guard or a reload is cut short. */
export const stagger = (ctx: SimContext, target: Entity, duration: number, cause: "hit" | "parry"): void => {
  const m = target.melee;
  if (!m || duration <= 0) return;
  m.stagger = Math.max(m.stagger, duration);
  // A parry's stun opens the fighter to a takedown from any side while it lasts (ADR-0065).
  // A plain hit's stagger replaces the stun: the window does not outlast it.
  m.stunned = cause === "parry";
  m.phase = "idle";
  m.timer = 0;
  m.queued = false;
  m.combo = 0;
  m.guard = false;
  m.parry = 0;
  delete m.move;
  if (target.combatant) target.combatant.reloading = 0;
  ctx.bus.emit("Staggered", { entityId: target.id, duration, cause });
};

/**
 * Height at which the swing crosses a target `distance` away, as a share of its body height:
 * along the look pitch for the player (positive pitch looks down), chest height for NPCs.
 */
const strikeHeight = (f: Entity, target: Entity, distance: number): number => {
  if (!f.player) return NPC_STRIKE_HEIGHT;
  const pitch = Math.max(-MAX_STRIKE_PITCH, Math.min(MAX_STRIKE_PITCH, f.pitch));
  const y = eyeOf(f).y - STRIKE_DROP - Math.tan(pitch) * distance;
  return (y - target.position.y) / Math.max(0.1, bodyHeightOf(target));
};

/**
 * The swing lands: every living body in reach and in the arc, with nothing solid in between,
 * takes the strike on the zone the blade crosses (one random number each, the crit), unless
 * its guard faces the blow. A parry stuns the attacker and ends the swing. Gangers never hit
 * each other. Returns true when the swing was parried.
 */
const land = (ctx: SimContext, f: Fighter, weapon: WeaponStats, profile: MeleeProfile): boolean => {
  const strike = strikeOf(profile, f.melee.strike, f.melee.move);
  const range = strikeRange(weapon, strike);
  const crit = f.player ? playerStatsOf(ctx.state.domain) : NPC_CRIT;
  // Might hits harder (ADR-0059): weapon damage and the implants' bonus alike.
  const might = f.player ? 1 + playerStatsOf(ctx.state.domain).meleeDamage : 1;
  const eye = eyeOf(f);
  const facing = { x: f.position.x, z: f.position.z, yaw: f.yaw };
  let hits = 0;
  let parried = false;
  for (const t of inCreationOrder(ctx.world.with("health", "body"))) {
    // The start of a dodge roll (ADR-0126) or a sidestep (ADR-0125 4b1): the blow misses her.
    if (t === f || t.health.current <= 0 || (!f.player && t.ai) || rollEvades(t) || dodgeEvades(t)) continue;
    const reach = meleeReach(facing, t.position.x, t.position.z, t.body.radius, range, profile.arc);
    if (!reach) continue;
    const chest = chestOf(t);
    if (!clearShot(ctx.world, eye, chest)) continue;
    hits++;
    const guard = guardAgainst(t, f.position, "melee");
    if (guard.parried) {
      ctx.bus.emit("AttackBlocked", { attackerId: f.id, defenderId: t.id, parried: true, kind: "melee", at: chest });
      // Crushing Parry (ADR-0059): the player's parry stuns longer, so the takedown window stays open.
      const stun = (t.combatant?.stats?.melee?.block.parryStun ?? 0) * (t.player ? parryStunScale(ctx.state.domain.progression.perks) : 1);
      stagger(ctx, f, stun, "parry");
      parried = true;
      break;
    }
    const zone = strikeZone(strikeHeight(f, t, reach.distance), reach.angle / profile.arc);
    const resolved = resolveAttack(
      {
        damage: weapon.damage * strike.damage * guard.multiplier * might,
        zones: weapon.zones,
        critChance: crit.critChance,
        critMultiplier: crit.critMultiplier,
        damageBonus: crit.damageBonus * guard.multiplier * might,
      },
      defenderOf(ctx, t),
      ctx.rng,
      zone,
    );
    const outcome = { ...resolved, damage: landedDamage(ctx, t, resolved.damage) };
    if (f.player) noteViolence(ctx, t, isEngaged(t), chest);
    t.health = applyDamage(t.health, outcome.damage);
    t.lastHitBy = f.id;
    t.lastHitStyle = f.player ? "melee" : undefined;
    t.lastHitCause = "melee";
    if (t.player) wearPlayerClothes(ctx, outcome.zone);
    if (t.ai && !t.unconscious) t.ai.alerted = true;
    ctx.bus.emit("DamageDealt", { sourceId: f.id, targetId: t.id, amount: outcome.damage, critical: outcome.critical, zone: outcome.zone, at: chest });
    if (guard.blocked) ctx.bus.emit("AttackBlocked", { attackerId: f.id, defenderId: t.id, parried: false, kind: "melee", at: chest });
    else {
      // A blow on a fighter a parry stunned knocks him down (ADR-0125 etap 3b); the player stays on her feet.
      const down = !t.player && !!t.melee?.stunned && t.melee.stagger > 0;
      stagger(ctx, t, down ? MELEE_KNOCKDOWN : strike.stagger, "hit");
      // Shoved away from the attacker; movement keeps it out of walls.
      if (t.melee) {
        const d = Math.max(1e-6, reach.distance);
        // Battering Ram (ADR-0059): the player's hits shove harder.
        const push = KNOCKBACK_SPEED * (f.player ? knockbackScale(ctx.state.domain.progression.perks) : 1);
        t.melee.knock = { x: ((t.position.x - f.position.x) / d) * push, z: ((t.position.z - f.position.z) / d) * push, time: KNOCKBACK_TIME };
      }
    }
    if (t.player) threaten(ctx, "damage", f.id);
  }
  // Her blow on a parked car smashes it (ADR-0116 stage 8d2).
  if (f.player && !parried) strikeParked(ctx, eye, facing, range, profile.arc);
  ctx.bus.emit("MeleeStrike", { entityId: f.id, strike: f.melee.strike, hits });
  alertNearbyGangers(ctx, chestOf(f), weapon.alertRadius, f);
  if (hits > 0) disturb(ctx, "fight", f.position, FIGHT_NOISE, f.id);
  return parried;
};

/**
 * A fist fighter's guard (ADR-0125 stage 4a): up while it stands between its blows and the player
 * winds up one that reaches it (her weapon's range and arc, as `land`); down for its own swing or
 * when staggered. An NPC only blocks: no parry window, so her quick jabs are not parried each time.
 */
const npcGuard = (ctx: SimContext, f: Fighter, profile: MeleeProfile): void => {
  const m = f.melee;
  const p = ctx.world.with("player", "melee", "combatant").first;
  const own = p?.combatant.stats;
  // Her blow's own reach: a kick's is longer than a fist's (ADR-0125 4b1).
  const reach = p && own?.melee && f.body ? strikeRange(own, strikeOf(own.melee, p.melee.strike, p.melee.move)) : 0;
  const aimed =
    !!p && p.melee.phase === "windup" && !!meleeReach({ x: p.position.x, z: p.position.z, yaw: p.yaw }, f.position.x, f.position.z, f.body?.radius ?? 0, reach, p.combatant.stats?.melee?.arc ?? 0);
  m.guard = aimed && m.phase === "idle" && m.stagger === 0 && profile.block.melee < 1;
  m.parry = 0;
};

/** A blow she starts now is a kick (ADR-0125 4b1): in the air, or on the ground at a sprint. */
export const kicks = (f: Entity, profile: MeleeProfile): boolean => {
  if (!profile.kick) return false;
  const v = f.velocity;
  return f.fall !== undefined || (!!v && Math.hypot(v.x, v.z) >= KICK_MIN_SPEED);
};

/**
 * The player's attack button: a swing from idle, the next one of the combo while it lasts. With a
 * heavy blow in the profile (the fists, ADR-0125 4b1) a press starts a swing and the button held
 * HEAVY_HOLD from it brings the heavy blow; without, holding it repeats the combo (ADR-0019).
 */
const handlePlayer = (ctx: SimContext, f: Fighter, profile: MeleeProfile, pressed: boolean): void => {
  const m = f.melee;
  const c = f.combatant;
  if (m.phase !== "idle" || m.stagger > 0 || m.guard || c.holstered || c.drawing > 0) return;
  const heavy = !!profile.heavy && (m.hold ?? 0) >= HEAVY_HOLD;
  if (!heavy && !(profile.heavy ? pressed : ctx.input.fire) && !m.queued) return;
  // From a blow the fists count as a melee weapon drawn, for FIST_COMBAT_TIME after the last one (ADR-0125 p. 3a).
  c.fistFight = FIST_COMBAT_TIME;
  if (heavy && profile.heavy) {
    // The hold starts over: held on, the next heavy blow comes once this one is over.
    m.hold = (m.hold ?? 0) - HEAVY_HOLD;
    startSwing(ctx, f.id, m, profile, 0, profile.heavy.windup, "heavy");
    return;
  }
  const move = kicks(f, profile) ? "kick" : undefined;
  const strike = nextStrike(profile, m.strike, m.combo);
  startSwing(ctx, f.id, m, profile, strike, strikeOf(profile, strike, move).windup, move);
};

/**
 * Melee after `weapon` and before `combat` (ADR-0019): ticks stagger, parry and swing timers
 * of every fighter (NPCs in local time), lands swings at the end of their windup, chains the
 * player's combo and starts the player's swings. NPC swings are started by the AI.
 */
export const meleeSystem: System = {
  name: "melee",
  run(ctx) {
    const enemyDt = ctx.dt * worldTimeScale(ctx);
    const frozen = playerHeld(ctx);
    for (const f of inCreationOrder(ctx.world.with("melee", "combatant"))) {
      const m = f.melee;
      const dt = f.player ? ctx.dt : enemyDt;
      if (f.combatant.fistFight) f.combatant.fistFight = Math.max(0, f.combatant.fistFight - dt);
      m.stagger = Math.max(0, m.stagger - dt);
      if (m.stagger === 0) m.stunned = false;
      m.parry = Math.max(0, m.parry - dt);
      m.parryCooldown = Math.max(0, m.parryCooldown - dt);
      m.knock.time = Math.max(0, m.knock.time - dt);
      // Its own melee weapon, or the fists of an NPC whose gun ran dry (ADR-0125 stage 4a).
      const weapon = meleeWeaponOf(f);
      const profile = weapon?.melee;
      // Switching to a gun, holstering, a conversation, death, both hands on a ladder or a takedown end any swing.
      if (!weapon || !profile || f.combatant.holstered || (f.health?.current ?? 1) <= 0 || (f.player && frozen) || f.climb || f.mantle || incapacitated(ctx, f)) {
        toIdle(f);
        m.combo = 0;
        continue;
      }
      // A new press of the attack button, and how long it is held (the heavy blow's, ADR-0125 4b1).
      const pressed = !!f.player && ctx.input.fire && !((m.hold ?? 0) > 0);
      if (f.player && profile.heavy) m.hold = ctx.input.fire ? (m.hold ?? 0) + dt : 0;
      else delete m.hold;
      if (m.phase === "windup") {
        m.timer -= dt;
        if (m.timer <= TIME_EPSILON && !land(ctx, f, weapon, profile)) {
          m.phase = "recovery";
          m.timer = strikeOf(profile, m.strike, m.move).recovery;
        }
      } else if (m.phase === "recovery") {
        m.timer -= dt;
        // The button pressed (held, without a heavy blow) in the recovery buffers the next swing.
        if (f.player && (profile.heavy ? pressed : ctx.input.fire)) m.queued = true;
        if (m.timer <= TIME_EPSILON) {
          m.phase = "idle";
          m.timer = 0;
          // The finisher, a heavy blow and a kick close the combo; anything earlier leaves a window for the next swing.
          m.combo = !m.move && m.strike < profile.combo.length - 1 ? profile.comboWindow : 0;
          delete m.move;
        }
      } else {
        m.combo = Math.max(0, m.combo - dt);
      }
      if (f.player) handlePlayer(ctx, f, profile, pressed);
      else if (weapon.id === "fists") npcGuard(ctx, f, profile);
    }
  },
};
