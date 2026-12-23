import { describe, expect, it } from "vitest";
import type { Simulation } from "../src";
import { TAKE_CAR_PROMPT } from "../src/systems/vehicle-system";
import { beforeClip } from "../src/world/vehicle/car-act";
import { doorFacing, doorSpot } from "../src/world/vehicle/door-approach";
import { type CarScene, R, besideCar } from "./push-player-scene";
import { press, record } from "./strike-helpers";

/*
 * Her way into a car in a bay (ADR-0136 stage 1): never to a door shut by the car beside it (G-1085).
 */

interface Entry {
  /** Where she was on her feet before she sat, step by step. */
  readonly feet: { x: number; y: number; z: number }[];
  /** Her heading there, step by step. */
  readonly yaws: number[];
  readonly clip: boolean;
  readonly entered: number;
}
/** She takes the car of the prompt, and what she did till she was at the wheel. */
const getIn = (sim: Simulation, prompt = TAKE_CAR_PROMPT): Entry => {
  for (let i = 0; i < 60 && sim.session.focusPrompt !== prompt; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(prompt);
  const p = sim.player()!;
  const entered = record(sim, "VehicleEntered");
  const [feet, yaws]: [Entry["feet"], number[]] = [[{ ...p.position }], [p.yaw]];
  let clip = false;
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && sim.session.carAct; i++) {
    if (beforeClip(sim.session.carAct)) {
      feet.push({ ...p.position });
      yaws.push(p.yaw);
    }
    clip ||= p.carPose?.act === "enter";
    sim.step();
  }
  expect(sim.session.driving).not.toBeNull();
  expect(p.carPose?.act).toBe("drive");
  return { feet, yaws, clip, entered: entered.length };
};
/** How far the driver's door's spot is off the car's side (m). */
const doorOff = (s: CarScene): number => -s.local(doorSpot(s.car.car)).lat - s.half.x;
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const turned = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe("the door she gets in by (G-1085)", () => {
  it("the driver's with the clip when the car beside leaves room at it, else the other's, at the wheel at once", () => {
    for (const [spare, left] of [[0.04, true], [-0.04, false]] as const) {
      const s = besideCar();
      s.add(-(2 * s.half.x + doorOff(s) + R + spare), 0);
      s.stand(s.half.x + R + 0.3, 1, -Math.PI / 2);
      const e = getIn(s.sim);
      expect(e.clip, `${spare} m to spare`).toBe(left);
      expect(apart(e.feet.at(-1)!, doorSpot(s.car.car, !left)), `${spare} m to spare`).toBeLessThan(0.05);
      expect(turned(e.yaws.at(-1)!, doorFacing(s.car.car, !left))).toBeLessThan(0.2);
      expect(e.entered).toBe(1);
    }
  });

  it("neither with both shut: in from where she stands, turned to the car evenly, not lifted or moved", () => {
    for (const side of [-1, 1]) {
      const s = besideCar();
      for (const k of [-1, 1]) s.add(k * (2 * s.half.x + 0.6), 0);
      s.stand(side * 0.5, s.half.z + R + 0.3, 0);
      const e = getIn(s.sim);
      expect(e.clip).toBe(false);
      expect(e.entered).toBe(1);
      expect(Math.max(...e.feet.map((p) => apart(p, e.feet[0]!)))).toBeLessThan(1e-6);
      expect(Math.max(...e.feet.map((p) => Math.abs(p.y - e.feet[0]!.y)))).toBeLessThan(0.02);
      expect(Math.max(...e.yaws.slice(1).map((y, i) => turned(y, e.yaws[i]!)))).toBeLessThan(0.16);
      expect(turned(e.yaws.at(-1)!, doorFacing(s.car.car, side > 0))).toBeLessThan(0.2);
    }
  });
});
