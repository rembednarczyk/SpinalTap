import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { LANE_GRAPH, TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { BOX_SLACK, offBox } from "../content/lane-graph";
import { COME_IN, NEAR_UNIT, SEEN_SHARE, nearCost } from "../content/police-reach";
import { JOIN_GAP, type LanePath, type LanePoint, laneRoute, startsToward } from "../world/police-lanes";
import { ON_TIME, PATROL_RADIUS, following, patrolId, patrolOn, patrolPlan } from "../world/police-patrol";
import type { PoliceCall } from "../world/police-unit";
import { inPlayerView } from "./crime-system";

/*
 * Who answers a call of Tessen's (ADR-0116 §4, stage 5a; out of `police-call-system.ts`, G-1397): the free patrol with the
 * quickest way to it along the lane graph if that way is `NEAR_UNIT` long at most, else the patrol of the nearest beat coming
 * in from a lane 120-260 m of driving short of the call, out of the player's sight.
 */

/**
 * How much shorter than the line between its ends a way found may be (m): the join's millimetre and the last bits of a
 * double. A way's length is that of its line (`lanePath`), which starts at the patrol's point on its lane and ends at the
 * goal's point; the jump of a zero-length edge (a lane's end on into its `then`, round a ring) is a straight piece of the
 * line, counted in its length, so it shortens nothing (v1581). Only joining the pieces drops a point within `JOIN_GAP` of
 * the one before, the goal's among them, and a point on a lane lies in its box but for `BOX_SLACK`.
 */
export const NEAR_SLACK = JOIN_GAP + BOX_SLACK;

/** A unit comes in no nearer another unit than this (m): two at once came in on one spot (v1742). */
export const START_GAP = 30;

export type Flat = { readonly x: number; readonly z: number };

export const flat = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);
const lanePoint = (at: LanePoint): Flat => pointAt(TRAFFIC_ROUTES[at.route]!.points, at.s);

/** Would the player see a unit come or go at `p`? */
export const watched = (ctx: SimContext, player: Entity | null, p: Flat): boolean =>
  player !== null && flat(p, player.position) < PATROL_RADIUS * SEEN_SHARE && inPlayerView(ctx, player, { x: p.x, y: player.position.y, z: p.z });

/**
 * Where the patrol of beat `unit` is: where its timetable puts it, a loaded game's too (the traffic is not saved, ADR-0050),
 * with its speed there (`due`); on the street off its timetable (held up, following her), where the traffic drives it (G-1656).
 */
const patrolPoint = (ctx: SimContext, unit: number): { at: LanePoint; live: Entity | null; due?: number } => {
  const live = ctx.world.with("vehicle").entities.find((e) => e.id === patrolId(unit)) ?? null;
  const at = patrolOn(ctx.seed, unit, ctx.state.domain.clock);
  const st = live?.vehicle;
  if (!st || (st.route === at.route && !following(st) && Math.abs(st.s - at.s) < ON_TIME)) return { at, live, due: patrolPlan(ctx.seed, unit).speed };
  return { at: { route: st.route, s: st.s }, live };
};

/** Who answers, along which way, the patrol on the street it was if any, and its timetable's speed if it answers from where that puts it (G-1656). */
export type Answer = { readonly unit: number; readonly path: LanePath; readonly live: Entity | null; readonly due?: number };

/**
 * The free patrol with the quickest way to `goal` (the lower beat on a tie), if `NEAR_UNIT` long at most. A way is
 * never shorter than the line between its ends (the triangle inequality, but for `NEAR_SLACK`), so a patrol whose
 * lane's box, or its point, lies further than that from the goal has none near enough, and its lane and the graph
 * round it are not read (ADR-0115 B3c6b): over part of the map's tiles a patrol far off is passed over, as over the
 * whole city. The search is cut by cost (`nearCost`, B3c6d2, k1581 D2): a way dearer is longer than `NEAR_UNIT`, so it
 * answers as uncut and reads no further than the ellipse round the patrol and the goal the traffic's ring holds.
 */
export const nearestPatrol = (ctx: SimContext, goal: LanePoint, free: readonly number[]): Answer | null => {
  const end = lanePoint(goal);
  const most = nearCost(LANE_GRAPH.least);
  let best: Answer | null = null;
  for (const unit of free) {
    const { at, live, due } = patrolPoint(ctx, unit);
    if (offBox(LANE_GRAPH.box(at.route), end.x, end.z) > NEAR_UNIT + NEAR_SLACK || flat(lanePoint(at), end) > NEAR_UNIT + NEAR_SLACK) continue;
    const path = laneRoute(at, goal, 1, most);
    if (path && path.length <= NEAR_UNIT && (!best || path.cost < best.path.cost)) best = due === undefined ? { unit, path, live } : { unit, path, live, due };
  }
  return best;
};

/**
 * Of the free patrols out of her sight, the one nearest the call (the lower beat on a tie), the nearest lane's box first:
 * a patrol whose lane's box lies further than the nearest found is never nearer, so its lane is not read (ADR-0115 B3c6b).
 */
const nearestUnit = (ctx: SimContext, player: Entity | null, call: PoliceCall, free: readonly number[]): { unit: number; live: Entity | null } | null => {
  const units = free.flatMap((unit) => {
    const p = patrolPoint(ctx, unit);
    return p.live && watched(ctx, player, p.live.position) ? [] : [{ unit, at: p.at, live: p.live, off: offBox(LANE_GRAPH.box(p.at.route), call.at.x, call.at.z) }];
  });
  units.sort((a, b) => a.off - b.off || a.unit - b.unit);
  let pick: { unit: number; live: Entity | null; d: number } | null = null;
  for (const u of units) {
    if (pick && u.off > pick.d + BOX_SLACK) break;
    const d = flat(lanePoint(u.at), call.at);
    if (!pick || d < pick.d || (d === pick.d && u.unit < pick.unit)) pick = { unit: u.unit, live: u.live, d };
  }
  return pick;
};

/** A unit coming in from further off: the patrol of the beat nearest the call, on a lane `COME_IN` of driving short of it, out of her sight. */
const comingIn = (ctx: SimContext, player: Entity | null, call: PoliceCall, goal: LanePoint, free: readonly number[], taken: readonly Flat[]): Answer | null => {
  // Not where another unit drives or stands (`taken`): two called in one step came in on one spot, each the other's obstacle for good (v1742).
  const clear = (p: Flat): boolean => taken.every((q) => flat(p, q) > START_GAP);
  const starts = startsToward(goal, COME_IN.least, COME_IN.most).filter(({ at }) => !watched(ctx, player, lanePoint(at)) && clear(lanePoint(at)));
  starts.sort((a, b) => Math.abs(a.length - COME_IN.best) - Math.abs(b.length - COME_IN.best) || a.at.route - b.at.route || a.at.s - b.at.s);
  const from = starts[0];
  const path = from ? laneRoute(from.at, goal) : null;
  return path ? leaveBeat(ctx, player, call, free, path) : null;
};

/**
 * The patrol nearest the call leaves its beat unseen (or another goes) and comes in along `path`; null with none. It is the
 * same car on the call, as one that took it where it drove: what she did to it stays done (`keepShotCars`, G-1815).
 */
export const leaveBeat = (ctx: SimContext, player: Entity | null, call: PoliceCall, free: readonly number[], path: LanePath): Answer | null => {
  const pick = nearestUnit(ctx, player, call, free);
  if (!pick) return null;
  if (pick.live) {
    ctx.world.remove(pick.live);
    ctx.streamer.streamedOut.add(pick.live.id);
  }
  return { unit: pick.unit, path, live: null };
};

/** Who answers a call at `goal` (a lane's point nearest `call`), of the `free` patrols: the nearest, or one coming in, off where the units out are (`taken`); null with none. */
export const answerCall = (ctx: SimContext, player: Entity | null, call: PoliceCall, goal: LanePoint, free: readonly number[], taken: readonly Flat[] = []): Answer | null =>
  nearestPatrol(ctx, goal, free) ?? comingIn(ctx, player, call, goal, free, taken);
