import { type DriveInput, type InputFrame, type VehicleSpec, vehicleSpec } from "@seki/core";
import { AIR, GRAVITY, integrateBody } from "./body";
import { groundContacts } from "./body-ground";
import { type V3, add, cross, length, scale, sub, toWorld, v3 } from "./frame";
import { automatic, wheelTorques } from "./drivetrain";
import { type DriveMode, driveModeOf } from "./drive-mode";
import { PRESSED, crawls, gaveUp, overturned, setDown, stepRighting, watchOverturn } from "./righting";
import { type CarState, forwardSpeed, mountOf } from "./state";
import type { CarGround } from "./car-ground";
import { suspensionForces } from "./suspension";
import { tyreForces } from "./tyre";

/** Substeps of a 60 Hz step: 240 Hz (ADR-0097 §2, pkt 2 of the pattern). */
export const SUBSTEPS = 4;

/** How fast the keyboard's controls follow the keys (1/s): steer in and back, throttle and brake on and off. */
const EASE = { steerIn: 2.6, steerBack: 4.5, pedalOn: 4, pedalOff: 8 } as const;

const toward = (from: number, to: number, rate: number, dt: number): number => {
  const d = to - from;
  const step = rate * dt;
  return Math.abs(d) <= step ? to : from + Math.sign(d) * step;
};

/** The controls of a car nobody drives: the handbrake alone (a held brake pedal at a standstill selects reverse, `automatic`). */
const PARKED: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: true };

/**
 * The driver's input as the car takes it (ADR-0097 §1): a device's own axes as they are; else the
 * movement axes (forward throttle, back brake, strafe the steer with left positive) eased at the
 * keyboard's rates, and `jump` the handbrake.
 */
export const easeControls = (car: CarState, input: InputFrame | DriveInput | null, dt: number): void => {
  const c = car.controls;
  if (input && "throttle" in input) {
    c.throttle = input.throttle;
    c.brake = input.brake;
    c.steer = input.steer;
    c.handbrake = input.handbrake;
    return;
  }
  // Nobody at the wheel: left in park, on the handbrake, as a driver leaves a car (it rolls only when pushed).
  if (!input) return easeControls(car, PARKED, dt);
  const f = input as InputFrame;
  const drive = f.drive;
  if (drive) return easeControls(car, drive, dt);
  const z = f.moveZ;
  const steer = -f.moveX;
  c.throttle = toward(c.throttle, Math.max(0, z), z > 0 ? EASE.pedalOn : EASE.pedalOff, dt);
  c.brake = toward(c.brake, Math.max(0, -z), z < 0 ? EASE.pedalOn : EASE.pedalOff, dt);
  c.steer = toward(c.steer, steer, steer !== 0 && Math.sign(steer) === Math.sign(c.steer || steer) ? EASE.steerIn : EASE.steerBack, dt);
  c.handbrake = f.jump === true;
};

/**
 * The middle of an axle in the body's frame, between its two mounts: where the downforce acts. At one
 * wheel's mount (the left, as before G-1232) it rolled every car to its left as it went faster.
 */
const axleOf = (spec: VehicleSpec, front: boolean): V3 => v3(0, 0, mountOf(spec, front ? 0 : 2).z);

/** Aerodynamic drag against the velocity and downforce at the axles (ADR-0097 §2.5). */
const aeroForces = (car: CarState, spec: VehicleSpec): { at: V3; force: V3 }[] => {
  const v = length(car.vel);
  const drag = scale(car.vel, -0.5 * AIR * spec.aero.drag * v);
  const down = toWorld(car.q, v3(0, -1, 0));
  const q = 0.5 * AIR * v * v;
  return [
    { at: car.pos, force: drag },
    { at: add(car.pos, toWorld(car.q, axleOf(spec, true))), force: scale(down, q * spec.aero.front) },
    { at: add(car.pos, toWorld(car.q, axleOf(spec, false))), force: scale(down, q * spec.aero.rear) },
  ];
};

/**
 * One substep (ADR-0097 §2.6): suspension, drive and tyres, aero, then the rigid body by
 * semi-implicit Euler (velocities first, then the position and the rotation by the quaternion,
 * renormalized), the inertia in the body's frame with the gyroscopic term; then the body against
 * the ground the wheels do not climb (`groundContacts`, G-1158), its floor unscraped the way its wheels
 * drive it where it `crawls` on (`driven`: someone drives it).
 */
export const substep = (car: CarState, spec: VehicleSpec, ground: CarGround, grip: number, dt: number, driven = false): { shifted: boolean } => {
  const pedals = automatic(car, spec, dt);
  const forces = [...suspensionForces(car, spec, ground, dt)];
  forces.push(...tyreForces(car, spec, wheelTorques(car, spec, pedals), grip, dt));
  const along = driven ? crawlsAlong(car, pedals.throttle) : null;
  forces.push(...aeroForces(car, spec));
  let f = v3(0, -GRAVITY * spec.mass, 0);
  let torque = v3(0, 0, 0);
  for (const p of forces) {
    f = add(f, p.force);
    torque = add(torque, cross(sub(p.at, car.pos), p.force));
  }
  integrateBody(car, spec, f, torque, dt);
  groundContacts(car, spec, ground, dt, along);
  return { shifted: pedals.shifted };
};

/**
 * The way its wheels drive it (its front, or its back in reverse) where it `crawls` on under the
 * throttle the box takes (`automatic`: in reverse, the brake pedal), else null: braked, its floor
 * scrapes. Read after its springs (G-1267): their loads are this substep's, not the step's before,
 * which a saved game does not hold; read before the substeps, a game loaded mid-crawl drove on
 * otherwise (34 of 107 saves, up to 1.6 m apart in 5 s). And after its tyres (G-1273): its push against
 * the slope and its spin (`pushedInVain`) are this substep's forces and slips, not the substep's before,
 * which the save does not hold either; read before them, a game loaded mid-crawl on a 40-50% slope went
 * on otherwise (21 of 2520 saves, up to 9 mm apart in 1 s).
 */
const crawlsAlong = (car: CarState, throttle: number): V3 | null =>
  throttle > PRESSED.pedal && crawls(car, true) ? scale(toWorld(car.q, v3(0, 0, 1)), Math.sign(car.gear)) : null;

/** Speed and spin under which a car with no driver and no throttle counts as still (m/s, rad/s). */
const STILL = { v: 0.05, w: 0.05, seconds: 1 } as const;

/**
 * A 60 Hz step of a car: the controls eased once, four substeps (on repulsors `stepHover`, ADR-0116;
 * nobody at the stick, it sinks to its idle hover). A car nobody drives settles and falls asleep after
 * a second still; it wakes when driven or pushed (`wake`). Overturned it does not sleep: it lies, then
 * turns back onto its wheels (`righting.ts`), the controls waiting for the turn's end; once it gave up
 * turning (`gaveUp`) it lies and sleeps; driven, it crawls on its floor where it stood high-centred (`crawls`).
 */
export const driveCar = (car: CarState, input: InputFrame | DriveInput | null, ground: CarGround, dt: number, grip = 1): { shifted: boolean } => {
  if (car.asleep && !input) return { shifted: false };
  car.asleep = false;
  easeControls(car, input, dt);
  const body = vehicleSpec(car.model);
  if (stepRighting(car, body, ground, dt)) return { shifted: false };
  const mode = driveModeOf(car);
  const { shifted } = mode.step(car, input !== null, ground, dt, SUBSTEPS, (spec, h) => substep(car, spec, ground, grip, h, input !== null).shifted);
  holdStill(car, mode);
  watchOverturn(car, body, ground, dt, input !== null);
  const idle = !input && length(car.vel) < STILL.v && length(car.ang) < STILL.w;
  car.still = idle ? car.still + dt : 0;
  if (car.still >= STILL.seconds && (!overturned(car) || gaveUp(car))) {
    car.asleep = true;
    // Asleep on its wheels it stood: its turns back are forgotten (asleep, it counts no standing).
    if (!overturned(car)) delete car.rightings;
    car.vel = v3(0, 0, 0);
    car.ang = v3(0, 0, 0);
    for (const w of car.wheels) w.omega = 0;
  }
  return { shifted };
};

/** Speed and spin under which a braked car holds (m/s, rad/s). */
const HOLD = { v: 0.2, w: 0.2 } as const;

/**
 * Static friction at a standstill: the slip model gives a force in proportion to the creep (κ and
 * α over `v₀`), so a car braked on a slope would creep a few centimetres a second. A braked car
 * all but stopped is held where it stopped, on the ground plane (its springs still work), until
 * the brakes let go or the throttle pulls; the tyres hold far more than a road's slope asks. So is a
 * car set down on its four wheels by its turn back onto them (`setDown`, G-1210), till a pedal.
 */
const holdStill = (car: CarState, mode: DriveMode): void => {
  const held = mode.braked(car) || (setDown(car) && mode.stands(car));
  if (!held || Math.hypot(car.vel.x, car.vel.z) > HOLD.v || length(car.ang) > HOLD.w) {
    car.hold = null;
    return;
  }
  if (!car.hold) {
    car.hold = { ...car.pos };
    return;
  }
  car.pos = v3(car.hold.x, car.pos.y, car.hold.z);
  car.vel = v3(0, car.vel.y, 0);
};

/** Wakes a sleeping car (a hit, someone getting in); one that gave up turning back onto its wheels tries anew. */
export const wake = (car: CarState): void => {
  car.asleep = false;
  car.still = 0;
  delete car.rightings;
};

/** Speed in km/h along the heading, for the HUD. */
export const kmh = (car: CarState): number => forwardSpeed(car) * 3.6;

/** The gear for the HUD: "R", "N" or its number; "H" on repulsors (ADR-0116 §6). */
export const gearName = (car: CarState): string => driveModeOf(car).gear(car);

/** The bar for the HUD's tachometer: the revs, 0 at idle .. 1 at the limiter; on repulsors the thrust, 0..1. */
export const revs = (car: CarState): number => driveModeOf(car).gauge(car);
