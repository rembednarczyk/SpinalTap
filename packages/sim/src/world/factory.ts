import { ENEMY_TYPES, SABOTAGE, type EnemyTypeId, MOST_AVOIDED, sightOf, type EntityId, type EntitySnapshot, type GunSnapshot, type Vec3, type WalkSnapshot, type WeaponId, npcBand, npcBurst, npcWeapon } from "@seki/core";
import { PLAYER_SPAWN } from "../content/district-m0";
import { SNIPER_PERCHES } from "../content/tessen-w3";
import type { ActorDef, ActorSpawn, StaticProp } from "../content/builders";
import { BODY_RADIUS } from "../content/walker-size";
import { castViewOf } from "../content/cast";
import { type DeviceDef, deviceView } from "../content/devices";
import { DOOR_CLOSE_DELAY } from "../content/doors";
import { SCHEDULES } from "../content/schedules";
import { aabbFromCenter } from "./collision";
import { type PrismDef, boundsOfPrisms, isConvex, prismsAt } from "./prism";
import type { Combatant, Entity, MeleeState, WalkProgress } from "./components";
import { isEnforcer } from "./enforcer";
import { bodySnapshotOf } from "./bodies";
import { type EnemyScaling, enemyMaxHp, gradeEnemy } from "./enemy-grade";
import { applyMotion, withMotion } from "./stance-snapshot";
import { planIndexOf, restorePlan } from "./plan-swap";

export const BODY = { radius: BODY_RADIUS, height: 1.8 } as const;

export const GANGER_MAX_HP = 80;
export const PLAYER_MAX_HP = 100;

/** Allocates entity ids in creation order, which is fixed by the content tables. */
export class IdAllocator {
  private next: EntityId = 1;
  take(): EntityId {
    return this.next++;
  }
}

export const actor = (id: EntityId, spawn: ActorSpawn): Entity => ({
  id,
  key: spawn.key,
  position: spawn.position,
  prevPosition: spawn.position,
  yaw: spawn.yaw,
  prevYaw: spawn.yaw,
  pitch: 0,
  body: BODY,
});

export const at = (p: Vec3): Pick<Entity, "position" | "prevPosition" | "yaw" | "prevYaw" | "pitch"> => ({
  position: p,
  prevPosition: p,
  yaw: 0,
  prevYaw: 0,
  pitch: 0,
});

export const isDead = (flags: readonly string[], key: string): boolean => flags.includes(`dead:${key}`);

/** A combatant standing idle: no swing, no guard, not staggered. */
export const idleMelee = (): MeleeState => ({ phase: "idle", timer: 0, strike: 0, combo: 0, queued: false, stagger: 0, guard: false, parry: 0, parryCooldown: 0, knock: { x: 0, z: 0, time: 0 } });

/** The player; `maxHp` is her stats' (`playerStatsOf`), so a loaded game heals to it before her first step (G-888). */
export const playerEntity = (id: EntityId, maxHp = PLAYER_MAX_HP): Entity => ({
  ...actor(id, PLAYER_SPAWN),
  player: true,
  view: { kind: "heroine" },
  velocity: { x: 0, y: 0, z: 0 },
  health: { current: maxHp, max: maxHp },
  // Armed from the domain by syncPlayerWeapon.
  combatant: { weapon: null, stats: null, slot: "secondary", loaded: 0, reloading: 0, cooldown: 0, holstered: false, drawing: 0, bloom: 0 },
  melee: idleMelee(),
  posture: { crouched: false, amount: 0, prevAmount: 0, sprinting: false, aiming: false, aim: 0, prevAim: 0 },
});

/** Reach of a ladder's grab points, metres. */
const LADDER_REACH = 1.1;

/** Reach of a crawl's mouth, metres. */
const CRAWL_REACH = 1.4;
/** From the mouth's floor only: W-3's wing walls stand 1.35 m over it, within the usual 1.6 m (G-930). */
const CRAWL_REACH_Y = 0.6;

/** Reach of a lift's call button, metres. */
const BUTTON_REACH = 3;

/**
 * The convex parts of a solid prop (ADR-0043): its own `prisms`, or a building's outline when
 * that is convex. A concave outline without parts is a content error: the importer splits it.
 */
const prismDefsOf = (prop: StaticProp): readonly PrismDef[] | null => {
  if (prop.prisms) return prop.prisms;
  if (prop.view.kind !== "building") return null;
  if (!isConvex(prop.view.outline)) throw new Error(`building outline at ${prop.center.x},${prop.center.z} is concave: give its convex prisms`);
  return [{ points: prop.view.outline, bottom: 0, top: prop.view.height }];
};

export const propEntity = (id: EntityId, prop: StaticProp, chunk: string): Entity => {
  const e: Entity = { id, ...at(prop.center), view: prop.view, chunk };
  // A building of the map is drawn as scenery (ADR-0045): the entity is its solid alone.
  if (prop.scenery) delete e.view;
  if (prop.seeThrough) e.seeThrough = true;
  if (prop.sightThrough) e.sightThrough = true;
  if (prop.bodyOnly) e.bodyOnly = true;
  if (prop.noFoothold) e.noFoothold = true;
  if (prop.hide) e.hide = prop.hide;
  if (prop.parked && prop.view.kind === "vehicle") e.parkedCar = { place: prop.parked.place, model: prop.view.model, tint: prop.view.tint, yaw: prop.parked.yaw };
  const parts = prop.solid ? prismDefsOf(prop) : null;
  if (parts) {
    e.prisms = prismsAt(parts, prop.center);
    e.solid = boundsOfPrisms(e.prisms);
  } else if (prop.solid && prop.view.kind === "block") {
    e.solid = aabbFromCenter(prop.center, prop.view.size);
    if (prop.view.slope) e.slope = prop.view.slope;
  }
  const m = prop.mechanism;
  if (m?.kind === "platform" && e.solid) {
    // At rest where the platform stands (Alchemia's at the hall's floor, its second of three levels).
    const top = e.solid.max.y;
    const target = m.levels.reduce((best, y, i) => (Math.abs(y - top) < Math.abs((m.levels[best] ?? 0) - top) ? i : best), 0);
    e.elevator = { key: m.key, levels: m.levels, speed: m.speed, target, settled: false };
    e.velocity = { x: 0, y: 0, z: 0 };
  } else if (m?.kind === "gate" && e.solid) {
    e.gate = { elevator: m.elevator, level: m.level, closed: e.solid, travel: m.travel };
    e.velocity = { x: 0, y: 0, z: 0 };
  } else if (m?.kind === "door" && e.solid) {
    const d = m.door;
    e.door = { key: `${d.key}#${m.leaf}`, door: d.key, closed: e.solid, slide: m.slide, sensor: d.at, open: 0, idle: DOOR_CLOSE_DELAY, ...(d.lock ? { lock: d.lock } : {}) };
    // A sealed door never moves: a static solid, so the AI's ground raster sees it as a wall.
    if (d.lock?.kind !== "sealed") e.velocity = { x: 0, y: 0, z: 0 };
  } else if (m?.kind === "shuttle" && e.solid) {
    e.shuttle = { key: m.key, base: e.solid, axis: m.axis, travel: m.travel, period: m.period, phase: m.phase, pause: m.pause };
    // Moving: the AI's ground raster leaves it out, as it does a lift's platform.
    e.velocity = { x: 0, y: 0, z: 0 };
  } else if (m?.kind === "door-panel") {
    e.doorPanel = m.door;
  } else if (m?.kind === "button") {
    // Hung about 1.2 m above its level's floor: the interaction's height check keeps it to that level.
    e.interactable = { kind: "elevator", elevator: { key: m.elevator, level: m.level }, dialogueId: m.elevator, prompt: "prompt.elevator", radius: BUTTON_REACH };
  } else if (m?.kind === "ladder") {
    e.ladder = m.ladder;
  } else if (m?.kind === "ladder-end") {
    // A grab point is a place, not a thing: nothing to draw.
    delete e.view;
    e.interactable = {
      kind: "ladder",
      ladder: { key: m.ladder, end: m.end },
      dialogueId: m.ladder,
      prompt: m.end === "bottom" ? "prompt.ladder.up" : "prompt.ladder.down",
      radius: LADDER_REACH,
    };
  } else if (m?.kind === "crawl") {
    // A crawl's mouth is a place too.
    delete e.view;
    e.interactable = { kind: "crawl", crawl: { to: m.to, yaw: m.yaw }, dialogueId: "", prompt: "prompt.culvert", radius: CRAWL_REACH, reachY: CRAWL_REACH_Y };
  }
  return e;
};

/** An NPC with a full magazine of `weapon`, fired through the weapon's NPC profile. */
export const npcCombatant = (weapon: WeaponId): Combatant => {
  const stats = npcWeapon(weapon);
  return { weapon, stats, uid: null, slot: stats.slot, loaded: stats.magazine, reloading: 0, cooldown: 0, holstered: false, drawing: 0, bloom: 0 };
};

/** Distance from which an NPC with a melee weapon starts its swing; null for firearms. */
export const meleeAttackRange = (weapon: WeaponId): number | null => {
  const stats = npcWeapon(weapon);
  return stats.melee ? stats.range * 0.8 : null;
};

/**
 * Where an NPC with a gun opens fire: the far end of its weapon's band (ADR-0089 stage 2: shotgun
 * 10 m, SMG 15, pistol 20, rifle 24); with none, `preferred`, but never past 90% of what its weapon
 * reaches. A shot past the range is lost, so a shotgun (12 m) fired from the default 15 m never hit (G-917).
 */
const gunAttackRange = (weapon: WeaponId, preferred: number): number => npcBand(weapon)?.max ?? Math.min(preferred, npcWeapon(weapon).range * 0.9);

/** The near end of its weapon's band (ADR-0089 stage 2) and its burst (stage 3), when it has a band. */
const bandOf = (weapon: WeaponId): { keepOff?: number; burst?: number } => {
  const band = npcBand(weapon);
  return band ? { keepOff: band.min, burst: npcBurst(weapon) } : {};
};

/** A Hebi ganger; weapon, outfit and loot come from its enemy type (ADR-0015). */
export const gangerEntity = (
  id: EntityId,
  spawn: ActorSpawn,
  tag: string | null,
  maxHp: number,
  chunk: string,
  victim?: string,
  type: EnemyTypeId = "hebi_ganger",
): Entity => {
  const def = ENEMY_TYPES[type];
  // Enforcers see through disguises (ADR-0033); the HUD marks them through the view.
  const byKey = isEnforcer(spawn.key, id, def.faction);
  const enforcer = spawn.enforcer ?? byKey;
  const e: Entity = {
    ...actor(id, spawn),
    chunk,
    view: { kind: "enemy", preset: def.faction === "tessen" ? "corpo" : "ganger", ...(enforcer ? { enforcer: true } : {}), ...castViewOf(spawn.key, spawn.key || `#${id}`) },
    faction: def.faction,
    enemy: { type },
    velocity: { x: 0, y: 0, z: 0 },
    health: { current: maxHp, max: maxHp },
    combatant: npcCombatant(def.weapon),
    melee: idleMelee(),
    // It sees as far as its type's profile (ADR-0069). A melee fighter has to close in: it attacks
    // from inside its weapon's reach. Tessen's guards (ADR-0024) fire their rifles from a little further out.
    ai: {
      home: spawn.position,
      aggroRange: sightOf(type).sight,
      attackRange: meleeAttackRange(def.weapon) ?? gunAttackRange(def.weapon, def.faction === "tessen" ? 20 : 15),
      ...bandOf(def.weapon),
      alerted: false,
      ...(victim ? { victim } : {}),
    },
  };
  if (tag) e.tag = tag;
  if (enforcer && e.ai) e.ai = { ...e.ai, enforcer: true };
  // A shift boss's post told not to see through disguises keeps its rank (G-907).
  else if (byKey && def.faction === "tessen" && e.ai) e.ai = { ...e.ai, boss: true };
  return e;
};

/** Index of the perch nearest to `p`. */
export const nearestPerch = (perches: readonly Vec3[], p: Vec3): number => {
  let best = 0;
  let bestD = Infinity;
  perches.forEach((q, i) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
};

/** A Tessen sniper (ADR-0024): an enemy without a behaviour tree, driven by the sniper system. */
export const sniperEntity = (id: EntityId, spawn: ActorSpawn, tag: string | null, maxHp: number, chunk: string, perches: readonly Vec3[] = SNIPER_PERCHES): Entity => {
  const def = ENEMY_TYPES.tessen_sniper;
  const e: Entity = {
    ...actor(id, spawn),
    chunk,
    view: { kind: "enemy", preset: "corpo", ...castViewOf(spawn.key, spawn.key || `#${id}`) },
    faction: def.faction,
    enemy: { type: "tessen_sniper" },
    velocity: { x: 0, y: 0, z: 0 },
    health: { current: maxHp, max: maxHp },
    combatant: npcCombatant(def.weapon),
    melee: idleMelee(),
    sniper: { perches, phase: "idle", timer: 0, perch: nearestPerch(perches, spawn.position) },
  };
  if (tag) e.tag = tag;
  return e;
};

/** Mika's health: as much as Oyaji, a little less than a guard. */
export const ESCORT_MAX_HP = 110;

/** The defector of an escort job (ADR-0024): a civilian who walks the route while Seki is near. */
export const escortEntity = (id: EntityId, key: string, route: readonly [Vec3, ...Vec3[]], chunk: string): Entity => ({
  ...actor(id, { key, position: route[0], yaw: Math.PI }),
  chunk,
  view: { kind: "npc", preset: "civilian", ...castViewOf(key, key) },
  faction: "civilians",
  velocity: { x: 0, y: 0, z: 0 },
  health: { current: ESCORT_MAX_HP, max: ESCORT_MAX_HP },
  escort: { route },
  // Mika, of the story (ADR-0119 E5): her corpse stays.
  keepCorpse: true,
});

/** Size of a hack job's terminal. */
const TERMINAL = { x: 0.7, y: 1.4, z: 0.5 } as const;

/** A hack job's terminal (ADR-0024): the interact key starts the hack. */
export const terminalEntity = (id: EntityId, key: string, foot: Vec3, chunk: string): Entity => ({
  id,
  key,
  chunk,
  ...at({ x: foot.x, y: foot.y + TERMINAL.y / 2, z: foot.z }),
  view: { kind: "block", size: TERMINAL, material: "glass" },
  interactable: { kind: "terminal", dialogueId: key, prompt: "prompt.terminal.hack", radius: 2 },
});

/**
 * The calibration core's terminal of the sabotage (ADR-0082): the key starts the virus upload. No
 * view of its own: the core's desk is baked in the hall's mesh and the renderer draws its screen.
 */
export const virusTerminalEntity = (id: EntityId, key: string, foot: Vec3, chunk: string): Entity => ({
  id,
  key,
  chunk,
  ...at({ x: foot.x, y: foot.y + TERMINAL.y / 2, z: foot.z }),
  // In reach from the whole upload's range, the camera's dead angle by the east rack included.
  interactable: { kind: "terminal", dialogueId: key, prompt: "prompt.upload-virus", radius: SABOTAGE.range },
});

export const actorEntity = (id: EntityId, def: ActorDef, chunk: string): Entity => {
  const e =
    def.kind === "ganger"
      ? def.enemy
        ? gangerEntity(id, def.spawn, def.spawn.tag, ENEMY_TYPES[def.enemy].hp, chunk, undefined, def.enemy)
        : gangerEntity(id, def.spawn, def.spawn.tag, GANGER_MAX_HP, chunk)
      : npcEntity(id, def, chunk);
  if (def.kind === "ganger" && def.territory && e.ai) e.ai = { ...e.ai, territory: def.territory };
  if (def.corpse === "keep") e.keepCorpse = true;
  const plan = SCHEDULES[def.spawn.key];
  if (plan) e.schedule = { def: plan, own: e.interactable ?? null, pose: null };
  return e;
};

const npcEntity = (id: EntityId, def: ActorDef & { kind: "npc" }, chunk: string): Entity => {
  const cast = castViewOf(def.spawn.key, def.spawn.key);
  const view = def.indoor ? { kind: "npc" as const, preset: def.preset, umbrella: false, ...cast } : { kind: "npc" as const, preset: def.preset, ...cast };
  const e: Entity = { ...actor(id, def.spawn), chunk, view, faction: def.faction };
  if (def.interactable) e.interactable = def.interactable;
  if (def.standIn) e.standIn = { view: { kind: "crowd", look: cast.look, umbrella: !def.indoor } };
  if (def.maxHp !== undefined) e.health = { current: def.maxHp, max: def.maxHp };
  if (def.bystander) {
    e.velocity = { x: 0, y: 0, z: 0 };
    e.civilian = { home: def.spawn.position };
  }
  return e;
};

/** A camera or a hackable device (ADR-0029). Not solid, no health: hacks switch it off for a while. */
export const deviceEntity = (id: EntityId, def: DeviceDef): Entity => ({
  id,
  key: def.key,
  chunk: def.chunk,
  position: def.position,
  prevPosition: def.position,
  yaw: def.yaw,
  prevYaw: def.yaw,
  pitch: 0,
  view: deviceView(def.kind),
  faction: def.faction,
  device: {
    kind: def.kind,
    network: def.network,
    faction: def.faction,
    ...(def.restricted ? { restricted: def.restricted } : {}),
    spot: 0,
    cooldown: 0,
    noise: 0,
    broken: 0,
  },
});

/** Size of a contract crate. */
const CRATE = { x: 0.9, y: 0.6, z: 0.6 } as const;

/** Size of the data module of an infiltration. */
const DATA = { x: 0.4, y: 0.12, z: 0.3 } as const;

/**
 * The crate of a retrieval contract, or the data of an infiltration (ADR-0024): picked up with
 * the interact key, no conversation.
 */
export const pickupEntity = (id: EntityId, key: string, position: Vec3, chunk: string, what: "crate" | "data" = "crate"): Entity => ({
  id,
  key,
  chunk,
  ...at(position),
  view: { kind: "block", size: what === "crate" ? CRATE : DATA, material: "glass" },
  interactable: { kind: "pickup", dialogueId: key, prompt: what === "crate" ? "prompt.pickup.crate" : "prompt.pickup.data", radius: 1.8 },
});

/**
 * A hostile NPC as it appears in the world: its level by its district's band (ADR-0059) and its
 * health, full, scaled by the difficulty's `npcHealth` (ADR-0066) and that level, its weapon's
 * damage by the level. Called on a freshly built entity, before any saved state goes back onto it
 * (that keeps its saved share of health).
 */
export const toughen = (e: Entity, s: EnemyScaling): Entity => {
  if (e.view?.kind !== "enemy" || !e.health) return e;
  e.baseHp = e.health.max;
  // Whole points, as the content gives them (110 × 1.2 is not quite 132 in floating point).
  const max = enemyMaxHp(e.health.max, s.npcHealth, gradeEnemy(e, s));
  e.health = { current: max, max };
  return e;
};

/**
 * Health of an enemy loaded from a save whose maximum then was `savedMax` (ADR-0066): the same
 * share of its maximum now, in whole points within 1..max, so a profile changed in between
 * applies to it too. Without a different maximum the saved health stays as it was.
 */
const restoredHealth = (health: NonNullable<Entity["health"]>, hp: number, savedMax: number): number =>
  savedMax === health.max || hp <= 0 ? hp : Math.min(health.max, Math.max(1, Math.round((health.max * hp) / savedMax)));

/**
 * An NPC's gun not at rest with a full magazine (G-185), else null; the player's magazine is in
 * the domain and her gun's timers in her stance (G-883).
 */
const gunOf = (e: Entity): GunSnapshot | null => {
  const c = e.combatant;
  if (!c || e.player || (c.loaded === c.stats?.magazine && c.reloading === 0 && c.drawing === 0 && c.bloom === 0)) return null;
  return { loaded: c.loaded, reloading: c.reloading, drawing: c.drawing, bloom: c.bloom };
};

/** The fight state of the saved entity `s` of `e` (G-185): its gun and, for a sniper, its aim. */
const withFight = (e: Entity, s: EntitySnapshot): EntitySnapshot => {
  const gun = gunOf(e);
  const armed = gun ? { ...s, gun } : s;
  const t = e.ai?.tactic;
  const tactic = t
    ? { ...armed, tactic: { shots: t.shots, side: t.side, stride: t.stride, rest: t.rest, ...(t.token ? { token: { ...t.token } } : {}), ...(t.cover ? { cover: { ...t.cover } } : {}) } }
    : armed;
  return e.sniper ? { ...tactic, sniper: { phase: e.sniper.phase, timer: e.sniper.timer, perch: e.sniper.perch } } : tactic;
};

/**
 * A ganger's stuck check (G-208), copied: the saved one and the live one never share a point. A
 * save holds no more than `MOST_AVOIDED` characters round which it repaths, the nearest ones.
 */
const walkSnapshotOf = (w: WalkProgress): WalkSnapshot => {
  const { x, z, since, unstickUntil, side, plan, chase, chaseNext } = w;
  const s = { x, z, since, unstickUntil, side, ...(chase ? { chase: { ...chase } } : {}), ...(chaseNext ? { chaseNext: { goal: { ...chaseNext.goal }, ready: chaseNext.ready } } : {}) };
  if (!plan) return s;
  const near = (a: Vec3) => Math.hypot(a.x - plan.from.x, a.z - plan.from.z);
  const avoid = plan.avoid.length > MOST_AVOIDED ? [...plan.avoid].sort((a, b) => near(a) - near(b)).slice(0, MOST_AVOIDED) : plan.avoid;
  return { ...s, plan: { from: { ...plan.from }, goal: { ...plan.goal }, avoid: avoid.map((a) => ({ ...a })) } };
};

const walkOf = (s: WalkSnapshot): WalkProgress => {
  const plan = s.plan ? { from: { ...s.plan.from }, goal: { ...s.plan.goal }, avoid: s.plan.avoid.map((a) => ({ ...a })) } : null;
  return { x: s.x, z: s.z, since: s.since, unstickUntil: s.unstickUntil, side: s.side, plan, chase: s.chase ? { ...s.chase } : null, chaseNext: s.chaseNext ? { goal: { ...s.chaseNext.goal }, ready: s.chaseNext.ready } : null };
};

/** The saveable state of a keyed entity. */
export const entitySnapshotOf = (e: Entity & { key: string }): EntitySnapshot => {
  // A toughened enemy (ADR-0066) keeps the maximum it had, for the share of it on load.
  const max = e.health && e.baseHp !== undefined && e.health.max !== e.baseHp ? e.health.max : null;
  const s: EntitySnapshot = {
    key: e.key,
    position: e.position,
    yaw: e.yaw,
    pitch: e.pitch,
    hp: e.health?.current ?? null,
    ...(max !== null ? { maxHp: max } : {}),
    cooldown: e.combatant?.cooldown ?? 0,
    alerted: e.ai?.alerted ?? false,
  };
  // A guard making the player out (G-174): the suspicion it has built up so far.
  const sure = e.ai?.suspicion ? { ...s, suspicion: e.ai.suspicion } : s;
  // Pinned in the world while its chunk sleeps (G-188): marked, with its time away.
  const pinned = e.ai?.away !== undefined ? { ...sure, away: e.ai.away } : sure;
  // A body (ADR-0065): knocked out or dead, where the player left it.
  const down = e.downed ? { ...pinned, downed: bodySnapshotOf(e.downed) } : pinned;
  // Getting up after a knockout (ADR-0125 etap 3c): it goes on doing nothing for as long.
  const lying = e.rising !== undefined ? { ...down, rising: e.rising } : down;
  // Its fight already in her style (ADR-0059 stage 6): a load does not count it again.
  const counted = e.fought ? { ...lying, fought: true as const } : lying;
  // Mid-fight (G-185): an NPC's gun and a sniper's aim go on as they were.
  const fighting = withFight(e, counted);
  // Walking (G-208): its stuck check goes on, so it takes the way around in the same step.
  const walking = e.walk ? { ...fighting, walk: walkSnapshotOf(e.walk) } : fighting;
  // Moving, mid-blow, the player crouched or mid-reload (G-883): it goes on in the same step.
  const body = withMotion(e, walking);
  // Looking for the player (ADR-0029): where, for how long, and how long out of sight.
  // A quickhack still running (G-882): a rebooted camera stays blind through a save.
  const fx = e.hackFx;
  const hacked = fx && (fx.pinged > 0 || fx.blind > 0 || fx.crippled > 0) ? { ...body, hackFx: { pinged: fx.pinged, blind: fx.blind, crippled: fx.crippled } } : body;
  // A daily plan waiting to change out of the player's sight (ADR-0108): it goes on waiting.
  const plan = planIndexOf(e.schedule);
  const kept = plan === undefined ? hacked : { ...hacked, plan };
  const ai = e.ai;
  // Done looking, it still has to turn back the way it faced (`keepFacing`, G-2079): `lost` below zero.
  if (!ai?.lastKnown) return ai?.lost !== undefined && ai.lost < 0 ? { ...kept, lost: ai.lost } : kept;
  return { ...kept, lastKnown: { ...ai.lastKnown }, search: ai.search ?? 0, lost: ai.lost ?? 0 };
};

/** Puts saved state back onto a freshly built entity. */
export const applyEntitySnapshot = (e: Entity, s: EntitySnapshot): void => {
  e.position = s.position;
  e.prevPosition = s.position;
  e.yaw = s.yaw;
  e.prevYaw = s.yaw;
  e.pitch = s.pitch;
  if (e.health && s.hp !== null) {
    // An enemy saved at another maximum (another `npcHealth`, ADR-0066): the base one unless saved.
    const savedMax = e.view?.kind === "enemy" ? (s.maxHp ?? e.baseHp ?? e.health.max) : e.health.max;
    e.health = { ...e.health, current: restoredHealth(e.health, s.hp, savedMax) };
  }
  if (e.combatant) e.combatant.cooldown = s.cooldown;
  if (s.fought) e.fought = true;
  restorePlan(e.schedule, s.plan);
  if (e.combatant && s.gun) {
    // No more than its own weapon holds: the weapon is the content's, not the save's.
    e.combatant.loaded = Math.min(s.gun.loaded, e.combatant.stats?.magazine ?? s.gun.loaded);
    e.combatant.reloading = s.gun.reloading;
    e.combatant.drawing = s.gun.drawing;
    e.combatant.bloom = s.gun.bloom;
  }
  // A perch the content no longer has: the sniper starts on the one it was built at.
  if (e.sniper && s.sniper && s.sniper.perch < e.sniper.perches.length) {
    e.sniper = { ...e.sniper, ...s.sniper, ...(s.sniper.phase === "aim" ? { relight: true as const } : {}) };
  }
  if (e.ai && s.walk) e.walk = walkOf(s.walk);
  applyMotion(e, s);
  if (e.ai) {
    e.ai.alerted = s.alerted;
    e.ai.lastKnown = s.lastKnown ? { ...s.lastKnown } : null;
    e.ai.search = s.search ?? 0;
    e.ai.lost = s.lost ?? 0;
    if (s.suspicion !== undefined) e.ai.suspicion = s.suspicion;
    if (s.away !== undefined) e.ai.away = s.away;
    // No longer a burst than its weapon's: the weapon is the content's, not the save's.
    if (s.tactic) {
      const { cover, ...rest } = s.tactic;
      e.ai.tactic = { ...rest, shots: Math.min(s.tactic.shots, e.ai.burst ?? s.tactic.shots), ...(s.tactic.token ? { token: { ...s.tactic.token } } : {}), ...(cover ? { cover: { ...cover } } : {}) };
      // Crouched behind its cover point (ADR-0089 stage 7a): its hitboxes and eye load so.
      if (cover) e.posture = { crouched: cover.crouch > 0.5, amount: cover.crouch, prevAmount: cover.crouch, sprinting: false, aiming: false, aim: 0, prevAim: 0 };
    }
  }
};
