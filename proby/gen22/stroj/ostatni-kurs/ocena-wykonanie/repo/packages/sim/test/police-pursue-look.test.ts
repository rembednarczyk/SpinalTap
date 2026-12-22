import { describe, expect, it } from "vitest";
import { pursue } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";

/*
 * The patrol driver's pursuit (`pursue`, ADR-0116 stage 5a) on two thresholds the stage 6f's split of it showed
 * unguarded from one side (`pnpm mutate --auto-progi`): the bends read each 3 m over a 3 m chord, and the look-ahead
 * of 3 m going round a body. Pure, a car of Tessen's at the origin heading +z.
 */

const car = (speed: number) => {
  const c = newCar("tessen-hover", 0, 0, 0, 0);
  c.vel = v3(0, 0, speed);
  return c;
};

describe("the patrol driver's pursuit", () => {
  it("a right-angle corner 20 m ahead read over 3 m: 12.28 m/s now at most (no throttle at 12.5, some at 12)", () => {
    const corner = lanePath([[0, 0], [0, 20], [30, 20]], [20, 20, 20]);
    // Its turn of a quarter over the 3 m chord ending 21 m ahead: √(3.5·3/(π/2)) m/s there, braking at 4 m/s² over 18 m before it.
    const most = Math.sqrt((3.5 * 3) / (Math.PI / 2) + 2 * 4 * 18);
    expect(most).toBeCloseTo(12.275, 3);
    expect([pursue(car(12.5), corner, 0, 20, Infinity).throttle, pursue(car(12), corner, 0, 20, Infinity).throttle > 0]).toEqual([0, true]);
  });

  it("going round a body at its walking pace, it steers for the point 3 m ahead on the way aside", () => {
    const straight = lanePath([[0, 0], [0, 50]], [10, 10]);
    const steer = pursue(car(1), straight, 0, 2, Infinity, 0.5).steer;
    // Pure pursuit of (0.5, 3): its rate 2·2·sin(α)/d over the turn it has at 1 m/s, `TURN`'s 1.5 rad/s × (0.35 + 0.65/12).
    const [alpha, d] = [Math.atan2(0.5, 3), Math.hypot(0.5, 3)];
    expect(steer).toBeCloseTo(-((4 * Math.sin(alpha)) / d) / (1.5 * (0.35 + 0.65 / 12)), 6);
  });
});
