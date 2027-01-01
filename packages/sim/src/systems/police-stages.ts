import { type EntityId, PATROL_SIGHT, bodySpec } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { BRAKE_LAG, CHASE_CHORD, type Obstacle, PLACE_SHORT, STOP_GAP, TURNS_IN, gapAhead, poseOn, progressOn, pursue, speedOn } from "../world/police-driver";
import { besideSpeed, goBy, takenBeside } from "../world/police-beside";
import { KEEPS_ON, keepsLine } from "../world/police-one-way";
import { clearOfMap, overForSolids, overIsClear } from "../world/police-solids";
import { backUp, heldAtTurn, sweepClear, turnShort, turnsBack } from "../world/police-turn";
import { overForParked, parkedAhead } from "../world/police-parked";
import { gapRound, goRound, mayRound } from "../world/police-round";
import { oneCall, rowPlace } from "../world/police-row";
import { CREW_WAIT, crewIn, crewOut, crewWalk, crewWays, doorsAhead, placesAhead, stepCrewActs, waysAhead } from "../world/police-crew";
import { deserted } from "../world/police-seats";
import { paceOf } from "../world/police-siren";
import { PARKED_INPUT, type PoliceStage, type PoliceUnit } from "../world/police-unit";
import { joinedUnits, keptOnHunt, seenAway, tessenHunts } from "../world/police-chase";
import { inWorldTime, realVelocity } from "../world/vehicle/car-pace";
import { attitude } from "../world/vehicle/frame";
import { forwardSpeed } from "../world/vehicle/state";
import { type UnitCar, carOf, giveUpBody, parkedOf, spotOf, standsParked } from "./police-unit-body";
import { type Flat, flat, watched } from "./police-answer";
import { isWreck } from "./traffic-wrecks";
import { beatOn, recall, release, wayBack } from "./police-dispatch";
import { TRACK_GRACE } from "./ai/ganger-perception";
import { walkLength } from "./ai/steering";
import { securityKey } from "../world/reinforcements";
import { tessenHuntCars } from "../world/tessen-squad";
import { SEPARATION, SIDE_SEPARATION, crewToHer } from "../world/police-pursuit";
import { blocking, keepsCrew } from "../world/police-block";

/*
 * The stages of a unit on a call (ADR-0116 §4, H4; State, `police-unit.ts`): what it does in each and what comes after it
 * (`STAGES`), the driving there and back, its place in the row of cars parked there and its crew by the car.
 */

/** It has arrived within this much of its way's end (m), slower than this (m/s). */
const ARRIVED = { gap: 4, speed: 1.5 } as const;
/** The timed stages (s): stopping, the crew getting out, getting back in; the call's own (securing a crime's place, §4: some 60 s) in between. */
const STAGE_SECONDS = { arrive: 1, dismount: 2, remount: 2 } as const;
/** Driving, it has not got on for this long (s): it gives up the physics where nobody has seen it this long (s), and drives on unseen for `GHOST`. */
const STUCK_AFTER = 6;
const UNSEEN_AFTER = 1.5;
/** Parked with no way back in her sight, it looks again after this long (s). */
const WAIT_UNSEEN = 1;

/**
 * The time left (`left`) of a unit on `return` that has no way to drive any more: past the end of its way back, or with
 * nobody to drive it. Not a time but a mark, saved as it is: it goes as soon as she looks away (`goesUnseen`). A unit
 * getting back in counts below 0 too (`CREW_WAIT`), so only on `return` does it say so.
 */
const TILL_UNSEEN = -1;

/** Is it done but for her eyes on it (`TILL_UNSEEN`)? */
export const goesUnseen = (u: Pick<PoliceUnit, "stage" | "left">): boolean => u.stage === "return" && u.left < 0;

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

/** What stands on its way for good: it goes round it where it may (`mayRound`). */
const STOOD = { pass: true } as const;
/** A car nobody drives stands under this (m/s): pushed or rolling on, it does not. */
const LEFT_STANDING = 0.5;

/**
 * What stands or drives on a unit's way: the traffic's vehicles, the cars with physics, the bodies on their feet. Each at its
 * velocity in the world's time, the unit's own (`inWorldTime`): the traffic's and the walkers' as they are, hers the faster
 * the slower the world. What stands there for good it goes round (`goRound`): a unit parked on its call, a wreck of the
 * traffic, a car nobody drives (G-1802); one of the traffic's that only waits, in a queue or at the lights, it waits behind.
 */
export const obstacles = (ctx: SimContext, self: EntityId): Obstacle[] => {
  const out: Obstacle[] = [];
  // Hunted she leaves her car across their way: they stop before it, as before (ADR-0116 stage 6).
  const hunt = tessenHunts(ctx.state.domain.heat);
  for (const v of ctx.world.with("vehicle")) {
    const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    // A box by its heading too (G-1614): a trolleybus pulled over at a slant reached 6 m behind its middle, past the disc
    // of its half width, and the car pulling in to the kerb behind it drove into its back.
    out.push({ x: v.position.x, z: v.position.z, vx: tx * v.vehicle.v, vz: tz * v.vehicle.v, w: v.vehicle.half.w, l: v.vehicle.half.l, yaw: v.yaw, ...(isWreck(v.vehicle) && STOOD) });
  }
  for (const c of ctx.world.with("car")) {
    if (c.id === self) continue;
    const half = bodySpec(c.car.model).half;
    // A box by its heading: across the way at a merge its corner reaches past the disc (v1742).
    // Another of Tessen's it stops `SEPARATION` behind (stage 6c), any other `STOP_GAP`.
    // Another unit parked on its call it goes round, as the traffic goes round a wreck (G-1799): it stands there for its call's while.
    const seen = { x: c.car.pos.x, z: c.car.pos.z, ...inWorldTime(ctx, realVelocity(ctx, c as UnitCar)), w: half.x, l: half.z, yaw: c.yaw };
    if (c.police) out.push({ ...seen, room: SEPARATION - STOP_GAP, side: SIDE_SEPARATION, pass: standsParked(c.police) });
    else out.push({ ...seen, ...(!hunt && c.id !== ctx.session.driving && Math.hypot(seen.vx, seen.vz) < LEFT_STANDING && STOOD) });
  }
  for (const b of ctx.world.with("body")) {
    if (b.seated !== undefined) continue;
    const v = b.velocity ?? { x: 0, z: 0 };
    out.push({ x: b.position.x, z: b.position.z, ...(b.player ? inWorldTime(ctx, v) : { vx: v.x, vz: v.z }), w: b.body.radius, l: b.body.radius, pass: true });
  }
  return out;
};

/**
 * No farther than this (m) its crew walks to a call's place it does not drive up to (G-2290), on foot as they go: the way back takes them some 23 s of the
 * 32 it waits for them (`CREW_WAIT`), the rest is their way round the car and up to its doors.
 */
const ON_FOOT = 60;
/** Does its crew get on foot to the call's place and back to `body` in time? One late stays behind, and with both late the car, for good. */
const walksThere = (ctx: SimContext, u: PoliceUnit, body: UnitCar): boolean =>
  crewWays(ctx, u, body).every(([door, post]) => walkLength(ctx.world, door, post) <= ON_FOOT && walkLength(ctx.world, post, door) <= ON_FOOT);

/** How long before it may be asked for the way of its crew on foot is made ahead (s): 600 000 cells (`AHEAD_WORK`), where the two ways there and back take up to 500 000. */
const SEARCH_AHEAD = 5;
/** From this near its way's end (m) the ground round where it parks is looked over for its crew: some two seconds of braking, and 180 000 cells. */
const PARKS_SOON = 30;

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
  u.along = progressOn(u.path, car.pos.x, car.pos.z, u.along, undefined, undefined, tessenHunts(ctx.state.domain.heat) ? null : attitude(car.q).yaw);
  const round = obstacles(ctx, u.id);
  // Where its way turns back at a point somebody stands at it turns back sooner (G-2202).
  if (!tessenHunts(ctx.state.domain.heat)) {
    const way = turnShort(car, u.path, u.along, round, () => parkedAhead(ctx, car), undefined, Math.max(0, u.left));
    // The place it turns back at now may be behind it: it is there by its new way (G-2235).
    if (way !== u.path) [u.path, u.along] = [way, progressOn(way, car.pos.x, car.pos.z, u.along, undefined, undefined, attitude(car.q).yaw)];
  }
  const near = mayRound(u.path, u.along, bodySpec(car.model).half, round);
  const most = goRound(u, car, u.path, u.along, near, dt, tessenHunts(ctx.state.domain.heat) ? null : overIsClear);
  // In the line it stops at its place: `pursue` stops `STOP_GAP` short of the gap it is given (Gipps).
  const short = PLACE_SHORT + BRAKE_LAG * Math.max(0, forwardSpeed(car));
  // On a call and in its lane, not on its way round something, it sees the cars parked by the street (G-2150): it keeps over in
  // its lane for one a little into its way, stops short of one farther in and slows down for one its car, off its line, would touch.
  // It neither goes round them nor keeps to its line for them: a row stands by most kerbs.
  const hunt = tessenHunts(ctx.state.domain.heat);
  const call = !hunt && u.aside === 0;
  // On the hunt too (G-2225): it drove into them at up to 11 m/s.
  const parked = u.aside === 0 ? parkedAhead(ctx, car) : [];
  // And over, as little, for what the map has by a bend of its way, where its nose sweeps wider than its side (G-2188).
  const over = overForParked(car, u.path, u.along, parked) || (call ? overForSolids(u.path, u.along) : 0);
  // By one that waits beside its way it goes slowly with less room (G-2203).
  const by = call ? goBy(car, u.path, u.along, over, near, parked) : { over, most: Infinity, near };
  const aside = u.aside + by.over;
  const ahead = Math.min(gapRound(u, car, u.path, u.along, by.near, BRAKE_LAG), gapAhead(car, u.path, u.along, parked, aside, BRAKE_LAG));
  const gap = Math.min(ahead, line - u.along + STOP_GAP - short);
  // On Tessen's hunt after her at the wheel, out of its crew's range of sight, it cuts the lane's corners as its pursuit
  // steers to close in on her car (G-1588); within it, and on a call, it keeps to them (the column of stage 6c; a call's
  // junctions it takes on the carriageway).
  const far = player !== null && flat(car.pos, player.position) > PATROL_SIGHT;
  const chord = far && ctx.session.driving !== null && hunt ? CHASE_CHORD : undefined;
  // It slows down for what stands beside it (G-1803) and keeps to its line where they come the other way there (G-2137) or one is there.
  const beside = besideSpeed(car, u.path, u.along, aside, call ? [...near, ...parked] : parked, hunt ? undefined : clearOfMap);
  const back = hunt ? null : backUp(car, u.path, u.along, [...round, ...parked]);
  // On the hunt by one there it steers by the curve it is at, as ever.
  const curves = call ? TURNS_IN : beside < Infinity ? 0 : null;
  const input = pursue(car, u.path, u.along, Math.min(most, by.most, beside, speedOn(u.path, u.along) * paceOf(u)), gap, aside, chord, call && (keepsLine(u.path, u.along) || takenBeside(u.path, u.along, KEEPS_ON, near)), curves);
  // Driving, `left` runs no time: it is how far it has backed up on this drive (m, G-2272), or a mark below 0 (`TILL_UNSEEN`).
  if (back && u.left >= 0) u.left += Math.max(0, -forwardSpeed(car)) * dt;
  u.input = back ?? (hunt ? input : sweepClear(car, u.path, u.along, input, round));
  if (place < u.path.length && place - u.along <= ARRIVED.gap && Math.abs(forwardSpeed(car)) < ARRIVED.speed) return true;
  const v = forwardSpeed(car);
  // Stuck: standing short of the end of its way (a thing on it it does not get by or round: a car across it, a body where there is no room).
  // In her sight turning round is not standing; out of it that too soon gives up its body, and it gets on without one.
  u.stuck = Math.abs(v) < 0.5 && u.path.length - u.along > ARRIVED.gap && (hunt || u.unseen > 0 || !turnsBack(car, u.path, u.along)) ? u.stuck + dt : 0;
  // With no way on where it turns back its crew walks the rest, where they get there and back (G-2290).
  // The search of its crew's ways is made over the seconds before they get out, not in one step (G-2322).
  const onCall = u.stage === "respond";
  const held = (within: number): boolean => !hunt && onCall && heldAtTurn(u.path, u.along, u.stuck + within - dt, within);
  if (held(SEARCH_AHEAD)) waysAhead(ctx, u, body);
  else if (onCall && end - u.along < PARKS_SOON) {
    const p = poseOn(u.path, end);
    placesAhead(ctx, u, { ...p, yaw: Math.atan2(p.tx, p.tz) }, body.position.y);
  }
  if (held(dt) && walksThere(ctx, u, body)) return true;
  u.unseen = watched(ctx, player, car.pos) ? 0 : u.unseen + dt;
  if (u.stuck > STUCK_AFTER && u.unseen > UNSEEN_AFTER) {
    giveUpBody(ctx, u, body);
    u.stuck = 0;
  }
  return u.path.length - u.along <= ARRIVED.gap && Math.abs(v) < ARRIVED.speed;
};

/** A unit's step: her, the unit, the step's seconds, where the unit was at its start and its body after its LOD. */
export interface UnitStep {
  readonly player: Entity | null;
  readonly u: PoliceUnit;
  readonly dt: number;
  readonly here: Flat;
  readonly body: UnitCar | null;
}

/** A stage: its step, and what comes once it is done, the unit at `here`. */
interface Stage {
  readonly step: (ctx: SimContext, s: UnitStep) => void;
  readonly done: (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat) => void;
}

/** On to `stage`, `left` seconds of it. */
const enter = (u: PoliceUnit, stage: PoliceStage, left: number): void => void ([u.stage, u.left] = [stage, left]);

/** Its crew (stage 5b): out of a car with its body, on foot to the place; back to their doors after (`crewWalk`). */
const letCrewOut = (ctx: SimContext, player: Entity | null, u: PoliceUnit): void => {
  enter(u, "dismount", STAGE_SECONDS.dismount);
  const car = carOf(ctx, u.id);
  // On the hunt (stage 6b) the crew gets out to her on foot only: after her in a car, they stay in it.
  // At its road block (stage 6g) they get out behind the car, as behind cover.
  const out = !(tessenHunts(ctx.state.domain.heat) && ctx.session.driving !== null) || blocking(ctx.state.domain.flags, u.id);
  if (!car || !out) return;
  crewOut(ctx, u, car);
  onHerTrail(ctx, player, u);
};

/** Its crew in: after her again on the hunt, else back to its beat; with no way there it waits till she looks away. */
const driveOff = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat): void => {
  // Its crew dead or left behind (G-1896), nobody drives it: off the hunt, it stands there till she looks away.
  if (deserted(u)) return enter(u, "return", TILL_UNSEEN);
  const again = recall(ctx, player, u, here);
  if (again) {
    u.call = again.call;
    [u.path, u.along, u.stuck, u.aside, u.blocked] = [again.path, 0, 0, 0, 0];
    return enter(u, "respond", 0);
  }
  const back = wayBack(u, here);
  if (back) {
    [u.path, u.along] = [back, 0];
    enter(u, "return", 0);
  } else if (watched(ctx, player, here)) u.left = WAIT_UNSEEN;
  else release(ctx, u);
};

/** Back on its beat. It never goes in her sight (the traffic's `SEEN_SHARE`): it goes as soon as she looks away. */
const goOff = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat): void => {
  if (!watched(ctx, player, here)) return release(ctx, u);
  // On along its beat meanwhile, to its end at most, where it stands.
  const on = beatOn(u, here);
  if (on.length > 2 * ARRIVED.gap) [u.path, u.along] = [on, 0];
  u.left = TILL_UNSEEN;
};

/** A step of driving, its way's end the stage's. */
const driving = (ctx: SimContext, { player, u, dt, body }: UnitStep): void => {
  if (drive(ctx, player, u, body, dt)) STAGES[u.stage].done(ctx, player, u, body ? body.car.pos : poseOn(u.path, u.along));
};

/** A step of a unit parked: the stage's time run (`run`), its crew by it, and on once the time is up and they are `aboard`. */
const standing =
  (run: (ctx: SimContext, u: PoliceUnit, dt: number) => void, aboard: (ctx: SimContext, s: UnitStep, parked: Flat & { yaw: number }) => boolean = () => true) =>
  (ctx: SimContext, s: UnitStep): void => {
    const { player, u, dt, here, body } = s;
    u.input = PARKED_INPUT;
    run(ctx, u, dt);
    // Its crew's clips at the doors (stage 5b2); each gets in as it reaches its door.
    const parked = parkedOf(ctx, u);
    crewToHer(ctx, player, u, body);
    stepCrewActs(ctx, u, body, dt);
    crewWalk(ctx, u, body, parked, keepsCrew(ctx.state.domain.flags, u));
    if (body && u.stage === "arrive") placesAhead(ctx, u, parked, body.position.y);
    if (body && u.stage === "engage") doorsAhead(ctx, u, body);
    const ready = aboard(ctx, s, parked);
    if (u.left <= 0 && ready) STAGES[u.stage].done(ctx, player, u, here);
  };

const runDown = (_ctx: SimContext, u: PoliceUnit, dt: number): void => void (u.left -= dt);

/** At the call's place. On the hunt it keeps it while she was last seen near it, and goes after her once seen farther (stage 6b). */
const secure = (ctx: SimContext, u: PoliceUnit, dt: number): void => {
  // The hunt's car (stage 6b2) waits for its crew while it is on her trail.
  if (crewOnTrail(ctx, u)) return;
  const heat = ctx.state.domain.heat;
  if (!tessenHunts(heat) || !keptOnHunt(ctx.session.police, u, heat, joinedUnits(ctx.state.domain.flags))) u.left -= dt;
  else if (seenAway(u, heat) && !blocking(ctx.state.domain.flags, u.id)) u.left = Math.min(u.left, 0);
};

const stand = standing(runDown);

/** The stages of a unit on a call, in their order (State, `police-unit.ts`): one missing here is an error of types. */
const STAGES: Readonly<Record<PoliceStage, Stage>> = {
  // With nobody to drive it (G-1896) it is parked where it is.
  respond: { step: (ctx, s) => (deserted(s.u) ? stand(ctx, s) : driving(ctx, s)), done: (_ctx, _player, u) => enter(u, "arrive", STAGE_SECONDS.arrive) },
  arrive: { step: stand, done: letCrewOut },
  dismount: { step: stand, done: (_ctx, _player, u) => enter(u, "engage", u.call.seconds) },
  engage: { step: standing(secure), done: (_ctx, _player, u) => enter(u, "remount", STAGE_SECONDS.remount) },
  // It drives off with them all in, or past `CREW_WAIT` without those not back.
  remount: { step: standing(runDown, (ctx, { u, body }, parked) => crewIn(ctx, u, body, parked, u.left <= -CREW_WAIT)), done: driveOff },
  return: { step: (ctx, s) => (deserted(s.u) ? void (s.u.input = PARKED_INPUT) : driving(ctx, s)), done: goOff },
};

/** The unit's step in its stage, and into the next once it is done. */
export const stepStage = (ctx: SimContext, s: UnitStep): void => STAGES[s.u.stage].step(ctx, s);
