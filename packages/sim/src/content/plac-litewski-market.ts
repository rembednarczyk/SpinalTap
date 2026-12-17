import { type GameClock, SECONDS_PER_MINUTE, hourOf } from "@seki/core";
import type { ActivitySpot, CarryActivity } from "../world/activity-types";
import { activitySpotsOf } from "./activity-spots";

/**
 * The day's market on Plac Litewski (ADR-0128 stage 2): the square's background passers-by (ADR-0040)
 * carry by day, a porter a crate and a shopper its shopping, along the alleys between the benches,
 * there laden and back empty-handed. Pattern: routines as data (Data-Driven Design) on the spots of
 * the square's benches, a pure function of the clock, as the stage's programme (`ck-stage.ts`).
 */

/** The chunk of Plac Litewski. */
export const MARKET_CHUNK = "krakowskie-1-0";
/** The market's hours: from the first, to before the second. */
export const MARKET_HOURS = [8, 18] as const;
/** Game seconds of one leg: the walk (about 30 s of play at the carrier's pace) and the wait at its end. */
export const MARKET_LEG_SECONDS = 40 * SECONDS_PER_MINUTE;
/** Where a carrier stands: this far before a bench (m), on the alley it faces. */
const BEFORE_BENCH = 1.1;

/** A carrier's way between two benches: laden from the first to the second, back without the load. */
interface CarryRoute {
  readonly from: string;
  readonly to: string;
  readonly load: CarryActivity;
}

/** The passers-by of the square by their index: a porter, a shopper. At most two carry at once, under the budget of six (ADR-0128). */
const ROUTES: readonly CarryRoute[] = [
  { from: "pl-bench-1", to: "pl-bench-2", load: "carry_box" },
  { from: "pl-bench-4", to: "pl-bench-3", load: "carry_bag" },
];

/** A carrier's stop: the spot, idle there once the load is down, and the load it carries there, if any. */
export interface CarryStop {
  readonly spot: ActivitySpot;
  readonly activity: "idle";
  readonly carry?: CarryActivity;
}

/** Spots before the benches, made once: the passer-by system tells a new leg by its spot's place (the same object). */
const BEFORE = new Map<string, ActivitySpot | null>();

const beforeBench = (id: string): ActivitySpot | null => {
  let out = BEFORE.get(id);
  if (out === undefined) {
    const bench = activitySpotsOf(MARKET_CHUNK).find((s) => s.id === id);
    out = bench
      ? { id: `market-${id}`, chunk: MARKET_CHUNK, kind: "stall", at: { x: bench.at.x + Math.sin(bench.yaw) * BEFORE_BENCH, y: bench.at.y, z: bench.at.z + Math.cos(bench.yaw) * BEFORE_BENCH }, yaw: bench.yaw }
      : null;
    BEFORE.set(id, out);
  }
  return out;
};

/** The market is on at the clock's time. */
export const marketOpen = (clock: GameClock): boolean => {
  const h = hourOf(clock);
  return h >= MARKET_HOURS[0] && h < MARKET_HOURS[1];
};

/**
 * Where passer-by `index` of `chunk` goes at the clock's time on the market: the leg's bench and the load
 * it carries there, half a leg after the one before. Null off the square, out of the market's hours, past
 * the carriers or with a bench of its route missing (it keeps its routine then).
 */
export const marketStop = (chunk: string, index: number, clock: GameClock): CarryStop | null => {
  if (chunk !== MARKET_CHUNK || !marketOpen(clock)) return null;
  const route = ROUTES[index];
  if (!route) return null;
  const leg = Math.floor(clock.seconds / MARKET_LEG_SECONDS + index / 2);
  const laden = leg % 2 === 0;
  const spot = beforeBench(laden ? route.to : route.from);
  if (!spot || !beforeBench(laden ? route.from : route.to)) return null;
  return laden ? { spot, activity: "idle", carry: route.load } : { spot, activity: "idle" };
};
