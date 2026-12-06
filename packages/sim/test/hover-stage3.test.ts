import { type DriveInput, TESSEN_HOVER, bodySpec, driverSeat, hoverIdleRest, hoverRest } from "@seki/core";
import { describe, expect, it } from "vitest";
import { seatInWorld } from "../src/world/vehicle/car-act";
import { driveModeOf } from "../src/world/vehicle/drive-mode";
import { length, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar, gearName, revs } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";

/*
 * Stage 2's debts the patrol car's driving pays off (ADR-0116 stage 3): her hips at its close-up's
 * seat, the ground under an empty one, a car on repulsors without its repulsors' state, the dashboard,
 * and the air brake's parking hold under the keyboard's eased brake pedal.
 */

const DT = 1 / 60;
const flat: CarGround = { heightAt: () => 0 };
const pedal = (over: Partial<DriveInput>): DriveInput => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, ...over });
const run = (car: CarState, input: DriveInput | null, seconds: number): void => {
  for (let t = 0; t < seconds; t += DT) driveCar(car, input, flat, DT);
};
const hovering = (): CarState => newCar("tessen-hover", 0, 0, 0, 0);
const speed = (car: CarState): number => Math.hypot(car.vel.x, car.vel.z);

describe("the patrol car's driving, stage 2's debts (ADR-0116 stage 3)", () => {
  it("seats her hips 1.01 m over the ground at its hover, as its close-up's seat", () => {
    expect(driverSeat(bodySpec("tessen-hover")).y).toBe(1.01);
    const car = hovering();
    run(car, pedal({}), 3);
    expect(Math.abs(seatInWorld(car).y - 1.01)).toBeLessThan(0.03);
    // A car's seat as it was.
    expect(driverSeat(bodySpec("sedan")).y).toBe(0.33);
  });

  it("an empty one sinks to its idle hover: the ground under it stays the road's, not 0.37 m under it", () => {
    const car = hovering();
    run(car, null, 5);
    expect(car.asleep).toBe(true);
    expect(Math.abs(car.pos.y - hoverIdleRest(TESSEN_HOVER))).toBeLessThan(0.03);
    expect(Math.abs(driveModeOf(car).groundUnder(car))).toBeLessThan(0.03);
    expect(hoverRest(TESSEN_HOVER) - hoverIdleRest(TESSEN_HOVER)).toBeCloseTo(0.37, 5);
  });

  it("without its repulsors' state (a car built or loaded without it) hovers on its first step, never on wheels", () => {
    const car = hovering();
    delete car.hover;
    run(car, pedal({}), 3);
    expect(car.hover).toBeDefined();
    expect(car.wheels).toHaveLength(0);
    expect(Math.abs(car.pos.y - hoverRest(TESSEN_HOVER))).toBeLessThan(0.03);
    expect(length(car.vel)).toBeLessThan(0.05);
  });

  it("shows an H for its gear and the thrust asked for on the tachometer's bar", () => {
    const car = hovering();
    run(car, pedal({ throttle: 0.6 }), 0.5);
    expect(gearName(car)).toBe("H");
    expect(revs(car)).toBeCloseTo(0.6, 5);
    run(car, pedal({ brake: 0.8 }), 0.2);
    expect(revs(car)).toBeCloseTo(0.8, 5);
  });

  it("on the air brake, the brake pedal past half brings the parking hold in without a jump", () => {
    // From 10 m/s on the air brake for 0.4 s: the brake just under half and just over it.
    const after = (brake: number): number => {
      const car = hovering();
      run(car, pedal({}), 2);
      car.vel = v3(0, 0, 10);
      run(car, pedal({ handbrake: true, brake }), 0.4);
      return speed(car);
    };
    const [under, over] = [after(0.49), after(0.51)];
    // The pedal brakes by itself too, some 0.08 m/s more a 0.02 of it under half; before the jump was 1.4 m/s.
    expect(Math.abs(under - over)).toBeLessThan(0.2);
    // Held all the way down (getting in or out) it still holds at any speed.
    expect(after(1)).toBeLessThan(under - 0.5);
  });

  it("on the air brake in a bend from 6-10 m/s keeps more speed than a car on its handbrake", () => {
    // Stage 2's note: the air brake's ground hold reaches the driver below 8 m/s. Measured (1 s in, full
    // lock, no throttle): 2.4 / 6.4 / 8.7 m/s from 6 / 8 / 10 against the sedan's 1.4 / 2.9 / 4.7.
    const bend = (model: "tessen-hover" | "sedan", v0: number): number => {
      const car = newCar(model, 0, 0, 0, 0);
      run(car, pedal({}), 2);
      car.vel = v3(0, 0, v0);
      run(car, pedal({ steer: 1, handbrake: true }), 1);
      return speed(car);
    };
    for (const v0 of [6, 8, 10]) expect(bend("tessen-hover", v0)).toBeGreaterThan(bend("sedan", v0));
  });
});
