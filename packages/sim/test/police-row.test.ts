import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { lanePath } from "../src/world/police-lanes";
import { type RowCar, clearSpot, rowPlace, rowSpot } from "../src/world/police-row";

/*
 * Where a car of a hunt's row parks (ADR-0116 stage 6b, v1742c): off the crossings (no lane across its way within
 * 4.5 m of its middle, `CROSS_ROOM`) and the corners (its way turning 20° at most under it, `PARK_BEND`); else the
 * nearest metre back that is clear (`rowSpot`).
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;

/** A way across Grafa's lane 100 m along it, square to it, from 20 m left of it to 20 m right (its only lane there). */
const across = () => {
  const [a, b] = [lanePose(GRAFA, 100, -20), lanePose(GRAFA, 100, 20)];
  return lanePath([[a.x, a.z], [b.x, b.z]], [10, 10]);
};

/** A way far off every lane: 20 m north, then 20 m on turned `deg` degrees at its corner (20 m along it). */
const corner = (deg: number) => {
  const [x, z, t] = [-100_000, -100_000, (deg * Math.PI) / 180];
  return lanePath([[x, z], [x, z + 20], [x + 20 * Math.sin(t), z + 20 + 20 * Math.cos(t)]], [10, 10, 10]);
};

describe("a car of a hunt's row parks off the crossings and the corners (ADR-0116 stage 6b, v1742c)", () => {
  it("no lane across its way within 4.5 m of its middle (`CROSS_ROOM`)", () => {
    const way = across();
    expect(clearSpot(way, 20)).toBe(false);
    expect(clearSpot(way, 20 + 4.4)).toBe(false);
    expect(clearSpot(way, 20 + 4.6)).toBe(true);
    expect(clearSpot(way, 20 - 4.6)).toBe(true);
  });

  it("its way turning 20° at most under it and a metre past each end (`PARK_BEND`)", () => {
    expect(clearSpot(corner(15), 20)).toBe(true);
    expect(clearSpot(corner(25), 20)).toBe(false);
    // 3.3 m and more off a right angle: its half length 2.3 m and a metre.
    expect(clearSpot(corner(90), 20 - 3.2)).toBe(false);
    expect(clearSpot(corner(90), 20 - 3.4)).toBe(true);
  });

  it("given a place on a corner or a crossing, the nearest whole metre back that is clear; one clear as it is", () => {
    expect(rowSpot(corner(90), 21.5)).toBe(16);
    expect(rowSpot(across(), 22)).toBe(15);
    expect(rowSpot(corner(0), 21.5)).toBe(21);
  });
});

/** A straight way far off every lane, 200 m north: no crossing nor corner moves a place on it, `rowSpot` its whole metre. */
const [X, Z] = [-100_000, -50_000];
const north = () => lanePath([[X, Z], [X, Z + 200]], [10, 10]);
/** A car of the traffic `s` m along it, `right` m right of it (east), heading `yaw` (0: its way), at `v` m/s. */
const car = (s: number, right = 2.4, yaw = 0, v = 0): RowCar => ({ x: X + right, z: Z + s, yaw, v });
/** A unit parked at `s` m along it. */
const unit = (s: number) => ({ x: X, z: Z + s });

describe("a car of the traffic standing in the row's places heads it as one parked (G-1776)", () => {
  // A unit 100 m along its way to the call at its end, 200 m: the row's places the last 33 m (`PARK_GAP · MAX_UNITS`).
  it("one pulled over, standing short of the place, heading its way: it parks `PARK_GAP` behind it", () => {
    expect(rowPlace(north(), 100, [], [car(185)])).toBe(174);
    expect(rowPlace(north(), 100, [], [car(170)])).toBe(159);
  });

  it("not one driving on, one in the lane the other way 3.5 m left of its line, one across it, nor one further back than the row's places", () => {
    expect(rowPlace(north(), 100, [], [car(185, 2.4, 0, 3)])).toBe(Infinity);
    expect(rowPlace(north(), 100, [], [car(185, -3.5, Math.PI)])).toBe(Infinity);
    expect(rowPlace(north(), 100, [], [car(185, 2.4, Math.PI / 2)])).toBe(Infinity);
    expect(rowPlace(north(), 100, [], [car(160)])).toBe(Infinity);
  });

  it("the row behind it, a unit each PARK_GAP further back: none made for a place taken", () => {
    // The first parks 41 m short of the end, past the end's 33 m: the next saw no one there and made for the same place.
    const first = rowPlace(north(), 100, [], [car(170)]);
    const second = rowPlace(north(), 100, [unit(first)], [car(170)]);
    const third = rowPlace(north(), 100, [unit(first), unit(second)], [car(170)]);
    expect([first, second, third]).toEqual([159, 148, 137]);
  });

  it("headed by a car of the traffic, the units within 66 m of the end are in the row; with none, within 33 m", () => {
    // Headed by the car 30 m short: one 66 m short of the end is in the row, one 68 m short is not.
    expect(rowPlace(north(), 100, [unit(134)], [car(170)])).toBe(123);
    expect(rowPlace(north(), 100, [unit(132)], [car(170)])).toBe(159);
    // With none: one 32 m short of the end is, one 50 m and one 80 m short are not.
    expect(rowPlace(north(), 100, [unit(168)], [])).toBe(157);
    expect(rowPlace(north(), 100, [unit(150)], [])).toBe(Infinity);
    expect(rowPlace(north(), 100, [unit(120)], [])).toBe(Infinity);
  });
});
