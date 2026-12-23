import { type EntityId, PATROL_SIGHT, bodySpec } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { CHASE_CHORD, type Obstacle, STOP_GAP, gapAhead, goRound, poseOn, progressOn, pursue, speedOn } from "../world/police-driver";
import { oneCall, rowPlace } from "../world/police-row";
import { CREW_WAIT, crewIn, crewOut, crewWalk, stepCrewActs } from "../world/police-crew";
import { deserted } from "../world/police-seats";
import { SIREN_HEARD, paceOf, sirenOn, wailsAt } from "../world/police-siren";
import { PARKED_INPUT, type PoliceStage, type PoliceUnit } from "../world/police-unit";
import { CHASE_SECONDS, chaseGoal, chaseLacks, joinedUnits, keptOnHunt, seenAway, tessenHunts } from "../world/police-chase";
import { settleStops } from "./police-stop";
import { forwardSpeed } from "../world/vehicle/state";
import { worldTimeScale } from "./ability-system";
import { type UnitCar, carOf, giveUpBody, parkedOf, spotOf, standsParked, stepBody } from "./police-unit-body";
import { type Flat, flat, watched } from "./police-answer";
import { beatOn, dispatch, recall, release, wayBack } from "./police-dispatch";
import { TRACK_GRACE } from "./ai/ganger-perception";
import { securityKey } from "../world/reinforcements";
import { tessenHuntCars } from "../world/tessen-squad";
import { SEPARATION, SIDE_SEPARATION, afterHerCar, crewToHer } from "../world/police-pursuit";
import { stepPit } from "../world/police-pit";
import { stepApproach } from "../world/police-pit-approach";
import { blocking, keepsCrew, stepBlock, turnAcross } from "../world/police-block";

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
/** Driving, it has not got on for this long (s): it gives up the physics where nobody has seen it this long (s), and drives on unseen for `GHOST`. */
const STUCK_AFTER = 6;
const UNSEEN_AFTER = 1.5;
/** Parked with no way back in her sight, it looks again after this long (s). */
const WAIT_UNSEEN = 1;

/**
 * Where along its way a unit lines up (`rowPlace`): behind the units parked on it and, driving there, one still driving
 * there with less of its way to go (the lower id on a tie), whose place behind it is known before it stops, so the next
 * brakes for it in time (v1742c: it came on 4 m past its place, onto the crossing); on its way to a call, behind a car of
 * the traffic standing in the row's places (G-1776). The cars to one place park in a row in the order they come, the first
 * at the place, each next behind the last: none has to get by one parked. One on another call (`oneCall`) only heading
 * its way, as a car of the traffic (G-1778). `driving` false: behind the parked ones only.
 */
const lineUp = (ctx: SimContext, u: PoliceUnit, driving = true): number => {
  const toGo = (o: PoliceUnit): number => o.path.length - o.along;
  const units = ctx.session.police.units
    .filter((o) => o !== u && (standsParked(o) || (driving && o.stage === "respond" && (toGo(o) < toGo(u) || (toGo(o) === toGo(u) && o.id < u.id)))))
    .map((o) => ({ ...spotOf(ctx, o), yaw: oneCall(o.call, u.call) ? undefined : parkedOf(ctx, o).yaw }));
  const cars = u.stage === "respond" ? ctx.world.with("vehicle").entities.map((v) => ({ x: v.position.x, z: v.position.z, yaw: v.yaw, v: v.vehicle.v })) : [];
  return rowPlace(u.path, u.along, units, cars);
};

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
    // Another unit parked on its call it goes round, as the traffic goes round a wreck (G-1799): it stands there for its call's while.
    const pass = c.police !== undefined && standsParked(c.police);
    out.push({ x: c.car.pos.x, z: c.car.pos.z, vx: c.car.vel.x, vz: c.car.vel.z, w: half.x, l: half.z, yaw: c.yaw, room: c.police ? SEPARATION - STOP_GAP : 0, side: c.police ? SIDE_SEPARATION : undefined, pass });
  }
  for (const b of ctx.world.with("body")) {
    if (b.seated !== undefined) continue;
    out.push({ x: b.position.x, z: b.position.z, vx: b.velocity?.x ?? 0, vz: b.velocity?.z ?? 0, w: b.body.radius, l: b.body.radius, pass: true });
  }
  return out;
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
    // Its crew dead or left behind (G-1896), nobody drives it: off the hunt, it stands there till she looks away (`stepUnit`).
    if (deserted(u)) return void ([u.stage, u.left] = ["return", -1]);
    const again = recall(ctx, player, u, here);
    if (again) {
      u.call = again.call;
      [u.stage, u.path, u.along, u.left, u.stuck, u.aside, u.blocked] = ["respond", again.path, 0, 0, 0, 0, 0];
      return;
    }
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
  // At its road block (stage 6g) they get out behind the car, as behind cover.
  const out = !(tessenHunts(ctx.state.domain.heat) && ctx.session.driving !== null) || blocking(ctx.state.domain.flags, u.id);
  if (u.stage === "dismount" && car && out) {
    crewOut(ctx, u, car);
    onHerTrail(ctx, player, u);
  }
};

/** One step of driving its way: the driver at the stick of its car, or on along the way with no body. */
const drive = (ctx: SimContext, player: Entity | null, u: PoliceUnit, body: UnitCar | null, dt: number): boolean => {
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
    giveUpBody(ctx, u, body);
    u.stuck = 0;
  }
  return u.path.length - u.along <= ARRIVED.gap && Math.abs(v) < ARRIVED.speed;
};

/** One step of a unit: its body come or gone with the player's distance (LOD), then its stage. */
const stepUnit = (ctx: SimContext, player: Entity | null, u: PoliceUnit, dt: number): void => {
  const was = carOf(ctx, u.id);
  const here: Flat = was ? was.car.pos : poseOn(u.path, u.along);
  if (u.stage === "return" && u.left < 0 && !watched(ctx, player, here)) return release(ctx, u);
  const driving = !deserted(u) && (u.stage === "respond" || u.stage === "return");
  const body = stepBody(ctx, player, u, here, driving ? speedOn(u.path, u.along) * paceOf(u) : 0, dt);
  // Its siren on the way to the call (stage 5c): a wail now and then, where she hears it.
  if (body && player && sirenOn(u) && wailsAt(ctx.tick, u.id) && flat(body.position, player.position) <= SIREN_HEARD)
    ctx.bus.emit("PoliceSiren", { vehicleId: u.id, at: { ...body.position } });
  // To a road block on her way ahead at level 3 (stage 6g), else after her car (stage 6c): a new way to where she will be, from where it is.
  const block = stepBlock(ctx, u, here, (p) => watched(ctx, player, p));
  if (block === "set" || (block === null && afterHerCar(ctx, player, u, here, body ? Math.abs(forwardSpeed(body.car)) : speedOn(u.path, u.along) * paceOf(u)))) return;
  if (u.stage === "return" && !driving) return void (u.input = PARKED_INPUT);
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
  else if (!waits && seenAway(u, heat) && !blocking(ctx.state.domain.flags, u.id)) u.left = Math.min(u.left, 0);
  // Its crew's clips at the doors (stage 5b2); each gets in as it reaches its door, and it drives off with them all in, or past `CREW_WAIT` without those not back.
  const parked = parkedOf(ctx, u);
  crewToHer(ctx, player, u, body);
  stepCrewActs(ctx, u, body, dt);
  crewWalk(ctx, u, body, parked, keepsCrew(ctx.state.domain.flags, u));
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
    for (const u of [...d.units].sort((a, b) => a.id - b.id)) {
      stepUnit(ctx, player, u, dt);
      // Level 3 after her car: its bumper into her rear corner (stage 6e), drawn up to it first (stage 6f).
      if (stepPit(ctx, u) === "free") stepApproach(ctx, u);
      // At its road block (stage 6g): its car turned across her lane.
      turnAcross(ctx, u);
    }
  },
};
