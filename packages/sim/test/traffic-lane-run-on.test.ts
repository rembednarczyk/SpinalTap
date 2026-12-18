import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { ROAD_CHAINS } from "../src/content/lublin/roads";

/**
 * A lane where its street runs on from one measured way into the next (G-1546): Krakowskie
 * Przedmieście's w154962958 into w300663416 at x -242, BDOT10k's carriageway 0.6 m right of both.
 * Each way's carriageway came back to the node on a ramp of 0.1 m a metre, and the lanes turned by
 * 0.2 rad within a trolleybus's length there: its ends swung 0.6 m towards the oncoming lane 3.2 m
 * off, and two met (seed 11 of the traffic's morning; measured before the fix: 0.21-0.22 rad).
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

describe("a lane where its street runs on from a measured way into the next (G-1546)", () => {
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

describe("a street's chains where one measured way runs on into the next (T-424)", () => {
  it("meet where their ways do: no two ends of chains of one name 0.05-1.5 m apart, the whole city", () => {
    // A way of BDOT10k's axis ran on into one whose axis stays on its line (the orthophoto's only): its end
    // moved off the node and the other's did not. Emanuela Grafa at (2423.6; 126.4) came apart into two
    // chains 0.95 m apart; Podzamcze (1091.4; 574.8) 0.5 m, Grafa (2462.6; 145.6) 0.22 m.
    const chains = [...ROAD_CHAINS];
    const jogs: string[] = [];
    chains.forEach((a, i) => {
      for (const b of chains.slice(i + 1).filter((c) => c.name === a.name))
        for (const p of [a.points[0]!, a.points.at(-1)!])
          for (const q of [b.points[0]!, b.points.at(-1)!]) {
            const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (d > 0.05 && d < 1.5) jogs.push(`${a.name} ${a.id}/${b.id} (${p[0].toFixed(1)}; ${p[1].toFixed(1)}) ${d.toFixed(2)} m`);
          }
    });
    expect(chains.length).toBeGreaterThan(100);
    expect(jogs).toEqual([]);
  });
});
