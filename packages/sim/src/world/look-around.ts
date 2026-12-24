import type { Vec3 } from "@seki/core";
import type { Entity } from "./components";

/** Seconds an AI looks around for whoever it lost or was hurt by before it goes back to its post (ADR-0029). */
export const SEARCH_SECONDS = 6;
/** Looking around, the facing sweeps this far either side (rad), once per `SEARCH_PERIOD` seconds: whole sweeps to a search. */
export const SEARCH_SWEEP = 1.4;
export const SEARCH_PERIOD = 3;
/** A lead this near (m) is the spot itself: there is no way towards it to look. */
export const ON_THE_SPOT = 0.3;

const near = (a: Vec3, b: Vec3): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= ON_THE_SPOT;

/** A lead `at` tells it no way to look first: it is where it stands, or its post (G-2066). */
export const isTheSpot = (e: Entity, at: Vec3): boolean => near(at, e.position) || (!!e.ai && near(at, e.ai.home));

/** Looking around with no way to look first. */
export const looksOnTheSpot = (e: Entity): boolean => !!e.ai?.lastKnown && (e.ai.search ?? 0) > 0 && isTheSpot(e, e.ai.lastKnown);

/** How far the sweep has it turned from its middle (rad), with `seconds` of its search left. */
const sweptBy = (seconds: number): number => -SEARCH_SWEEP * Math.sin((2 * Math.PI * seconds) / SEARCH_PERIOD);

/**
 * One step of looking around on the spot, `took` seconds just off `search`: a sweep about the way it
 * faced as it began. The facing is turned by the step's share of the sweep, told from the seconds
 * left, so the middle needs no keeping of its own and a loaded search goes on the same. The shares
 * of all the seconds add up to nothing, so every second off `search` is to be swept, once (G-2069).
 */
export const sweepOnTheSpot = (e: Entity, took: number): void => {
  const left = e.ai?.search ?? 0;
  e.yaw += sweptBy(left) - sweptBy(left + took);
};

/**
 * Something breaks off its looking around on the spot, `left` seconds from the end: the way it faced
 * as it began is kept for when all is over (G-2079). Kept as `lost` below zero, for no one unalerted
 * counts those seconds: the angle in (0, 2 pi], negated. The first one is kept through whatever
 * follows, but an alarm. One on a watch, a round or a daily plan is turned by that.
 */
export const keepFacing = (e: Entity, left = e.ai?.search ?? 0): void => {
  if (!e.ai || (e.ai.lost ?? 0) < 0 || !looksOnTheSpot(e) || e.ai.watch || e.ai.route || e.schedule) return;
  const yaw = (e.yaw - sweptBy(left)) % (2 * Math.PI);
  e.ai.lost = -(yaw > 0 ? yaw : yaw + 2 * Math.PI);
};

/** The way it is to turn back to (`keepFacing`), null if none is kept. */
export const keptFacing = (e: Entity): number | null => ((e.ai?.lost ?? 0) < 0 ? -e.ai!.lost! : null);

/** It has its eyes on something meanwhile: the sweep begins anew about that, for the whole sweeps it had left. */
export const sweepAnew = (e: Entity): void => {
  if (e.ai) e.ai.search = SEARCH_PERIOD * Math.ceil((e.ai.search ?? 0) / SEARCH_PERIOD);
};

/**
 * Hurt by something it cannot see, or by someone who is not Seki (G-1968), or in earshot of another
 * side's shot (G-2024): it looks around where it stands, knowing nothing of where she is (seeing her
 * alerts it). One fighting already fights on, one knocked out is told nothing (ADR-0065). Told again
 * while it looks around on the spot, it goes on with its sweep, for `SEARCH_SECONDS` more at least:
 * begun anew at every shot of a fight, the sweep would turn it round and round (G-2066). One still
 * on its way to a lead (`search` not begun: Seki heard, seen, called in) goes on there, the seconds
 * it got nowhere kept, and looks around only there (G-2068).
 */
export const lookAround = (e: Entity): void => {
  if (!e.ai || e.ai.alerted || e.unconscious) return;
  if (e.ai.lastKnown && (e.ai.search ?? 0) <= 0) return;
  const into = looksOnTheSpot(e) ? (e.ai.search ?? 0) % SEARCH_PERIOD : 0;
  e.ai.lastKnown = { ...e.position };
  e.ai.search = SEARCH_SECONDS + into;
};
