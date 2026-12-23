import { type DriveInput, type EntityId, type Vec3, bodySpec, driverSeat } from "@seki/core";
import { add, toWorld, v3 } from "./frame";
import { restOf } from "./body";
import type { CarState } from "./state";

/*
 * Getting into and out of the car with the user's clips (ADR-0097, Mixamo clips of 21.11). The
 * simulation keeps the clip's time and plays the part that matters, faster than the clip: getting
 * in starts at the door (the clip's first second and a half walks up to it) and ends seated;
 * getting out ends once she stands clear of the door (the rest of the clip turns about). The
 * renderer lays the clip from the time (`Transform.car`).
 */

/** The span of each clip played (seconds of the clip) and how many clip seconds pass in one second. */
export const CAR_ACT = {
  enter: { from: 1.4, to: 5.45, rate: 1.5 },
  exit: { from: 0, to: 3.2, rate: 1.4 },
} as const;

export type CarActKind = keyof typeof CAR_ACT;

/** Getting in or out: which, and the clip's time now (s). */
export interface CarActState {
  readonly kind: CarActKind;
  t: number;
  /** Seconds it waits at the start first, standing at the door: while the driver is pulled out, the window smashed. */
  hold: number;
  /** Getting in: the way she still walks to the door before the clip (`door-approach.ts`); empty once there. */
  readonly walk?: { x: number; z: number }[];
  /** Getting in from the car's right (`wayIn`): she faces it from there. */
  readonly right?: boolean;
  /** Getting in from where she stands, both doors shut (`wayIn`): on her own floor, not lifted to the car's. */
  readonly stays?: boolean;
  /** Getting in: what happens once she is at the door (the driver pulled out, the window smashed, `VehicleEntered`); gone after. */
  arrive?: CarArrival;
}

/** What starts at the door of the car she gets into: how she took it, and the driver she pulls out of a street car. */
export interface CarArrival {
  readonly vehicleId: EntityId;
  readonly from: "traffic" | "parked" | "own";
  readonly driver?: EntityId;
}

export const startAct = (kind: CarActKind, hold = 0, walk?: { x: number; z: number }[], arrive?: CarArrival): CarActState => ({
  kind,
  t: CAR_ACT[kind].from,
  hold,
  ...(walk ? { walk } : {}),
  ...(arrive ? { arrive } : {}),
});

/** Getting in by `way` (`beside-car.ts`), after `hold` s at the door; without the clip she is at the wheel once she is through waiting there. */
export const startEnter = (way: { readonly walk: { x: number; z: number }[]; readonly clip: boolean; readonly right: boolean; readonly stays: boolean }, hold: number, arrive: CarArrival): CarActState => ({
  ...startAct("enter", hold, way.walk, arrive),
  ...(way.clip ? {} : { t: CAR_ACT.enter.to }),
  ...(way.right ? { right: true } : {}),
  ...(way.stays ? { stays: true } : {}),
});

/** True while she still walks to the door (or turns there to face the car): the door stays shut till she is there. */
export const onTheWay = (act: CarActState): boolean => (act.walk?.length ?? 0) > 0;

/** True while she is still on her feet before the clip: walking to the door or waiting at it. */
export const beforeClip = (act: CarActState): boolean => act.hold > 0 || (act.walk?.length ?? 0) > 0;

/**
 * Plays the act on by `dt` seconds; true once its clip is through. The wait at the door (the driver
 * pulled out, the window smashed) counts down once she is there, as in GTA's enter-vehicle task.
 */
export const stepAct = (act: CarActState, dt: number): boolean => {
  if (onTheWay(act)) return false;
  if (act.hold > 0) {
    act.hold = Math.max(0, act.hold - dt);
    return false;
  }
  const span = CAR_ACT[act.kind];
  act.t = Math.min(span.to, act.t + dt * span.rate);
  return act.t >= span.to;
};

/** How long she waits at the door while the driver is pulled out of a taken car (s). */
export const JACK_WAIT = 1.5;

/** The car held still while she gets in or out: the brake on, the handbrake pulled. */
export const HELD: DriveInput = { throttle: 0, brake: 1, steer: 0, handbrake: true };

/**
 * The driver's hips in the world, carried with the body's tilt (`driverSeat` over the ground under the car);
 * `right`, the other seat's (the crew of a patrol car, ADR-0116 stage 5b2: the seat across, mirrored).
 */
export const seatInWorld = (car: CarState, right = false): Vec3 => {
  const s = driverSeat(bodySpec(car.model));
  const p = add(car.pos, toWorld(car.q, v3(right ? -s.x : s.x, s.y - restOf(car.model), s.z)));
  return { x: p.x, y: p.y, z: p.z };
};

/**
 * The driver's door (user's request of 21.11: doors opening upward, scissor doors as on the
 * Lamborghini Countach, so she and a driver thrown out pass through an open side with the clips as
 * they are). Up while she gets in, until she is sat and pulls it down for the clip's last part, and
 * while she gets out; down otherwise. Seconds of the clip before the end of getting in it comes down.
 */
const DOOR_SHUT_BEFORE = 0.9;
/** How fast it goes up or down (share of its travel per second): some half a second each way. */
const DOOR_RATE = 2.2;

/** Where the door of a car is heading: up for the act played at it (`act`, null for a car nobody is at). */
export const doorTarget = (act: CarActState | null): number => {
  if (!act || onTheWay(act)) return 0;
  if (act.kind === "exit") return 1;
  return act.t < CAR_ACT.enter.to - DOOR_SHUT_BEFORE ? 1 : 0;
};

/** Moves the door `dt` seconds toward `target`: the driver's, or with `right` the other's (`doorR`). */
export const stepDoor = (car: CarState, target: number, dt: number, right = false): void => {
  const step = DOOR_RATE * dt;
  const now = right ? car.doorR : car.door;
  const to = target > now ? Math.min(target, now + step) : Math.max(target, now - step);
  if (right) car.doorR = to;
  else car.door = to;
};
