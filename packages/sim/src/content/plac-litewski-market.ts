import { type GameClock, SECONDS_PER_MINUTE, hourOf } from "@seki/core";
import type { ActivitySpot, CarryActivity } from "../world/activity-types";
import { activitySpotsOf } from "./activity-spots";

/**
 * The day's market on Plac Litewski (ADR-0128 stage 2): the square's background passers-by (ADR-0040)
 * carry in the morning, a porter a crate and a shopper its shopping, along the alleys between the benches,
 * there laden and back empty-handed; in the afternoon they trade at the porter's stall (stage 3). Pattern: routines as data (Data-Driven Design) on the spots of
 * the square's benches, a pure function of the clock, as the stage's programme (`ck-stage.ts`).
 */

/** The chunk of Plac Litewski. */
export const MARKET_CHUNK = "krakowskie-1-0";
/** The market's hours: from the first, to before the second. */
export const MARKET_HOURS = [8, 18] as const;
/** From this hour to the close the market trades (ADR-0128 stage 3): the porter sells, the shopper browses and buys. */
export const TRADE_HOUR = 12;
/** Game seconds of one leg: the walk (about 30 s of play at the carrier's pace) and the wait at its end. */
export const MARKET_LEG_SECONDS = 40 * SECONDS_PER_MINUTE;
/** Where a carrier stands: this far before a bench (m), on the alley it faces. */
const BEFORE_BENCH = 1.1;
/**
 * The stall's middle this far before its seller (m): he stands behind its counter as the deptak's sellers do (`stallSeller`
 * of `alchemia/deptak-stalls.ts`, 0.15 m behind the middle of the map's `market-stall`, whose counter runs 0.3..0.8 m
 * before it, `furniture.ts`).
 */
export const SELLER_BEHIND = 0.15;
/** How far before the seller a shopper at his stall stands (m), facing him: over the counter, as the deptak's customers at 1.3 m before a stall's middle. */
export const AT_STALL = SELLER_BEHIND + 1.3;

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

/** A carrier's stop: the spot, what it does there once the load is down (idle, or trading in the afternoon), and the load it carries there, if any. */
export interface CarryStop {
  readonly spot: ActivitySpot;
  readonly activity: "idle" | "sell" | "browse";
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

/**
 * The stall (ADR-0128 stage 3): where the porter brings his crates (before his route's last bench), its seller's
 * place and its shopper's `AT_STALL` before him over its counter (stage 4), facing him. Their own objects, so the passer-by system tells the
 * trade from the leg that ended there (`goal`). Null with the bench missing.
 */
const STALL = new Map<"seller" | "shopper", ActivitySpot | null>();

const stall = (who: "seller" | "shopper"): ActivitySpot | null => {
  let out = STALL.get(who);
  if (out === undefined) {
    const at = beforeBench(ROUTES[0]!.to);
    const ahead = who === "shopper" ? AT_STALL : 0;
    out = at
      ? { ...at, id: `market-stall-${who}`, at: { x: at.at.x + Math.sin(at.yaw) * ahead, y: at.at.y, z: at.at.z + Math.cos(at.yaw) * ahead }, yaw: who === "shopper" ? at.yaw + Math.PI : at.yaw }
      : null;
    STALL.set(who, out);
  }
  return out;
};

/**
 * The afternoon's trade: the porter sells at the stall; the shopper browses there on a leg without a load and carries
 * her shopping from it to her route's last bench on the next.
 */
const tradeStop = (index: number, leg: number): CarryStop | null => {
  const seller = stall("seller");
  if (!seller) return null;
  if (index === 0) return { spot: seller, activity: "sell" };
  const route = ROUTES[index];
  const shopper = stall("shopper");
  const home = route ? beforeBench(route.to) : null;
  if (!route || !shopper || !home) return null;
  return leg % 2 === 0 ? { spot: home, activity: "idle", carry: route.load } : { spot: shopper, activity: "browse" };
};

/**
 * The porter's stall (ADR-0128 stage 4): the map's `market-stall` with its seller behind its counter, its front (+z of its
 * frame) to the alley he faces. Null with the bench missing.
 */
export const marketStall = (): { readonly x: number; readonly z: number; readonly yaw: number } | null => {
  const s = stall("seller");
  return s ? { x: s.at.x + Math.sin(s.yaw) * SELLER_BEHIND, z: s.at.z + Math.cos(s.yaw) * SELLER_BEHIND, yaw: s.yaw } : null;
};

/** The market is on at the clock's time. */
export const marketOpen = (clock: GameClock): boolean => {
  const h = hourOf(clock);
  return h >= MARKET_HOURS[0] && h < MARKET_HOURS[1];
};

/**
 * Where passer-by `index` of `chunk` goes at the clock's time on the market: the leg's bench and the load
 * it carries there, half a leg after the one before; from `TRADE_HOUR` the stall's trade (`tradeStop`). Null
 * off the square, out of the market's hours, past the carriers or with a bench of its route missing (it keeps
 * its routine then).
 */
export const marketStop = (chunk: string, index: number, clock: GameClock): CarryStop | null => {
  if (chunk !== MARKET_CHUNK || !marketOpen(clock)) return null;
  const route = ROUTES[index];
  if (!route) return null;
  const leg = Math.floor(clock.seconds / MARKET_LEG_SECONDS + index / 2);
  if (hourOf(clock) >= TRADE_HOUR) return tradeStop(index, leg);
  const laden = leg % 2 === 0;
  const spot = beforeBench(laden ? route.to : route.from);
  if (!spot || !beforeBench(laden ? route.from : route.to)) return null;
  return laden ? { spot, activity: "idle", carry: route.load } : { spot, activity: "idle" };
};
