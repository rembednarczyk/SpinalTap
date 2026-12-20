import { type EntityId, PATROL_SIGHT, type Vec3, bodySpec } from "@seki/core";
import { TRAFFIC_ROUTES, projectOn } from "../content/traffic";
import { slice } from "../content/traffic-lane";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { driveHeightAt } from "../world/drive-surface";
import { type LanePath, type LanePoint, lanePath, nearestLanePoint } from "../world/police-lanes";
import { CHASE_CHORD, type Obstacle, STOP_GAP, gapAhead, goRound, poseOn, progressOn, pursue, speedOn } from "../world/police-driver";
import { pullOver } from "../world/police-kerb";
import { deliveryWayIn, isDeliveryRoute } from "../world/police-deliveries";
import { rowSpot } from "../world/police-row";
import { CREW_WAIT, crewIn, crewOut, crewWalk, stepCrewActs } from "../world/police-crew";
import { SIREN_HEARD, paceOf, sirenOn, wailsAt } from "../world/police-siren";
import { PATROL_RADIUS, patrolBeats, patrolId } from "../world/police-patrol";
import { MAX_UNITS, PARKED_INPUT, type PoliceCall, type PoliceStage, type PoliceUnit, onCall } from "../world/police-unit";
import { CHASE_SECONDS, PARK_GAP, chaseGoal, chaseLacks, joinedFlag, joinedUnits, keptOnHunt, seenAway, type StopReason, stopFlag, stopsOf, tessenHunts } from "../world/police-chase";
import { settleStops } from "./police-stop";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { v3 } from "../world/vehicle/frame";
import { type CarState, forwardSpeed, newCar } from "../world/vehicle/state";
import { placeEntity } from "../world/vehicle/world-car";
import { worldTimeScale } from "./ability-system";
export { type Answer, NEAR_SLACK, answerCall } from "./police-answer";
import { type Answer, type Flat, START_GAP, answerCall, flat, leaveBeat, nearestPatrol, watched } from "./police-answer";
import { TRACK_GRACE } from "./ai/ganger-perception";
import { securityKey } from "../world/reinforcements";
import { tessenHuntCars } from "../world/tessen-squad";
import { SEPARATION, SIDE_SEPARATION, afterHerCar, backReach, crewToHer, wayFrom } from "../world/police-pursuit";

/*
 * Tessen's patrol cars on calls (ADR-0116 §4, stage 5a): the dispatch and the units' stages (State,
 * `police-unit.ts`). A call goes to the free patrol with the quickest way to it along the lane graph
 * (A*, `police-lanes.ts`) if that way is `NEAR_UNIT` long at most; else the patrol of the nearest beat
 * comes in from a lane 120-260 m of driving short of the call, out of the player's sight. LOD of the
 * simulation (as the traffic's, ADR-0050, and a patrol's, G-1147): within `PATROL_RADIUS` of the player
 * the unit is a car with physics its driver drives (`police-driver.ts`); further off, or kept off a while
 * after it got stuck, it drives on along its way with no body, at its routes' speeds. It becomes a body
 * and stops being one only out of her sight, and goes back to the traffic only out of it. Stuck, it gives
 * up the body only after a while out of her sight (`UNSEEN_AFTER`), a hysteresis as open worlds keep a
 * car's physics a moment after it leaves the frame: at her first glance away it would vanish from before
 * her (G-1164). A body on its way it goes round first, as the traffic goes round her (`goRound`). Before the
 * vehicle system, which drives the cars by their controls. No randomness: the ties go to the lower beat, route and arc length.
 */
/** It has arrived within this much of its way's end (m), slower than this (m/s). */
const ARRIVED = { gap: 4, speed: 1.5 } as const;
/** The timed stages (s): stopping, the crew getting out, getting back in; the call's own (securing a crime's place, §4: some 60 s) in between. */
const STAGE_SECONDS: Readonly<Partial<Record<PoliceStage, number>>> = { arrive: 1, dismount: 2, remount: 2 };
/** Driving, it has not got on for this long (s): it gives up the physics where nobody has seen it this long (s), and drives on unseen this long (s). */
const STUCK_AFTER = 6;
const UNSEEN_AFTER = 1.5;
const GHOST = 5;
/** Parked with no way back in her sight, it looks again after this long (s). */
const WAIT_UNSEEN = 1;
/** A car of the traffic heading within this of its way (the cosine between them at least) stands in its row, not across it or the other way. */
const ROW_ALONG = 0.7;
/** A car parked this near its way's line (m) is on its way: the kerb's 2.4 m (`pullOver`) and the 2.8 m round a body (`goRound`: the crew at its doors). */
const LINE_SIDE = 5.5;

type Car = Entity & { car: CarState };

const carOf = (ctx: SimContext, id: EntityId): Car | null => (ctx.world.with("car").entities.find((e) => e.id === id) as Car | undefined) ?? null;

/** Where a unit is now: its car's, or its way's at its place along it with none. */
const spotOf = (ctx: SimContext, u: PoliceUnit): Flat => carOf(ctx, u.id)?.car.pos ?? poseOn(u.path, u.along);

/** The stages a unit stands parked in. */
const PARKED: readonly PoliceStage[] = ["arrive", "dismount", "engage", "remount"];

/**
 * Where along its way a unit lines up (stage 6b, v1742 round 2): `PARK_GAP` short of the nearest unit parked on its way
 * (across it by `LINE_SIDE` at most) within the last `PARK_GAP · MAX_UNITS` of it, then back off the crossings and the
 * corners (`rowSpot`); Infinity with none. The cars to one place park in a row in the order they come, the first at the
 * place, each next behind the last: none has to get by one parked (an order fixed at the call made the first there
 * close the lane to one whose place lay past it). One still driving there with less of its way to go (the lower id on a
 * tie) is in the row ahead too: its place behind it is known before it stops, so the next brakes for it in time
 * (v1742c: it came on 4 m past its place, onto the crossing). `driving` false: behind the parked ones only.
 */
const lineUp = (ctx: SimContext, u: PoliceUnit, driving = true): number => {
  let at = Infinity;
  const toGo = (o: PoliceUnit): number => o.path.length - o.along;
  // Where along its way `p` stands, if in the row's places ahead of it (heading its way, for a car of the traffic).
  const inRow = (p: Flat, yaw?: number): number | null => {
    const a = progressOn(u.path, p.x, p.z, u.along, 0, u.path.length - u.along + 1);
    const on = poseOn(u.path, a);
    if (yaw !== undefined && Math.sin(yaw) * on.tx + Math.cos(yaw) * on.tz < ROW_ALONG) return null;
    return a > u.along && u.path.length - a <= PARK_GAP * MAX_UNITS && flat(on, p) <= LINE_SIDE ? a : null;
  };
  for (const o of ctx.session.police.units) {
    if (o === u || !(PARKED.includes(o.stage) || (driving && o.stage === "respond" && (toGo(o) < toGo(u) || (toGo(o) === toGo(u) && o.id < u.id))))) continue;
    const a = inRow(spotOf(ctx, o));
    if (a !== null) at = Math.min(at, a - PARK_GAP);
  }
  // On its way to a call, a car of the traffic standing in the row's places is in the row as one parked (G-1776): pulled
  // over for it, or held there by the junction ahead, it does not move off while it stands behind it, and the next of a
  // row parks behind the last, as a crew parks behind a car stopped by the kerb.
  if (u.stage === "respond") {
    const end = poseOn(u.path, u.path.length);
    const room = PARK_GAP * MAX_UNITS + LINE_SIDE;
    for (const v of ctx.world.with("vehicle")) {
      if (v.vehicle.v > 0 || Math.abs(v.position.x - end.x) > room || Math.abs(v.position.z - end.z) > room) continue;
      const a = inRow(v.position, v.yaw);
      if (a !== null) at = Math.min(at, a - PARK_GAP);
    }
  }
  // Off the crossings and the corners: there the traffic stood before it for good (v1742c).
  return at === Infinity ? at : rowSpot(u.path, at);
};

/** The unit's car with physics at its place on its way, at `speed` along it: its body, its driver at the stick. */
const embody = (ctx: SimContext, u: PoliceUnit, speed: number): Car => {
  const p = poseOn(u.path, u.along);
  const yaw = Math.atan2(p.tx, p.tz);
  const ground = driveHeightAt(ctx.streamer.ground, p.x, p.z);
  const car = newCar("tessen-hover", p.x, ground, p.z, yaw);
  car.vel = v3(p.tx * speed, 0, p.tz * speed);
  const at = { x: p.x, y: ground, z: p.z };
  const velocity = { x: p.tx * speed, y: 0, z: p.tz * speed };
  const e = ctx.world.add({ id: u.id, position: at, prevPosition: at, yaw, prevYaw: yaw, pitch: 0, velocity, view: { kind: "vehicle", model: "tessen-hover", tint: 0 }, car, police: u }) as Car;
  placeEntity(e, car);
  e.prevPosition = { ...e.position };
  ctx.streamer.streamedOut.delete(u.id);
  [u.aside, u.blocked, u.unseen] = [0, 0, 0];
  return e;
};

const disembody = (ctx: SimContext, e: Car): void => {
  ctx.world.remove(e);
  ctx.streamer.streamedOut.add(e.id);
};

/** Answers a call at `to` (the hunt's, `chaseGoal`), else at the lane's point nearest it: the nearest free patrol, or one coming in; none at all with `MAX_UNITS` out or no lane near the call. */
const dispatch = (ctx: SimContext, player: Entity | null, call: PoliceCall, to: LanePoint | null = null): PoliceUnit | null => {
  const d = ctx.session.police;
  const near = to ?? nearestLanePoint(call.at.x, call.at.z);
  if (d.units.length >= MAX_UNITS || !near) return null;
  const goal = { route: near.route, s: near.s };
  const free = patrolBeats()
    .map((b) => b.unit)
    .filter((unit) => !onCall(d, unit));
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

/** The crew of the hunt's car `u` out of it: on her trail, as its squad came in on foot (ADR-0082): alerted, where she is, past the tracking's grace. */
const onHerTrail = (ctx: SimContext, player: Entity | null, u: PoliceUnit): void => {
  if (!player || !tessenHuntCars(ctx.state.domain.flags).includes(u.id)) return;
  for (const g of ctx.world.with("security").entities)
    if (g.ai && u.crew.includes(securityKey(g.security))) g.ai = { ...g.ai, alerted: true, lastKnown: { ...player.position }, lost: TRACK_GRACE };
};

/** Is a crew member of the hunt's car `u` still after her (stage 6b2)? The car waits for it at its place. */
const crewOnTrail = (ctx: SimContext, u: PoliceUnit): boolean =>
  u.crew.length > 0 &&
  tessenHuntCars(ctx.state.domain.flags).includes(u.id) &&
  ctx.world.with("security").entities.some((g) => !!g.ai?.alerted && !g.downed && u.crew.includes(securityKey(g.security)));

/** The patrol of `answer` out on `call` along its way (by the kerb at its end); one on the street becomes the car on the call where it drives, as it drives. */
const takeCall = (ctx: SimContext, answer: Answer, call: PoliceCall): PoliceUnit => {
  const path = pullOver(answer.path, bodySpec("tessen-hover").half.x);
  const u: PoliceUnit = { unit: answer.unit, id: patrolId(answer.unit), call, stage: "respond", path, along: 0, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], acts: [] };
  ctx.session.police.units.push(u);
  // Off its way at its timetable's speed if it answers from where that puts it: a loaded game has not got the patrol on
  // the street (the traffic is not saved, ADR-0050), so the unit is the same with it or without (G-1656); without it,
  // where `stepUnit` would give it a body (near her, out of her sight). Off its timetable, at the patrol's speed.
  const live = answer.live?.vehicle ? answer.live : null;
  const player = ctx.world.with("player").first ?? null;
  const here = poseOn(u.path, u.along);
  if (live) ctx.world.remove(live);
  if (live) embody(ctx, u, answer.due ?? live.vehicle!.v);
  else if (answer.due !== undefined && player && flat(here, player.position) <= PATROL_RADIUS && !watched(ctx, player, here)) embody(ctx, u, answer.due);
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
  if (!st?.patrol || d.units.length >= MAX_UNITS || onCall(d, st.patrol.unit)) return;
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
  if (!st?.patrol || d.units.length >= MAX_UNITS || onCall(d, st.patrol.unit)) return null;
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

/** What stands or drives on a unit's way: the traffic's vehicles, the cars with physics, the bodies on their feet. */
const obstacles = (ctx: SimContext, self: EntityId): Obstacle[] => {
  const out: Obstacle[] = [];
  for (const v of ctx.world.with("vehicle")) {
    const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    // A box by its heading too (G-1614): a trolleybus pulled over at a slant reached 6 m behind its middle, past the disc
    // of its half width, and the car pulling in to the kerb behind it drove into its back.
    out.push({ x: v.position.x, z: v.position.z, vx: tx * v.vehicle.v, vz: tz * v.vehicle.v, w: v.vehicle.half.w, l: v.vehicle.half.l, yaw: v.yaw });
  }
  for (const c of ctx.world.with("car")) {
    if (c.id === self) continue;
    const half = bodySpec(c.car.model).half;
    // A box by its heading: across the way at a merge its corner reaches past the disc (v1742).
    // Another of Tessen's it stops `SEPARATION` behind (stage 6c), any other `STOP_GAP`.
    out.push({ x: c.car.pos.x, z: c.car.pos.z, vx: c.car.vel.x, vz: c.car.vel.z, w: half.x, l: half.z, yaw: c.yaw, room: c.police ? SEPARATION - STOP_GAP : 0, side: c.police ? SIDE_SEPARATION : undefined });
  }
  for (const b of ctx.world.with("body")) {
    if (b.seated !== undefined) continue;
    out.push({ x: b.position.x, z: b.position.z, vx: b.velocity?.x ?? 0, vz: b.velocity?.z ?? 0, w: b.body.radius, l: b.body.radius, pass: true });
  }
  return out;
};

/** Done with the call: off the street out of her sight, back to the traffic on its beat's timetable (`RESYNC`). */
const release = (ctx: SimContext, u: PoliceUnit): void => {
  const e = carOf(ctx, u.id);
  if (e) disembody(ctx, e);
  const d = ctx.session.police;
  d.units = d.units.filter((o) => o !== u);
  lowerFlag(ctx, joinedFlag(u.id));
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
 * where she was last seen, the way from where it parked as its way back's; false with none (it goes back to its beat).
 */
const recall = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat): boolean => {
  const heat = ctx.state.domain.heat;
  if (!tessenHunts(heat) || !seenAway(u, heat) || !keptOnHunt(ctx.session.police, u, heat, joinedUnits(ctx.state.domain.flags))) return false;
  const near = chaseGoal(player?.position ?? null, heat.lastKnown);
  const way = near ? wayFrom(u, here, { route: near.route, s: near.s }) : null;
  if (!way) return false;
  u.call = { at: { ...heat.lastKnown }, kind: "secure", seconds: CHASE_SECONDS };
  [u.stage, u.path, u.along, u.left, u.stuck, u.aside, u.blocked] = ["respond", pullOver(way, bodySpec("tessen-hover").half.x), 0, 0, 0, 0, 0];
  return true;
};

/** On along its beat to its end from where its way back ended. */
export const beatOn = (u: Pick<PoliceUnit, "unit">, here: Flat): LanePath => {
  const r = TRAFFIC_ROUTES[patrolBeats()[u.unit]!.route]!;
  const s = projectOn(r.points, here.x, here.z).s;
  const points = slice(r.points, s, r.length);
  return lanePath(points, points.map(() => r.speed));
};

/** Where the unit stands parked, and which way: its car's, or its way's at its place along it with none. */
const parkedOf = (ctx: SimContext, u: PoliceUnit): Flat & { yaw: number } => {
  const e = carOf(ctx, u.id);
  if (e) return { x: e.position.x, z: e.position.z, yaw: e.yaw };
  const p = poseOn(u.path, u.along);
  return { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) };
};

/** The next stage after the one done. */
const next = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat): void => {
  const order: readonly PoliceStage[] = ["respond", "arrive", "dismount", "engage", "remount", "return"];
  // It never goes in her sight (the traffic's `SEEN_SHARE`): it goes as soon as she looks away (`stepUnit`).
  if (u.stage === "return") {
    if (!watched(ctx, player, here)) return release(ctx, u);
    // Back on its beat in her sight: on along it (`left` < 0), to its end at most, where it stands.
    const on = beatOn(u, here);
    if (on.length > 2 * ARRIVED.gap) [u.path, u.along] = [on, 0];
    u.left = -1;
    return;
  }
  if (u.stage === "remount") {
    if (recall(ctx, player, u, here)) return;
    const back = wayBack(u, here);
    if (back) [u.stage, u.path, u.along, u.left] = ["return", back, 0, 0];
    else if (watched(ctx, player, here)) u.left = WAIT_UNSEEN;
    else release(ctx, u);
    return;
  }
  u.stage = order[order.indexOf(u.stage) + 1]!;
  u.left = u.stage === "engage" ? u.call.seconds : (STAGE_SECONDS[u.stage] ?? 0);
  // Its crew (stage 5b): out of a car with its body, on foot to the place; back to their doors after (`crewWalk`).
  const car = carOf(ctx, u.id);
  // On the hunt (stage 6b) the crew gets out to her on foot only: after her in a car, they stay in it.
  if (u.stage === "dismount" && car && !(tessenHunts(ctx.state.domain.heat) && ctx.session.driving !== null)) {
    crewOut(ctx, u, car);
    onHerTrail(ctx, player, u);
  }
};

/** One step of driving its way: the driver at the stick of its car, or on along the way with no body. */
const drive = (ctx: SimContext, player: Entity | null, u: PoliceUnit, body: Car | null, dt: number): boolean => {
  // Its end: its way's, or its place in the line of cars parked by it. It brakes for its place behind one still driving
  // there too, but parks only behind one parked: standing `SEPARATION` behind one driving on, it is not at its place (G-1663).
  const line = lineUp(ctx, u);
  const end = Math.min(u.path.length, line);
  const place = Math.min(u.path.length, lineUp(ctx, u, false));
  if (!body) {
    u.along = Math.max(u.along, Math.min(end, u.along + speedOn(u.path, u.along) * paceOf(u) * dt));
    return u.along >= place - ARRIVED.gap;
  }
  const car = body.car;
  u.along = progressOn(u.path, car.pos.x, car.pos.z, u.along);
  const near = obstacles(ctx, u.id);
  const most = goRound(u, car, u.path, u.along, near, dt);
  // In the line it stops at its place: `pursue` stops `STOP_GAP` short of the gap it is given (Gipps).
  const gap = Math.min(gapAhead(car, u.path, u.along, near, u.aside), line - u.along + STOP_GAP);
  // On Tessen's hunt after her at the wheel, out of its crew's range of sight, it cuts the lane's corners as its pursuit
  // steers to close in on her car (G-1588); within it, and on a call, it keeps to them (the column of stage 6c; a call's
  // junctions it takes on the carriageway).
  const far = player !== null && flat(car.pos, player.position) > PATROL_SIGHT;
  const chord = far && ctx.session.driving !== null && tessenHunts(ctx.state.domain.heat) ? CHASE_CHORD : undefined;
  u.input = pursue(car, u.path, u.along, Math.min(most, speedOn(u.path, u.along) * paceOf(u)), gap, u.aside, chord);
  if (place < u.path.length && place - u.along <= ARRIVED.gap && Math.abs(forwardSpeed(car)) < ARRIVED.speed) return true;
  const v = forwardSpeed(car);
  // Stuck: standing short of the end of its way (a thing on it it does not get by or round: a car across it, a body where there is no room).
  u.stuck = Math.abs(v) < 0.5 && u.path.length - u.along > ARRIVED.gap ? u.stuck + dt : 0;
  u.unseen = watched(ctx, player, car.pos) ? 0 : u.unseen + dt;
  if (u.stuck > STUCK_AFTER && u.unseen > UNSEEN_AFTER) {
    disembody(ctx, body);
    [u.stuck, u.ghost] = [0, GHOST];
  }
  return u.path.length - u.along <= ARRIVED.gap && Math.abs(v) < ARRIVED.speed;
};

/** One step of a unit: its body come or gone with the player's distance (LOD), then its stage. */
const stepUnit = (ctx: SimContext, player: Entity | null, u: PoliceUnit, dt: number): void => {
  const was = carOf(ctx, u.id);
  const here: Flat = was ? was.car.pos : poseOn(u.path, u.along);
  if (u.stage === "return" && u.left < 0 && !watched(ctx, player, here)) return release(ctx, u);
  u.ghost = Math.max(0, u.ghost - dt);
  // The ground is the map's everywhere (as under the traffic's cars); the solids are the loaded chunks', round her: the lanes keep clear of the buildings.
  const near = player !== null && flat(here, player.position) <= PATROL_RADIUS;
  const driving = u.stage === "respond" || u.stage === "return";
  if (was && !near && !watched(ctx, player, here)) disembody(ctx, was);
  else if (!was && near && u.ghost <= 0 && !watched(ctx, player, here)) embody(ctx, u, driving ? speedOn(u.path, u.along) * paceOf(u) : 0);
  const body = carOf(ctx, u.id);
  // Its siren on the way to the call (stage 5c): a wail now and then, where she hears it.
  if (body && player && sirenOn(u) && wailsAt(ctx.tick, u.id) && flat(body.position, player.position) <= SIREN_HEARD)
    ctx.bus.emit("PoliceSiren", { vehicleId: u.id, at: { ...body.position } });
  // After her car (stage 6c): a new way to where she will be, from where it is.
  if (afterHerCar(ctx, player, u, here, body ? Math.abs(forwardSpeed(body.car)) : speedOn(u.path, u.along) * paceOf(u))) return;
  if (driving) {
    if (drive(ctx, player, u, body, dt)) next(ctx, player, u, body ? body.car.pos : poseOn(u.path, u.along));
    return;
  }
  u.input = PARKED_INPUT;
  // On the hunt it keeps the place while she was last seen near it, and goes after her once seen farther (stage 6b).
  const heat = ctx.state.domain.heat;
  // The hunt's car (stage 6b2) waits for its crew while it is on her trail.
  const waits = u.stage === "engage" && crewOnTrail(ctx, u);
  if (!waits && (u.stage !== "engage" || !tessenHunts(heat) || !keptOnHunt(ctx.session.police, u, heat, joinedUnits(ctx.state.domain.flags)))) u.left -= dt;
  else if (!waits && seenAway(u, heat)) u.left = Math.min(u.left, 0);
  // Its crew's clips at the doors (stage 5b2); each gets in as it reaches its door, and it drives off with them all in, or past `CREW_WAIT` without those not back.
  const parked = parkedOf(ctx, u);
  crewToHer(ctx, player, u, body);
  stepCrewActs(ctx, u, body, dt);
  crewWalk(ctx, u, body, parked);
  const aboard = u.stage !== "remount" || crewIn(ctx, u, body, parked, u.left <= -CREW_WAIT);
  if (u.left <= 0 && aboard) next(ctx, player, u, here);
};

/**
 * The calls of the step answered, then every unit on one stepped in id order (ADR-0116 stage 5a).
 * Nothing to do (no call, nobody out): nothing read.
 */
export const policeCallSystem: System = {
  name: "police-calls",
  run(ctx) {
    const d = ctx.session.police;
    // Tessen hunting her: the level's number of cars to where she was last seen (stage 6b).
    const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
    // A stop for reckless driving (stage 8c2) she sat out, or ran from: before the hunt's count, which counts one she ran from.
    settleStops(ctx, player);
    const heat = ctx.state.domain.heat;
    const lacks = chaseLacks(d, heat, ctx.tick, ctx.dt, joinedUnits(ctx.state.domain.flags));
    if (d.calls.length === 0 && d.units.length === 0 && lacks === 0) return;
    // The hunt's to its goal, by the lane within the call's reach of her (`chaseGoal`), the board's ones first.
    const goal = lacks > 0 && heat.lastKnown ? chaseGoal(player?.position ?? null, heat.lastKnown) : null;
    for (const call of d.calls.splice(0)) dispatch(ctx, player, call);
    for (let i = 0; goal && heat.lastKnown && i < lacks; i++) dispatch(ctx, player, { at: { ...heat.lastKnown }, kind: "secure", seconds: CHASE_SECONDS }, goal);
    const dt = ctx.dt * worldTimeScale(ctx);
    for (const u of [...d.units].sort((a, b) => a.id - b.id)) stepUnit(ctx, player, u, dt);
  },
};
