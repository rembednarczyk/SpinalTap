import { describe, expect, it } from "vitest";
import { lookOn, pursue } from "../src/world/police-driver";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePath } from "../src/world/police-lanes";
import { keepsLine, oneWayBeside, roomBeside } from "../src/world/police-one-way";
import { bends, carOn, corner, driveRound } from "./police-corner-scene";
import { driveWay, onStreet } from "./police-way-scene";

/*
 * A unit on a call through a corner as sharp as 3 Maja's into Krakowskie (a radius of 5 m, G-2137): no faster than its car turns there, and
 * out of it slowly till it is straight in its lane. Before, it came in at 4 m/s, read the straight ahead at once and drove off
 * across the road into the railing there (87 kJ).
 */

const PATH = corner(4);
/** The speed `pursue` aims at, read off its throttle (0.5 per m/s) of a car at `v` just under it. */
const goalAt = (s: number, v: number, yaw = 0, path = PATH, side = 0): number => v + 2 * pursue(carOn(path, s, v, side, yaw), path, s, 14, Infinity, 0, undefined, true).throttle;

describe("a unit on a call in a sharp corner (G-2137)", () => {
  it("turns into it at the speed its car turns at with 0.7 of its stick, there already as it comes to it", () => {
    // 0.7 of the turn rate at v: 1.05·(0.35 + 0.65·v/12); on a radius of 4 m v/4: v = 1.9 m/s. By the sideways grip alone, 3.7.
    expect(goalAt(41, 1)).toBeGreaterThan(1.7);
    expect(goalAt(41, 1)).toBeLessThan(2.3);
  });

  it("goes on at a crawl round one it hardly turns in: under 0.3 m/s it would stand there for good", () => {
    // Back the way it came within 1 m: a standing car's turn rate takes that at 0.4 m/s and less.
    const back = lanePath([...Array.from({ length: 21 }, (_, k): [number, number] => [0, k]), [0.5, 20.5], ...Array.from({ length: 21 }, (_, k): [number, number] => [1, 20 - k])], Array(43).fill(12));
    expect(goalAt(19, 0.2, 0, back)).toBeGreaterThan(0.8);
    expect(goalAt(19, 0.2, 0, back)).toBeLessThan(1.3);
  });

  it("brakes for it sooner by the way its brakes come on late: 0.4 s of its drive", () => {
    const brakes = (s: number): boolean => pursue(carOn(PATH, s, 9), PATH, s, 9, Infinity, 0, undefined, true).brake > 0;
    const from = Array.from({ length: 80 }, (_, k) => 20 + k / 4).find(brakes)!;
    expect(from).toBeGreaterThan(26);
    expect(from).toBeLessThan(29.5);
  });

  it("turned off its way it drives back onto it slowly, straight again as fast as ever", () => {
    const straight = corner(50);
    expect(goalAt(10, 3, 0.8, straight)).toBeLessThan(4.5);
    expect(goalAt(10, 3, 0, straight)).toBe(5);
  });

  it("back onto its line no faster than its sideways grip takes the arc, nor than it straightens out on it", () => {
    const straight = corner(50);
    // 0.17 rad off, the arc to its point 5.4 m on 0.063 1/m: 3.5 m/s² of grip at 7.5 m/s.
    expect(goalAt(10, 6, 0.17, straight)).toBeCloseTo(7.5, 0);
    // 2.5 m left of its line, turned right at its point 3 m on: straight there, 0.7 rad to turn back on the way.
    const out = goalAt(10, 2, Math.atan2(2.5, 3), straight, -2.5);
    expect(out).toBeGreaterThan(2.6);
    expect(out).toBeLessThan(3.5);
  });

  it("looks near till it is within 0.05 rad of its lane's heading, then the full way on", () => {
    const near = 3 + 0.6 * (5 - 2);
    const look = (yaw: number): number => lookOn(carOn(PATH, 10, 5, 0, yaw), PATH, 10);
    expect(look(0.04)).toBeCloseTo(9, 6);
    expect(look(-0.04)).toBeCloseTo(9, 6);
    expect(look(0.06)).toBeCloseTo(near, 2);
    expect(look(-0.06)).toBeCloseTo(near, 2);
  });

  it("keeps to its line on a two-way street and 20 m before one; not on one all its own way with room beside its lane", () => {
    const wayOf = (street: string) => {
      const { points, speed } = TRAFFIC_ROUTES.find((r) => r.street === street)!;
      return lanePath(points, points.map(() => speed));
    };
    expect([150, 200, 250].map((s) => keepsLine(wayOf("3 Maja"), s))).toEqual([true, true, true]);
    // Where a stretch all one way, 40 m of it at least, ends and one both ways begins, a carriageway with room beside the lane.
    const ends = TRAFFIC_ROUTES.flatMap((r) => {
      const path = lanePath(r.points, r.points.map(() => r.speed));
      const s = Array.from({ length: Math.max(0, Math.floor(path.length) - 41) }, (_, k) => k + 40).find((k) => oneWayBeside(path, k - 40, k) && !oneWayBeside(path, k + 1, k + 1) && roomBeside(path, k - 21, k));
      return s === undefined ? [] : [{ path, s }];
    });
    expect(ends.length).toBeGreaterThan(5);
    for (const { path, s } of ends) expect([keepsLine(path, s - 21), keepsLine(path, s - 18)]).toEqual([false, true]);
  });

  it("comes to rest straight in its lane at its way's end, not turned at that point", () => {
    const straight = corner(50);
    // 0.3 m left of its line and 1 m short of the end: aimed at the end itself it would turn 0.3 rad into it.
    const s = straight.length - 1;
    const at = (call: boolean): number => Math.abs(pursue(carOn(straight, s, 2, -0.3), straight, s, 14, Infinity, 0, undefined, call).steer);
    expect(at(true)).toBeLessThan(0.5 * at(false));
  });

  it("keeps within 0.3 m of its line from one bend into the next the other way: 0.8 m before (G-2233, G-2235)", () => {
    // Two bends of 12 m, 40 degrees each: by the look-ahead that cut the second one and the curve it was at it ran wide of the first.
    const { left, right, seconds } = driveRound(bends([[25, 0], [8, -1 / 12], [8, 1 / 12], [20, 0]]));
    expect(Math.max(left, right)).toBeLessThan(0.31);
    expect(seconds).toBeLessThan(5.4);
    const round = driveRound(bends([[25, 0], [8, -1 / 12], [20, 1 / 30], [20, 0]]));
    expect(Math.max(round.left, round.right)).toBeLessThan(0.31);
  });

  it("down 3 Maja and round its corner it hits nothing and stays on the carriageway", () => {
    const run = onStreet("3 Maja", () => driveWay(150, () => {}, 100, 25));
    expect(run.passed).toBeGreaterThan(0);
    expect(run.hits).toBe(0);
    expect(run.off).toBe(0);
  });
});
