import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { lanePath } from "../src/world/police-lanes";
import { clearSpot, rowSpot } from "../src/world/police-row";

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
