import { type AwarenessState, DISGUISE_FACTION, type DomainState, type FactionStance, type SightProfile, TERRITORIES, type Vec3, angleTo, factionStance, gangTolerates, sightOf, standingOf } from "@seki/core";
import type { Entity } from "../../world/components";
import type { SimContext } from "../../world/context";
import { isDead } from "../../world/factory";
import { chestOf, clearShot, clearSight, eyeOf } from "../../world/hitscan";
import { SEARCH_PERIOD, SEARCH_SECONDS, isTheSpot, keepFacing, looksOnTheSpot, sweepOnTheSpot } from "../../world/look-around";
import { LEVEL_GAP } from "../../world/nav";
import { noteDetected } from "../../world/street";
import { coveredFrom } from "../../world/disguise";
import { disguisedSight } from "./disguise-sight";
import { weatherSightShare } from "./weather-sight";
import { detectionPaceOf } from "../../world/progression-ops";
import { sparesUnarmed } from "./ganger-restraint";
import { onCallCrew } from "../../world/police-on-call";

/*
 * What a ganger knows (ADR-0024, ADR-0029): sight of the player and of a victim, a guard's
 * suspicion, the last known position and the awareness the HUD shows. The behaviour tree in
 * ganger-ai-system.ts acts on it.
 */

/**
 * Sight of an enemy with the AI of a ganger (ADR-0069, from ADR-0024's guard): the profile of its
 * type (`ENEMY_TYPES[type].vision`). Unalerted it sees in a cone in front of it, a crouching
 * player only from `crouchSight` of its range, and anyone standing within `near` whatever its
 * facing (unless they crouch). Seeing fills its suspicion, faster the closer the player is; at 1
 * it raises the alarm. Out of sight the suspicion drains again. Alerted it sees all round.
 */
const SUSPICION_DECAY = 0.5;

/** The sight profile of an AI (a Hebi ganger's for anything untyped). */
export const visionOf = (g: Entity): SightProfile => sightOf(g.enemy?.type);

/** Whether a point `distance` m off is in the cone of `g` or close enough to be seen whatever its facing. */
export const inSightCone = (g: Entity, x: number, z: number, distance: number): boolean => {
  const v = visionOf(g);
  return distance <= v.near || Math.abs(angleTo({ x: g.position.x, z: g.position.z, yaw: g.yaw }, x, z)) <= v.cone;
};

/**
 * Whether an enemy notices the player this step (pure; the caller keeps the meter). `inSight` is
 * a clear line within `sight`, the range under the faction's stance. Alerted it needs no more.
 */
export const enemySees = (g: Entity, player: Entity, distance: number, inSight: boolean, sight: number): boolean => {
  if (!inSight) return false;
  if (g.ai?.alerted) return true;
  const v = visionOf(g);
  const crouched = (player.posture?.amount ?? 0) > 0.5;
  if (distance <= v.near && !crouched) return true;
  if (distance > sight * (crouched ? v.crouchSight : 1)) return false;
  return Math.abs(angleTo({ x: g.position.x, z: g.position.z, yaw: g.yaw }, player.position.x, player.position.z)) <= v.cone;
};

/** How much of the close-by pace is left at the far end of sight (ADR-0069, 18.11). */
const FAR_SHARE = 0.45;
/** A crouching player fills the meter this much as fast, beyond `near` (as in Cyberpunk 2077: under its nose crouching helps little). */
const CROUCH_PACE = 0.5;

/** Fills or drains the suspicion of `g` for this step; returns whether it believes its eyes (full). */
const suspect = (ctx: SimContext, g: Ganger, sees: boolean, distance: number, sight: number, timeScale: number, crouched: boolean): boolean => {
  // It fills at the difficulty's pace (`awareness`, ADR-0066), slowed by Shadow (ADR-0059) and by
  // crouching, less the farther she is, and drains as ever.
  const far = 1 - (1 - FAR_SHARE) * Math.min(1, distance / sight);
  const v = visionOf(g);
  const low = crouched && distance > v.near ? CROUCH_PACE : 1;
  const rate = sees ? v.suspicionRate * detectionPaceOf(ctx) * far * low : -SUSPICION_DECAY;
  g.ai.suspicion = Math.max(0, Math.min(1, (g.ai.suspicion ?? 0) + rate * ctx.dt * timeScale));
  return g.ai.suspicion >= 1;
};

/**
 * Last known position (ADR-0029). For `TRACK_GRACE` seconds after losing sight an alerted AI
 * still knows where the player went (it heard them); then it heads for the last position it
 * had. Arriving there (within `LEAD_ARRIVE`) without seeing the player, or after `GIVE_UP`
 * seconds of chasing a ghost, it stops fighting and looks around for `SEARCH_SECONDS`.
 */
export const TRACK_GRACE = 1.5;
export const LEAD_ARRIVE = 1.5;
export const GIVE_UP = 20;
export { SEARCH_SECONDS };
/**
 * The suspicion an AI searches with once it gives up a chase (G-295): half full, as the HUD shows
 * a search. Left full from the alarm, the first glimpse of the player alerted it again in one step.
 */
export const SEARCH_SUSPICION = 0.5;
/** AwarenessChanged goes out when the state changes or the level moves this much. */
export const AWARENESS_STEP = 0.25;

/** Seconds an unalerted AI has got nowhere on its way to its lead (G-1890): `search` below zero. */
const nowhereFor = (ai: Ganger["ai"]): number => Math.max(0, -(ai.search ?? 0));

/** One more step (`dt`) it got nowhere on its way to its lead (G-1890): past `GIVE_UP` of them it looks around where it is (`track`). */
export const gotNowhere = (ai: Ganger["ai"], dt: number): void => {
  ai.search = -(nowhereFor(ai) + dt);
};

/** The awareness the HUD shows for an AI (ADR-0029): state and level 0..1. */
export const awarenessOf = (ai: Ganger["ai"]): { state: AwarenessState; level: number } => {
  const suspicion = ai.suspicion ?? 0;
  if (ai.alerted) return (ai.lost ?? 0) > TRACK_GRACE ? { state: "searching", level: 0.75 } : { state: "alerted", level: 1 };
  if ((ai.search ?? 0) > 0) return { state: "searching", level: Math.max(0.5, suspicion) };
  if (ai.lastKnown) return { state: "suspicious", level: Math.max(0.4, suspicion) };
  if (suspicion > 0) return { state: "suspicious", level: suspicion };
  return { state: "unaware", level: 0 };
};

/** Where the AI is sent to look (a distraction, a camera, a trace, the heat): it walks there unless it is fighting. */
export const giveLead = (g: Entity, at: Vec3): void => {
  // Someone knocked out is told nothing (ADR-0065).
  if (!g.ai || g.ai.alerted || g.unconscious) return;
  const into = looksOnTheSpot(g) ? (g.ai.search ?? 0) % SEARCH_PERIOD : 0;
  keepFacing(g);
  g.ai.lastKnown = { x: at.x, y: at.y, z: at.z };
  // Sent to look where it stands and looks around already, it goes on with its sweep (G-2079), as at a shot (`lookAround`).
  const stays = arrivedAt(g, at) || (!!g.ai.keepsFloor && Math.abs(at.y - g.position.y) >= LEVEL_GAP);
  g.ai.search = into > 0 && stays && isTheSpot(g, at) ? SEARCH_SECONDS + into : 0;
};

/** A gang that wants the player dead looks for them harder. */
export const HOSTILE_AGGRO_MULTIPLIER = 1.5;

/** Aggro range under a given Hebi stance. */
export const effectiveAggroRange = (base: number, stance: FactionStance): number =>
  stance === "hostile" ? base * HOSTILE_AGGRO_MULTIPLIER : base;

export type Ganger = Entity & { ai: NonNullable<Entity["ai"]>; velocity: NonNullable<Entity["velocity"]> };

export interface Perception {
  player: Entity | null;
  distance: number;
  visible: boolean;
  /** It has her in sight this step, though maybe not sure yet (its suspicion still filling). */
  glimpsed: boolean;
}

/** What a ganger sent after an NPC knows about its victim. */
export interface VictimPerception {
  victim: Entity | null;
  distance: number;
  visible: boolean;
}

export const NO_VICTIM: VictimPerception = { victim: null, distance: Infinity, visible: false };

/** At its lead, on its floor: the spot under a gallery is not the one on it. */
const arrivedAt = (g: Entity, lead: Vec3): boolean =>
  Math.hypot(lead.x - g.position.x, lead.z - g.position.z) < LEAD_ARRIVE && Math.abs(lead.y - g.position.y) < LEVEL_GAP;

/**
 * Keeps the last known position and the search of one AI up to date (ADR-0029). Seen: the
 * player's position. Alerted out of sight: still tracked for `TRACK_GRACE`, then chased as it
 * was; reached (or chased for `GIVE_UP`) without contact, the AI stops fighting and searches.
 * Unalerted, it searches at its lead, or where it is after `GIVE_UP` seconds of getting nowhere
 * on the way (G-1890); a way there takes as long as it takes. A lead's search running out clears it,
 * after the last of its sweep on the spot, and so does the sight of her: whoever sees her unalerted
 * only watches her (G-2079). Returns the seconds this step took off a search that goes on.
 */
export const track = (ctx: SimContext, g: Ganger, player: Entity | null, visible: boolean, dt: number): number => {
  const ai = g.ai;
  if (ai.alerted) {
    if (visible && player) noteDetected(ctx);
    if (!player) return 0;
    ai.search = 0;
    if (visible) {
      ai.lost = 0;
      ai.lastKnown = { ...player.position };
      return 0;
    }
    // Below zero it was the way it faced before (`keepFacing`): a fight is not come back from to that.
    ai.lost = Math.max(0, ai.lost ?? 0) + dt;
    // Alerted without having seen the player (a hit, a shot, the hack's wave): it knows roughly where.
    if (ai.lost <= TRACK_GRACE || !ai.lastKnown) ai.lastKnown = { ...player.position };
    const lead = ai.lastKnown;
    if (ai.lost > TRACK_GRACE && (arrivedAt(g, lead) || ai.lost > GIVE_UP) && !ai.victim) {
      ai.alerted = false;
      ai.lost = 0;
      ai.search = SEARCH_SECONDS;
      ai.suspicion = Math.min(ai.suspicion ?? 0, SEARCH_SUSPICION);
    }
    return 0;
  }
  ai.lost = Math.min(0, ai.lost ?? 0);
  const lead = ai.lastKnown;
  if (!lead) return 0;
  const left = ai.search ?? 0;
  if (left > 0) {
    if (visible) {
      keepFacing(g);
      ai.lastKnown = null;
      ai.search = 0;
      return 0;
    }
    const onTheSpot = looksOnTheSpot(g);
    ai.search = Math.max(0, left - dt);
    if (ai.search > 0) return left - ai.search;
    if (onTheSpot) sweepOnTheSpot(g, left);
    ai.lastKnown = null;
    return 0;
  }
  if (arrivedAt(g, lead) || nowhereFor(ai) > GIVE_UP) ai.search = SEARCH_SECONDS;
  return 0;
};

/**
 * Whoever was sent after someone now dead (a lost protection's wave, an escort's ambush) is after
 * nobody (G-1889): it fights, gives up and goes back to its post as anyone does. Dropped here, every
 * step, and not where the job is lost: one waking or loaded is made anew after the same victim. One
 * whose victim is alive but away (asleep with its chunk) stays after it.
 */
export const forgetDeadVictims = (ctx: SimContext): void => {
  const { flags } = ctx.state.domain;
  for (const g of ctx.world.with("ai")) {
    if (g.ai.victim === undefined || !isDead(flags, g.ai.victim)) continue;
    const { victim: _victim, ...ai } = g.ai;
    g.ai = ai;
  }
};

/** Living NPCs some ganger was sent after, by key. Empty (and cheap) when no wave is out. */
export const victimsOf = (ctx: SimContext): Map<string, Entity> => {
  const wanted = new Set<string>();
  for (const g of ctx.world.with("ai")) if (g.ai.victim) wanted.add(g.ai.victim);
  const out = new Map<string, Entity>();
  if (wanted.size === 0) return out;
  // Someone knocked out is nobody's target (ADR-0065).
  for (const e of ctx.world.with("health")) if (e.key && wanted.has(e.key) && e.health.current > 0 && !e.unconscious) out.set(e.key, e);
  return out;
};

export const perceiveVictim = (ctx: SimContext, g: Entity, victim: Entity): VictimPerception => {
  const distance = Math.hypot(victim.position.x - g.position.x, victim.position.z - g.position.z);
  return { victim, distance, visible: clearShot(ctx.world, eyeOf(g), chestOf(victim)) };
};

/**
 * A member of a gang's territory (ADR-0091) lets the player walk its ground while its gang
 * tolerates her in the district: no heat of the gang on her, no provocation, the grudge below the
 * threshold and no disguise of its faction seen through. The gang's standing in the city does not
 * decide it (it only hurries the warning), so a gang wronged elsewhere stays calm here.
 */
export const tolerates = (ctx: SimContext, g: Ganger, hunted: boolean): boolean => {
  // A territory's member, or one of the gang's crime in its district, in progress (ADR-0091 stage 5c) or over (G-1891).
  const district = g.ai.territory ? TERRITORIES[g.ai.territory].district : (g.ai.crime ?? g.ai.turf);
  if (!district) return false;
  const d = ctx.state.domain;
  const disguiseBurned = d.disguise.blown && d.disguise.role !== null && DISGUISE_FACTION[d.disguise.role] === g.faction;
  return gangTolerates(standingOf(d.gangStandings, g.faction ?? "hebi", district), d.clock, { hunted, disguiseBurned });
};

/**
 * Whether `g` would only watch the player, not go for her: friendly, a tolerant patrol, a patrol
 * car's crew on a call (ADR-0116 stage 5b), or one of a gang that spares her unarmed before the
 * story lets it fight her (G-1120). The district's security hunting her (ADR-0029) goes for her
 * whatever the stance.
 */
const watchesOnly = (ctx: SimContext, g: Ganger, stance: FactionStance, heat: DomainState["heat"]): boolean => {
  const hunted = heat.level > 0 && heat.faction === (g.faction ?? "hebi");
  return ((stance === "friendly" || onCallCrew(ctx.session.police, g)) && !hunted) || tolerates(ctx, g, hunted) || sparesUnarmed(ctx.state.domain, g, hunted);
};

/** Whether `g` lets the player be: it only watches her, or she wears its faction's disguise (ADR-0033). */
export const lenientTo = (ctx: SimContext, g: Ganger): boolean => {
  const { reputation, heat } = ctx.state.domain;
  return coveredFrom(ctx, g.faction) || watchesOnly(ctx, g, factionStance(reputation, g.faction ?? "hebi"), heat);
};

/** How far the player is from `g`, its range under its faction's stance and whether it has a clear line to her within it. */
const sightLine = (ctx: SimContext, g: Ganger, player: Entity | null, reputation: DomainState["reputation"]) => {
  const distance = player ? Math.hypot(player.position.x - g.position.x, player.position.z - g.position.z) : Infinity;
  const stance = factionStance(reputation, g.faction ?? "hebi");
  const aggro = effectiveAggroRange(g.ai.aggroRange, stance) * weatherSightShare(ctx);
  const blind = (g.hackFx?.blind ?? 0) > 0;
  const inSight = !blind && !!player && distance <= aggro && clearSight(ctx.world, eyeOf(g), chestOf(player));
  return { distance, stance, aggro, inSight };
};

/** Whether `g` has the player in its sight this step, though maybe not sure yet (pure: no meter moves). */
export const glimpses = (ctx: SimContext, g: Ganger, player: Entity): boolean => {
  const { distance, aggro, inSight } = sightLine(ctx, g, player, ctx.state.domain.reputation);
  return enemySees(g, player, distance, inSight, aggro);
};

/**
 * What a ganger makes of the player this step: how far they are and whether it sees them. An
 * unalerted one fills its suspicion first and believes its eyes only at 1 (ADR-0069); one that
 * would not attack her anyway (friendly, a tolerant patrol) just watches what it sees. Seeing a
 * player its faction dislikes alerts it, and so does being the security that hunts them
 * (ADR-0029). In a disguise of its faction (ADR-0033) it sees one of its own until the disguise
 * is blown.
 */
export const perceivePlayer = (
  ctx: SimContext,
  g: Ganger,
  player: Entity | null,
  { reputation, heat }: Pick<DomainState, "reputation" | "heat">,
  timeScale: number,
): Perception => {
  const { distance, stance, aggro, inSight } = sightLine(ctx, g, player, reputation);
  const lenient = watchesOnly(ctx, g, stance, heat);
  let visible = inSight;
  let glimpsed = false;
  if (player) {
    const sees = enemySees(g, player, distance, inSight, aggro);
    glimpsed = sees;
    if (coveredFrom(ctx, g.faction)) visible = disguisedSight(ctx, g, player, sees, distance, aggro, timeScale);
    else if (g.ai.alerted) visible = sees;
    else if (lenient) {
      // It only watches her: no meter to fill, and what was in it drains away.
      g.ai.suspicion = Math.max(0, (g.ai.suspicion ?? 0) - SUSPICION_DECAY * ctx.dt * timeScale);
      visible = sees;
    } else visible = suspect(ctx, g, sees, distance, aggro, timeScale, (player.posture?.amount ?? 0) > 0.5);
  }
  if (visible && !lenient) g.ai.alerted = true;
  g.ai.sees = visible;
  return { player, distance, visible, glimpsed };
};
