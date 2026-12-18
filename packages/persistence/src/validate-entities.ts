import { CORPSE_CAUSES, ENEMY_TYPES, type EnemyTypeId, MOST_AVOIDED, MOST_PLAN_STEPS, MOST_STRIDE, MOST_UNSTICK_STEPS, npcBurst, npcWeapon } from "@seki/core";
import { findMotionError } from "./validate-motion";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isVec = (v: unknown): boolean => isObject(v) && isNum(v.x) && isNum(v.y) && isNum(v.z);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

const isTime = (v: unknown): boolean => isNum(v) && v >= 0;
const SNIPER_PHASES: readonly unknown[] = ["idle", "aim", "rest", "move"];

/** The most rounds an NPC's magazine holds (G-185): a keyed NPC's weapon is the content's, not the save's. */
const MOST_ROUNDS = Math.max(...Object.values(ENEMY_TYPES).map((t) => npcWeapon(t.weapon).magazine));
/** The longest burst of an enemy's weapon (ADR-0089 stage 3). */
const MOST_BURST = Math.max(...Object.values(ENEMY_TYPES).map((t) => npcBurst(t.weapon)));

/** G-185: an NPC's gun between shots, with no more rounds than `most`; a sniper's phase, seconds left and perch. */
const isGun = (v: unknown, most = MOST_ROUNDS): boolean =>
  isObject(v) && Number.isInteger(v.loaded) && (v.loaded as number) >= 0 && (v.loaded as number) <= most && isTime(v.reloading) && isTime(v.drawing) && isTime(v.bloom);
const isSniper = (v: unknown): boolean => isObject(v) && SNIPER_PHASES.includes(v.phase) && isTime(v.timer) && Number.isInteger(v.perch) && (v.perch as number) >= 0;

const isTick = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;

/** ADR-0089 stage 4: an attack token taken and last fired on at ticks not after the save's, in that order. */
const isToken = (v: unknown, tick: number): boolean =>
  isObject(v) && isTick(v.since) && isTick(v.last) && (v.since as number) <= (v.last as number) && (v.last as number) <= tick;

/**
 * ADR-0089 stage 3: a gunner's shots left of its burst (no more than any burst), its side, the
 * metres left of its sidestep (no longer than any) and the seconds it stands; stage 4: its token.
 */
/** ADR-0089 stage 7a (v68): a gunner's fight from cover; a point held in every phase but `wait`, which holds none. */
const COVER_PHASES: readonly unknown[] = ["go", "hide", "peek", "wait"];
const isCover = (v: unknown): boolean =>
  isObject(v) &&
  COVER_PHASES.includes(v.phase) &&
  (v.phase === "wait" ? v.point === undefined : typeof v.point === "string" && v.point.length > 0) &&
  isTime(v.timer) &&
  isTime(v.crouch) &&
  (v.crouch as number) <= 1;

const isTactic = (v: unknown, tick: number): boolean =>
  isObject(v) &&
  (v.token === undefined || isToken(v.token, tick)) &&
  (v.cover === undefined || isCover(v.cover)) &&
  Number.isInteger(v.shots) &&
  (v.shots as number) >= 1 &&
  (v.shots as number) <= MOST_BURST &&
  (v.side === 1 || v.side === -1) &&
  isTime(v.stride) &&
  (v.stride as number) <= MOST_STRIDE &&
  isTime(v.rest);

const isPlan = (v: unknown): boolean =>
  isObject(v) && isVec(v.from) && isVec(v.goal) && Array.isArray(v.avoid) && v.avoid.length <= MOST_AVOIDED && v.avoid.every(isVec);
/** G-643: the next wide way of a chase being made, ready no further past the save's tick than any is. */
const isChaseNext = (v: unknown, tick: number): boolean => isObject(v) && isVec(v.goal) && isTick(v.ready) && (v.ready as number) <= tick + MOST_PLAN_STEPS;

/**
 * G-208: a walker's stuck check: where and when its stretch began (not after the save's `tick`),
 * until when it gets unstuck (not longer than any NPC does), its side, its repath.
 */
const isWalk = (v: unknown, tick: number): boolean =>
  isObject(v) &&
  isNum(v.x) &&
  isNum(v.z) &&
  isTick(v.since) &&
  (v.since as number) <= tick &&
  isTick(v.unstickUntil) &&
  (v.unstickUntil as number) <= tick + MOST_UNSTICK_STEPS &&
  (v.side === 1 || v.side === -1) &&
  (v.plan === undefined || isPlan(v.plan)) &&
  (v.chase === undefined || isVec(v.chase)) &&
  (v.chaseNext === undefined || isChaseNext(v.chaseNext, tick));

const BODY_FLAGS = ["fought", "found", "reported", "dead", "carried", "hidden"] as const;

/** A corpse's death (ADR-0119, v56): a known cause, a tick not after the save's, and whether it was hers. */
const isDeath = (v: unknown, tick: number): boolean =>
  isObject(v) && CORPSE_CAUSES.includes(v.cause as never) && isTick(v.tick) && (v.tick as number) <= tick && typeof v.byPlayer === "boolean";

/** A body of ADR-0065: where the player stood, and its flags; only a dead one with a death (ADR-0119). */
const isBody = (v: unknown, tick: number): boolean =>
  isObject(v) && isVec(v.playerAt) && BODY_FLAGS.every((k) => typeof v[k] === "boolean") && (v.death === undefined || (v.dead === true && isDeath(v.death, tick)));

/** The saved state of one entity: keyed, or one of the heat's reinforcements (G-179). */
export const findEntityError = (e: unknown, tick: number): string | null => {
  if (!isObject(e) || typeof e.key !== "string" || !isVec(e.position)) return "entity shape";
  if (!isNum(e.yaw) || !isNum(e.pitch) || !isNum(e.cooldown) || typeof e.alerted !== "boolean") return `entity ${e.key}`;
  if (e.hp !== null && !isNum(e.hp)) return `entity ${e.key} hp`;
  if (e.maxHp !== undefined && !(isNum(e.maxHp) && e.maxHp > 0)) return `entity ${e.key} hp`;
  if ((e.lastKnown !== undefined && !isVec(e.lastKnown)) || (e.search !== undefined && !isNum(e.search)) || (e.lost !== undefined && !isNum(e.lost))) {
    return `entity ${e.key} search`;
  }
  if (e.downed !== undefined && !isBody(e.downed, tick)) return `entity ${e.key} downed`;
  if (e.fought !== undefined && e.fought !== true) return `entity ${e.key} fought`;
  // G-174: a guard not sure yet, between nothing seen (not saved) and sure.
  if (e.suspicion !== undefined && !(isNum(e.suspicion) && e.suspicion > 0 && e.suspicion <= 1)) return `entity ${e.key} suspicion`;
  // G-188: seconds outside every loaded chunk of an AI pinned in the world.
  if (e.away !== undefined && !(isNum(e.away) && e.away >= 0)) return `entity ${e.key} away`;
  // ADR-0125 etap 3c: seconds left getting up after a knockout.
  if (e.rising !== undefined && !(isNum(e.rising) && e.rising > 0)) return `entity ${e.key} rising`;
  if (e.gun !== undefined && !isGun(e.gun)) return `entity ${e.key} gun`;
  if (e.sniper !== undefined && !isSniper(e.sniper)) return `entity ${e.key} sniper`;
  if (e.tactic !== undefined && !isTactic(e.tactic, tick)) return `entity ${e.key} tactic`;
  if (e.walk !== undefined && !isWalk(e.walk, tick)) return `entity ${e.key} walk`;
  // G-882 (v40): quickhack effects still running, seconds left, none negative.
  if (e.hackFx !== undefined && !isHackFx(e.hackFx)) return `entity ${e.key} hackFx`;
  // ADR-0108 (v54): the daily plan in force, -1 its own, else a variant's index.
  if (e.plan !== undefined && !(Number.isInteger(e.plan) && (e.plan as number) >= -1)) return `entity ${e.key} plan`;
  return findMotionError(e);
};

const isHackFx = (v: unknown): boolean => isObject(v) && (["pinged", "blind", "crippled"] as const).every((k) => isNum(v[k]) && (v[k] as number) >= 0);

/**
 * One reinforcement (G-179): which of the heat's, the tick it came in at (G-202), a known enemy
 * type, its entry and its state, keyed by `n`.
 */
const findReinforcementError = (p: unknown, tick: number): string | null => {
  if (!isObject(p) || !isCount(p.n) || !Number.isInteger(p.since) || (p.since as number) < 0) return "reinforcements";
  if (typeof p.type !== "string" || !Object.hasOwn(ENEMY_TYPES, p.type) || !isVec(p.home)) return "reinforcements";
  if (findEntityError(p.state, tick) || (p.state as Json).key !== `security:${p.n}`) return "reinforcements";
  // Its weapon is its type's: no more rounds than that magazine holds (G-185).
  const gun = (p.state as Json).gun;
  if (gun !== undefined && !isGun(gun, npcWeapon(ENEMY_TYPES[p.type as EnemyTypeId].weapon).magazine)) return "reinforcements";
  return null;
};

/** The heat's reinforcements (G-179): a count sent and a wait not negative, none twice and none past the count. */
export const findReinforcementsError = (r: unknown, tick: number): string | null => {
  if (r === undefined) return null;
  if (!isObject(r) || !Number.isInteger(r.sent) || (r.sent as number) < 0 || !isNum(r.wait) || r.wait < 0 || !Array.isArray(r.people)) return "reinforcements";
  const seen = new Set<number>();
  for (const p of r.people) {
    const error = findReinforcementError(p, tick);
    if (error) return error;
    const n = (p as Json).n as number;
    if (seen.has(n) || n > (r.sent as number)) return "reinforcements";
    seen.add(n);
  }
  return null;
};

/**
 * The bodies of a won mugging (G-233): a known enemy type, its home and chunk, and its state keyed
 * by its place in the list, with a body (`downed`): nobody else is saved so.
 */
export const findStrayBodiesError = (b: unknown, tick: number): string | null => {
  if (b === undefined) return null;
  if (!Array.isArray(b)) return "stray bodies";
  const bad = b.some((s: unknown, i) => {
    if (!isObject(s) || typeof s.type !== "string" || !Object.hasOwn(ENEMY_TYPES, s.type) || typeof s.enforcer !== "boolean") return true;
    if (!isVec(s.home) || typeof s.chunk !== "string" || findEntityError(s.state, tick)) return true;
    const state = s.state as Json;
    return state.key !== `stray:${i}` || state.downed === undefined;
  });
  return bad ? "stray bodies" : null;
};
