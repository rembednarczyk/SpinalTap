import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { foldNear, progressOn, pursue } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { attitude } from "../src/world/vehicle/frame";
import { driveCar } from "../src/world/vehicle/step";
import { lanePose } from "../src/world/traffic";
import { hitsOf } from "./crash-pace-scene";
import { FLAT, carOn } from "./police-corner-scene";
import { carOf, tenOClock, unitOf } from "./police-crew-scene";
import { teleportPlayer } from "./helpers";

/*
 * A unit on a call where its way turns back at a point, a lane's end into its start (G-2186): it went round there at 1.3 m/s, up to 4 m
 * wide of its lane, and at Cicha's end into the bollards (1.5-8.8 kJ). It stops and turns on the spot: its car turns as fast standing.
 */

/** North from (0, 0) 40 m and back down the line `apart` m to the right of it. */
const back = (apart: number) => {
  const points = [...Array.from({ length: 41 }, (_, k): [number, number] => [0, k]), ...Array.from({ length: 41 }, (_, k): [number, number] => [apart, 40 - k]).slice(apart > 0 ? 0 : 1)];
  return lanePath(points, points.map(() => 12));
};

describe("a unit on a call where its way turns back at a point (G-2186)", () => {
  it("turns on the spot, within 2 m of its lane and of its end, and drives on, 20 m in and out in 18 s", () => {
    const path = back(0);
    const car = carOn(path, 20, 6);
    let [along, seconds, wide, past] = [20, 0, 0, 0];
    for (; along < 60 && seconds < 40; seconds += 1 / 60) {
      along = progressOn(path, car.pos.x, car.pos.z, along, undefined, undefined, attitude(car.q).yaw);
      driveCar(car, pursue(car, path, along, 11, Infinity, 0, undefined, true), FLAT, 1 / 60);
      [wide, past] = [Math.max(wide, Math.abs(car.pos.x)), Math.max(past, car.pos.z - 40)];
    }
    expect(along).toBeGreaterThanOrEqual(60);
    expect(wide).toBeLessThan(2);
    expect(past).toBeLessThan(1);
    expect(seconds).toBeLessThan(18);
  });

  /** `pursue` on a call, its car `s` m along the way standing there, `yaw` off the way's heading there. */
  const input = (s: number, yaw: number, call = true, path = back(0)) => pursue(carOn(path, s, 0, 0, yaw), path, s, 14, Infinity, 0, undefined, call);

  it("stands and turns there till the way out is within 0.3 rad of its nose, with all its stick where it is behind it", () => {
    // Out from 40 m on: at 40.1 m its heading is the way's out.
    expect([Math.PI, 2, 0.35, -0.35].map((yaw) => [input(40.1, yaw).handbrake, Math.abs(input(40.1, yaw).steer) > 0.6])).toEqual(Array(4).fill([true, true]));
    expect([0.25, -0.25].map((yaw) => input(40.1, yaw).throttle > 0)).toEqual([true, true]);
    // In, at its end, the way out is straight behind it.
    expect(input(39.6, 0.001)).toMatchObject({ throttle: 0, handbrake: true });
    expect(Math.abs(input(39.6, 0.001).steer)).toBe(1);
  });

  it("only there: 0.5 m short of it to 2 m past it, and at a point it turns back at by more than 120 degrees", () => {
    expect([39.4, 39.6].map((s) => input(s, 0).handbrake)).toEqual([false, true]);
    expect([41.9, 42.1].map((s) => input(s, 1).handbrake)).toEqual([true, false]);
    const bent = (deg: number) => {
      const [x, z] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
      const points = Array.from({ length: 81 }, (_, k): [number, number] => (k <= 40 ? [0, k] : [(k - 40) * x, 40 + (k - 40) * z]));
      return lanePath(points, points.map(() => 12));
    };
    expect([115, 125].map((deg) => foldNear(bent(deg), 39, 5))).toEqual([null, 40]);
    expect([foldNear(back(0), 34.5, 5), foldNear(back(0), 35.5, 5)]).toEqual([null, 40]);
  });

  it("off a call it drives as ever: round it slowly", () => {
    expect(input(40.1, Math.PI, false).throttle).toBeGreaterThan(0);
  });

  it("comes up to the point aiming at it, not at the way out beside it", () => {
    // 1.5 m short of it and 0.1 m left of it: 3 m on lies 1.5 m behind the point, by its car.
    const path = back(0);
    const car = carOn(path, 38.5, 1, -0.1);
    expect(Math.abs(pursue(car, path, 38.5, 14, Infinity, 0, undefined, true).steer)).toBeLessThan(0.4);
  });

  it("tells its way in from its way out by which it faces, up to 5 m apart", () => {
    const at = (apart: number, yaw: number | null): number => progressOn(back(apart), 0, 30, 30, 5, 30, yaw);
    expect([at(0, null), at(0, 0)]).toEqual([30, 30]);
    expect(at(0, Math.PI)).toBeCloseTo(50, 6);
    expect(at(4.5, Math.PI)).toBeCloseTo(54.5, 6);
    expect(at(5.5, Math.PI)).toBeCloseTo(30, 6);
  });

  it("at Cicha's end it goes by the bollards on its way to a call", () => {
    const lane = TRAFFIC_ROUTES[27]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 957 }, undefined, "off", "low");
    const p = lanePose(lane, 70, 6);
    const spot = ground(p.x, p.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 180; i++) sim.step();
    const hits = hitsOf(sim);
    const at = lanePose(lane, 185, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 90 });
    let near = Infinity;
    for (let i = 0; i < 18 * 60; i++) {
      const c = carOf(sim)?.position;
      teleportPlayer(sim, spot, c ? Math.atan2(c.x - spot.x, c.z - spot.z) : 0);
      sim.step();
      if (c) near = Math.min(near, Math.hypot(c.x + 107.7, c.z - 143.3));
    }
    const { id, along } = unitOf(sim)!;
    // Round the lane's end and on from it.
    expect(near).toBeLessThan(2);
    expect(along).toBeGreaterThan(20);
    expect(hits.filter((h) => h.vehicleId === id || h.other === id)).toEqual([]);
  });
});
