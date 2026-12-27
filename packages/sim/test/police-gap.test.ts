import { describe, expect, it } from "vitest";
import { bodySpec } from "@seki/core";
import { type Obstacle, STOP_GAP, gapAhead } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { SEPARATION } from "../src/world/police-pursuit";
import { v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";

/*
 * The gap a car of Tessen's reads to another of Tessen's standing on its way (stage 6c, G-1663): it stops `SEPARATION`
 * behind it, so it reads it from as far as it must start braking for that, at every speed. Before: slowing for one
 * standing ahead it lost it past its look-ahead (half its length, 6 m and its braking distance), drove on and stopped
 * 4.8 m from it (police-chase, seed 2, on the map with Chopina).
 */

/** The driver's comfortable braking (m/s², `police-driver.ts`). */
const BRAKE = 4;
const HALF = bodySpec("tessen-hover").half;
const WAY = lanePath(
  [
    [0, 0],
    [0, 200],
  ],
  [14, 14],
);

/** The gap read by a car at the way's start driving at `v` to another of Tessen's standing lined up `z` m ahead. */
const gapTo = (v: number, z: number): number => {
  const car = newCar("tessen-hover", 0, 0, 0, 0);
  car.vel = v3(0, 0, v);
  const other = { x: 0, z, vx: 0, vz: 0, w: HALF.x, l: HALF.z, yaw: 0, room: SEPARATION - STOP_GAP };
  return gapAhead(car, WAY, 0, [other]);
};

describe("the gap to another of Tessen's cars ahead (stage 6c, G-1663)", () => {
  it("reads one standing ahead from as far as it must brake to stop `SEPARATION` behind it, at every speed", () => {
    const lost: string[] = [];
    let read = 0;
    for (let v = 0; v <= 14; v += 0.5)
      for (let z = 6; z <= 50; z += 0.25) {
        // Its gap as one read from anywhere: then the car must brake for it once that is within its braking distance.
        const far = gapAhead({ ...newCar("tessen-hover", 0, 0, 0, 0), vel: v3(0, 0, 40) }, WAY, 0, [{ x: 0, z, vx: 0, vz: 0, w: HALF.x, l: HALF.z, yaw: 0, room: SEPARATION - STOP_GAP }]);
        if (far - STOP_GAP > (v * v) / (2 * BRAKE)) continue;
        read++;
        if (gapTo(v, z) !== far) lost.push(`${v} m/s, ${z} m: ${gapTo(v, z)} for ${far}`);
      }
    expect(lost.slice(0, 5)).toEqual([]);
    expect(read).toBeGreaterThan(100);
  });
});

/** The `sedan`'s half width and half length (m). */
const SEDAN = bodySpec("sedan").half;
/** Half its extent along the way with its heading `yaw` off it (m): its corner nearest a car coming up behind it. */
const long = (yaw: number): number => SEDAN.z * Math.abs(Math.cos(yaw)) + SEDAN.x * Math.abs(Math.sin(yaw));
/** A sedan `z` m up the way and `x` off its line, heading `yaw`, driving at `v` along the way. */
const sedan = (z: number, yaw = 0, x = 0, v = 0): Obstacle => ({ x, z, vx: 0, vz: v, w: SEDAN.x, l: SEDAN.z, yaw });
/** The gap read to it by a car standing at the way's start. */
const standing = (o: Obstacle): number => gapAhead(newCar("tessen-hover", 0, 0, 0, 0), WAY, 0, [o]);

describe("the gap to a car standing on the way (G-1805)", () => {
  it("is the gap between the two bodies along the way, whichever way it stands: the car stops `STOP_GAP` short of it", () => {
    // Before: 2.6 m less for one lined up (its half width and the room beside it), 1.2 m less for one across the way.
    for (const yaw of [0, Math.PI, Math.PI / 6, -Math.PI / 6, Math.PI / 3, Math.PI / 2])
      for (const bumper of [STOP_GAP, 3.2, 4]) {
        const z = HALF.z + bumper + long(yaw);
        expect(standing(sedan(z, yaw)), `${yaw} rad, ${bumper} m`).toBeCloseTo(bumper, 6);
      }
  });

  it("one at a slant with its near end off to the side: short of where the two bodies would meet, by a metre and a bit at most", () => {
    // Its rear corner is 1.5 m further right of the way than its middle; what the car would run into is its side, further on.
    const [yaw, x, z] = [-Math.PI / 4, 2.4, 8];
    let touch = Infinity;
    for (let a = -1; a <= 1; a += 0.01)
      for (const [w, l] of [[SEDAN.x * a, SEDAN.z], [SEDAN.x * a, -SEDAN.z], [SEDAN.x, SEDAN.z * a], [-SEDAN.x, SEDAN.z * a]] as const)
        if (Math.abs(x + w * Math.cos(yaw) + l * Math.sin(yaw)) < HALF.x) touch = Math.min(touch, z - w * Math.sin(yaw) + l * Math.cos(yaw) - HALF.z);
    const gap = standing(sedan(z, yaw, x));
    expect(z - long(yaw) - HALF.z).toBeLessThan(touch - 1.6);
    expect(gap).toBeLessThanOrEqual(touch);
    expect(gap).toBeGreaterThan(touch - 1.6);
  });

  it("another of Tessen's standing: `SEPARATION` between the two bodies, as the column keeps it", () => {
    const z = 2 * HALF.z + SEPARATION;
    expect(gapTo(0, z)).toBeCloseTo(STOP_GAP, 6);
  });

  it("one on the move (from 1 m/s) keeps the room it had: it brakes for one it follows as before", () => {
    const z = HALF.z + 6 + SEDAN.z;
    expect(standing(sedan(z, 0, 0, 0.95))).toBeCloseTo(6, 6);
    expect(standing(sedan(z, 0, 0, 1.05))).toBeLessThan(6 - SEDAN.x);
  });

  it("`lag` s of its own drive less to one standing, for what its brakes take to bite; to one on the move as it is", () => {
    const car = newCar("tessen-hover", 0, 0, 0, 0);
    car.vel = v3(0, 0, 5);
    const less = (v: number): number => gapAhead(car, WAY, 0, [sedan(10, 0, 0, v)]) - gapAhead(car, WAY, 0, [sedan(10, 0, 0, v)], 0, 0.4);
    expect(less(0)).toBeCloseTo(2, 6);
    expect(less(3)).toBe(0);
  });
});
