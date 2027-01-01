import type { EntityId, GameClock, Vec3 } from "@seki/core";
import { BOX_SLACK, offBox } from "../content/lane-graph";
import { TRAFFIC_RANGE, TRAFFIC_ROUTES, TRAFFIC_ROWS, type TrafficRoute } from "../content/traffic";
import { pointsAlong } from "../content/traffic-lane";
import type { Entity, PatrolWatch, VehicleState } from "../world/components";
import type { SimContext } from "../world/context";
import { ownFloorAt, roadHeightAt } from "../world/drive-surface";
import { driverOf, reactionOf } from "../world/driver-profile";
import { PATROL_RADIUS, freshWatch, patrolBeats, patrolId, patrolPlan } from "../world/police-patrol";
import { onCall } from "../world/police-unit";
import { VEHICLE_IDS_PER_ROUTE, type VehiclePlan, halfSize, lanePose, timetable, vehicleCount, vehicleId, vehiclePlan } from "../world/traffic";
import { inPlayerView } from "./crime-system";
import { bodiesMeet, cannotStop } from "./traffic-bodies";
import { pointsBox } from "./traffic-body-stretches";
import { stopWay } from "./traffic-headway";
import { clearOfCars } from "./traffic-player-cars";
import { apart, flat } from "./traffic-ways";
import { isWreck, wreckBefore } from "./traffic-wrecks";
import { BRAKE, CROSS_LOOK, FOLLOW_GAP, MERGE_COS, type Pose, SIDE_MARGIN, STOP_GAP, type Vehicle, WAY_STEP, WRECK_RULES, leaderAt, reachOf, wayAhead } from "./traffic-yield";

/*
 * How the street's traffic comes and goes (ADR-0050), out of `traffic-system.ts` (H5): who should drive near the player now,
 * and where one may appear or jump back onto its timetable (spawn-point validation), out of her sight and in nobody's way.
 */

/** Within this share of the radius nobody comes or goes in plain view of the player: reckoning. */
const SEEN_SHARE = 0.6;
/** Across another lane's vehicle, a vehicle appears this far past its side at the least (m): on a parallel lane, not on its line; reckoning. */
const SPAWN_BESIDE = 1.1;
/** How far along both ways a vehicle appearing beside another looks for them closing in (m): reckoning. */
const APPEAR_AHEAD = 12;

/**
 * Is a lane further than `radius` from (x, z) by its bounding box (the quick reject before looking at a lane's vehicles)?
 * First the table's box (`TRAFFIC_ROWS`, held whole, out to the centimetre round the points: it holds them), which reads
 * no tile, so a lane far off, a ghost over part of the map tiles, is passed over unread (ADR-0115 B3c6b2); then, of a lane
 * that box lets through, its points' own box, made on first use. The table's box holds the points' (but for the last
 * bits of a double, `BOX_SLACK`), so it never passes over a lane the points' box keeps: the answer is the points' box's,
 * on any map, and the points are read only of lanes this near, which the traffic's ring holds whole (`pointsBox`).
 */
const beyond = (route: number, x: number, z: number, radius: number): boolean =>
  offBox(TRAFFIC_ROWS[route]!.box, x, z) > radius + BOX_SLACK || offBox(pointsBox(route), x, z) > radius;

/**
 * Height a vehicle drives at over (x, z): the ground and the lift of the carriageway the renderer
 * draws there (`SURFACE_LIFT`, G-130), on a bridge that of its deck's paving; down Alchemia's ramp the ramp's.
 */
export const roadY = (ctx: SimContext, lane: TrafficRoute, x: number, z: number): number =>
  // On a set piece's own carriageway (Alchemia's ramp and P-1), its floor.
  (lane.ownWay ? ownFloorAt(x, z) : null) ?? roadHeightAt(ctx.streamer.ground, x, z);

/** A vehicle of `plan` on its lane at arc length `s`, at the clock's time: unkeyed, unsaved, bodiless (it drives itself); a patrol with its watch. */
const vehicleEntity = (ctx: SimContext, plan: VehiclePlan, id: EntityId, s: number, patrol?: PatrolWatch): Vehicle => {
  const { route, index } = plan;
  const lane = TRAFFIC_ROUTES[route]!;
  const pose = lanePose(lane, s);
  const at = { x: pose.x, y: roadY(ctx, lane, pose.x, pose.z), z: pose.z };
  // Who drives it (ADR-0133 point 5): its own draw, the lane's and its own as they were.
  const driver = driverOf(ctx.seed, TRAFFIC_ROWS[route]!.id, lane.use, index, patrol !== undefined);
  return {
    id,
    position: at,
    prevPosition: at,
    yaw: pose.yaw,
    prevYaw: pose.yaw,
    pitch: 0,
    view: { kind: "vehicle", model: plan.model, tint: plan.tint },
    velocity: { x: pose.tx * plan.speed, y: 0, z: pose.tz * plan.speed },
    vehicle: { route, index, guest: false, half: halfSize(plan.model), s, v: plan.speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol: patrol ?? null, damage: 0, signal: 0, bend: null, phase: null, queued: 0, driver },
  };
};

/** Along its own lane, the stretch within which another of the lane is read by arc length, not as another lane's (m); reckoning. */
const SAME_STRETCH = 2 * CROSS_LOOK;

/** How far from the player a vehicle drives (m): a patrol at every density of the traffic (G-1147), a lane's as far as the density's. */
export const radiusOf = (ctx: SimContext, st: Pick<VehicleState, "patrol">): number => (st.patrol ? PATROL_RADIUS : TRAFFIC_RANGE[ctx.traffic].radius);

/** Would the player see a vehicle come or go at `p`? */
export const watched = (ctx: SimContext, player: Entity | null, p: Vec3, radius: number): boolean =>
  player !== null && flat(p, player.position) < radius * SEEN_SHARE && inPlayerView(ctx, player, p);

export const remove = (ctx: SimContext, live: Map<EntityId, Vehicle>, v: Vehicle): void => {
  ctx.world.remove(v);
  live.delete(v.id);
  // Gone without a fall: the renderer takes it out as it does an unloaded chunk's.
  ctx.streamer.streamedOut.add(v.id);
};

/**
 * Vehicles that should drive near the player come, the others go (out of sight): as many as the
 * day's hour asks for, each where its timetable puts it on the traffic's `clock`.
 */
export const comeAndGo = (ctx: SimContext, live: Map<EntityId, Vehicle>, player: Entity | null, radius: number, fresh: boolean, clock: GameClock): void => {
  const focus = player?.position;
  const day = ctx.state.domain.clock;
  for (const v of [...live.values()]) {
    const far = !focus || flat(v.position, focus) > radiusOf(ctx, v.vehicle) * 1.1;
    // A patrol keeps its beat at every hour (ADR-0116 stage 4); a lane's vehicle past the hour's count goes.
    const spare = !v.vehicle.patrol && v.vehicle.index >= vehicleCount(ctx.seed, v.vehicle.route, ctx.traffic, day);
    // A wreck goes as one past the hour's count, out of her sight (ADR-0130 §3); its place on the timetable comes back whole.
    if (far || ((spare || isWreck(v.vehicle)) && !watched(ctx, player, v.position, radius))) remove(ctx, live, v);
  }
  if (!player) return;
  const come = (plan: VehiclePlan, id: EntityId, patrol?: PatrolWatch): void => {
    if (!live.has(id)) admit(ctx, live, player, patrol ? PATROL_RADIUS : radius, fresh, plan, id, timetable(plan, clock).s, patrol);
  };
  const { x, z } = player.position;
  TRAFFIC_ROWS.forEach((_, route) => {
    if (radius <= 0 || beyond(route, x, z, radius)) return;
    const count = Math.min(VEHICLE_IDS_PER_ROUTE, vehicleCount(ctx.seed, route, ctx.traffic, day));
    for (let i = 0; i < count; i++) come(vehiclePlan(ctx.seed, route, i), vehicleId(route, i));
  });
  // A patrol out on a call (ADR-0116 stage 5a) is off its beat till it is back. One whose beat's box (the table's) lies
  // further than `PATROL_RADIUS` would not come (`admit`: its place on its lane is in the box), so it is passed over
  // before its timetable and its lane are read (ADR-0115 B3c6b2): over part of the tiles its lane may be a ghost.
  for (const { unit, route } of patrolBeats()) {
    if (onCall(ctx.session.police, unit) || offBox(TRAFFIC_ROWS[route]!.box, x, z) > PATROL_RADIUS + BOX_SLACK) continue;
    come(patrolPlan(ctx.seed, unit), patrolId(unit), freshWatch(unit));
  }
};

/**
 * Brings a vehicle of `plan` in at arc length `s` of its lane (spawn-point validation): within the
 * radius, out of the player's sight, where its lane has room, no vehicle going its way stands within its stopping way
 * (`freeFor`) and no body nor car with physics stands in its way.
 */
const admit = (ctx: SimContext, live: Map<EntityId, Vehicle>, player: Entity, radius: number, fresh: boolean, plan: VehiclePlan, id: EntityId, s: number, patrol?: PatrolWatch): void => {
  const focus = player.position;
  const lane = TRAFFIC_ROUTES[plan.route]!;
  const pose = lanePose(lane, s);
  if (flat(pose, focus) > radius) return;
  if (!fresh && watched(ctx, player, { x: pose.x, y: focus.y, z: pose.z }, radius)) return;
  if (crowded(live, plan.route, s, lane)) return;
  const v = vehicleEntity(ctx, plan, id, s, patrol);
  const t = reactionOf(v.vehicle);
  if (tooLateFor(live, v) || !freeFor(live, v, pose, v.vehicle.v, false) || wreckBefore(live, v, pose, WRECK_RULES) || !clearOfBodies(ctx, pose, v.vehicle.half, v.vehicle.v, t)) return;
  if (!clearOfCars(ctx, v.position.y, pose, v.vehicle.half, v.vehicle.v, BRAKE, STOP_GAP, SIDE_MARGIN, t)) return;
  live.set(v.id, ctx.world.add(v) as Vehicle);
  ctx.streamer.streamedOut.delete(v.id);
};

/**
 * Is `o` on the same stretch of the lane as arc length `s` (within `SAME_STRETCH` along it either way)?
 * One of the same lane farther along its way is another stretch: where the lane comes back across
 * itself (G-1059: route 77 by the market crosses its own way), it is read as another lane's vehicle.
 */
const sameStretch = (o: Vehicle, route: number, s: number, length: number): boolean => {
  if (o.vehicle.route !== route) return false;
  const gap = Math.abs(o.vehicle.s - s);
  return Math.min(gap, length - gap) < SAME_STRETCH;
};

/**
 * Is there a vehicle too close to arc length `s` of the lane for another to appear there: one
 * of the lane itself, one crossing its way within `CROSS_LOOK` (it could not stop in time
 * for a vehicle that turned up at the crossing), or one beside it that reaches into its way
 * (G-075: 3 Maja's left lane shifts across into the lane its right one turns out of)?
 */
const crowded = (live: ReadonlyMap<EntityId, Vehicle>, route: number, s: number, lane: TrafficRoute): boolean => {
  const at = lanePose(lane, s);
  let ahead: { x: number; z: number }[] | null = null;
  for (const o of live.values()) {
    if (o.vehicle.route === route) {
      const gap = Math.abs(o.vehicle.s - s);
      if (gap < o.vehicle.half.l + 9 || gap > lane.length - 9) return true;
    }
    if (!sameStretch(o, route, s, lane.length)) {
      const across = Math.abs(Math.sin(o.yaw) * at.tx + Math.cos(o.yaw) * at.tz) < 0.7;
      if (across && flat(o.position, at) < CROSS_LOOK) return true;
      // One of another lane on the same line its way (a trolleybus on a car lane, lanes meeting at a
      // junction, ADR-0055) keeps it as far as one of its own lane would; one beside it does not.
      const [ox, oz] = [Math.sin(o.yaw), Math.cos(o.yaw)];
      const [dx, dz] = [at.x - o.position.x, at.z - o.position.z];
      if (Math.abs(dx * ox + dz * oz) < o.vehicle.half.l + 9 && Math.abs(dx * oz - dz * ox) < o.vehicle.half.w + SPAWN_BESIDE) return true;
      // Turned across its way (in a turn beside it), the other's body reaches out wider than its width.
      const along = Math.abs(ox * at.tx + oz * at.tz);
      const reach = o.vehicle.half.w * along + o.vehicle.half.l * Math.sqrt(Math.max(0, 1 - along * along));
      if (Math.abs(dx * at.tx + dz * at.tz) < o.vehicle.half.l + 9 && Math.abs(dx * at.tz - dz * at.tx) < reach + SPAWN_BESIDE) return true;
      // Nor one beside it whose way closes in on its own just ahead: they would meet before either could give way.
      if (flat(o.position, at) < APPEAR_AHEAD + o.vehicle.half.l + 9) {
        ahead ??= pointsAlong(lane.points, s, Math.min(lane.length, s + APPEAR_AHEAD), WAY_STEP);
        const theirs = wayAhead(o, APPEAR_AHEAD);
        if (ahead.some((p) => theirs.some((q) => !apart(p, q, o.vehicle.half.w + SPAWN_BESIDE)))) return true;
      }
    }
  }
  return false;
};

/**
 * Would a vehicle appearing as `v` meet the body of another before either could stop, where `crowded` reads lanes and
 * not bodies? Any way the other goes: an oncoming one in a sharp bend, beside one turning (G-744); one going its way in
 * the lane beside, whose body swings out over its own as it turns (G-1666: 3 Maja's two lanes by Żołnierzy Niepodległej,
 * the two appearing side by side) or across whose way its lane turns at once (G-1648: off Rondo Cybulskiego, 5 m on from
 * where a car came at 11 m/s, its tail swung into a car of the lane beside crawling past).
 */
const tooLateFor = (live: ReadonlyMap<EntityId, Vehicle>, v: Vehicle): boolean =>
  [...live.values()].some((o) => {
    if (sameStretch(o, v.vehicle.route, v.vehicle.s, TRAFFIC_ROWS[v.vehicle.route]?.length ?? 0)) return false;
    const met = bodiesMeet(v, reachOf(v), o, reachOf(o));
    return met !== null && (cannotStop(v, met.a) || cannotStop(o, met.b));
  });

/**
 * Are a vehicle's footprint at `at` and the way it stands in ahead of it (`stopWay`, G-1849) clear of bodies, the
 * player's and passers-by's (spawn-point validation)? One appearing round a body pushed it out of
 * its footprint (G-951: out of the player's sight, so nothing else held it back); one appearing
 * just behind it could not stop short of it. It comes at the next look, once they are clear.
 */
const clearOfBodies = (ctx: SimContext, at: { x: number; z: number; tx: number; tz: number }, half: VehicleState["half"], v: number, reaction: number): boolean => {
  const ahead = half.l + STOP_GAP + stopWay(v, BRAKE, reaction);
  for (const b of ctx.world.with("body")) {
    const r = b.body.radius;
    const dx = b.position.x - at.x;
    const dz = b.position.z - at.z;
    if (Math.abs(dx) > ahead + r || Math.abs(dz) > ahead + r) continue;
    const fwd = dx * at.tx + dz * at.tz;
    const lat = dx * at.tz - dz * at.tx;
    if (Math.abs(lat) < half.w + r + SIDE_MARGIN && fwd > -half.l - r - SIDE_MARGIN && fwd < ahead + r) return false;
  }
  return true;
};

/**
 * Is the place a vehicle would jump back onto its timetable at `speed` free: no other vehicle as close as `crowded` lets one
 * appear by, nor one going its way ahead of it within its reaction's and braking way (`stopWay`), as the rule of the vehicle
 * ahead brakes it? Landing at 11 m/s 11 m behind a car stood on Mełgiewska's way off the roundabout, it drove into it
 * (G-1647); within its reaction's way it braked hard at once (G-1849, art. 19 ust. 2 pkt 3 PoRD). Appearing (`admit`, `near`
 * false: `crowded` reads the rest) as well: on Ruska at 11 m/s 7 m behind one standing, it drove into it (ADR-0133 P2b2).
 */
const freeFor = (live: ReadonlyMap<EntityId, Vehicle>, self: Vehicle, at: Pose, speed: number, near = true): boolean => {
  const reach = self.vehicle.half.l + FOLLOW_GAP + stopWay(speed, BRAKE, reactionOf(self.vehicle));
  const ahead = (o: Vehicle) => Math.sin(o.yaw) * at.tx + Math.cos(o.yaw) * at.tz >= MERGE_COS && leaderAt(self, o, at, reach) !== null;
  for (const o of live.values()) if (o !== self && ((near && flat(o.position, at) < o.vehicle.half.l + 9) || ahead(o))) return false;
  return true;
};

/**
 * Can every vehicle driving up to the place `self` would land at still stop short of it (G-2341)? It needs its reaction's
 * and braking way (Gipps, art. 19 ust. 2 pkt 3 PoRD), behind one going its way less that one's braking way at `speed`, read
 * off their bodies along its own lane, a bend's too: a trolleybus landed at its stop on Aleja Tysiąclecia 13 m before a car
 * at 11.7 m/s, and it drove into it.
 */
export const clearBehind = (live: ReadonlyMap<EntityId, Vehicle>, self: Vehicle, s: number, at: Pose, speed: number): boolean => {
  const landed: Vehicle = { ...self, position: { ...self.position, x: at.x, z: at.z }, yaw: Math.atan2(at.tx, at.tz), vehicle: { ...self.vehicle, s, aside: 0 } };
  for (const o of live.values()) {
    if (o === self || o.vehicle.v <= 0) continue;
    const ahead = Math.sin(o.yaw) * at.tx + Math.cos(o.yaw) * at.tz >= MERGE_COS ? (speed * speed) / (2 * BRAKE) : 0;
    const needs = FOLLOW_GAP + Math.max(0, stopWay(o.vehicle.v, BRAKE, reactionOf(o.vehicle)) - ahead);
    if (bodiesMeet(o, needs, landed, 0) !== null) return false;
  }
  return true;
};

/**
 * May `v` jump back onto its timetable at `s` along its lane, driving there at `speed` (spawn-point validation, as
 * `admit`)? Out of the player's sight where it leaves and where it lands, onto no other vehicle (a queue
 * held up ahead, a junction, would stack its vehicles in one place) nor too close before one (G-2341), round no body (G-951) and in no car
 * with physics (G-1187: it landed in her car left in its lane, and in a patrol car on a call she watched).
 * Otherwise it drives on after its timetable and tries again on the next step.
 */
export const mayLand = (ctx: SimContext, live: ReadonlyMap<EntityId, Vehicle>, v: Vehicle, player: Entity | null, s: number, speed: number): boolean => {
  const st = v.vehicle;
  const back = lanePose(TRAFFIC_ROUTES[st.route]!, s);
  const radius = radiusOf(ctx, st);
  if (watched(ctx, player, v.position, radius) || !freeFor(live, v, back, speed) || !clearBehind(live, v, s, back, speed) || !clearOfBodies(ctx, back, st.half, speed, reactionOf(st))) return false;
  const y = roadY(ctx, TRAFFIC_ROUTES[st.route]!, back.x, back.z);
  return clearOfCars(ctx, y, back, st.half, speed, BRAKE, STOP_GAP, SIDE_MARGIN, reactionOf(st)) && !watched(ctx, player, { x: back.x, y, z: back.z }, radius);
};
