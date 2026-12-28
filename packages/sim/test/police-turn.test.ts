import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { bendSpeed, pursue, steerAt } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { keepsLine, oneWayBeside, roomBeside } from "../src/world/police-one-way";
import { forwardSpeed } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { FLAT, carOn, corner, driveRound } from "./police-corner-scene";

/*
 * How a unit's driver reckons the turn its car has (G-2164, G-2167): as the car's yaw gives it (`yawTorque`), no more under
 * 4.2 m/s than at a standstill, and with the slide outward of a turn. Before, it counted on up to 1.6 times the turn it had
 * there and came out of the corners up to 3.9 m wide.
 */

const straight = corner(50);
/** The rate its car turns at (rad/s) holding the stick `steerAt` gives at `v` m/s, over the rate that stick was asked for. */
const turned = (v: number, target: { x: number; z: number }): number => {
  const car = carOn(straight, 5, v);
  const at = { x: car.pos.x + target.x, z: car.pos.z + target.z };
  const { steer, alpha } = steerAt(car, at, 0);
  expect(Math.abs(steer)).toBeLessThan(1);
  for (let i = 0; i < 60; i++) driveCar(car, { throttle: Math.max(0, Math.min(1, v - forwardSpeed(car))), brake: 0, steer, handbrake: false }, FLAT, 1 / 60);
  return car.ang.y / ((2 * v * Math.sin(alpha)) / Math.hypot(target.x, target.z));
};
/** The speed `pursue` aims at on a call `s` along `path`, on its line at `v` m/s, just under it, turned `yaw` to the right of it. */
const goalAt = (path: LanePath, s: number, v: number, yaw = 0): number => v + 2 * pursue(carOn(path, s, v, 0, yaw), path, s, 14, Infinity, 0, undefined, true).throttle;

describe("the turn a unit's driver counts on (G-2167)", () => {
  it.each([[2, 1], [4, 0.5], [5, 0.5], [9, 1]] as const)("its car turns at %d m/s as fast as its stick was reckoned for", (v, x) => {
    // Before, 0.62 of it at 4 m/s.
    expect(turned(v, { x, z: 6 })).toBeGreaterThan(0.88);
    expect(turned(v, { x, z: 6 })).toBeLessThan(1.12);
  });

  it("on an arc it aims into it by its slide outward: its turn rate over 3.2", () => {
    const ahead = (curve: number | null, v = 4): number => {
      const car = carOn(straight, 5, v);
      return steerAt(car, { x: 0, z: car.pos.z + 10 }, curve).alpha;
    };
    // 4 m/s on an arc of 5 m to the right: 0.8 rad/s.
    expect(ahead(0.2)).toBeCloseTo(0.25, 6);
    expect(ahead(-0.2)).toBeCloseTo(-0.25, 6);
    expect([ahead(0), ahead(null), ahead(0.2, 0)].map(Math.abs)).toEqual([0, 0, 0]);
  });

  it("slows for an arc of 8 m to the turn it has there, for one of 10 m only by its sideways grip", () => {
    // 0.9 of the stick turns it at 0.47 rad/s up to 4.2 m/s, and at any speed round an arc of 8.9 m and wider.
    // Its nose turned into the arc by its slide, as it is on it.
    const on = (r: number, v: number): number => goalAt(corner(r), 45, v, v / r / 3.2);
    expect(on(8, 3.5)).toBeCloseTo(3.78, 0);
    expect(on(8, 3.5)).toBeLessThan(4.2);
    expect(on(10, 5)).toBeGreaterThan(5.3);
  });

  it("holds the corner's speed to the end of the arc, not to where the 3 m ahead are all but straight", () => {
    const path = corner(4);
    const end = 40 + (Math.PI / 2) * 4;
    // Read over the 3 m half behind it and half ahead; from 2.5 m behind it would still hold it 2 m past the arc.
    const fast = [-1.2, -0.5, 0.6, 2].map((past) => goalAt(path, end + past, 2) > 3);
    expect(fast).toEqual([false, false, true, true]);
    expect(bendSpeed(path, end + 1.7, 2, 3, true)).toBeGreaterThan(8);
  });

  it.each([3, 4, 5, 6, 8])("round a corner of %d m it runs no more than half a metre off its line", (r) => {
    const { left, right, seconds } = driveRound(corner(r));
    // Before, up to 1 m to the left of it, the outside of the corner.
    expect(left).toBeLessThan(0.5);
    expect(right).toBeLessThan(0.5);
    expect(seconds).toBeLessThan(12.5);
  });
});

describe("the room beside its lane to take a corner wide (G-2167)", () => {
  const way = (route: number) => {
    const { points, speed } = TRAFFIC_ROUTES[route]!;
    return lanePath(points, points.map(() => speed));
  };
  const [grafa, turystyczna, hipoteczna, peowiakow] = [way(90), way(94), way(119), way(0)];

  it("Grafa's carriageway has it even at its narrowest, 3.5 m to each side of the lane; Turystyczna's too", () => {
    expect(roomBeside(grafa, 145, 170)).toBe(true);
    expect(roomBeside(turystyczna, 240, 390)).toBe(true);
    expect([keepsLine(grafa, 215), keepsLine(turystyczna, 325)]).toEqual([false, false]);
  });

  it("needs it to both sides: in Turystyczna's lane beside the kerb to its left it keeps to its line", () => {
    const left = way(95);
    expect(oneWayBeside(left, 360, 380)).toBe(true);
    expect(roomBeside(left, 360, 380)).toBe(false);
    expect(keepsLine(left, 360)).toBe(true);
  });

  it("the one lane of Hipoteczna and Peowiaków has none, 2.25 m to its right: there it keeps to its line", () => {
    expect(roomBeside(peowiakow, 40, 60)).toBe(false);
    for (const s of [10, 80, 95]) expect(keepsLine(hipoteczna, s), `Hipoteczna, S ${s}`).toBe(true);
    for (const s of [5, 20, 40]) expect(keepsLine(peowiakow, s), `Peowiaków, S ${s}`).toBe(true);
  });
});
