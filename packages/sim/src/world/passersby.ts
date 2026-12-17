import { type ActivityId, type EntityId, type GameClock, LruMap, type RandomPort, SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from "@seki/core";
import { SPOT_ACTIVITIES, activitySpotsOf, spotWeightsAt } from "../content/activity-spots";
import { castViewOf } from "../content/cast";
import { stageStop } from "../content/ck-stage";
import { marketStop } from "../content/plac-litewski-market";
import { deriveRandom } from "../rng/derive-random";
import type { ActivitySpot, CarryActivity } from "./activity-types";
import type { Entity } from "./components";
import { BODY } from "./factory";

/**
 * Routines of the background passers-by (ADR-0040). The day is cut into slots; in each slot
 * every passer-by of a chunk has its own spot, drawn from a random stream derived from the
 * seed, the chunk and the slot, with the kinds of spot weighted by the hour (bars at night,
 * vending machines in the morning). Nothing here is stored: the same seed and clock always
 * give the same plan, so a loaded game puts everyone back where the routine says.
 */

/** Game seconds a passer-by spends on one leg of its routine: the walk there and the stay. */
export const ROUTINE_SLOT_SECONDS = 45 * SECONDS_PER_MINUTE;

export interface RoutineStop {
  readonly spot: ActivitySpot;
  readonly activity: ActivityId;
  /** Carried on the walk to the spot and put down there (ADR-0128). */
  readonly carry?: CarryActivity;
}

/** The activity spots of a chunk, in table order: of it alone (`activitySpotsOf`, ADR-0115 B3c6d1c). */
export const spotsOf = (chunk: string): readonly ActivitySpot[] => activitySpotsOf(chunk);

/** Picks one entry by weight; with every weight 0, any of them. */
const pickWeighted = <T>(rng: RandomPort, items: readonly T[], weight: (t: T) => number): number => {
  const total = items.reduce((sum, t) => sum + weight(t), 0);
  if (total <= 0) return Math.min(items.length - 1, Math.floor(rng.next() * items.length));
  let roll = rng.next() * total;
  for (let i = 0; i < items.length; i++) {
    const item = items[i] as T;
    roll -= weight(item);
    if (roll < 0) return i;
  }
  return items.length - 1;
};

/**
 * Where the `count` passers-by of `chunk` spend slot `slot` and what they do there: distinct
 * spots while there are enough. A pure function of its arguments.
 */
export const routineOf = (seed: number, chunk: string, count: number, slot: number, spots: readonly ActivitySpot[] = spotsOf(chunk)): RoutineStop[] => {
  if (spots.length === 0) return [];
  const rng = deriveRandom(seed, `passersby:${chunk}:${slot}`);
  const hour = Math.floor((((slot * ROUTINE_SLOT_SECONDS) % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY / SECONDS_PER_HOUR);
  const weights = spotWeightsAt(hour);
  let free = [...spots];
  const out: RoutineStop[] = [];
  for (let i = 0; i < count; i++) {
    if (free.length === 0) free = [...spots];
    const spot = free.splice(pickWeighted(rng, free, (s) => weights[s.kind]), 1)[0] as ActivitySpot;
    const choices = spot.only ?? SPOT_ACTIVITIES[spot.kind];
    const activity = choices[Math.min(choices.length - 1, Math.floor(rng.next() * choices.length))] ?? choices[0];
    out.push({ spot, activity });
  }
  return out;
};

/**
 * The routine slot at the clock's time. Everyone of a chunk changes spots at the same moment,
 * so two of them never head for one spot; they still arrive one by one (different walks, speeds).
 */
export const slotOf = (clock: GameClock): number => Math.floor(clock.seconds / ROUTINE_SLOT_SECONDS);

/** The routines of the last 64 chunk slots asked for; pure results, so a drop costs only time. */
const memo = new LruMap<string, RoutineStop[]>(64);

/** The stop of passer-by `index` of `chunk` at the clock's time. Memoised; a miss gives what a hit would. */
export const passerbyStop = (seed: number, chunk: string, index: number, count: number, clock: GameClock): RoutineStop | null => {
  // The square before Centrum Kultury plays its stage's programme while an act is on (ADR-0111).
  const stage = stageStop(seed, chunk, index, clock);
  if (stage) return stage;
  // Plac Litewski's market by day (ADR-0128): a porter and a shopper carry between the benches, trade from noon.
  const market = marketStop(chunk, index, clock);
  if (market) return market;
  const slot = slotOf(clock);
  const key = `${seed}:${chunk}:${count}:${slot}`;
  let plan = memo.get(key);
  if (!plan) {
    plan = routineOf(seed, chunk, count, slot);
    memo.set(key, plan);
  }
  return plan[index] ?? null;
};

/**
 * A background passer-by standing at its stop: a bystander that reacts to the street like
 * any other, without health or a key. It neither witnesses crimes nor pushes anyone, so it
 * cannot change the saved state (ADR-0040).
 */
export const passerbyEntity = (id: EntityId, chunk: string, index: number, stop: RoutineStop): Entity => {
  const p = stop.spot.at;
  return {
    id,
    chunk,
    position: p,
    prevPosition: p,
    yaw: stop.spot.yaw,
    prevYaw: stop.spot.yaw,
    pitch: 0,
    body: BODY,
    // The resident's own look (ADR-0076), fixed by its chunk and its place in the plan.
    view: { kind: "npc", preset: "civilian", ...castViewOf(undefined, `passerby:${chunk}:${index}`) },
    faction: "civilians",
    velocity: { x: 0, y: 0, z: 0 },
    civilian: { home: p },
    passerby: { chunk, index, goal: p, yaw: stop.spot.yaw, activity: stop.activity, waypoint: null, repath: 0, ...(stop.spot.seat ? { seat: stop.spot.seat } : {}) },
  };
};
