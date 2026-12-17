import {
  type AwarenessState,
  CIVILIAN_SIGHT,
  type CrimeKind,
  type EntityId,
  type FactionId,
  HEAT_REINFORCEMENTS,
  type HeatState,
  INTIMIDATED_SECONDS,
  INTIMIDATE_CONE,
  INTIMIDATE_RANGE,
  SECURITY_ENEMY,
  type Vec3,
  WITNESS_CALL_SECONDS,
  type WitnessChannel,
  angleTo,
  cameraSpotScale,
  ZONE_ACCESS,
  contractKind,
  factionStance,
  heatAtLeast,
  heatContact,
  heatLost,
  reportCrime,
  tickHeat,
} from "@seki/core";
import { SECURITY_ENTRIES } from "../content/devices";
import type { Entity, WitnessCall } from "../world/components";
import type { Offence, SimContext, StreetDisturbance, System } from "../world/context";
import { weaponShown } from "../world/player-weapon";
import { reinforcementEntity, securityKey } from "../world/reinforcements";
import { crewKeys } from "../world/police-crew";
import { chaseGoal } from "../world/police-chase";
import { crewWitness, unitSees } from "./police-sight";
import { droneSees } from "./scout-drone-system";
import { locatedCar } from "../world/vehicle/police-car";
import { patrolSighted } from "../world/police-patrol";
import { enemyScalingIn } from "../world/enemy-scaling";
import { chestOf, clearSight, eyeOf } from "../world/hitscan";
import { inCreationOrder } from "../world/ordering";
import { codeKnown } from "../world/hook-tracker";
import { disturb, noteAlarm, noteDetected } from "../world/street";
import { applyReputationCause } from "../world/domain-ops";
import { incapacitated } from "../world/takedown";
import { coveredFrom, inZone } from "../world/disguise";
import { difficultyOf } from "../world/difficulty";
import { detectionPaceOf } from "../world/progression-ops";
import { worldTimeScale } from "./ability-system";
import { COWER_RADIUS, scare } from "./ai/civilian-ai-system";
import { effectiveAggroRange, enemySees, giveLead } from "./ai/ganger-perception";
import { gangCamera, gangWitnesses, tipOff } from "./gang-witness";
import { weatherSightShare } from "./ai/weather-sight";

/**
 * Cameras (ADR-0029): they see `CAMERA_RANGE` metres in a cone of `CAMERA_CONE` either side of
 * their facing. A crime in view is reported at once; the player in a watched no-go zone fills
 * the spot meter in `CAMERA_SPOT_SECONDS` and then raises the alarm, again after
 * `CAMERA_REPORT_COOLDOWN` if still there.
 */
export const CAMERA_RANGE = 16;
export const CAMERA_CONE = 0.6;
export const CAMERA_SPOT_SECONDS = 1;
export const CAMERA_REPORT_COOLDOWN = 10;
/** A camera's alarm is heard this far; the guards of its faction this close come to look. */
export const CAMERA_ALARM_RADIUS = 20;
/** The security of a reported crime's district this close to it comes to look. */
export const REPORT_LEAD_RADIUS = 50;
/**
 * Reinforcements (ADR-0029): one every `REINFORCE_INTERVAL` seconds until the heat's number is
 * there, at an entry between `SPAWN_MIN` and `SPAWN_MAX` metres from the player, never in view
 * (in front within `VIEW_HALF_ANGLE` with a clear line). With the heat gone they leave once out
 * of sight and at least `SPAWN_MIN` away.
 */
export const REINFORCE_INTERVAL = 4;
export const SPAWN_MIN = 12;
export const SPAWN_MAX = 60;
export const VIEW_HALF_ANGLE = 1.2;
/** With no entry out of sight, the next look for one waits this long (seconds). */
const ENTRY_RETRY = 1;
/** Searchers spread around the last known position this far. */
const SEARCH_SPREAD = 4;

/**
 * Whose security a place belongs to: Tessen's in every district (ADR-0116 question 3, user's
 * decision 13.12). The Hebi stay a gang with territories (ADR-0091) and answer no witness's call.
 */
export const securityAt = (_ctx: SimContext, _at: Vec3): FactionId => "tessen";

/** Does this camera see the point right now (working, in its cone and range, nothing in between)? */
export const cameraSeesPoint = (ctx: SimContext, cam: Entity, p: Vec3): boolean => {
  const d = cam.device;
  if (!d || d.kind !== "camera" || d.broken > 0 || (cam.hackFx?.blind ?? 0) > 0) return false;
  if (Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z) > CAMERA_RANGE) return false;
  if (Math.abs(angleTo({ x: cam.position.x, z: cam.position.z, yaw: cam.yaw }, p.x, p.z)) > CAMERA_CONE) return false;
  return clearSight(ctx.world, cam.position, p);
};

/** Does this camera see the player right now? */
export const cameraSees = (ctx: SimContext, cam: Entity, player: Entity): boolean => cameraSeesPoint(ctx, cam, chestOf(player));

/** Is the point in front of the player and in plain sight (where the camera of the game looks)? */
export const inPlayerView = (ctx: SimContext, player: Entity, p: Vec3): boolean => {
  if (Math.abs(angleTo({ x: player.position.x, z: player.position.z, yaw: player.yaw }, p.x, p.z)) > VIEW_HALF_ANGLE) return false;
  return clearSight(ctx.world, eyeOf(player), { x: p.x, y: p.y + 1.25, z: p.z });
};

/** Does a civilian see the player (all round, close enough, nothing solid in between)? */
const civilianSees = (ctx: SimContext, c: Entity, player: Entity): boolean =>
  Math.hypot(player.position.x - c.position.x, player.position.z - c.position.z) <= CIVILIAN_SIGHT && clearSight(ctx.world, eyeOf(c), chestOf(player));

/** Does a member of the security see the player (its sight range, its cone until alerted, ADR-0069)? */
const patrolSees = (ctx: SimContext, g: Entity, player: Entity): boolean => {
  if (!g.ai || (g.hackFx?.blind ?? 0) > 0) return false;
  const stance = factionStance(ctx.state.domain.reputation, g.faction ?? "hebi");
  const sight = effectiveAggroRange(g.ai.aggroRange, stance) * weatherSightShare(ctx);
  const distance = Math.hypot(player.position.x - g.position.x, player.position.z - g.position.z);
  if (distance > sight || !clearSight(ctx.world, eyeOf(g), chestOf(player))) return false;
  return enemySees(g, player, distance, true, sight);
};

export const setHeat = (ctx: SimContext, heat: HeatState, force = false): void => {
  const before = ctx.state.domain.heat;
  if (heat === before && !force) return;
  ctx.state.domain = { ...ctx.state.domain, heat };
  if (force || heat.level !== before.level || heat.searching !== before.searching) {
    ctx.bus.emit("HeatChanged", {
      level: heat.level,
      previous: before.level,
      searching: heat.searching,
      lastKnown: heat.lastKnown ? { ...heat.lastKnown } : null,
      searchLeft: heat.searchLeft,
      ...(heat.faction ? { faction: heat.faction } : {}),
    });
  }
};

/** A crime reached the security: CrimeReported, the heat, and its people nearby go to look. */
export const report = (
  ctx: SimContext,
  crime: CrimeKind,
  channel: WitnessChannel,
  witnessId: EntityId,
  offenderId: EntityId,
  at: Vec3,
  victim?: EntityId,
): void => {
  ctx.bus.emit("CrimeReported", { crime, channel, witnessId, offenderId, at: { ...at } });
  chargeStreet(ctx, crime, victim);
  const faction = securityAt(ctx, at);
  setHeat(ctx, reportCrime(ctx.state.domain.heat, crime, faction, at), true);
  noteAlarm(ctx);
  const hunting = ctx.state.domain.heat.faction;
  if (hunting) sendSecurity(ctx, hunting, at);
};

/**
 * What a report costs the street (ADR-0070): one per incident (ADR-0029). Each reported assault
 * costs its own; the murder of a victim whose assaults were reported costs only the rest of a
 * murder (at most down to nothing), and its victim's account is then settled.
 */
const chargeStreet = (ctx: SimContext, crime: CrimeKind, victim: EntityId | undefined): void => {
  const charged = ctx.session.street.charged;
  const before = victim === undefined ? 0 : (charged.get(victim) ?? 0);
  const civilians = ctx.state.domain.reputation.civilians;
  applyReputationCause(ctx, { type: "crime-reported", crime, charged: before });
  if (victim === undefined) return;
  if (crime === "murder") charged.delete(victim);
  else charged.set(victim, before + ctx.state.domain.reputation.civilians - civilians);
};

/** The security of `faction` within `REPORT_LEAD_RADIUS` of `at` goes to look there. */
export const sendSecurity = (ctx: SimContext, faction: FactionId, at: Vec3): void => {
  tipOff(ctx, faction, at, REPORT_LEAD_RADIUS, at);
};

/**
 * The takedown of someone knocked out has reached the security (ADR-0065): its body brings no
 * second call. A corpse is its murder's (G-334, G-447): an assault's report (the knock-out of one
 * finished later, a lethal takedown phoned in by a bystander) leaves it to be found.
 */
const bodyReported = (ctx: SimContext, crime: CrimeKind, body: EntityId | undefined): void => {
  if (body === undefined) return;
  for (const b of ctx.world.with("downed")) if (b.id === body && (crime === "murder" || !b.downed.dead)) b.downed.reported = true;
};

/** The body was reported by whoever found it (ADR-0065): the calls about its takedown are not needed. */
export const dropBodyCalls = (ctx: SimContext, body: EntityId): void => {
  for (const c of ctx.world.with("civilian")) if (c.civilian.crowd?.call?.body === body) c.civilian.crowd.call = null;
};

/** Cancels the other calls about an incident that has just been reported. */
const dropCalls = (ctx: SimContext, incident: number): void => {
  for (const c of ctx.world.with("civilian")) if (c.civilian.crowd?.call?.incident === incident) c.civilian.crowd.call = null;
};

/** How a bystander takes a disturbance: a close shot floors it, the rest makes it run or look. */
const react = (ctx: SimContext, d: StreetDisturbance): void => {
  // Someone stopped by a body to wake it (ADR-0065) is not scared off by the sight of it.
  const helper = d.kind === "body" ? ctx.world.with("downed").entities.find((b) => b.id === d.sourceId)?.downed.finder : undefined;
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    if (c.id === d.sourceId || c.id === helper || (c.health?.current ?? 1) <= 0) continue;
    const distance = Math.hypot(c.position.x - d.at.x, c.position.z - d.at.z);
    if (distance > d.radius) continue;
    if (d.kind === "gunshot") scare(ctx, c, distance <= COWER_RADIUS ? "cowering" : "fleeing", d.at);
    else if (d.kind === "hack" || (d.kind === "alarm" && distance > d.radius / 2)) scare(ctx, c, "alarmed", d.at);
    else scare(ctx, c, "fleeing", d.at);
  }
};

/** A patrol of the security of the crime's place that saw the player commit it and phones it in. */
const patrolWitness = (ctx: SimContext, g: Entity, player: Entity, security: FactionId): boolean =>
  // Someone already fighting the player does not phone it in: it fights. Nor does one knocked out or dead.
  g.faction === security && !!g.ai && !g.ai.alerted && !g.unconscious && (g.health?.current ?? 1) > 0 && patrolSees(ctx, g, player);

/** A civilian that saw the player commit it and starts a call. */
const civilianWitness = (ctx: SimContext, c: Entity, player: Entity): boolean => {
  const mind = c.civilian?.crowd;
  // Background passers-by (ADR-0040) run like anyone but never phone it in: they are not saved. A
  // technician of a job reports to the job's alarm instead (ADR-0082 stage 3b, `sabotage-witness.ts`).
  return !c.passerby && !c.staff && !c.unconscious && (c.health?.current ?? 1) > 0 && !mind?.call && (mind?.scared ?? 0) <= 0 && civilianSees(ctx, c, player);
};

/**
 * Would a crime the player commits now at `at` have a witness (ADR-0029): a camera, a patrol of
 * the place's security or a civilian who would phone it in. The rule `witness` applies at the
 * end of the step, for the takedown's `witnessed` (ADR-0065).
 */
export const seenCommitting = (ctx: SimContext, player: Entity, at: Vec3): boolean => {
  const security = securityAt(ctx, at);
  for (const cam of ctx.world.with("device")) if (!gangCamera(cam, security) && cameraSees(ctx, cam, player)) return true;
  for (const g of ctx.world.with("ai")) if (patrolWitness(ctx, g, player, security)) return true;
  for (const c of ctx.world.with("civilian")) if (civilianWitness(ctx, c, player)) return true;
  return false;
};

/**
 * Who saw the player commit it: a camera or a patrol reports at once; otherwise every civilian
 * who saw it starts a call (the first through makes the report).
 */
const witness = (ctx: SimContext, o: Offence, player: Entity): void => {
  // The gangs see for themselves: no call, their tolerance lost (decision 2A of 16.12).
  gangWitnesses(ctx, o.crime, player);
  const security = securityAt(ctx, o.at);
  for (const cam of inCreationOrder(ctx.world.with("device"))) {
    if (!cameraSees(ctx, cam, player)) continue;
    noteDetected(ctx);
    // A gang's camera calls no police (decision 1A of 16.12): its people near it come to look.
    if (gangCamera(cam, security)) {
      tipOff(ctx, cam.device.faction, cam.position, CAMERA_ALARM_RADIUS, o.at);
      continue;
    }
    report(ctx, o.crime, "camera", cam.id, player.id, o.at, o.victim);
    bodyReported(ctx, o.crime, o.body);
    return;
  }
  const g = inCreationOrder(ctx.world.with("ai")).find((a) => patrolWitness(ctx, a, player, security));
  // A car taken before the eyes of a patrol car's crew of Tessen too (ADR-0116 stage 8a).
  const seer = g?.id ?? (o.carTheft ? crewWitness(ctx, player) : null);
  if (seer !== null) {
    report(ctx, o.crime, "patrol", seer, player.id, o.at, o.victim);
    // Its patrol car taken before Tessen's eyes (ADR-0116 §6): Tessen's people at once at heat 2.
    if (o.seenBySecurity !== undefined && (g?.faction ?? "tessen") === "tessen") setHeat(ctx, heatAtLeast(ctx.state.domain.heat, o.seenBySecurity), true);
    bodyReported(ctx, o.crime, o.body);
    return;
  }
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    if (!civilianWitness(ctx, c, player)) continue;
    scare(ctx, c, "fleeing", player.position);
    const m = c.civilian.crowd;
    if (!m) continue;
    m.call = {
      crime: o.crime,
      at: { ...o.at },
      incident: o.incident,
      left: WITNESS_CALL_SECONDS,
      ...(o.body === undefined ? {} : { body: o.body }),
      ...(o.victim === undefined ? {} : { victim: o.victim }),
    };
    ctx.bus.emit("WitnessCalling", { witnessId: c.id, crime: o.crime, duration: WITNESS_CALL_SECONDS });
  }
};

/** The player aims a drawn weapon at a civilian from close by: it drops the phone and cowers. */
const aimedAt = (player: Entity, c: Entity): boolean => {
  const w = player.combatant;
  if (!weaponShown(w)) return false;
  if (Math.hypot(c.position.x - player.position.x, c.position.z - player.position.z) > INTIMIDATE_RANGE) return false;
  return Math.abs(angleTo({ x: player.position.x, z: player.position.z, yaw: player.yaw }, c.position.x, c.position.z)) <= INTIMIDATE_CONE;
};

/** Calls in progress: cut off by the player's aim or a knock-out, through after WITNESS_CALL_SECONDS. */
const runCalls = (ctx: SimContext, player: Entity | null, dt: number): void => {
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    const mind = c.civilian.crowd;
    // Knocked out mid-call (ADR-0065): the phone goes quiet. Held in a takedown it waits on how
    // the hold ends: out cold it is cut off, broken free it carries on (G-141).
    if (incapacitated(ctx, c)) {
      if (c.unconscious && mind?.call) mind.call = null;
      continue;
    }
    // Only someone already shaken (a call, a scare) is scared off the phone: a calm passer-by walks on.
    if (player && mind && (mind.call || mind.state !== "calm") && aimedAt(player, c)) {
      scare(ctx, c, "cowering", player.position);
      const m = c.civilian.crowd;
      if (m) {
        m.call = null;
        m.scared = INTIMIDATED_SECONDS;
      }
      continue;
    }
    const call = mind?.call;
    if (!call) continue;
    call.left -= dt;
    if (call.left > 0) continue;
    callThrough(ctx, c.id, call, player);
  }
};

const callThrough = (ctx: SimContext, witnessId: EntityId, call: WitnessCall, player: Entity | null): void => {
  dropCalls(ctx, call.incident);
  report(ctx, call.crime, "civilian", witnessId, player?.id ?? 0, call.at, call.victim);
  bodyReported(ctx, call.crime, call.body);
};

/**
 * Calls in progress before a save (G-240): the crowd is not saved (ADR-0029), so each call goes
 * through now, as at its end, in the game saved from and in the loaded one alike; a save is no
 * way out of a report. One knocked out has none; one held in a takedown still has it (G-141).
 */
export const settleCalls = (ctx: SimContext): void => {
  const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    const call = c.civilian.crowd?.call;
    if (call && !c.unconscious) callThrough(ctx, c.id, call, player);
  }
};

const zoneActive = (ctx: SimContext, zone: NonNullable<NonNullable<Entity["device"]>["restricted"]>): boolean => {
  if (!zone.during) return true;
  const c = ctx.state.domain.contracts.active;
  // A door code from an observation hook (ADR-0034): the camera takes the player for staff.
  return c?.status === "active" && contractKind(c) === zone.during && !codeKnown(ctx);
};

/** Cameras watching no-go zones (ADR-0029): the spot meter, the alarm, the guards sent to look. */
const runCameras = (ctx: SimContext, player: Entity | null, dt: number, aware: Map<EntityId, { state: AwarenessState; level: number }>): void => {
  for (const cam of inCreationOrder(ctx.world.with("device"))) {
    const d = cam.device;
    if (d.kind !== "camera") continue;
    d.cooldown = Math.max(0, d.cooldown - dt);
    const zone = d.restricted;
    // The office staff's overalls belong in the office (ADR-0033): the camera takes her for staff.
    const inside = !!player && !!zone && zoneActive(ctx, zone) && !staffPass(ctx, d.faction) && inZone(zone, player.position);
    const sees = inside && !!player && cameraSees(ctx, cam, player);
    // The spot meter fills at the difficulty's pace (`awareness`, ADR-0066), slowed by Shadow and Ghost Signal (ADR-0059); it drains as ever.
    d.spot = Math.max(0, Math.min(1, d.spot + (sees ? (dt / CAMERA_SPOT_SECONDS) * detectionPaceOf(ctx) * cameraSpotScale(ctx.state.domain.progression.perks) : -dt * 0.5)));
    if (player && sees && d.spot >= 1 && d.cooldown === 0) {
      d.cooldown = CAMERA_REPORT_COOLDOWN;
      noteDetected(ctx);
      disturb(ctx, "alarm", cam.position, CAMERA_ALARM_RADIUS, cam.id);
      // A gang's camera only raises its alarm and tells its own people (decision 1A of 16.12).
      if (!gangCamera(cam, securityAt(ctx, player.position))) report(ctx, "trespass", "camera", cam.id, player.id, player.position);
      tipOff(ctx, d.faction, cam.position, CAMERA_ALARM_RADIUS, player.position);
    }
    const state: AwarenessState = d.spot >= 1 ? "alerted" : d.spot > 0 ? "suspicious" : "unaware";
    const last = aware.get(cam.id) ?? { state: "unaware", level: 0 };
    if (state !== last.state || Math.abs(d.spot - last.level) >= 0.25) {
      aware.set(cam.id, { state, level: d.spot });
      ctx.bus.emit("AwarenessChanged", { observerId: cam.id, state, level: d.spot, lastKnown: sees && player ? { ...player.position } : null });
    }
  }
};

/** A disguise of the camera's faction whose role belongs in its no-go zones (ADR-0033). */
export const staffPass = (ctx: SimContext, faction: FactionId): boolean => {
  const role = ctx.state.domain.disguise.role;
  return role !== null && ZONE_ACCESS[role] && coveredFrom(ctx, faction);
};

/** Does anyone of the hunting security see the player (contact)? Not while her disguise holds against them (ADR-0033). */
const hunterContact = (ctx: SimContext, faction: FactionId, player: Entity): boolean => {
  if (coveredFrom(ctx, faction)) return false;
  for (const g of ctx.world.with("ai")) if (g.faction === faction && g.ai.sees) return true;
  // Tessen's patrol cars are its eyes on the street (ADR-0116 stage 4), so are its units on calls with their crews in (stage 6b), and its scout drones (7b).
  if (faction === "tessen" && (patrolSighted(ctx.world) || unitSees(ctx, player) || droneSees(ctx, player))) return true;
  for (const cam of ctx.world.with("device")) if (cam.device.faction === faction && cameraSees(ctx, cam, player)) return true;
  return false;
};

/** An entry out of the player's sight, nearest to where the search is (ties: table order). */
const entryFor = (ctx: SimContext, player: Entity, near: Vec3): Vec3 | null => {
  let best: Vec3 | null = null;
  let bestD = Infinity;
  for (const p of SECURITY_ENTRIES) {
    if (!ctx.streamer.isLoaded(ctx.streamer.chunkIdAt(p))) continue;
    const d = Math.hypot(p.x - player.position.x, p.z - player.position.z);
    if (d < SPAWN_MIN || d > SPAWN_MAX || inPlayerView(ctx, player, p)) continue;
    const toSearch = Math.hypot(p.x - near.x, p.z - near.z);
    if (toSearch < bestD) {
      best = p;
      bestD = toSearch;
    }
  }
  return best;
};

/** Where one searcher looks: around the last known position, spread by which of the heat's it is (G-179). */
const searchPoint = (heat: HeatState, n: number): Vec3 | null => {
  const at = heat.lastKnown;
  if (!at) return null;
  const a = n * 2.4;
  return { x: at.x + Math.sin(a) * SEARCH_SPREAD, y: at.y, z: at.z + Math.cos(a) * SEARCH_SPREAD };
};

/** The heat's reinforcements: brought in out of sight while the heat is up, sent home after. */
const runReinforcements = (ctx: SimContext, player: Entity | null, dt: number): void => {
  const heat = ctx.state.domain.heat;
  // The bodies of theirs (G-193), and those knocked out alive with their mind still on (G-196),
  // neither count, nor search, nor go home: only the ones on their feet do.
  // A patrol car's crew out of it (ADR-0116 stage 5b) is Tessen's: it counts and searches with Tessen's heat only,
  // and goes back in with its car, not home (with no heat, or another faction's).
  const crew = crewKeys(ctx.session.police);
  const tessenHunts = heat.level > 0 && heat.faction === "tessen";
  const all = inCreationOrder(ctx.world.with("security"));
  const live = all.filter((e) => !!e.ai && !e.downed && (tessenHunts || !crew.has(securityKey(e.security))));
  const watch = ctx.session.watch;
  watch.reinforce = Math.max(0, watch.reinforce - dt);
  if (heat.level === 0 || !heat.faction) {
    for (const e of live) {
      const far = !player || Math.hypot(e.position.x - player.position.x, e.position.z - player.position.z) >= SPAWN_MIN;
      if (!e.ai?.alerted && far && (!player || !inPlayerView(ctx, player, e.position))) ctx.world.remove(e);
    }
    // All gone home: the next heat counts its own from 1 (G-179), after those of the bodies left lying.
    const left = ctx.world.with("security").entities;
    if (left.every((e) => !e.ai || e.downed)) watch.sent = Math.max(0, ...left.map((e) => e.security.n));
    return;
  }
  // The searchers keep combing the area around the last known position.
  for (const e of live) {
    const p = searchPoint(heat, e.security.n);
    if (p && e.ai && !e.ai.alerted && !e.ai.lastKnown) giveLead(e, p);
  }
  const type = SECURITY_ENEMY[heat.faction];
  if (!player || !type || live.length >= HEAT_REINFORCEMENTS[heat.level] || watch.reinforce > 0) return;
  // Tessen's support comes by car where one gets to her (ADR-0116 stage 6b, the user's decision of 13.12): none on foot; look again in a second.
  if (heat.faction === "tessen" && heat.lastKnown && chaseGoal(player.position, heat.lastKnown)) {
    watch.reinforce = ENTRY_RETRY;
    return;
  }
  const at = entryFor(ctx, player, heat.lastKnown ?? player.position);
  // No entry out of sight right now: look again in a second, not every step.
  if (!at) {
    watch.reinforce = ENTRY_RETRY;
    return;
  }
  // The difficulty brings them in more or less often (`reinforce`, ADR-0066).
  watch.reinforce = REINFORCE_INTERVAL / difficultyOf(ctx).reinforce;
  watch.sent += 1;
  const g = reinforcementEntity(ctx.streamer.takeId(), watch.sent, ctx.tick, type, at, enemyScalingIn(ctx));
  if (g.ai) g.ai.lastKnown = heat.lastKnown ? { ...heat.lastKnown } : { ...player.position };
  ctx.world.add(g);
};

/**
 * Nobody of the hunters sees her: Tessen hunting her still has contact with its patrol car she took
 * while its locator runs (ADR-0116 §6: 30 s), where the car is; else the search begins.
 */
const locatorContact = (ctx: SimContext, heat: HeatState): HeatState => {
  const car = heat.faction === "tessen" ? locatedCar(ctx.world) : null;
  return car ? heatContact(heat, car) : heatLost(heat);
};

/**
 * The street at the end of the step (ADR-0028, ADR-0029): the crowd takes the step's noise,
 * the player's crimes find their witnesses (camera and patrol at once, civilians after a call),
 * cameras watch their no-go zones, and the heat follows contact: search, drop, reinforcements.
 * After the death system, so a kill and its witnesses share a step. No randomness.
 */
export const createCrimeSystem = (): System => {
  const aware = new Map<EntityId, { state: AwarenessState; level: number }>();
  return {
    name: "crime",
    run(ctx) {
      const street = ctx.session.street;
      const disturbances = street.disturbances.splice(0);
      const offences = street.offences.splice(0);
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      const dt = ctx.dt * worldTimeScale(ctx);
      for (const d of disturbances) react(ctx, d);
      if (player) for (const o of offences) witness(ctx, o, player);
      runCalls(ctx, player, dt);
      runCameras(ctx, player, dt, aware);
      let heat = tickHeat(ctx.state.domain.heat, ctx.dt);
      if (heat.level > 0 && heat.faction && player) heat = hunterContact(ctx, heat.faction, player) ? heatContact(heat, player.position) : locatorContact(ctx, heat);
      setHeat(ctx, heat);
      runReinforcements(ctx, player, ctx.dt);
      const cameras = new Set(ctx.world.with("device").entities.map((e) => e.id));
      for (const id of [...aware.keys()]) if (!cameras.has(id)) aware.delete(id);
    },
  };
};
