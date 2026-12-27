import { describe, expect, it } from "vitest";
import { poseOn, speedTo } from "../src/world/police-driver";
import { rowPlace } from "../src/world/police-row";
import { HALF_L, SEDAN, type Way, driveWay, vehicleOn, way } from "./police-way-scene";

/*
 * Where a unit on its way to a call comes to rest behind a car standing on its way (G-1805): `STOP_GAP` (2.5 m) short of it,
 * bumper to bumper, whichever way that one stands, and behind one parked at its call at its place in the row, not past it.
 */

const S0 = 190;
const extent = (yaw: number): number => SEDAN.l * Math.abs(Math.cos(yaw)) + SEDAN.w * Math.abs(Math.sin(yaw));

/** The gap from A's nose to the near end of a sedan 80 m along its way, `yaw` off it, where A came to rest (m). */
const gapOf = (run: Way, yaw: number): number => 80 - extent(yaw) - HALF_L - run.stopAt;

describe("a unit comes to rest short of a car standing on its way (G-1805)", () => {
  it("2.5 m from it, one of the traffic's lined up, at a slant or across the lane, braking there without creeping up", () => {
    for (const yaw of [0, Math.PI / 6, Math.PI / 2]) {
      const run = driveWay(S0, (sim) => vehicleOn(sim, S0, { at: 80, yaw }), 80, 18);
      const gap = gapOf(run, yaw);
      expect(run.stop, `${yaw} rad`).toBeGreaterThan(0);
      expect(Math.abs(gap - 2.5), `${yaw} rad: ${gap} m`).toBeLessThan(0.4);
      expect(run.stop, `${yaw} rad`).toBeLessThan(11);
      expect(run.hits).toBe(0);
    }
  });

  it("behind one parked at its call it parks a metre short of its place: half a metre it aims short of it, the rest its brakes come on early", () => {
    const place = rowPlace(way(S0), 0, [poseOn(way(S0), 160)], []);
    const run = driveWay(S0, () => {}, 160, 30, 160);
    expect(place - run.along).toBeGreaterThan(0.8);
    expect(place - run.along).toBeLessThan(1.2);
  });

  it("it brakes by 0.35 per m/s over the speed it aims at: `BRAKE_LAG` reckons with that", () => {
    expect(speedTo(10, 9, 0).brake).toBeCloseTo(0.35, 6);
    expect(speedTo(10, 8, 0).brake).toBeCloseTo(0.7, 6);
  });
});
