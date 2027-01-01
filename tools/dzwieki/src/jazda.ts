/**
 * One drive of the Kozioł GT of 20 s for every engine: idle, full throttle through three gears, held back by the
 * engine, half throttle, and a stop. Revs, gears and torque are the game's own drivetrain's; the car runs straight
 * without slip, its wheels turning as fast as it goes.
 */
import { KOZIOL_SPEC } from "../../../packages/core/src/world/vehicle-spec";
import { automatic, gearRatio, wheelTorques } from "../../../packages/sim/src/world/vehicle/drivetrain";
import { newCar } from "../../../packages/sim/src/world/vehicle/state";

export const SECONDS = 20;
/** Steps a second: the game's four substeps of 60 Hz. */
export const STEPS = 240;
const AIR_DENSITY = 1.2;
const G = 9.81;
/** Time (s) the revs take to follow the gearbox: the clutch and the flywheel, which the game's model leaves out. */
const FLYWHEEL = 0.05;

const pedalsAt = (t: number): { throttle: number; brake: number } =>
  t < 2.5 ? { throttle: 0, brake: 0 } : t < 9.3 ? { throttle: 1, brake: 0 } : t < 14 ? { throttle: 0, brake: 0 } : t < 16.5 ? { throttle: 0.55, brake: 0 } : { throttle: 0, brake: 0.28 };

export interface Drive {
  /** Points a second of each list. */
  readonly rate: number;
  /** As the game has them, and the revs as the flywheel lets them move. */
  readonly rpm: readonly number[];
  readonly smooth: readonly number[];
  readonly torque: readonly number[];
  readonly throttle: readonly number[];
  readonly gear: readonly number[];
  readonly speed: readonly number[];
}

export const drive = (): Drive => {
  const spec = KOZIOL_SPEC;
  const car = newCar("sedan", 0, 0, 0, 0);
  car.gear = 1;
  const d = { rate: STEPS, rpm: [] as number[], smooth: [] as number[], torque: [] as number[], throttle: [] as number[], gear: [] as number[], speed: [] as number[] };
  let v = 0;
  let smooth = spec.engine.idle;
  for (let i = 0; i < SECONDS * STEPS; i++) {
    const pedals = pedalsAt(i / STEPS);
    Object.assign(car.controls, pedals, { steer: 0, handbrake: false });
    car.vel = { x: 0, y: 0, z: v };
    for (const w of car.wheels) w.omega = v / spec.wheelRadius;
    // Standing at the lights the box holds first: with the brake it would take reverse.
    const taken = v < 1 && pedals.throttle === 0 ? { throttle: 0, brake: pedals.brake } : automatic(car, spec, 1 / STEPS);
    const { drive: driven, brake } = wheelTorques(car, spec, taken);
    const ratio = gearRatio(spec, car.gear);
    const axle = driven.reduce((s, x) => s + x, 0);
    const held = brake.reduce((s, x) => s + x, 0) / spec.wheelRadius + spec.tyre.rolling * spec.mass * G;
    const drag = 0.5 * AIR_DENSITY * spec.aero.drag * v * v;
    v = Math.max(0, v + ((axle / spec.wheelRadius - drag - (v > 0 ? held : 0)) / spec.mass) / STEPS);
    smooth += (car.rpm - smooth) * (1 - Math.exp(-1 / (FLYWHEEL * STEPS)));
    d.rpm.push(car.rpm);
    d.smooth.push(smooth);
    d.torque.push(ratio === 0 ? 0 : axle / (ratio * spec.gearbox.efficiency));
    d.throttle.push(car.shift > 0 ? 0 : pedals.throttle);
    d.gear.push(car.gear);
    d.speed.push(v);
  }
  return d;
};
