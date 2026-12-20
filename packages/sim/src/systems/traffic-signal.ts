import { type GameClock, GAME_SECONDS_PER_REAL_SECOND, type TurnSignal } from "@seki/core";
import type { TrafficRoute } from "../content/traffic";
import { type VehiclePlan, lanePose, timetable } from "../world/traffic";

/*
 * The street cars' turn signals (ADR-0134 stage 3), read off the car's way as SUMO reads its blinkers off the next edge
 * of a vehicle's route (`MSVehicle::setBlinkerInformation`): the next bend of its lane (an arc from lane to lane at a
 * junction, ADR-0055, or a turn round) that turns its way left or right lights that side's indicators `SIGNAL_AHEAD`
 * metres or `SIGNAL_TIME` seconds before it, whichever is the farther at its speed, and they go out once the car has
 * left the bend (art. 22 ust. 5 PoRD: "zawczasu i wyraźnie", and no more after the manoeuvre). A trolleybus pulls away
 * from its stop with its left indicators on (art. 17), a car pulling over for a siren with its right ones. Plain
 * arithmetic over the lane and the timetable, never saved and read by the picture alone: the drive does not change.
 */

/** m: the indicators go on this far before a bend at the latest. */
export const SIGNAL_AHEAD = 30;
/** s: or this long before it at the car's speed, when that is farther. */
export const SIGNAL_TIME = 3;
/** rad: a bend turning the way less than this goes straight on (an arc straight over a junction): no signal. */
export const SIGNAL_TURN = 0.5;
/** s: a trolleybus signals this long before its dwell at a stop ends... */
export const PULL_AWAY_SIGNAL = 3;
/** m: ...and till it is this far past the stop. */
export const PULL_AWAY_OUT = 8;
/** m: a stop's place is read this close (its arc length, the timetable's). */
const AT_STOP = 0.5;
/** m: pulled this far to the right for a siren, the car signals right. */
export const PULL_OVER_SIGNAL = 0.2;
/** m: the step the way's turn through a bend is summed over. */
const STEP = 1;

/** A bend of a lane: its arc length range and which way it turns the car. */
interface Bend {
  readonly a: number;
  readonly b: number;
  readonly side: TurnSignal;
}

/** The angle from `from` to `to` (rad) in (−π, π]. */
const turnOf = (from: number, to: number): number => {
  const d = (to - from) % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d <= -Math.PI ? d + 2 * Math.PI : d;
};

/**
 * Which way a lane turns the car over `[a, b]`: its heading's turn summed step by step (a turn round's half turn keeps
 * its way, left in the traffic on the right), a heading growing to the right (front `(sin yaw, cos yaw)`, the right
 * `(cos yaw, −sin yaw)`, `lanePose`'s `aside`).
 */
export const bendSide = (lane: TrafficRoute, a: number, b: number): TurnSignal => {
  let turn = 0;
  let yaw = lanePose(lane, a).yaw;
  for (let s = a; s < b; ) {
    s = Math.min(b, s + STEP);
    const next = lanePose(lane, s).yaw;
    turn += turnOf(yaw, next);
    yaw = next;
  }
  return turn > SIGNAL_TURN ? 1 : turn < -SIGNAL_TURN ? -1 : 0;
};

/** Each lane's bends in order of their start, memoised per lane (a lane a tile brings again is a new object). */
const bends = new WeakMap<TrafficRoute, readonly Bend[]>();

export const bendsOf = (lane: TrafficRoute): readonly Bend[] => {
  const known = bends.get(lane);
  if (known) return known;
  const ranges = [...(lane.arcs ?? []), ...(lane.turns ?? [])].sort((p, q) => p[0] - q[0]);
  const out = ranges.map(([a, b]) => ({ a, b, side: bendSide(lane, a, b) }));
  bends.set(lane, out);
  return out;
};

/** How far before a bend a car at `v` m/s signals (m): `SIGNAL_AHEAD`, or `SIGNAL_TIME` at its speed when farther. */
export const signalReach = (v: number): number => Math.max(SIGNAL_AHEAD, SIGNAL_TIME * Math.max(0, v));

/**
 * A car's next bend, found as it comes onto the stretch before it and only read every step after (`nextBend`): the
 * lane it was found on (a lane a tile brings again is a new object, found again), the arc lengths `[from, to)` it holds
 * for (from the farthest end of the bends before it to its own end) and the bend, null past the lane's last one.
 */
export interface NextBend {
  readonly lane: TrafficRoute;
  readonly from: number;
  readonly to: number;
  readonly bend: Bend | null;
}

/**
 * The first bend of `lane` in order of start not yet left at arc length `s` (its end past `s`): `known` when it holds
 * there, else found again (another lane, the stretch left forwards, or backwards on a ring's start or a resync).
 */
export const nextBend = (lane: TrafficRoute, s: number, known: NextBend | null): NextBend => {
  if (known !== null && known.lane === lane && s >= known.from && s < known.to) return known;
  let from = -Infinity;
  for (const bend of bendsOf(lane)) {
    if (bend.b > s) return { lane, from, to: bend.b, bend };
    from = Math.max(from, bend.b);
  }
  return { lane, from, to: Infinity, bend: null };
};

/** The indicators `next` gives at arc length `s` at `v` m/s: its bend's side once within `signalReach`, none before. */
export const bendSignal = (next: NextBend, s: number, v: number): TurnSignal =>
  next.bend !== null && next.bend.a - s <= signalReach(v) ? next.bend.side : 0;

/**
 * The indicators for a car at arc length `s` of `lane` at `v` m/s: those of the bend it is in, or of the next one when
 * it is within `signalReach`; none past its last bend or before a straight one.
 */
export const routeSignal = (lane: TrafficRoute, s: number, v: number): TurnSignal => bendSignal(nextBend(lane, s, null), s, v);

/**
 * Whether a trolleybus of `plan` at arc length `s` of `lane` pulls away from a stop (art. 17): at most `PULL_AWAY_OUT`
 * past one, with its timetable leaving it within `PULL_AWAY_SIGNAL` s (its dwell's last seconds, then the pull away).
 */
export const pullsAway = (lane: TrafficRoute, plan: VehiclePlan, s: number, clock: GameClock): boolean => {
  const stop = lane.stops.find((at) => s >= at - AT_STOP && s <= at + PULL_AWAY_OUT);
  if (stop === undefined) return false;
  const soon = timetable(plan, { seconds: clock.seconds + PULL_AWAY_SIGNAL * GAME_SECONDS_PER_REAL_SECOND });
  return soon.s > stop + 0.01;
};

/** What a car's indicators show this step (ADR-0134 stage 3). */
export interface SignalInput {
  readonly lane: TrafficRoute;
  readonly plan: VehiclePlan;
  /** Its arc length and speed after the step. */
  readonly s: number;
  readonly v: number;
  /** How far a siren has it pull over to the right of its lane (m, `giveWayToSirens`' aside), null with none. */
  readonly pullOver: number | null;
  /** The traffic's clock (its timetables'). */
  readonly clock: GameClock;
  /** A wreck shows none. */
  readonly wreck: boolean;
  /** On its own timetable (not a guest on another's lane, not a patrol): only then does it dwell at a stop. */
  readonly timetabled: boolean;
  /** Its next bend as `nextBend` keeps it on the car (found here when absent). */
  readonly next?: NextBend;
}

/** The car's signal: pulled over for a siren the right, pulling away from a stop the left, else its way's next bend. */
export const trafficSignal = (i: SignalInput): TurnSignal => {
  if (i.wreck) return 0;
  if (i.pullOver !== null && i.pullOver > PULL_OVER_SIGNAL) return 1;
  if (i.timetabled && i.lane.stops.length > 0 && pullsAway(i.lane, i.plan, i.s, i.clock)) return -1;
  return bendSignal(i.next ?? nextBend(i.lane, i.s, null), i.s, i.v);
};
