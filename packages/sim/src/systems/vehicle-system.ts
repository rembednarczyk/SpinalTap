import { type EntityId, POLICE_CREW_HEAT, POLICE_LOCATOR_SECONDS, type Vec3, type VehicleModel, bodySpec, isDrivable, wallEnergy, wreckEnergy } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { type V3, attitude, toWorld, v3 } from "../world/vehicle/frame";
import { type CarState, forwardSpeed } from "../world/vehicle/state";
import { carOn } from "../world/vehicle/spawn";
import { type CarActState, type CarArrival, HELD, JACK_WAIT, beforeClip, doorTarget, onTheWay, seatInWorld, startAct, stepAct, stepDoor } from "../world/vehicle/car-act";
import { approachPath, doorFacing, exitSpot, stepApproach } from "../world/vehicle/door-approach";
import { crewDoors } from "../world/police-crew";
import { DRIVER_ID_BASE, ejectDriver, pullDriver, stepEjectedDrivers } from "../world/vehicle/ejected-driver";
import { stepStruckBodies } from "../world/vehicle/struck";
import { bumpyGround, lyingNear, runOverLying } from "../world/vehicle/run-over";
import { driveCar, wake } from "../world/vehicle/step";
import { FootZoneWatch } from "../world/vehicle/foot-zones";
import { HIT_SPEED, addDamage, takeHit } from "../world/vehicle/damage";
import { type TrafficHit, catchFallen, collideBodies, collideSolids, collideTraffic, placeEntity, sideGap, worldGround } from "../world/vehicle/world-car";
import { driveModeOf } from "../world/vehicle/drive-mode";
import { POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, isPoliceCar, keepPoliceCar, policeCarToTake, runLocator } from "../world/vehicle/police-car";
import { offend } from "../world/street";
import { BODY } from "../world/factory";
import { BODY_RADIUS } from "../content/walker-size";
import { solidIndexOf } from "../world/solid-index";
import { circleTouches } from "../world/solids";
import { endOnFoot } from "../world/on-foot";
import { letGo } from "./ladder-system";
import { STEP_HEIGHT } from "./step";
import { PITCH_LIMIT } from "./player-control-system";
import { PLAYER_CAR_ID_BASE, nextCarId } from "../world/vehicle/saved-cars";
import { crashIntoParked, takeParkedDamage } from "../world/vehicle/parked-crash";
import { BREAK_IN_PROMPT, BREAK_IN_WAIT, type ParkedEntity, brokenInto, droveOff, forgetBreakIn, leftCar, parkedCarToBreak, satDown } from "../world/vehicle/break-in";
import { parkedTakenFlag } from "../content/parked-taken";
import { rammedPolice } from "../world/vehicle/police-ram";
import { parkedCrashDeed, trafficCrashDeed } from "../world/vehicle/crash-deeds";
import { applyReputationCause, raiseFlag } from "../world/domain-ops";
import { collideCars } from "../world/vehicle/car-pair";
import { heardAsHers, struckPair } from "../world/vehicle/pair-struck";

export { PLAYER_CAR_ID_BASE };
/** Most cars she leaves standing in the world; an older one goes when she takes another. */
const LEFT_CARS = 3;
/** How near a street car's side she must be to take it (m), and the most it may drive by then (m/s). */
export const ENTER_REACH = 2.4;
export const ENTER_SPEED = 6;
/** The prompt of a street car she can take (a key of the content catalogs, ADR-0056). */
export const TAKE_CAR_PROMPT = "prompt.car.take";
/** Slow enough to get out (m/s). */
const EXIT_SPEED = 3;
/** The prompt at the wheel while she can get out: the HUD names the key, a phone shows its "Use" button (a catalog key, ADR-0056). */
export const EXIT_CAR_PROMPT = "prompt.car.exit";

/** She can get out now: at the wheel of her car, not getting in or out, the car slow enough. */
export const canGetOut = (ctx: SimContext): boolean => {
  if (ctx.session.carAct) return false;
  const car = drivenCar(ctx);
  return car !== null && Math.abs(forwardSpeed(car)) < EXIT_SPEED;
};
/** From this speed into a wall or a car (m/s) a touch is heard, a tap at a crawl (22.11); the body takes a hit only past `HIT_SPEED`. */
const TAP_SPEED = 0.8;
/** How fast the free look's turn round the car comes back behind it (1/s). */
const LOOK_BACK = 1.5;

type Car = Entity & { car: CarState };

/** The ground under a car now (where she walks to its door and steps out): on repulsors not its model's origin, which sinks with an idle hover. */
const floorOf = (car: Car): number => driveModeOf(car.car).groundUnder(car.car);

/**
 * The traffic's vehicle's side of a car's crash into it (ADR-0130 §3, §5): its share of the energy as its damage past
 * `HIT_SPEED`, and its own `VehicleHit` past `TAP_SPEED`, struck, before the car's in the step (the app plays one sound
 * for the two shares); `VehicleWrecked` when its share wrecks it (true then). Its driving reads the damage from the next step on.
 */
const struckVehicle = (ctx: SimContext, hit: TrafficHit, by: EntityId): boolean => {
  const v = hit.vehicle;
  if (!v || hit.other === null || hit.speed <= TAP_SPEED) return false;
  ctx.bus.emit("VehicleHit", { vehicleId: hit.other, other: by, energy: hit.theirs, at: { ...v.at }, struck: true });
  const wrecked = hit.speed > HIT_SPEED && addDamage(v.st, hit.theirs, wreckEnergy(v.model));
  if (wrecked) ctx.bus.emit("VehicleWrecked", { vehicleId: hit.other, at: { ...v.at } });
  return wrecked;
};

/** The street car she can take: drivable, not a patrol of Tessen (its crew is in it, ADR-0116 question 5), within reach of its side, slow enough; the nearest. */
export const carToTake = (ctx: SimContext, player: Entity): (Entity & { vehicle: NonNullable<Entity["vehicle"]> }) | null => {
  let best: { e: Entity & { vehicle: NonNullable<Entity["vehicle"]> }; d: number } | null = null;
  for (const v of ctx.world.with("vehicle")) {
    if (v.view?.kind !== "vehicle" || !isDrivable(v.view.model) || v.vehicle.patrol || v.vehicle.v > ENTER_SPEED) continue;
    const dx = player.position.x - v.position.x;
    const dz = player.position.z - v.position.z;
    const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    const fwd = Math.abs(dx * tx + dz * tz) - v.vehicle.half.l;
    const lat = Math.abs(dx * tz - dz * tx) - v.vehicle.half.w;
    const d = Math.hypot(Math.max(fwd, 0), Math.max(lat, 0));
    if (d <= ENTER_REACH && Math.abs(player.position.y - v.position.y) < 2 && (!best || d < best.d)) best = { e: v, d };
  }
  return best?.e ?? null;
};

/**
 * Takes a street car (ADR-0097 §3, a carjacking): the street's vehicle leaves the traffic (its
 * slot comes back later out of sight, as any vehicle of the lane), a car with physics takes its
 * place, its speed and heading, and the player sits in it. Its driver runs off (the crime's
 * witnesses and the wanted level follow the event, ADR-0091).
 */
export const takeCar = (ctx: SimContext, player: Entity, v: Entity & { vehicle: NonNullable<Entity["vehicle"]> }): Car => {
  const view = v.view!.kind === "vehicle" ? v.view! : { kind: "vehicle" as const, model: "sedan" as const, tint: 0 };
  // It stopped for her: she pulls the door open and gets in (ADR-0097, clip of 21.11), the car still.
  // Its driver pulled out: an assault in the crime's rules (ADR-0029), if anyone sees it, a patrol car's crew too (ADR-0116 stage 8a).
  offend(ctx, "assault", v.position, undefined, undefined, { carTheft: true });
  ctx.world.remove(v);
  ctx.streamer.streamedOut.add(v.id);
  const e = addCar(ctx, view.model, view.tint, v.position, v.yaw);
  // Its damage goes with it (ADR-0130 §3, as a parked car's at a break-in, §4): a wreck's engine stays dead.
  e.car.damage = v.vehicle.damage;
  // Its driver sits on at the wheel till she is at the door, then is pulled out and thrown onto the road
  // (ADR-0097, clips of 21.11), then she gets in.
  const driver = DRIVER_ID_BASE + (e.id - PLAYER_CAR_ID_BASE);
  ejectDriver(ctx, driver, seatInWorld(e.car), v.yaw, v.position.y, true);
  ctx.session.carAct = startAct("enter", JACK_WAIT, approachPath(e.car, player.position), { vehicleId: e.id, from: "traffic", driver });
  return e;
};

/**
 * A car with physics for her in place of the street's, at the wheel: past her cars in the world (a loaded
 * game brings them back under theirs, v52). A new one stands on the floor it drives on there (G-1168).
 */
const addCar = (ctx: SimContext, model: VehicleModel, tint: number, at: Vec3, yaw: number, body?: CarState): Car => {
  const car = body ?? carOn(model, worldGround(ctx), at.x, at.z, yaw, at.y);
  const id = nextCarId(ctx.world);
  forgetBreakIn(ctx, id);
  const e = ctx.world.add({ id, position: { ...at }, prevPosition: { ...at }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model, tint }, car }) as Car;
  ctx.streamer.streamedOut.delete(id);
  ctx.session.driving = id;
  return e;
};

/**
 * Breaks into a parked car (ADR-0097 §3): a break-in if anyone sees it (ADR-0029), a theft once she drives
 * it off (ADR-0116 stage 8d2); the street's solid
 * goes, its place stays empty for good (the flag, which the scenery and the streaming read), and
 * she works at the door before the clip of getting in plays.
 */
export const breakIn = (ctx: SimContext, player: Entity, p: ParkedEntity): Car => {
  const { place, model, tint, yaw } = p.parkedCar;
  raiseFlag(ctx, parkedTakenFlag(place));
  ctx.world.remove(p);
  const e = addCar(ctx, model, tint, p.position, yaw);
  // Its damage from her crashes into it goes with it (ADR-0130 §4): a wreck's engine stays dead.
  e.car.damage = takeParkedDamage(ctx, place);
  // The window smashed is a break-in; driven off, a theft (ADR-0116 stage 8d2, `droveOff`).
  brokenInto(ctx, p, e.id);
  ctx.session.carAct = startAct("enter", BREAK_IN_WAIT, approachPath(e.car, player.position), { vehicleId: e.id, from: "parked" });
  return e;
};

/**
 * Takes Tessen's patrol car standing empty (ADR-0116 §6): always -5 with Tessen (its locator reports
 * it), a theft if anyone sees it, heat 2 at once if its crew does (a patrol of Tessen, `seenBySecurity`);
 * its place stays empty for good, and it becomes one of her cars with its body as it stood (at its
 * idle hover), its locator running. No window to smash: it is open, the driver's door goes up.
 */
const takePolice = (ctx: SimContext, player: Entity, police: Car): Car => {
  const at = { x: police.position.x, y: floorOf(police), z: police.position.z };
  offend(ctx, "theft", at, undefined, undefined, { seenBySecurity: POLICE_CREW_HEAT, carTheft: true });
  applyReputationCause(ctx, { type: "police-car-taken" });
  raiseFlag(ctx, POLICE_CAR_TAKEN_FLAG);
  ctx.world.remove(police);
  const e = addCar(ctx, "tessen-hover", 0, police.position, police.yaw, police.car);
  placeEntity(e, e.car);
  e.prevPosition = { ...e.position };
  e.car.locator = POLICE_LOCATOR_SECONDS;
  wake(e.car);
  ctx.session.carAct = startAct("enter", 0, approachPath(e.car, player.position), { vehicleId: e.id, from: "parked" });
  return e;
};

/** A car of her own she left standing (ADR-0097): within reach of its side, slow enough; the nearest. Tessen's patrol car is none of hers till she takes it. */
export const ownCarToEnter = (ctx: SimContext, player: Entity): Car | null => {
  let best: { e: Car; d: number } | null = null;
  for (const e of ctx.world.with("car").entities as Car[]) {
    if (e.id === ctx.session.driving || isPoliceCar(e) || Math.abs(forwardSpeed(e.car)) > ENTER_SPEED) continue;
    const d = sideGap(e.car, player.position);
    if (d <= ENTER_REACH && Math.abs(player.position.y - e.position.y) < 2 && (!best || d < best.d)) best = { e, d };
  }
  return best?.e ?? null;
};

/** She gets back into a car of her own: the act of getting in from its door, then at the wheel. */
const getIn = (ctx: SimContext, player: Entity, car: Car): void => {
  wake(car.car);
  ctx.session.driving = car.id;
  ctx.session.carAct = startAct("enter", 0, approachPath(car.car, player.position), { vehicleId: car.id, from: "own" });
};

/**
 * Before the clip of getting in: she walks to the door and waits there on her feet (`door-approach.ts`),
 * drawn as on foot, not yet in her seat. True while she still does; once through she sits in the car's
 * frame and the clip plays from its start, where the walk left her.
 */
const toTheDoor = (ctx: SimContext, player: Entity, car: Car, act: CarActState): boolean => {
  if (!beforeClip(act)) return false;
  if (act.walk && act.walk.length > 0) stepApproach(player, act.walk, car.car, ctx.dt, floorOf(car));
  else {
    player.velocity = { x: 0, y: 0, z: 0 };
    player.yaw = doorFacing(car.car);
  }
  if (!onTheWay(act) && act.arrive) atTheDoor(ctx, act.arrive, act);
  stepAct(act, ctx.dt);
  delete player.carPose;
  if (beforeClip(act)) return true;
  placeSeat(player, car);
  return false;
};

/** She is at the door: the driver pulled out, the window smashed, the entry told (`VehicleEntered`), once. */
const atTheDoor = (ctx: SimContext, arrive: CarArrival, act: CarActState): void => {
  delete act.arrive;
  if (arrive.driver !== undefined) pullDriver(ctx, arrive.driver);
  ctx.bus.emit("VehicleEntered", { vehicleId: arrive.vehicleId, from: arrive.from });
};

/**
 * The player in her seat: at the car, still, her body out of the way of the street. Sitting down
 * (`snap`) she is there at once; driving on, her last place stays her step's start
 * (`interpolationSystem`), so she is drawn between the steps as the car is. Set to her new place
 * every step, she jumped from step to step while the car glided, and the camera behind her shook
 * (user's notes of 21.11).
 */
const placeSeat = (player: Entity, car: Car, snap = true): void => {
  player.seated = car.id;
  player.position = { x: car.position.x, y: car.position.y, z: car.position.z };
  if (snap) player.prevPosition = { ...player.position };
  player.velocity = { x: 0, y: 0, z: 0 };
  player.fall = undefined;
};

/** How far out of the car's side she steps (m) and where along it, ahead of the middle. */
const STEP_OUT = 0.7;
const STEP_ALONG = 0.4;

/** True when her body fits at (x, z) on the car's floor: no solid of her height there, no street vehicle. */
const roomFor = (ctx: SimContext, x: number, y: number, z: number, self: EntityId): boolean => {
  const r = BODY_RADIUS;
  const near = { x: 0, z: 0 };
  for (const c of solidIndexOf(ctx.world).collidersNear(x - r, z - r, x + r, z + r)) {
    if (c.box.max.y <= y + STEP_HEIGHT || c.box.min.y >= y + BODY.height) continue;
    if (circleTouches(c, x, z, r, near)) return false;
  }
  for (const v of ctx.world.with("vehicle")) {
    if (v.id === self || Math.abs(v.position.y - y) > 2) continue;
    const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    const dx = x - v.position.x;
    const dz = z - v.position.z;
    if (Math.abs(dx * tx + dz * tz) < v.vehicle.half.l + r && Math.abs(dx * tz - dz * tx) < v.vehicle.half.w + r) return false;
  }
  return true;
};

/** The side she can get out on: the driver's (left) when there is room for her, else the right; null with both shut. */
const exitSide = (ctx: SimContext, car: Car): { readonly left: boolean; readonly at: V3 } | null => {
  const half = bodySpec(car.car.model).half;
  for (const s of [-1, 1]) {
    const at = toWorld(car.car.q, v3(s * (half.x + STEP_OUT), 0, STEP_ALONG));
    if (roomFor(ctx, car.position.x + at.x, floorOf(car), car.position.z + at.z, car.id)) return { left: s < 0, at };
  }
  return null;
};

/** She stands beside the car at `at` (from its middle), out of it. */
const stepOut = (ctx: SimContext, player: Entity, car: Car, at: V3): void => {
  player.position = { x: car.position.x + at.x, y: floorOf(car), z: car.position.z + at.z };
  player.prevPosition = { ...player.position };
  player.velocity = { x: 0, y: 0, z: 0 };
  ctx.session.driving = null;
  ctx.session.carAct = null;
  delete player.seated;
  delete player.carPose;
  footCamera(ctx, player);
  // A car she broke into: where she left it (ADR-0116 stage 8d2).
  leftCar(ctx, car);
  ctx.bus.emit("VehicleExited", { vehicleId: car.id });
};

/** Every way into a car starts here: her camera on foot kept (`SessionState.onFoot`), what she was doing on her feet ended (G-1933). */
const boarded = (ctx: SimContext, player: Entity): void => {
  if (player.climb) letGo(ctx, player, player.climb.ladder);
  endOnFoot(player);
  ctx.session.onFoot = { mode: ctx.state.domain.preferences.cameraMode, pitch: player.pitch };
};

/** Out of the car: the camera she had on foot again, its mode and her look up or down (the car's heading kept). */
const footCamera = (ctx: SimContext, player: Entity): void => {
  const foot = ctx.session.onFoot;
  ctx.session.onFoot = null;
  if (!foot) return;
  player.pitch = foot.pitch;
  if (ctx.state.domain.preferences.cameraMode === foot.mode) return;
  ctx.state.domain = { ...ctx.state.domain, preferences: { ...ctx.state.domain.preferences, cameraMode: foot.mode } };
  ctx.bus.emit("CameraModeChanged", { mode: foot.mode });
};

/**
 * Gets out on the driver's side (left) with the clip of getting out, or at once on the right when
 * a wall or a car stands at the left; with both sides shut she stays in.
 */
const getOut = (ctx: SimContext, player: Entity, car: Car): void => {
  const side = exitSide(ctx, car);
  if (!side) return;
  if (side.left) ctx.session.carAct = startAct("exit");
  else stepOut(ctx, player, car, side.at);
};

/** The act's clip played through: seated at the wheel, or out by the door (the right one if the left was shut meanwhile). */
const endAct = (ctx: SimContext, player: Entity, car: Car, act: CarActState): void => {
  if (act.kind === "enter") {
    ctx.session.carAct = null;
    // The clip's foot on the brake (`HELD`) is not hers: eased off under her keys, it asked the box for reverse; and a car
    // she left in reverse she finds in first, as a driver leaves one in park (G-1841).
    car.car.controls = { ...car.car.controls, throttle: 0, brake: 0 };
    if (car.car.gear < 0) car.car.gear = 1;
    satDown(ctx, car);
    return;
  }
  const side = exitSide(ctx, car);
  if (!side) ctx.session.carAct = null;
  // Out by the door where the clip left her standing (it carries her hips 1.23 m out), else beside the car.
  else if (side.left) {
    const at = exitSpot(car.car);
    stepOut(ctx, player, car, roomFor(ctx, car.position.x + at.x, floorOf(car), car.position.z + at.z, car.id) ? at : side.at);
  } else stepOut(ctx, player, car, side.at);
};

/**
 * The cars with physics (ADR-0097 §2): after the movement (the player's body does not move while
 * she drives, `movementSystem` and `playerControlSystem` leave her be), before the traffic, which
 * sees the car where this step left it. Enter and leave with the interact key, when nothing else
 * holds the prompt; four substeps of 240 Hz for each car awake; the body against the city.
 */
export const createVehicleSystem = (): System => {
  let look = 0;
  /** Seconds at the wheel (the driving clip's loop) and since the horn was pressed, and whether it was held. */
  let seatTime = 0;
  let hornTime = 0;
  let hornHeld = false;
  /** Her driving where feet belong (deptaki, pavements): a trespass after a stretch of it. */
  const feet = new FootZoneWatch();
  return {
    name: "vehicle",
    run(ctx) {
      stepEjectedDrivers(ctx);
      stepStruckBodies(ctx);
      keepPoliceCar(ctx);
      const player = ctx.world.with("player").first ?? null;
      if (!player || ctx.session.gameOver) return;
      const driving = ctx.session.driving !== null ? ((ctx.world.with("car").entities.find((c) => c.id === ctx.session.driving) as Car | undefined) ?? null) : null;
      if (ctx.session.driving !== null && !driving) {
        ctx.session.driving = null;
        ctx.session.carAct = null;
        delete player.seated;
        delete player.carPose;
      }
      if (ctx.input.interact && !ctx.session.carAct) {
        if (driving && Math.abs(forwardSpeed(driving.car)) < EXIT_SPEED) getOut(ctx, player, driving);
        else if (!driving && ctx.session.focusPrompt === TAKE_CAR_PROMPT) {
          // Her own car before the street's: the one she left is hers to take back.
          const own = ownCarToEnter(ctx, player);
          const v = own ? null : carToTake(ctx, player);
          if (own) {
            boarded(ctx, player);
            getIn(ctx, player, own);
            look = 0;
          } else if (v) {
            retireOldest(ctx);
            boarded(ctx, player);
            takeCar(ctx, player, v);
            look = 0;
          }
        } else if (!driving && ctx.session.focusPrompt === TAKE_POLICE_PROMPT) {
          const police = policeCarToTake(ctx, player);
          if (police) {
            retireOldest(ctx);
            boarded(ctx, player);
            takePolice(ctx, player, police);
            look = 0;
          }
        } else if (!driving && ctx.session.focusPrompt === BREAK_IN_PROMPT) {
          const parked = parkedCarToBreak(ctx, player);
          if (parked) {
            retireOldest(ctx);
            boarded(ctx, player);
            breakIn(ctx, player, parked);
            look = 0;
          }
        }
      }
      if (!driving) feet.reset();
      const ground = worldGround(ctx);
      const cars = [...ctx.world.with("car").entities].sort((a, b) => a.id - b.id) as Car[];
      // Car into car, from where they stood (ADR-0116 §3 pkt 11, stage 6e): before they drive, the walls the last word.
      const pairs = collideCars(cars);
      // Her car as the step began: she may get out of it in its turn (`endAct`), its crash still hers.
      const hers = ctx.session.driving;
      for (const e of cars) {
        const mine = e.id === ctx.session.driving;
        // Her assists while she drives it; a car left standing keeps all of them.
        e.car.assist = mine ? ctx.session.drivingAssist : (e.police?.assist ?? "full");
        runLocator(e.car, ctx.dt);
        // The lying on the road are bumps under its wheels (ADR-0118).
        const lying = lyingNear(ctx, e.car);
        // A patrol car on a call is driven by its driver's controls (ADR-0116 stage 5a); one left standing by nobody.
        driveCar(e.car, mine ? (ctx.session.carAct ? HELD : ctx.input) : (e.police?.input ?? null), bumpyGround(ground, lying), ctx.dt);
        catchFallen(ctx, e.car);
        const before = { ...e.car.vel };
        const wall = collideSolids(ctx, e.car);
        // A hit into a parked car is shared by the two bodies' masses (ADR-0130 §4): the car's energy, null for a wall.
        const parked = wall > HIT_SPEED ? crashIntoParked(ctx, e.car, e.id, { wall, before, past: HIT_SPEED }) : null;
        // Hers at the speed she hit it with, it is vandalism before witnesses (ADR-0130 §6; wedged, G-1750).
        if (mine && parked) parkedCrashDeed(ctx, parked, parked.speed);
        const traffic = collideTraffic(ctx, e.car, e.id);
        // Her car into a patrol car of Tessen's hard enough is ramming it (ADR-0116 stage 8c2).
        if (mine) rammedPolice(ctx, traffic, { ...e.car.pos });
        const wreckedIt = struckVehicle(ctx, traffic, e.id);
        // Hers into a car with a driver: vandalism before witnesses; a patrol car of Tessen's wrecked costs Tessen (ADR-0130 §6).
        if (mine) trafficCrashDeed(ctx, traffic, wreckedIt);
        collideBodies(ctx, e.car, e.id);
        runOverLying(ctx, e.car, e.id, lying, ground);
        // On repulsors a drop onto the hard stop hits as a wall does (ADR-0116 §3 pkt 3).
        const hard = Math.max(wall, e.car.hover?.hard ?? 0);
        // Another car with physics harder than the rest: its share of that crash (stage 6e).
        const pair = pairs.get(e.id);
        const byCar = pair !== undefined && pair.speed > Math.max(hard, traffic.speed);
        const speed = byCar ? pair.speed : Math.max(hard, traffic.speed);
        // A wall's energy at the body's mass in a crash (ADR-0130 §2), not its driving's; a vehicle's, the car's share
        // of the crash at the speed between them (ADR-0130 §1).
        const energy = byCar ? pair.energy : traffic.other !== null && traffic.speed >= hard ? traffic.energy : parked !== null && wall >= hard ? parked.energy : wallEnergy(e.car.model, speed);
        const other = byCar ? pair.other : traffic.speed >= wall ? traffic.other : (parked?.other ?? null);
        // Hers into another car with physics: that car struck as a vehicle of the traffic, before her hit (ADR-0130 §5).
        if (mine) struckPair(ctx, pairs, e.id, TAP_SPEED);
        const heard = byCar && heardAsHers(pairs, e.id, hers);
        if (speed > TAP_SPEED && !heard) ctx.bus.emit("VehicleHit", { vehicleId: e.id, other, energy, at: { ...e.position } });
        if (speed > HIT_SPEED) {
          wake(e.car);
          // The body takes the hit (ADR-0097 §5): past a wreck's worth the engine dies.
          if (takeHit(e.car, energy)) ctx.bus.emit("VehicleWrecked", { vehicleId: e.id, at: { ...e.position } });
        }
        placeEntity(e, e.car);
        if (mine && ctx.session.carAct && toTheDoor(ctx, player, e, ctx.session.carAct)) {
          // On her feet by the car: the car held still, the door up for her.
        } else if (mine) {
          placeSeat(player, e, false);
          feet.step(ctx, e.position, Math.abs(forwardSpeed(e.car)), ctx.dt);
          if (!ctx.session.carAct) droveOff(ctx, e);
          // Free look round the car with the mouse, back behind it when let go.
          look = ctx.input.lookYaw !== 0 ? look + ctx.input.lookYaw : look * Math.max(0, 1 - LOOK_BACK * ctx.dt);
          player.yaw = attitude(e.car.q).yaw + look;
          // Her look up and down (the shot out of the window, ADR-0097 §3), as on foot.
          player.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, player.pitch + ctx.input.lookPitch));
          const horn = !ctx.session.carAct && ctx.input.horn === true;
          if (horn && !hornHeld) {
            hornTime = 0;
            ctx.bus.emit("VehicleHorn", { vehicleId: e.id, at: { ...e.position } });
          }
          hornHeld = horn;
          seatTime += ctx.dt;
          hornTime += ctx.dt;
          const playing = ctx.session.carAct;
          if (playing && stepAct(playing, ctx.dt)) endAct(ctx, player, e, playing);
          const act = ctx.session.carAct;
          if (player.seated !== undefined) player.carPose = { act: act ? act.kind : horn ? "horn" : "drive", t: act ? act.t : horn ? hornTime : seatTime, yaw: attitude(e.car.q).yaw, seat: seatInWorld(e.car), floor: floorOf(e) };
        }
        // The driver's door up while she gets in or out of it, down after (the picture only); a patrol car's both, by its crew's clips (ADR-0116 stage 5b2).
        const crew = e.police ? crewDoors(e.police) : null;
        stepDoor(e.car, crew ? crew[0] : doorTarget(e.id === ctx.session.driving ? ctx.session.carAct : null), ctx.dt);
        if (crew) stepDoor(e.car, crew[1], ctx.dt, true);
      }
    },
  };
};

/** Keeps at most `LEFT_CARS` of her cars in the world: the one she left longest ago goes. */
const retireOldest = (ctx: SimContext): void => {
  const mine = ctx.world.with("car").entities.filter((c) => c.id !== ctx.session.driving && !isPoliceCar(c)).sort((a, b) => a.id - b.id);
  for (const c of mine.slice(0, Math.max(0, mine.length - LEFT_CARS + 1))) {
    forgetBreakIn(ctx, c.id);
    ctx.world.remove(c);
    ctx.streamer.streamedOut.add(c.id);
  }
};

/** For the HUD: the car she drives, or null. */
export const drivenCar = (ctx: { session: { driving: EntityId | null }; world: SimContext["world"] }): CarState | null =>
  ctx.session.driving === null ? null : ((ctx.world.with("car").entities.find((c) => c.id === ctx.session.driving)?.car as CarState | undefined) ?? null);
