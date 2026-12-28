import type { EntityId } from "@seki/core";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { type V3, attitude } from "./frame";
import { type CarState, forwardSpeed } from "./state";
import { type CarActState, seatInWorld, startAct, stepAct } from "./car-act";
import { exitSpot } from "./door-approach";
import { floorOf, roomAt, wayOut } from "./beside-car";
import { lockAttack } from "../takedown";
import { PITCH_LIMIT } from "../../systems/player-control-system";
import { leftCar, satDown } from "./break-in";

/** Slow enough to get out (m/s). */
export const EXIT_SPEED = 3;
/** The prompt at the wheel while she can get out: the HUD names the key, a phone shows its "Use" button (a catalog key, ADR-0056). */
export const EXIT_CAR_PROMPT = "prompt.car.exit";

/** The prompt in its place where the key would do nothing: walls and cars all round hers (`wayOut`, G-2049). */
export const EXIT_SHUT_PROMPT = "prompt.car.no-room";

/**
 * What the key does at the wheel now, as the prompt says it: gets her out, or nothing for want of room, by the
 * rule `getOut` goes by; null while she gets in or out or the car is too fast. The room is asked for last, only in a slow car.
 */
export const exitPrompt = (ctx: SimContext): string | null => {
  if (ctx.session.carAct) return null;
  const car = drivenEntity(ctx);
  if (!car || Math.abs(forwardSpeed(car.car)) >= EXIT_SPEED) return null;
  return wayOut(ctx, car) ? EXIT_CAR_PROMPT : EXIT_SHUT_PROMPT;
};

/** How fast the free look's turn round the car comes back behind it (1/s). */
const LOOK_BACK = 1.5;

export type Car = Entity & { car: CarState };

/**
 * The player in her seat: at the car, still, her body out of the way of the street. Sitting down
 * (`snap`) she is there at once, facing as the car does: her last step's heading left as it was, by the
 * door, she and her clip lay a quarter turn off for a frame (G-2119); driving on, her last place stays her step's start
 * (`interpolationSystem`), so she is drawn between the steps as the car is. Set to her new place
 * every step, she jumped from step to step while the car glided, and the camera behind her shook
 * (user's notes of 21.11).
 */
export const placeSeat = (player: Entity, car: Car, snap = true): void => {
  player.seated = car.id;
  player.position = { x: car.position.x, y: car.position.y, z: car.position.z };
  if (snap) {
    player.prevPosition = { ...player.position };
    player.yaw = player.prevYaw = attitude(car.car.q).yaw;
  }
  player.velocity = { x: 0, y: 0, z: 0 };
  player.fall = undefined;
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
  // The button held in the car is no blow and no shot on her feet (G-1975).
  lockAttack(ctx);
  footCamera(ctx, player);
  // A car she broke into: where she left it (ADR-0116 stage 8d2).
  leftCar(ctx, car);
  ctx.bus.emit("VehicleExited", { vehicleId: car.id });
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
 * Gets out on the driver's side (left) with the clip of getting out, or at once elsewhere when a wall
 * or a car stands at the left (`wayOut`); hemmed in all round she stays in.
 */
export const getOut = (ctx: SimContext, player: Entity, car: Car): void => {
  const side = wayOut(ctx, car);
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
  const side = wayOut(ctx, car);
  if (!side) ctx.session.carAct = null;
  // Out by the door where the clip left her standing (it carries her hips 1.23 m out), else beside the car.
  else if (side.left) {
    const at = exitSpot(car.car);
    stepOut(ctx, player, car, roomAt(ctx, car, at) ? at : side.at);
  } else stepOut(ctx, player, car, side.at);
};

/** Her time at the wheel between the steps, not saved. */
export interface AtWheel {
  /** The free look's turn round the car (radians). */
  look: number;
  /** Seconds at the wheel (the driving clip's loop) and since the horn was pressed, and whether it was held. */
  seatTime: number;
  hornTime: number;
  hornHeld: boolean;
}

export const freshWheel = (): AtWheel => ({ look: 0, seatTime: 0, hornTime: 0, hornHeld: false });

/** A step of hers in the seat of `e`: her look round the car, the horn, the act of getting in or out, her pose. */
export const stepWheel = (ctx: SimContext, player: Entity, e: Car, wheel: AtWheel): void => {
  // Free look round the car with the mouse, back behind it when let go.
  wheel.look = ctx.input.lookYaw !== 0 ? wheel.look + ctx.input.lookYaw : wheel.look * Math.max(0, 1 - LOOK_BACK * ctx.dt);
  player.yaw = attitude(e.car.q).yaw + wheel.look;
  // Her look up and down (the shot out of the window, ADR-0097 §3), as on foot.
  player.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, player.pitch + ctx.input.lookPitch));
  const horn = !ctx.session.carAct && ctx.input.horn === true;
  if (horn && !wheel.hornHeld) {
    wheel.hornTime = 0;
    ctx.bus.emit("VehicleHorn", { vehicleId: e.id, at: { ...e.position } });
  }
  wheel.hornHeld = horn;
  wheel.seatTime += ctx.dt;
  wheel.hornTime += ctx.dt;
  const playing = ctx.session.carAct;
  if (playing && stepAct(playing, ctx.dt)) endAct(ctx, player, e, playing);
  const act = ctx.session.carAct;
  if (player.seated !== undefined) player.carPose = { act: act ? act.kind : horn ? "horn" : "drive", t: act ? act.t : horn ? wheel.hornTime : wheel.seatTime, yaw: attitude(e.car.q).yaw, seat: seatInWorld(e.car), floor: floorOf(e) };
};

/** The car she drives with its place in the world, or null. */
const drivenEntity = (ctx: { session: { driving: EntityId | null }; world: SimContext["world"] }): Car | null =>
  ctx.session.driving === null ? null : ((ctx.world.with("car").entities.find((c) => c.id === ctx.session.driving) as Car | undefined) ?? null);

/** For the HUD: the car she drives, or null. */
export const drivenCar = (ctx: { session: { driving: EntityId | null }; world: SimContext["world"] }): CarState | null => drivenEntity(ctx)?.car ?? null;
