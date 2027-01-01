import { type ActivityId, type EntityId, type GameClock, type Vec3, secondsSince } from "@seki/core";

/**
 * Vocabulary of routines and activities (ADR-0040). Kept free of the component file so the
 * schedule stops and the content tables can name it without a cycle.
 */

/**
 * What a character does at a stop: one activity, or a cycle of them that changes every
 * `minutes` game minutes from the start of the stop (a cook who sweeps between orders).
 */
export type ActivityPlan = ActivityId | { readonly cycle: readonly [ActivityId, ...ActivityId[]]; readonly minutes: number };

/** The activity of `plan` at the clock's time, counted from minute `from` of the day. A pure function of the clock. */
export const planActivity = (plan: ActivityPlan, clock: GameClock, from = 0): ActivityId => {
  if (typeof plan === "string") return plan;
  const step = Math.floor(secondsSince(clock, from) / 60 / Math.max(1, plan.minutes));
  return plan.cycle[step % plan.cycle.length] ?? plan.cycle[0];
};

/** Carrying (ADR-0128): shopping in the hands, a crate before the chest. Only passers-by carry (17.12). */
export type CarryActivity = Extract<ActivityId, "carry_bag" | "carry_box">;
/** Seconds a carrier stands with its load at the end of the walk before it puts it down (ADR-0128). */
export const CARRY_DROP_TIME = 2;
/** A carrier walks at this share of its speed (ADR-0128). */
export const CARRY_SPEED_FACTOR = 0.8;

/**
 * Kinds of activity spots (smart spots) placed in the districts. A `stage` spot is a scenario
 * point of a stage's programme (ADR-0111): the programme sends someone there, never a routine.
 */
export type SpotKind = "bench" | "wall" | "vending" | "stall" | "bar" | "stage";

/** A place in a district where a passer-by stops and does something, facing `yaw`. */
export interface ActivitySpot {
  readonly id: string;
  readonly chunk: string;
  readonly kind: SpotKind;
  /** Where the feet stand. On the ground floor of the chunk. */
  readonly at: Vec3;
  readonly yaw: number;
  /** Narrows the kind's activities (nothing to lean on out on the quay). */
  readonly only?: readonly [ActivityId, ...ActivityId[]];
  /**
   * The spot is a seat of a piece of the scene (a bench of the map): the piece offers it, the character
   * only uses it (smart objects), so it is drawn sitting on it, not on a stool of its own (ADR-0040).
   */
  readonly seat?: "scene";
}

/**
 * A background passer-by (ADR-0040): unnamed, unkeyed and not saved. Where it goes is a pure
 * function of the seed, the clock and its index, so a loaded game puts it back on its routine.
 * The walking state below is transient.
 */
export interface Passerby {
  readonly chunk: string;
  readonly index: number;
  /** The spot of the current slot of its routine. */
  goal: Vec3;
  /** Facing at the spot. */
  yaw: number;
  /** What it does once there. */
  activity: ActivityId;
  /** The spot's seat of the scene, if it sits on one (`ActivitySpot.seat`). */
  seat?: "scene";
  /** Where it walks right now on the way (round an obstacle), and the seconds until it looks again. */
  waypoint: Vec3 | null;
  repath: number;
  /** A resident walking a route of the crowd (ADR-0041) instead of going to a spot. */
  lane?: LaneWalk;
  /** A load carried to the spot (ADR-0128): held on the way and for `drop` seconds more once there. */
  carry?: { readonly activity: CarryActivity; drop: number };
}

/**
 * A resident's walk round its route (ADR-0041). Where it should be is a pure function of the
 * clock (`phase` plus the way it goes times its speed); `shift`, `avoid` and `rejoin` are
 * transient: how far it fell behind after running off, how far it stepped aside for someone in
 * its way, and where it heads back to the route.
 */
export interface LaneWalk {
  readonly lane: string;
  /** Arc length at clock zero (m). */
  readonly phase: number;
  /** Walking speed (m/s). */
  readonly speed: number;
  /** 1 round the lane's points in order, -1 the other way. */
  readonly dir: 1 | -1;
  shift: number;
  avoid: number;
  /** Arc length of the lane point it walks back to after running off; null while on its way round. */
  rejoin: number | null;
  /** The delivery van it makes way for, until the van is past it (G-2283). */
  van?: EntityId;
  /** How it goes by that van: where it was last seen to get on and for how long it has not (s), which way round it (G-2307, G-2306). */
  by?: VanPass;
}

/** A walker beside a delivery van (`makeWayForVan`), gone once the van is past. */
export interface VanPass {
  x: number;
  z: number;
  held: number;
  /** The side of the van it steps aside to: 1 its right, -1 its left. */
  side: 1 | -1;
  /** Wedged, it goes the other way along or round the van than it went. */
  turned: boolean;
  /** Wedged on its way round the van, it keeps close by it. */
  close: boolean;
  /** Where it was on its route, or went back to, as it came to the van (m round it). */
  readonly from: number;
  /** Where its route goes on past a van that stands for the player (m round it), and which way round the van it goes there. */
  to?: number;
  way?: 1 | -1;
}
