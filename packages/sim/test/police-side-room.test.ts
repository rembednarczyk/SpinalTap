import { bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Obstacle, STOP_GAP, gapAhead } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { SEPARATION } from "../src/world/police-pursuit";
import { v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";

/*
 * The room a car of Tessen's on a call leaves beside another of Tessen's (G-1597, PR #1880: the orchestrator's decision): coming to a
 * merge or a crossing it waits `SIDE_SEPARATION` off the other's sweep as that one drives across its way or into it, as a
 * column does, and keeps the near room from one it follows on its way, one coming the other way, or one standing. Before:
 * with Andersa's arc into Mełgiewska (G-1597) one driving into the merge went by the one waiting there 4.57 m off.
 * The driver alone: a straight way north, the car on it at 8 m/s; where it stops is where Gipps brings it to rest, `STOP_GAP`
 * short of the gap it reads.
 */

const HALF = bodySpec("tessen-hover").half;
const WAY = lanePath([[0, 0], [0, 120]], [14, 14]);
const SPEED = 8;
/** The decision's side room (m), as the call system gives it another of Tessen's (`SIDE_SEPARATION`). */
const SIDE = 5;

/** Its car `along` m up the way, driving north at `speed`. */
const ours = (along: number, speed = SPEED) => {
  const car = newCar("tessen-hover", 0, 0, along, 0);
  car.vel = v3(0, 0, speed);
  return car;
};

/** Another of Tessen's (as the call system reads it) at (x, z), heading `yaw`, at `v` m/s. */
const tessen = (x: number, z: number, yaw: number, v: number): Obstacle => ({
  x,
  z,
  vx: Math.sin(yaw) * v,
  vz: Math.cos(yaw) * v,
  w: HALF.x,
  l: HALF.z,
  yaw,
  room: SEPARATION - STOP_GAP,
  side: SIDE,
});

type Box = { x: number; z: number; yaw: number };
/** The gap between two cars' footprints (m), by the separating axes of the two boxes (`police-chase.test.ts`'s). */
const boxGap = (a: Box, b: Box): number => {
  const axes = [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2].map((t) => [Math.sin(t), Math.cos(t)] as const);
  const reach = (e: Box, [x, z]: readonly [number, number]) => HALF.z * Math.abs(Math.sin(e.yaw) * x + Math.cos(e.yaw) * z) + HALF.x * Math.abs(Math.cos(e.yaw) * x - Math.sin(e.yaw) * z);
  return Math.max(...axes.map((ax) => Math.abs((b.x - a.x) * ax[0] + (b.z - a.z) * ax[1]) - reach(a, ax) - reach(b, ax)));
};

/**
 * Another of Tessen's driving at `SPEED` into the way from its right at `angle` off it, onto it `cross` m up: where ours comes
 * to rest for it, and the least gap between the two bodies as that one drives on its line past it.
 */
const merge = (angle: number, cross: number, lead = 1.5, v = SPEED, speed = SPEED): { stop: number; least: number } => {
  const yaw = -angle;
  const o = tessen(-Math.sin(yaw) * v * lead, cross - Math.cos(yaw) * v * lead, yaw, v);
  const stop = gapAhead(ours(0, speed), WAY, 0, [o]) - STOP_GAP;
  let least = Infinity;
  for (let t = 0; t <= lead + 4; t += 0.05) least = Math.min(least, boxGap({ x: 0, z: stop, yaw: 0 }, { x: o.x + o.vx * t, z: o.z + o.vz * t, yaw }));
  return { stop, least };
};

/** The gap ours reads to `o` (m), and the gap it would read with no side room kept from it. */
const gaps = (o: Obstacle, along = 0): [number, number] => [gapAhead(ours(along), WAY, along, [o]), gapAhead(ours(along), WAY, along, [{ ...o, side: undefined }])];

describe("a car of Tessen's on a call keeps 5 m beside another (G-1597, PR #1880)", () => {
  it("another driving into its way 35-90° off it: it comes to rest 5 m off that one's sweep (before: 4.34 m at 35°)", () => {
    for (const angle of [35, 40, 45, 60, 90]) {
      const { stop, least } = merge((angle * Math.PI) / 180, 16);
      expect(stop, `${angle}°`).toBeLessThan(16);
      expect(least, `${angle}°`).toBeGreaterThan(SIDE);
    }
  });

  it("another 3.5 s off the merge at 11 m/s, it slowed to 4 m/s for its bend: it reads that one now and stops 5 m off its sweep (G-1690)", () => {
    // Police-chase seed 2 (Turystyczna into Grafa): read only 2 s on, the one creeping round the corner saw the other when
    // that one was already on the merge, and stood with its nose 4 m short of the other's sweep (the boxes 0.91 m apart).
    // Coming from ahead of its middle, as there (from behind it is not on its way ahead, `gapAhead`).
    for (const angle of [65, 75, 90]) {
      const { stop, least } = merge((angle * Math.PI) / 180, 20, 3.5, 11, 4);
      // It can stop there from 4 m/s (`BRAKE` 4 m/s²: 2 m), short of the merge.
      expect(stop, `${angle}°`).toBeGreaterThan(2);
      expect(stop, `${angle}°`).toBeLessThan(20);
      expect(least, `${angle}°`).toBeGreaterThan(SIDE);
    }
  });

  it("the near room only: from one it follows, one coming the other way beside it, one standing across its way", () => {
    // Ahead on its way, driving along it; then 3.5 m to its left, coming down the way.
    const [ahead, aheadNear] = gaps(tessen(0, 16, 0, SPEED));
    expect(ahead).toBeLessThan(Infinity);
    expect(ahead).toBe(aheadNear);
    const [oncoming, oncomingNear] = gaps(tessen(-3.5, 14, Math.PI, SPEED));
    expect(oncoming).toBe(oncomingNear);
    // Across its way, standing or creeping on: two of them waiting for each other move off.
    const [still, stillNear] = gaps(tessen(3, 14, -Math.PI / 2, 0.5));
    expect(still).toBeLessThan(Infinity);
    expect(still).toBe(stillNear);
  });
});
