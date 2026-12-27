import { POLICE_CREW_HEAT, POLICE_LOCATOR_SECONDS, type Vec3, type VehicleModel, isDrivable } from "@seki/core";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { type CarState, forwardSpeed } from "./state";
import { carOn } from "./spawn";
import { type CarActState, type CarArrival, JACK_WAIT, beforeClip, onTheWay, seatInWorld, startEnter, stepAct } from "./car-act";
import { doorFacing, stepApproach } from "./door-approach";
import { floorOf, wayIn } from "./beside-car";
import { DRIVER_ID_BASE, ejectDriver, pullDriver } from "./ejected-driver";
import { wake } from "./step";
import { placeEntity, sideGap, worldGround } from "./world-car";
import { POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, isPoliceCar, policeCarToTake } from "./police-car";
import { offend } from "../street";
import { endOnFoot, inFlight } from "../on-foot";
import { letGo } from "../../systems/ladder-system";
import { PLAYER_CAR_ID_BASE, nextCarId } from "./saved-cars";
import { takeParkedDamage } from "./parked-crash";
import { BREAK_IN_PROMPT, BREAK_IN_WAIT, type ParkedEntity, brokenInto, forgetBreakIn, parkedCarToBreak } from "./break-in";
import { parkedTakenFlag } from "../../content/parked-taken";
import { applyReputationCause, raiseFlag } from "../domain-ops";
import { type AtWheel, type Car, EXIT_SPEED, getOut, placeSeat } from "./car-seat";

/** Most cars she leaves standing in the world; an older one goes when she takes another. */
const LEFT_CARS = 3;
/** How near a street car's side she must be to take it (m), and the most it may drive by then (m/s). */
export const ENTER_REACH = 2.4;
export const ENTER_SPEED = 6;
/** The prompt of a street car she can take (a key of the content catalogs, ADR-0056). */
export const TAKE_CAR_PROMPT = "prompt.car.take";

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
  ctx.session.carAct = startEnter(wayIn(ctx, e, player.position), JACK_WAIT, { vehicleId: e.id, from: "traffic", driver });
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
  ctx.session.carAct = startEnter(wayIn(ctx, e, player.position), BREAK_IN_WAIT, { vehicleId: e.id, from: "parked" });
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
  ctx.session.carAct = startEnter(wayIn(ctx, e, player.position), 0, { vehicleId: e.id, from: "parked" });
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
  ctx.session.carAct = startEnter(wayIn(ctx, car, player.position), 0, { vehicleId: car.id, from: "own" });
};

/**
 * Before the clip of getting in: she walks to the door and waits there on her feet (`door-approach.ts`),
 * drawn as on foot, not yet in her seat. True while she still does; once through she sits in the car's
 * frame and the clip plays from its start, where the walk left her.
 */
export const toTheDoor = (ctx: SimContext, player: Entity, car: Car, act: CarActState): boolean => {
  if (!beforeClip(act)) return false;
  if (act.walk && act.walk.length > 0) stepApproach(player, act.walk, car.car, ctx.dt, act.stays ? player.position.y : floorOf(car), act.right);
  else {
    player.velocity = { x: 0, y: 0, z: 0 };
    player.yaw = doorFacing(car.car, act.right);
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

/** Every way into a car starts here: her camera on foot kept (`SessionState.onFoot`), what she was doing on her feet ended (G-1933). */
const boarded = (ctx: SimContext, player: Entity): void => {
  if (player.climb) letGo(ctx, player, player.climb.ladder);
  endOnFoot(player);
  ctx.session.onFoot = { mode: ctx.state.domain.preferences.cameraMode, pitch: player.pitch };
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

/**
 * The interact key at a car: out of the one she drives once it is slow enough (`getOut`), else into the one the prompt
 * names, hers before the street's, none while she is in the air (G-1974). Her free look starts anew in the car she gets into.
 */
export const useCar = (ctx: SimContext, player: Entity, driving: Car | null, wheel: AtWheel): void => {
  if (driving && Math.abs(forwardSpeed(driving.car)) < EXIT_SPEED) getOut(ctx, player, driving);
  else if (inFlight(player)) return;
  else if (!driving && ctx.session.focusPrompt === TAKE_CAR_PROMPT) {
    // Her own car before the street's: the one she left is hers to take back.
    const own = ownCarToEnter(ctx, player);
    const v = own ? null : carToTake(ctx, player);
    if (own) {
      boarded(ctx, player);
      getIn(ctx, player, own);
      wheel.look = 0;
    } else if (v) {
      retireOldest(ctx);
      boarded(ctx, player);
      takeCar(ctx, player, v);
      wheel.look = 0;
    }
  } else if (!driving && ctx.session.focusPrompt === TAKE_POLICE_PROMPT) {
    const police = policeCarToTake(ctx, player);
    if (police) {
      retireOldest(ctx);
      boarded(ctx, player);
      takePolice(ctx, player, police);
      wheel.look = 0;
    }
  } else if (!driving && ctx.session.focusPrompt === BREAK_IN_PROMPT) {
    const parked = parkedCarToBreak(ctx, player);
    if (parked) {
      retireOldest(ctx);
      boarded(ctx, player);
      breakIn(ctx, player, parked);
      wheel.look = 0;
    }
  }
};
