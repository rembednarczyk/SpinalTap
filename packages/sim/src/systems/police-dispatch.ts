import { type Vec3, bodySpec } from "@seki/core";
import { unitRoutes } from "../content/police-reach";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS, projectOn } from "../content/traffic";
import { slice } from "../content/traffic-lane";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { forgetBlock } from "../world/police-block";
import { CHASE_SECONDS, type StopReason, allOut, chaseGoal, joinedFlag, joinedUnits, keptOnHunt, seenAway, stopFlag, stopsOf, tessenHunts } from "../world/police-chase";
import { deliveryWayIn, isDeliveryRoute } from "../world/police-deliveries";
import { poseOn } from "../world/police-driver";
import { parkedNear } from "../world/police-parked";
import { PULL_REACH, pullOver } from "../world/police-kerb";
import { type LanePath, type LanePoint, lanePath, nearestLanePoint } from "../world/police-lanes";
import { PATROL_RADIUS, patrolBeats, patrolId } from "../world/police-patrol";
import { forgetPit } from "../world/police-pit";
import { backReach, wayFrom } from "../world/police-pursuit";
import { crewSeats } from "../world/police-seats";
import { MAX_UNITS, PARKED_INPUT, type PoliceCall, type PoliceUnit, onCall } from "../world/police-unit";
import { type Answer, type Flat, START_GAP, answerCall, flat, leaveBeat, nearestPatrol, watched } from "./police-answer";
import { carOf, comeOn, disembody, embody, spotOf } from "./police-unit-body";

/*
 * Tessen's dispatch (ADR-0116 §4, H4): which patrol goes out on a call or after her and by which way, a unit made of it
 * (`takeCall`) and put back on its beat (`release`), and its ways on from where it stands: after her again, back, along its
 * beat. What a unit does on its call is its stages' (`police-stages.ts`).
 */

/** Answers a call at `to` (the hunt's, `chaseGoal`), else at the lane's point nearest it: the nearest free patrol, or one coming in; none at all with `MAX_UNITS` out or no lane near the call. */
export const dispatch = (ctx: SimContext, player: Entity | null, call: PoliceCall, to: LanePoint | null = null): PoliceUnit | null => {
  const d = ctx.session.police;
  const near = to ?? nearestLanePoint(call.at.x, call.at.z);
  if (allOut(d) || !near) return null;
  const goal = { route: near.route, s: near.s };
  // Abandoned ones among them (`allOut`), more beats are out than her ring of lanes reckons with (`unitRoutes`): of the others one it holds.
  const known = d.units.length >= MAX_UNITS && player ? unitRoutes(TRAFFIC_ROWS, patrolBeats(), player.position.x, player.position.z, 0, () => false) : null;
  const free = patrolBeats()
    .map((b) => b.unit)
    .filter((unit) => !onCall(d, unit) && (known === null || known.has(patrolBeats()[unit]!.route)));
  const taken = d.units.map((u) => spotOf(ctx, u));
  // On a delivery street (stage 6b2) it comes in on it as a van does, out of her sight, off the other units.
  if (isDeliveryRoute(goal.route)) {
    const way = deliveryWayIn(goal, (p) => !watched(ctx, player, p) && taken.every((q) => flat(p, q) > START_GAP), player?.position ?? null);
    return takeAnswer(ctx, way && leaveBeat(ctx, player, call, free, way), call);
  }
  const answer = answerCall(ctx, player, call, goal, free, taken);
  return takeAnswer(ctx, answer, call);
};

const takeAnswer = (ctx: SimContext, answer: Answer | null, call: PoliceCall): PoliceUnit | null => (answer ? takeCall(ctx, answer, call) : null);

/**
 * A car of Tessen's hunt after W-3 (ADR-0116 stage 6b2, the user's decision of 13.12): it drives to `goal`, a lane's point
 * near her at `at`, and its crew walks to her on her trail (`onHerTrail`); null with none free (`MAX_UNITS` out, no way).
 */
export const huntCar = (ctx: SimContext, player: Entity, goal: LanePoint): PoliceUnit | null =>
  dispatch(ctx, player, { at: { ...player.position }, kind: "secure", seconds: CHASE_SECONDS }, goal);

/** The patrol of `answer` out on `call` along its way (by the kerb at its end); one on the street becomes the car on the call where it drives, as it drives. */
const takeCall = (ctx: SimContext, answer: Answer, call: PoliceCall): PoliceUnit => {
  // Clear of the cars parked by the kerb there (G-2150); on Tessen's hunt as ever.
  const parked = tessenHunts(ctx.state.domain.heat) ? [] : parkedNear(ctx, poseOn(answer.path, answer.path.length), PULL_REACH);
  const path = pullOver(answer.path, bodySpec("tessen-hover").half.x, parked);
  const u: PoliceUnit = { unit: answer.unit, id: patrolId(answer.unit), call, stage: "respond", path, along: 0, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] };
  ctx.session.police.units.push(u);
  // Off its way at its timetable's speed if it answers from where that puts it: a loaded game has not got the patrol on
  // the street (the traffic is not saved, ADR-0050), so the unit is the same with it or without (G-1656); without it,
  // where `stepUnit` would give it a body (near her, out of her sight). Off its timetable, at the patrol's speed.
  const live = answer.live?.vehicle ? answer.live : null;
  const player = ctx.world.with("player").first ?? null;
  const here = poseOn(u.path, u.along);
  if (live) ctx.world.remove(live);
  if (live) embody(ctx, u, answer.due ?? live.vehicle!.v);
  else if (answer.due !== undefined && player && flat(here, player.position) <= PATROL_RADIUS && !watched(ctx, player, here)) comeOn(ctx, u, answer.due);
  return u;
};

/** How far on along its lane a patrol that heard a shot pulls up (m): its stop at 4 m/s² from its speed, and this much more. */
const PULL_UP = 8;
/** It stops this far short of her (m) if she stands on its lane ahead, within as much of it. */
const SHORT_OF_HER = 8;

/**
 * A patrol on its beat heard her shot or took it (ADR-0116 §5, the user's decision of 13.12): it pulls up by the kerb on
 * its own lane and its crew gets out and goes for her, a unit of the hunt on a call to where she shot, as any; Tessen's
 * support comes by car meanwhile (`CHASE_UNITS`). None with `MAX_UNITS` out or its lane ending before it stops.
 */
export const pullUp = (ctx: SimContext, patrol: Entity, at: Vec3): void => {
  const st = patrol.vehicle;
  const d = ctx.session.police;
  if (!st?.patrol || allOut(d) || onCall(d, st.patrol.unit)) return;
  const r = TRAFFIC_ROUTES[st.route]!;
  // Short of her if she stands on its lane ahead (`SHORT_OF_HER`), braking harder than at 4 m/s² if it must: never on her (v1742c).
  const her = projectOn(r.points, at.x, at.z);
  const stop = st.s + (st.v * st.v) / (2 * 4);
  const ahead = her.s > st.s && her.d < SHORT_OF_HER;
  const to = ahead ? Math.max(st.s + 1, Math.min(stop + PULL_UP, her.s - SHORT_OF_HER)) : stop + PULL_UP;
  if (to > r.length) return;
  const points = slice(r.points, st.s, to);
  takeCall(ctx, { unit: st.patrol.unit, path: lanePath(points, points.map(() => r.speed)), live: patrol }, { at: { ...at }, kind: "secure", seconds: CHASE_SECONDS });
};

/**
 * A patrol on its beat sees her while Tessen hunts her (ADR-0116 stage 8b): it reports in (`PoliceJoined`, the radio) and goes
 * after her on its way to the lane by her (`chaseGoal`), a unit of the hunt past the level's cars (`joinedFlag`). None with
 * `MAX_UNITS` out, or with no way to her (she off the lanes: its crew's eyes keep the contact as before).
 */
export const joinHunt = (ctx: SimContext, patrol: Entity, player: Entity): void => {
  const u = afterHer(ctx, patrol, player);
  if (!u) return;
  raiseFlag(ctx, joinedFlag(u.id));
  ctx.bus.emit("PoliceJoined", { vehicleId: u.id, at: { ...patrol.position } });
};

/** The patrol on its beat off it and after her, on its way to the lane by her (`chaseGoal`); null with `MAX_UNITS` out or no way. */
const afterHer = (ctx: SimContext, patrol: Entity, player: Entity): PoliceUnit | null => {
  const st = patrol.vehicle;
  const d = ctx.session.police;
  if (!st?.patrol || allOut(d) || onCall(d, st.patrol.unit)) return null;
  const goal = chaseGoal(player.position, player.position);
  const answer = goal && nearestPatrol(ctx, goal, [st.patrol.unit]);
  return answer ? takeCall(ctx, answer, { at: { ...player.position }, kind: "secure", seconds: CHASE_SECONDS }) : null;
};

/**
 * A patrol on its beat whose crew saw her drive recklessly (ADR-0116 stage 8c2), or warned her of her weapon (`check`, 8d1),
 * goes after her to stop her, its siren on (the way to a call's, `sirenOn`), with no hunt: `stopFlag` marks it, its start and
 * why (`police-stop.ts` settles it), and its crew tells her to stop (`PoliceWarning`). False with none.
 */
export const stopHer = (ctx: SimContext, patrol: Entity, player: Entity, reason: StopReason = "reckless"): boolean => {
  const u = afterHer(ctx, patrol, player);
  if (!u) return false;
  raiseFlag(ctx, stopFlag(u.id, ctx.tick, reason));
  ctx.bus.emit("PoliceWarning", { by: u.id, warning: "stop", at: { ...patrol.position } });
  return true;
};

/** Done with the call: off the street out of her sight, back to the traffic on its beat's timetable (`RESYNC`). */
export const release = (ctx: SimContext, u: PoliceUnit): void => {
  const e = carOf(ctx, u.id);
  if (e) disembody(ctx, e);
  const d = ctx.session.police;
  d.units = d.units.filter((o) => o !== u);
  lowerFlag(ctx, joinedFlag(u.id));
  forgetPit(ctx, u.id);
  forgetBlock(ctx, u.id);
  for (const s of stopsOf(ctx.state.domain.flags)) if (s.id === u.id) lowerFlag(ctx, s.flag);
};

/**
 * The way back to the nearest point of its beat, from where it stands: from the nearest lane beside it
 * that runs its way and has one (the lane nearest the kerb may be another route's, with no way to its
 * beat, PR #1477); null with none. Its beat, the lanes beside it and the search's reach are in the call's ring
 * (`TrafficRing.calls`, ADR-0115 B3c6d2, k1581 D4): over part of the tiles it reads the city's or names what is not loaded.
 * The search is cut by cost (`backCost`, k1608 W2) and held within `backReach` of where it stands, in the call's ring
 * (G-1662): a lane with no way to the beat reads no further, and every way back from a call lies within both, so it
 * answers as uncut.
 */
export const wayBack = (u: Pick<PoliceUnit, "unit" | "path">, here: Flat): LanePath | null => {
  const route = patrolBeats()[u.unit]!.route;
  return wayFrom(u, here, { route, s: projectOn(TRAFFIC_ROUTES[route]!.points, here.x, here.z).s }, u.path.length, backReach());
};

/**
 * Tessen hunts her and she was last seen far from where the unit stands (stage 6b): it goes after her, a call to
 * where she was last seen, the way from where it parked as its way back's; null with none (it goes back to its beat).
 */
export const recall = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat): Pick<PoliceUnit, "call" | "path"> | null => {
  const heat = ctx.state.domain.heat;
  if (!tessenHunts(heat) || !seenAway(u, heat) || !keptOnHunt(ctx.session.police, u, heat, joinedUnits(ctx.state.domain.flags))) return null;
  const near = chaseGoal(player?.position ?? null, heat.lastKnown);
  const way = near ? wayFrom(u, here, { route: near.route, s: near.s }) : null;
  if (!way) return null;
  return { call: { at: { ...heat.lastKnown }, kind: "secure", seconds: CHASE_SECONDS }, path: pullOver(way, bodySpec("tessen-hover").half.x) };
};

/** On along its beat to its end from where its way back ended. */
export const beatOn = (u: Pick<PoliceUnit, "unit">, here: Flat): LanePath => {
  const r = TRAFFIC_ROUTES[patrolBeats()[u.unit]!.route]!;
  const s = projectOn(r.points, here.x, here.z).s;
  const points = slice(r.points, s, r.length);
  return lanePath(points, points.map(() => r.speed));
};
