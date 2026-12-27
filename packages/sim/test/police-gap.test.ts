import { describe, expect, it } from "vitest";
import { bodySpec } from "@seki/core";
import { STOP_GAP, gapAhead } from "../src/world/police-driver";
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
