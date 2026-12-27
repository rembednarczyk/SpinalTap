import { describe, expect, it } from "vitest";
import { lookOn, pursue } from "../src/world/police-driver";
import { carOn, corner } from "./police-corner-scene";
import { driveWay, onStreet } from "./police-way-scene";

/*
 * A unit on a call through a corner as sharp as 3 Maja's into Krakowskie (a radius of 5 m, G-2137): no faster than its car turns there, and
 * out of it slowly till it is straight in its lane. Before, it came in at 4 m/s, read the straight ahead at once and drove off
 * across the road into the railing there (87 kJ).
 */

const PATH = corner(4);
/** The speed `pursue` aims at, read off its throttle (0.5 per m/s) of a car at `v` just under it. */
const goalAt = (s: number, v: number, yaw = 0, path = PATH): number => v + 2 * pursue(carOn(path, s, v, 0, yaw), path, s, 14, Infinity).throttle;

describe("a unit on a call in a sharp corner (G-2137)", () => {
  it("turns into it at the speed its car turns at with 0.7 of its stick, there already as it comes to it", () => {
    // 0.7 of the turn rate at v: 1.05·(0.35 + 0.65·v/12); on a radius of 4 m v/4: v = 1.9 m/s. By the sideways grip alone, 3.7.
    expect(goalAt(41, 1)).toBeGreaterThan(1.7);
    expect(goalAt(41, 1)).toBeLessThan(2.3);
  });

  it("brakes for it sooner by the way its brakes come on late: 0.4 s of its drive", () => {
    const brakes = (s: number): boolean => pursue(carOn(PATH, s, 9), PATH, s, 9, Infinity).brake > 0;
    const from = Array.from({ length: 80 }, (_, k) => 20 + k / 4).find(brakes)!;
    expect(from).toBeGreaterThan(26);
    expect(from).toBeLessThan(29.5);
  });

  it("turned off its way it drives back onto it slowly, straight again as fast as ever", () => {
    const straight = corner(50);
    expect(goalAt(10, 3, 0.8, straight)).toBeLessThan(4.5);
    expect(goalAt(10, 3, 0, straight)).toBe(5);
  });

  it("looks near till it is within 0.05 rad of its lane's heading, then the full way on", () => {
    const near = 3 + 0.6 * (5 - 2);
    const look = (yaw: number): number => lookOn(carOn(PATH, 10, 5, 0, yaw), PATH, 10);
    expect(look(0.04)).toBeCloseTo(9, 6);
    expect(look(-0.04)).toBeCloseTo(9, 6);
    expect(look(0.06)).toBeCloseTo(near, 2);
    expect(look(-0.06)).toBeCloseTo(near, 2);
  });

  it("down 3 Maja and round its corner it hits nothing and stays on the carriageway", () => {
    const run = onStreet("3 Maja", () => driveWay(150, () => {}, 100, 25));
    expect(run.passed).toBeGreaterThan(0);
    expect(run.hits).toBe(0);
    expect(run.off).toBe(0);
  });
});
