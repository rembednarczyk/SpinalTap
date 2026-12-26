import { describe, expect, it } from "vitest";
import { type AirPost, type AirPrism, PatrolAir } from "../src/renderer/drones/patrol-air";
import { BEAM_FROM, PATROL_ALTITUDE, PATROL_BOB, PATROL_CLIMB, PATROL_SIZE, PATROL_SPEED, type PatrolLane, patrolCycle, patrolOf, patrolPose } from "../src/renderer/drones/patrol-flight";
import { LEAP_SLOPE, MARGIN, type PatrolWorld, ROOM, leapLifts, planPatrolLanes } from "../src/renderer/drones/patrol-lanes";
import type { P2 } from "../src/renderer/mapcity/polygon";

/** The low patrols over the rows of the full look's curtains (ADR-0143 P3b-2): they rise over them, and turn back from everything else as before. */

const rect = (x0: number, z0: number, x1: number, z1: number): P2[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
/** A curtain across the street at `x`, from 4 m up to its line at `top`. */
const row = (x: number, top = 9.8, leap = true): AirPrism => ({ ring: rect(x - 0.1, -6, x + 0.1, 6), bottom: 4, top, pad: 0, ...(leap ? { leap: true as const } : {}) });
/** A street along x from 0 to `long` m, 14 m wide; its paving lies at `ground`. */
const street = (prisms: readonly AirPrism[], posts: readonly AirPost[] = [], long = 100, ground: (x: number) => number = () => 0): PatrolWorld => ({
  axes: [[{ x: 0, z: 0 }, { x: long, z: 0 }]], roads: [rect(-10, -7, long + 10, 7)], air: new PatrolAir(prisms, posts),
  groundAt: () => 0, surfaceAt: (x) => ground(x), quietAt: () => false,
});
/** Its lift and its foot at `x` on the lane, the paving at 0. */
const liftAt = (l: PatrolLane, x: number): number => {
  const f = Math.min(l.points.length - 1.001, (x - l.points[0]!.x) / 4);
  const i = Math.floor(f);
  return l.lifts === undefined ? 0 : l.lifts[i]! + (l.lifts[i + 1]! - l.lifts[i]!) * (f - i);
};

describe("low patrols over the rows of curtains (ADR-0143 P3b-2)", () => {
  it("rise to a row and come down after it no steeper than the slope, and as high as the rows between them ask", () => {
    const s = LEAP_SLOPE * 4;
    expect(leapLifts([0, 0, 0, 5, 5, 0, 0, 0])).toEqual([0, 5 - 2 * s, 5 - s, 5, 5, 5 - s, 5 - 2 * s, 0].map((x) => Math.max(0, x)));
    const two = leapLifts([5, 0, 0, 5]);
    two.slice(1).forEach((x, i) => expect(Math.abs(x - two[i]!)).toBeLessThanOrEqual(s + 1e-9));
    expect(leapLifts([0, 0])).toEqual([0, 0]);
    // On the slope it climbs no faster than it does under the roofs of a column, and faster than half of that.
    expect(LEAP_SLOPE * PATROL_SPEED).toBeLessThan(PATROL_CLIMB);
    expect(LEAP_SLOPE * PATROL_SPEED).toBeGreaterThan(PATROL_CLIMB / 2);
  });

  it("pass over a row with the margin they keep from everything, and no higher", () => {
    const [lane, ...more] = planPatrolLanes(street([row(50)]));
    expect(more).toEqual([]);
    expect(lane!.length).toBe(100);
    // Its foot at its lowest bob over the line by the margin, all the way its reach is over it.
    for (let x = 50 - 0.1 - ROOM; x <= 50 + 0.1 + ROOM; x += 0.1) {
      const under = PATROL_ALTITUDE + liftAt(lane!, x) - PATROL_BOB - 9.8;
      expect(under, `${x}`).toBeGreaterThanOrEqual(MARGIN - 1e-6);
      expect(under, `${x}`).toBeLessThan(MARGIN + 0.05);
    }
    expect(liftAt(lane!, 30)).toBe(0);
    expect(liftAt(lane!, 70)).toBe(0);
    // Over the paving as it lies: half a metre higher ground asks for half a metre less.
    const up = planPatrolLanes(street([row(50)], [], 100, () => 0.5))[0]!;
    expect(liftAt(lane!, 50) - liftAt(up, 50)).toBeCloseTo(0.5, 6);
  });

  it("turn back from a curtain that is no row, and from what stands in the way over one", () => {
    expect(planPatrolLanes(street([row(50, 9.8, false)])).map((l) => [l.length < 60, l.lifts])).toEqual([[true, undefined], [true, undefined]]);
    // A cable over the row at the height it would pass at.
    const cable = (y: number): AirPost => ({ x: 50, z: 0, r: 0.05, bottom: y - 0.05, top: y + 0.05 });
    const over = 9.8 + MARGIN + PATROL_SIZE.height / 2;
    expect(planPatrolLanes(street([row(50)], [cable(over)]))).toHaveLength(2);
    expect(planPatrolLanes(street([row(50)], [cable(over + PATROL_SIZE.height + 2 * MARGIN + 0.4)]))).toHaveLength(1);
    // And one across its way up, a few metres before the row.
    expect(planPatrolLanes(street([row(50)], [{ ...cable(7), x: 43 }])).some((l) => l.length === 100)).toBe(false);
    // Between two samples of its way up it is as high as the slope there: a cable midway, clear of the bands at either end.
    expect(planPatrolLanes(street([row(50)], [{ ...cable(9), x: 44 }])).some((l) => l.length === 100)).toBe(false);
    // Where nothing hangs it flies as it did: no word of lifts.
    expect(planPatrolLanes(street([]))[0]!.lifts).toBeUndefined();
  });

  it("fly so in the air: over the row, with no jump, and hang where their searchlight is on the paving", () => {
    for (const [at, seed] of [[50, 7], [40, 8], [62, 9], [50, 10], [35, 11]] as const) {
      const lane = { ...planPatrolLanes(street([row(at), row(at + 12)], [], 120))[0]!, seed, ceilings: [30, 30], roofs: [18, 18] } as PatrolLane;
      const p = patrolOf(lane);
      let prev: { x: number; y: number } | null = null;
      let [hung, still] = [0, 0];
      const dt = 0.05;
      for (let t = 0; t < patrolCycle(p); t += dt) {
        const q = patrolPose(p, t - p.offset);
        if (!q) {
          prev = null;
          continue;
        }
        for (const x of [at, at + 12]) if (Math.abs(q.x - x) < 0.1 + ROOM) expect(q.y, `${q.x}`).toBeGreaterThanOrEqual(9.8 + MARGIN - 1e-6);
        // Along the slope as it climbs, no more: 3.5 m/s along and 2.45 up; the columns at the ends are climbed faster.
        if (prev && q.x > 1 && q.x < 119) expect(Math.abs(q.y - prev.y)).toBeLessThan(LEAP_SLOPE * PATROL_SPEED * dt + 0.02);
        if (prev && Math.abs(q.x - prev.x) < 1e-9 && q.x > 1 && q.x < 119) {
          still += dt;
          expect(q.y - q.ground).toBeLessThan(BEAM_FROM);
          if (q.y - q.ground < PATROL_ALTITUDE + PATROL_BOB + 1e-6) hung += dt;
        }
        prev = q;
      }
      // Both its hovers, the way out and the way back.
      expect(hung).toBeGreaterThan(2 * p.hover - 1);
      expect(still).toBeCloseTo(hung, 6);
    }
  });

  it("come down over a lane's end that lies under the slope to its level there, not under it", () => {
    // By a row at its start, and by one at its end: each end's column by its own lift.
    for (const at of [8, 92]) {
      const lane = planPatrolLanes(street([row(at)]))[0]!;
      const lifts = [lane.lifts![0]!, lane.lifts!.at(-1)!] as const;
      expect(lifts[at < 50 ? 0 : 1]).toBeGreaterThan(0.5);
      expect(lifts[at < 50 ? 1 : 0]).toBe(0);
      const p = patrolOf(lane);
      for (const k of [0, 1] as const) {
        const end = lane.points.at(k ? -1 : 0)!;
        let [least, most] = [Infinity, 0];
        for (let t = 0; t < patrolCycle(p); t += 0.02) {
          const q = patrolPose(p, t - p.offset);
          if (q && Math.abs(q.x - end.x) < 1e-6) [least, most] = [Math.min(least, q.y), Math.max(most, q.y)];
        }
        expect(least, `${at} ${k}`).toBeGreaterThan(PATROL_ALTITUDE + lifts[k] - PATROL_BOB - 1e-6);
        expect(least, `${at} ${k}`).toBeLessThan(PATROL_ALTITUDE + lifts[k] + PATROL_BOB + 0.05);
        // And its column goes up to the lane's ceiling, not as much over it as it is lifted.
        expect(most, `${at} ${k}`).toBeGreaterThan(lane.ceilings[k] - 0.5);
        expect(most, `${at} ${k}`).toBeLessThan(lane.ceilings[k] + PATROL_BOB + 1e-6);
      }
    }
  });

  it("know the top of a row within their reach alone, and whether there is one", () => {
    const air = new PatrolAir([row(50, 9.4), row(60, 9.8, false)], []);
    expect(air.leapTop({ x: 48, z: 0 }, 2)).toBe(9.4);
    expect(air.leapTop({ x: 47.8, z: 0 }, 2)).toBe(-Infinity);
    expect(air.leapTop({ x: 60, z: 0 }, 2)).toBe(-Infinity);
    expect([air.leaps, new PatrolAir([row(60, 9.8, false)], []).leaps]).toEqual([true, false]);
  });
});
