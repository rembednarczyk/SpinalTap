import { bodySpec, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { PIT_EVERY, PIT_STEER, atHerCorner, bumperBy, pitFlag, pitInput, pitLane, pitOf, pitPhase, pitPhaseIn, pitSpeed, rearAxleOf, walkerAhead } from "../src/world/police-pit";
import { v3 } from "../src/world/vehicle/frame";
import { newCar, type CarState } from "../src/world/vehicle/state";

/*
 * The PIT's rules (ADR-0116 stage 6e), each threshold from both sides: her speed 8–18 m/s, the unit's front bumper
 * 0.5–1.5 m off her side and within 0.5 m of her rear axle, 30 m of road clear before her as wide as she is long, the
 * turn 0.6 s, once in 20 s. Her sedan at the origin heading +z; pure, no world.
 */

const HER = bodySpec("sedan").half;
const UNIT = bodySpec("tessen-hover").half;
const her = (speed = 12): CarState => {
  const c = newCar("sedan", 0, 0, 0, 0);
  c.vel = v3(0, 0, speed);
  return c;
};
/** The unit's front bumper `gap` m off her side (`side` −1 her left, +1 her right) and `along` m from her rear axle, heading `yaw`. */
const unit = (gap: number, along: number, side = -1, yaw = 0): CarState => {
  const z = rearAxleOf("sedan") + along - Math.cos(yaw) * UNIT.z;
  const x = side * (HER.x + UNIT.x + gap) - Math.sin(yaw) * UNIT.z;
  return newCar("tessen-hover", x, 0, z, yaw);
};

describe("the PIT's rules (ADR-0116 stage 6e)", () => {
  it("her speed: 8–18 m/s", () => {
    expect([7.9, 8.1, 17.9, 18.1].map((v) => pitSpeed(her(v)))).toEqual([false, true, true, false]);
    // Over the ground: across her heading too.
    const slid = her(0);
    slid.vel = v3(6, 0, 6);
    expect(pitSpeed(slid)).toBe(true);
  });

  it("the unit's front bumper 0.5–1.5 m off her side, on either", () => {
    expect([0.45, 0.55, 1.45, 1.55].map((g) => atHerCorner(her(), unit(g, 0)))).toEqual([false, true, true, false]);
    expect([0.45, 0.55, 1.45, 1.55].map((g) => atHerCorner(her(), unit(g, 0, 1)))).toEqual([false, true, true, false]);
    expect(bumperBy(her(), unit(1, 0.2)).gap).toBeCloseTo(1, 9);
    expect(bumperBy(her(), unit(1, 0.2)).along).toBeCloseTo(0.2, 9);
  });

  it("within 0.5 m of her rear axle along her, heading her way", () => {
    expect([-0.55, -0.45, 0.45, 0.55].map((a) => atHerCorner(her(), unit(1, a)))).toEqual([false, true, true, false]);
    expect(atHerCorner(her(), unit(1, 0, -1, Math.PI))).toBe(false);
    // The rear axle: the wheels', on repulsors the rear pods'.
    const sedan = vehicleSpec("sedan");
    expect(rearAxleOf("sedan")).toBeCloseTo(-sedan.wheelbase * (1 - sedan.frontShare), 9);
    expect(rearAxleOf("sedan")).toBeLessThan(-1.2);
    expect(rearAxleOf("tessen-hover")).toBe(-1.27);
  });

  it("the road before her: 30 m past her front bumper, as wide as she is long; nobody on foot on it", () => {
    const front = HER.z;
    const on = (s: number, w = 0): boolean => walkerAhead(her(), [{ x: w, z: s }]);
    expect([front + 29.9, front + 30.1].map((s) => on(s))).toEqual([true, false]);
    expect([HER.z - 0.05, HER.z + 0.05].map((w) => on(10, w))).toEqual([true, false]);
    expect([HER.z - 0.05, HER.z + 0.05].map((w) => on(10, -w))).toEqual([true, false]);
    // Beside her too (her turned body sweeps it), not behind her.
    expect([-front + 0.1, -front - 0.1].map((s) => on(s, 1.5))).toEqual([true, false]);
    // The walls' outline: the same road.
    const lane = pitLane(her());
    expect(Math.max(...lane.map((p) => p.z))).toBeCloseTo(front + 30, 9);
    expect(Math.min(...lane.map((p) => p.z))).toBeCloseTo(-front, 9);
    expect(Math.max(...lane.map((p) => p.x))).toBeCloseTo(HER.z, 9);
  });

  it("the turn 0.6 s, then the wait to 20 s", () => {
    expect(PIT_STEER).toBe(0.6);
    expect(PIT_EVERY).toBe(20);
    expect([null, 0, 0.59, 0.61, 19.9, 20.1].map(pitPhase)).toEqual(["free", "steer", "steer", "wait", "wait", "free"]);
  });

  it("the flag holds the unit's id and the tick the PIT started at", () => {
    const flags = [pitFlag(123, 50), pitFlag(12, 7)];
    expect(pitOf(flags, 12)).toEqual({ flag: "tessen-pit:12@7", since: 7 });
    expect(pitOf(flags, 123)?.since).toBe(50);
    expect(pitOf(flags, 1)).toBeNull();
    // G-1828: the world's pace over it once changed; the turn by the steps, the wait by the world's time.
    expect(pitOf([pitFlag(12, 7, { scale: 0.6, offset: 4.2 })], 12)).toEqual({ flag: "tessen-pit:12@7/0.6/4.2", since: 7, pace: { scale: 0.6, offset: 4.2 } });
    expect([[0.59, 0.3], [0.61, 0.3], [30, 19.9], [30, 20.1]].map(([s, w]) => pitPhaseIn(s!, w!))).toEqual(["steer", "wait", "wait", "free"]);
  });

  it("the unit's driver turns into her: the wheel to her side, the throttle on", () => {
    // Her to the unit's right (it on her left): it turns right (positive steer turns left); on her right, left.
    expect(pitInput(unit(1, 0, -1), her())).toEqual({ throttle: 1, brake: 0, steer: -1, handbrake: false });
    expect(pitInput(unit(1, 0, 1), her()).steer).toBe(1);
  });
});
