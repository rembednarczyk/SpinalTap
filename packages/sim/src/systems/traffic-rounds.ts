import { TURN_SPEED } from "../content/traffic";
import { HARD_BRAKE, type Vehicle, bodiesMeet } from "./traffic-bodies";
import { type Entry, entriesOf, goesRound, roundsOf } from "./traffic-round-entries";
import { isWreck } from "./traffic-wrecks";

/*
 * Who goes first at a roundabout (G-2327): one coming in gives way to those going round it (signs C-12 with A-7, § 36 ust. 2
 * of the signs' regulation; the game takes every roundabout to have them, `docs/prawo-drogowe.md`) and stops short of their
 * lanes until there is room for it past them (art. 25 ust. 4 pkt 1 PoRD). The rules of two vehicles (`goesFirst`, the
 * nearer one) let one in with its nose on a roundabout's lane behind another that waited itself: three stood round for good.
 */

/** How far before the roundabout's lanes one coming in stops (m): the bodies' touch and a hand of room; rule of the game. */
const SHORT = 0.5;
/** One coming in reads the roundabout from this far (m), past its stopping way at the town's limit: reckoning. */
const ROUND_LOOK = 25;
/**
 * Having stood this long before a roundabout (s), one coming in goes before whoever can still slow for it gently (m/s²): in
 * the morning rush those going round leave no gap for a minute, and one that can lets it in (`paceLettingIn`). Rule of the
 * game (drivers' gap acceptance, no number in PoRD), measured on Rondo Cybulskiego.
 */
const PATIENCE = 4;
const GENTLE = 3;
/** Within this of where it meets one coming in (m), one going round is there: reckoning. */
const THERE = 1;
/** How it gathers speed (m/s²), as `drive` lets it. */
const ACCEL = 2.5;
/**
 * Time one coming in leaves between its crossing and the next one going round (s): let in just before one, it slows it, and
 * the morning rush at Rondo Cybulskiego gets through slower than with neither giving way. Reckoning, measured on the map.
 */
const SPARE = 1;
/** One slower than this past the roundabout's lanes leaves no room behind it (m/s): a queue's crawl; rule of the game. */
const QUEUE = 2;

/** The roundabout a vehicle is coming in on: near ahead of it, and it still stops short of its lanes; null for none. */
const comingIn = (v: Vehicle): Entry | null => {
  const s = v.vehicle.s;
  const e = entriesOf(v.vehicle.route).find((e) => e.from > s);
  return e && e.from - s <= ROUND_LOOK && !isWreck(v.vehicle) && e.from - s >= (v.vehicle.v * v.vehicle.v) / (2 * HARD_BRAKE) ? e : null;
};

/** How long one at `v` m/s takes over `way` m, gathering speed (s). */
const timeOver = (way: number, v: number): number => (Math.sqrt(v * v + 2 * ACCEL * way) - v) / ACCEL;

/** Is a vehicle on a roundabout now, going round it? */
const goingRound = (o: Vehicle): boolean => roundsOf(o.vehicle.route).some(([s, t]) => o.vehicle.s >= s && o.vehicle.s <= t);

/** Does `v`, coming in by `e`, wait for `o` going round: one there or there before `v` is clear of its lane, unless it is past before `v` comes to it? */
const waitsAt = (v: Vehicle, e: Entry, o: Vehicle): boolean => {
  const by = e.by.get(o.vehicle.route);
  const at = o.vehicle.s;
  if (!by || at > by[1] || isWreck(o.vehicle) || !goingRound(o)) return false;
  const way = by[0] - at;
  if (by[1] - at < o.vehicle.v * timeOver(Math.max(0, e.from - v.vehicle.s), v.vehicle.v)) return false;
  if ((v.vehicle.queued ?? 0) > PATIENCE) return way < (o.vehicle.v * o.vehicle.v) / (2 * GENTLE) + THERE;
  return way / Math.max(o.vehicle.v, TURN_SPEED) < timeOver(e.to - v.vehicle.s, v.vehicle.v) + SPARE;
};

/**
 * Does `v` wait short of a roundabout's lanes for `o` going round it? Then `o` reads nothing of `v` (`lookAhead`): giving
 * way to each other, both stood.
 */
export const waitsForRound = (v: Vehicle, o: Vehicle): boolean => {
  const e = goesRound(o.vehicle.route) ? comingIn(v) : null;
  return e !== null && waitsAt(v, e, o);
};

/** The way a vehicle coming in has to where it stops short of the roundabout's lanes (m). */
const toLine = (v: Vehicle, e: Entry): number => Math.max(0, e.from - SHORT - v.vehicle.s);

/**
 * Does `o` leave `v` no room for its next `past` m, over the roundabout's lanes? One that stands or crawls there, and one
 * coming in beside it, which may stop short of the lanes where the body of `v` swings out as it turns (a trolleybus into
 * Aleja Unii Lubelskiej beside a car): then `v` lets it in first. Not one behind it; of two each in the other's way the higher id.
 */
const inItsWay = (v: Vehicle, past: number, o: Vehicle, gap: number): boolean => {
  const e = o.vehicle.route === v.vehicle.route ? null : comingIn(o);
  if (!e) return o.vehicle.v < QUEUE && bodiesMeet(v, past, o, 0) !== null;
  const mine = comingIn(v)!;
  if (bodiesMeet(v, past, o, toLine(o, e)) === null || bodiesMeet(v, 0, o, toLine(o, e)) !== null) return false;
  return v.id > o.id || bodiesMeet(o, e.to - o.vehicle.s + gap, v, toLine(v, mine)) === null;
};

/**
 * How far `v` may drive coming in on a roundabout (m): short of its lanes with someone going round in its way, or with no
 * room for it past them and `gap` more; Infinity: it goes in.
 */
export const roomBeforeRound = (v: Vehicle, live: Iterable<Vehicle>, gap: number): number => {
  const e = comingIn(v);
  if (!e) return Infinity;
  const past = e.to - v.vehicle.s + gap;
  for (const o of live) {
    if (o !== v && !isWreck(o.vehicle) && (waitsAt(v, e, o) || inItsWay(v, past, o, gap))) return toLine(v, e);
  }
  return Infinity;
};

/**
 * How fast `self`, going round, may drive letting in `v`, which has stood its `PATIENCE` out where it stops (m/s): gently to a
 * stand short of their bodies' meeting. Else those going round close up over its way in, one behind another, and it stands for
 * most of a minute. Infinity: nobody to let in, or `self` too near (`v` waits for it), or standing in another's way in itself
 * (held there, the ways in of one roundabout could hold each other for good), or no room for `v` past the lanes.
 */
export const paceLettingIn = (self: Vehicle, v: Vehicle, live: Iterable<Vehicle>, gap: number): number => {
  const e = (v.vehicle.queued ?? 0) > PATIENCE && goesRound(self.vehicle.route) ? comingIn(v) : null;
  const by = e?.by.get(self.vehicle.route);
  const at = self.vehicle.s;
  if (!e || !by || toLine(v, e) > THERE || by[0] - at < THERE || !goingRound(self) || waitsAt(v, e, self)) return Infinity;
  const past = e.to - v.vehicle.s + gap;
  for (const o of live) {
    if (o === v || o === self || isWreck(o.vehicle)) continue;
    const other = o.vehicle.queued ? comingIn(o)?.by.get(self.vehicle.route) : undefined;
    if ((other && at >= other[0] && at <= other[1]) || (!waitsAt(v, e, o) && inItsWay(v, past, o, gap))) return Infinity;
  }
  return Math.sqrt(2 * GENTLE * Math.max(0, by[0] - at - THERE - SHORT));
};

/** Counts how long `v` has stood or crawled before the roundabout it comes in on (s), from nothing again before the next. */
export const queueAtRound = (v: Vehicle, dt: number): void => {
  const st = v.vehicle;
  if (!comingIn(v)) {
    if (st.queued) st.queued = 0;
  } else if (st.v < QUEUE) st.queued = (st.queued ?? 0) + dt;
};
