import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { add, cross, dot, sub, toWorld, v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { tyreForces } from "../src/world/vehicle/tyre";

/*
 * A car dropped nose first onto level ground (G-1268). Its bumper strikes first and its scrape sends it
 * back (some 1.3 m/s); its back then comes down on its wheels at three times their share of its weight.
 * The tyres' force read off the curve at the slip after the wheel's spin was solved gave the body an
 * impulse the free wheels' spin never took: it rolled back at 1.1-2.4 m/s, 4-19 m with a driver off the
 * pedals, 0.5-1.1 m on the handbrake with nobody in it.
 */

const DT = 1 / 60;
const OFF: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const flat: CarGround = { heightAt: () => 0 };
const MODELS: VehicleModel[] = ["sedan", "hatchback", "van", "delivery"];
const DROPS = [1.5, 2, 2.5];

/** `model` from `drop` m up, its nose 0.5 rad down, 2 s with `input` (null: nobody in it): where it went and how fast it goes on. */
const dropped = (model: VehicleModel, drop: number, input: DriveInput | null): { moved: number; speed: number } => {
  const spec = vehicleSpec(model);
  const car = newCar(model, 0, drop, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(spec);
  car.q = { w: Math.cos(0.25), x: Math.sin(0.25), y: 0, z: 0 };
  for (let i = 0; i < 120; i++) driveCar(car, input, flat, DT);
  return { moved: Math.hypot(car.pos.x, car.pos.z), speed: Math.hypot(car.vel.x, car.vel.z) };
};

describe("a car dropped nose first onto level ground (G-1268)", () => {
  // Measured (1.5, 2, 2.5 m): nobody in it 0.5-1.1 m on main, 0.33-0.44 m with the tyres' impulse the
  // wheels' own; the bumper's scrape alone moves it so far before the handbrake holds.
  it.each(MODELS)("a %s nobody drives stops within half a metre", (model) => {
    const moved = DROPS.map((drop) => dropped(model, drop, null).moved);
    expect(Math.max(...moved), `moved ${moved.map((d) => d.toFixed(2)).join(", ")} m`).toBeLessThanOrEqual(0.5);
  });

  // Off the pedals its wheels roll free: it goes on at what the landing left it. Measured once on its
  // four wheels (2 s): 1.06-2.35 m/s on main, 0.35-0.70 m/s with the wheels' impulse, the bumper's.
  it.each(MODELS)("a %s with its driver off the pedals rolls back under 0.8 m/s once on its wheels", (model) => {
    const speeds = DROPS.map((drop) => dropped(model, drop, OFF).speed);
    expect(Math.max(...speeds), `speeds ${speeds.map((v) => v.toFixed(2)).join(", ")} m/s`).toBeLessThanOrEqual(0.8);
  });
});

describe("a free wheel's tyre and the body trade one impulse (G-1268)", () => {
  // A back wheel as the car's back comes down: three times its share of the weight, the ground going
  // 0.2 m/s forward under it, not spinning, no drive, no brake. The body takes back from the ground what
  // the wheel's spin gives up, the rolling resistance on top; read off the curve at the new slip it
  // took 45-59 N·s a substep more.
  it("the body's impulse along the wheel is the spin's the wheel took, the rolling resistance besides", () => {
    const spec = vehicleSpec("sedan");
    const car = newCar("sedan", 0, 0.6, 0, 0);
    car.vel = v3(0, 0, 0.2);
    const load = 3 * ((spec.mass * 9.81) / 4);
    for (const w of car.wheels) w.omega = 0;
    const back = car.wheels[2]!;
    const h = 1 / 240;
    const none = { drive: [0, 0, 0, 0], brake: [0, 0, 0, 0] };
    const ahead = toWorld(car.q, v3(0, 0, 1));
    const gaps: number[] = [];
    for (let k = 0; k < 8; k++) {
      back.contact = add(car.pos, v3(-0.8, -0.6, -1.3));
      back.normal = v3(0, 1, 0);
      back.load = load;
      for (const w of car.wheels) if (w !== back) w.contact = null;
      const spin = back.omega;
      const [f] = tyreForces(car, spec, none, 1, h);
      const vx = dot(add(car.vel, cross(car.ang, sub(back.contact, car.pos))), ahead);
      const rolling = spec.tyre.rolling * load * Math.max(-1, Math.min(1, vx / 0.5));
      const body = dot(f!.force, ahead) * h;
      const wheel = (-spec.wheelInertia * (back.omega - spin)) / spec.wheelRadius - rolling * h;
      gaps.push(Math.abs(body - wheel));
    }
    expect(Math.max(...gaps), `gaps ${gaps.map((g) => g.toFixed(3)).join(", ")} N·s`).toBeLessThanOrEqual(0.01);
  });
});
