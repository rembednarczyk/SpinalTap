import { type Vec3, bodySpec } from "@seki/core";
import { LANE_GRAPH, TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { backCost, callSpan } from "../content/police-reach";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { type LanePath, type LanePoint, lanePointsNear, laneRoute } from "./police-lanes";
import { poseOn } from "./police-driver";
import { pullOver } from "./police-kerb";
import { CHASE_LANE, CHASE_NEAR, CHASE_SECONDS, PARK_GAP, isOut, joinedUnits, keptOnHunt, stopsOf, tessenHunts } from "./police-chase";
import { crewOut } from "./police-crew";
import type { PoliceUnit } from "./police-unit";
import type { CarState } from "./vehicle/state";

/*
 * The hunt after her car (ADR-0116 §5, stage 6c). Patterns: Reynolds's pursuit and offset pursuit ("Steering
 * Behaviors For Autonomous Characters", 1999): a pursuer steers for where its quarry will be, `p + v·T`, with `T`
 * the time it takes to get there, and one of a group for a point set off that one. Differences: the cars keep to
 * the lane graph (its lanes are clear of the street's blocks; off them they would need the avoidance a road block
 * brings, a later stage), so the point aimed at is the lane's nearest it, and the way to it is planned anew once a
 * second; the offsets lie behind her along her way, a column, since a point beside her falls on the lane the other
 * way. The units of the level (`keptOnHunt`) take their places by their ids.
 */

/** The longest she is foreseen ahead (s, §5: `T = min(3 s, d / (v + 1))`). */
export const LEAD_MOST = 3;
/** How often a car after hers plans its way anew (s): by the step's number, so a save loads into the same plans. */
export const REPLAN = 1;
/** A way is planned anew only when its end lies this far off the point aimed at now (m). */
export const REAIM = 6;
/** The first car's point lies this far behind her foreseen place (m): a car's length and §5's 6 m behind hers; each next one `PARK_GAP` more. */
export const BEHIND = 9;
/** A car of Tessen's stops this far behind another (m, §5's separation): `STOP_GAP` is for any other thing. */
export const SEPARATION = 6;
/** The room a car of Tessen's on a call leaves beside another driving across its way or into it (m): it waits for it this far off (G-1597, PR #1880: one went by another waiting at a merge 4.57 m off). */
export const SIDE_SEPARATION = 5;
/** She moving slower than this (m/s), her heading is not read: the column lies on the side the car comes from. */
const STILL = 1;
/** How far from where it stands the lanes it may take its new way from lie (m): its own lane, moved to the kerb by up to 2.4 m (`pullOver`), and the lanes beside it (`wayBack`'s). */
const WAY_REACH = 6;

type Flat = { readonly x: number; readonly z: number };
type Car = Entity & { car: CarState };

/** How far ahead she is foreseen (s): the time to her at its speed plus one, at most `LEAD_MOST`. */
export const leadTime = (d: number, speed: number): number => Math.min(LEAD_MOST, d / (Math.max(0, speed) + 1));

/**
 * The point the car of rank `rank` at `from`, driving at `speed`, aims at: her foreseen place `p + v·T`, and
 * `BEHIND + rank·PARK_GAP` behind it along her way; while she stands, behind her car's heading (`facing`), else on the car's side of her.
 */
export const aimAt = (her: Flat, vel: Flat, from: Flat, speed: number, rank: number, facing: Flat | null = null): Flat => {
  const T = leadTime(Math.hypot(her.x - from.x, her.z - from.z), speed);
  const p = { x: her.x + vel.x * T, z: her.z + vel.z * T };
  const v = Math.hypot(vel.x, vel.z);
  const [bx, bz] = v >= STILL ? [-vel.x / v, -vel.z / v] : facing ? [-facing.x, -facing.z] : [from.x - her.x, from.z - her.z];
  const l = Math.hypot(bx, bz) || 1;
  const back = BEHIND + rank * PARK_GAP;
  return { x: p.x + (bx / l) * back, z: p.z + (bz / l) * back };
};

/** Does the lane at `q` run along `heading`? */
export const runs = (q: LanePoint, heading: Flat): boolean => {
  const r = TRAFFIC_ROUTES[q.route]!;
  const [a, b] = [pointAt(r.points, q.s), pointAt(r.points, Math.min(r.length, q.s + 1))];
  return (b.x - a.x) * heading.x + (b.z - a.z) * heading.z > 0;
};

/** The lane's point nearest `aim` within `CHASE_LANE`, of a lane running her way (`heading`) if one is there. */
export const aimLane = (aim: Flat, heading: Flat): LanePoint | null => {
  const near = lanePointsNear(aim.x, aim.z, CHASE_LANE);
  const q = near.find((o) => runs(o, heading)) ?? near[0];
  return q ? { route: q.route, s: q.s } : null;
};

/**
 * How far from where a unit stands by its call's goal its way back reads (m, G-1662): the call's ring holds every route
 * within `callSpan` of the goal, and the unit stands within `WAY_REACH` of it. Cut by cost alone, a lane with no way to
 * its beat read the cut's whole ellipse (`backCost`), kilometres past the ring.
 */
export const backReach = (): number => callSpan(LANE_GRAPH.least, LANE_GRAPH.top) - WAY_REACH;

/**
 * The way to `to` from where the unit stands, facing its way at `at` along it: from the nearest lane beside it that
 * runs its way and has one (`wayBack`'s, cut by `backCost`, and within `reach` of where it stands); null with none. The
 * lane `to` lies ahead on goes first: a nearer lane beside it may have no way to it (Al. Unii Lubelskiej's two, G-1429),
 * its search reading the cut's whole ellipse.
 */
export const wayFrom = (u: Pick<PoliceUnit, "path">, here: Flat, to: LanePoint, at = u.path.length, reach = Infinity): LanePath | null => {
  const round = Number.isFinite(reach) ? { x: here.x, z: here.z, r: reach } : null;
  const facing = poseOn(u.path, at);
  const most = backCost(LANE_GRAPH.least);
  const near = lanePointsNear(here.x, here.z, WAY_REACH);
  const ahead = (o: LanePoint): boolean => o.route === to.route && o.s <= to.s;
  for (const from of [...near.filter(ahead), ...near.filter((o) => !ahead(o))]) {
    const r = TRAFFIC_ROUTES[from.route]!;
    const [a, b] = [pointAt(r.points, from.s), pointAt(r.points, Math.min(r.length, from.s + 1))];
    if ((b.x - a.x) * facing.tx + (b.z - a.z) * facing.tz <= 0) continue;
    const way = laneRoute({ route: from.route, s: from.s }, to, 1, most, round);
    if (way) return way;
  }
  return null;
};

/** Her car, at its wheel (Tessen in contact sees how fast it goes). */
const herCar = (ctx: SimContext): Car | null => {
  const id = ctx.session.driving;
  return id === null ? null : ((ctx.world.with("car").entities.find((e) => e.id === id) as Car | undefined) ?? null);
};

/** The stages a unit with its crew in may set off after her car from. */
const AFTER_HER = new Set<PoliceUnit["stage"]>(["respond", "arrive", "dismount", "engage"]);

/**
 * One step of the hunt after her car for unit `u` at `here` driving at `speed` (stage 6c): Tessen in contact with
 * her at the wheel, the unit one of the level's with its crew in, it plans its way anew each `REPLAN` to the lane's
 * point nearest its aim (`aimAt`, `aimLane`), off by more than `REAIM` from its way's end or its place. Her car
 * standing, only a unit whose way ends by it (within `BEHIND + REAIM`) plans anew (to its place in the column behind her): one on its way to
 * where she was last seen, or parked, keeps to stage 6b's rules (the row of cars, `seenAway`). True when it set off on
 * a new way.
 */
export const afterHerCar = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat, speed: number): boolean => {
  const heat = ctx.state.domain.heat;
  const d = ctx.session.police;
  // A unit stopping her for reckless driving (stage 8c2) goes after her car with no hunt: to where she is.
  const stopping = stopsOf(ctx.state.domain.flags).some((s) => s.id === u.id);
  if (!player || ctx.session.driving === null || (!stopping && (!tessenHunts(heat) || heat.searching))) return false;
  if (ctx.tick % Math.max(1, Math.round(REPLAN / ctx.dt)) !== 0 || !AFTER_HER.has(u.stage) || u.crew.length > 0 || u.acts.length > 0) return false;
  if (!stopping && !keptOnHunt(d, u, heat, joinedUnits(ctx.state.domain.flags))) return false;
  const rank = d.units.filter((o) => o === u || isOut(o)).sort((a, b) => a.id - b.id).indexOf(u);
  const car = herCar(ctx);
  if (!car) return false;
  // Where Tessen saw her last (in contact: where she is), and her car's velocity.
  const [p, vel] = [stopping ? player.position : heat.lastKnown, car.car.vel];
  if (!p) return false;
  const moving = Math.hypot(vel.x, vel.z) >= STILL;
  const goal = u.stage === "respond" ? poseOn(u.path, u.path.length) : here;
  if (!moving && (u.stage !== "respond" || Math.hypot(car.car.pos.x - goal.x, car.car.pos.z - goal.z) >= BEHIND + REAIM)) return false;
  // Her way: her velocity's, or standing her car's heading (the nearest lane may be the other carriageway's).
  const facing = { x: Math.sin(car.yaw), z: Math.cos(car.yaw) };
  const to = aimLane(aimAt(p, vel, here, speed, rank, facing), moving ? vel : facing);
  if (!to) return false;
  const end = pointAt(TRAFFIC_ROUTES[to.route]!.points, to.s);
  if (Math.hypot(end.x - goal.x, end.z - goal.z) <= REAIM) return false;
  const way = wayFrom(u, here, to, u.stage === "respond" ? u.along : u.path.length);
  if (!way) return false;
  u.call = { at: { ...p }, kind: "secure", seconds: CHASE_SECONDS };
  // On its way already, it keeps its time stuck, held up and its way round a body: a new way each second must not keep
  // it from giving up its body unseen (`STUCK_AFTER`) or from going round one on the lane (`PASS_AFTER`).
  if (u.stage !== "respond") [u.stuck, u.aside, u.blocked] = [0, 0, 0];
  [u.stage, u.path, u.along, u.left] = ["respond", pullOver(way, bodySpec("tessen-hover").half.x), 0, 0];
  return true;
};

/**
 * A unit at its place with its crew in, kept there after her car (stage 6b: after her in a car, they stay in), lets
 * its crew out once she is on foot within `CHASE_NEAR` of it, Tessen hunting her: to her, as at a call (6c).
 */
export const crewToHer = (ctx: SimContext, player: Entity | null, u: PoliceUnit, car: Car | null): void => {
  if (!player || !car || u.stage !== "engage" || u.crew.length > 0 || u.acts.length > 0 || ctx.session.driving !== null) return;
  if (!tessenHunts(ctx.state.domain.heat) || Math.hypot(player.position.x - car.car.pos.x, player.position.z - car.car.pos.z) > CHASE_NEAR) return;
  u.call = { ...u.call, at: { ...(player.position as Vec3) } };
  crewOut(ctx, u, car);
};
