import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";

/**
 * A lane where its street runs on from a way the orthophoto measured off the map's line into the
 * next way on the line (G-1546): Krakowskie Przedmieście's w154962958 into w300663416 at x -242.
 * Its carriageway came back to the line on a ramp of 0.1 m a metre, and the lanes of both ways
 * turned by 0.1 rad within a trolleybus's length there: its ends swung 0.6 m towards the oncoming
 * lane 3.2 m off, and two met (seed 11 of the traffic's morning, measured before the fix).
 */

/** The node the two ways share. */
const NODE = { x: -242.26, z: -66.6 };
/** How far a lane bends within a trolleybus's length (12 m) about any point within 20 m of the node, at most (rad). */
const BEND = 0.05;

const along = (points: (typeof TRAFFIC_ROUTES)[number]["points"]) => {
  const at: number[] = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  return at;
};

describe("a lane where its street runs on off a measured way (G-1546)", () => {
  it("bends by less than a trolleybus's swing about Krakowskie's node at x -242, every lane through it", () => {
    const through = TRAFFIC_ROUTES.filter((r) => r.points.some((p) => Math.hypot(p[0] - NODE.x, p[1] - NODE.z) < 25) && r.street === "Krakowskie Przedmieście");
    expect(through.length).toBeGreaterThanOrEqual(4);
    const bends = through.map((r) => {
      const at = along(r.points);
      const near = at.filter((_, i) => Math.hypot(r.points[i]![0] - NODE.x, r.points[i]![1] - NODE.z) < 25);
      const [from, to] = [Math.min(...near), Math.max(...near)];
      let most = 0;
      for (let s = from; s <= to; s += 0.5) {
        const p = pointAt(r.points, s);
        if (Math.hypot(p.x - NODE.x, p.z - NODE.z) > 20) continue;
        const [a, b] = [pointAt(r.points, s - 6), pointAt(r.points, s + 6)];
        most = Math.max(most, Math.acos(Math.min(1, a.tx * b.tx + a.tz * b.tz)));
      }
      return [r.id, Math.round(most * 1000) / 1000] as const;
    });
    expect(bends.filter(([, b]) => b > BEND)).toEqual([]);
  });
});
