import { describe, expect, it } from "vitest";
import { drive } from "./traffic-drive";

/**
 * The rest of `traffic-junction-drive.test.ts`, cut in two so that neither file holds a shard of CI alone
 * (28.12: 345 s in one file): where vehicles met or stood nose to nose at the junctions and bends.
 */

describe("the traffic through the junctions (ADR-0055, G-006)", () => {
  // Ruska and Lwowska with the player off the road, 14 m west of Ruska's southbound lane. With her on it
  // (25 m south of the junction, as above) its vehicles stopped for her 3-4 s each and queued behind,
  // and the vehicle-seconds stood (51-137 s over seeds 2-8, against 113 and 106 measured before the
  // turns) counted how many came along that minute, not hold-ups at the junction (seed review 30.11,
  // point 7). Ruska's westbound left lane changed onto the right one along the eastbound left lane,
  // 0.3-0.7 m off it, 55 m west of Lwowska: two cars met nose to nose there, each giving way to the
  // other, and stood for good (G-1081; measured before the fix with the player off the road: seeds 8
  // and 9, 227 and 201 vehicle-seconds, one vehicle the whole minute). Seed 10 caught G-999 the
  // same way (without its rule: 200 vehicle-seconds, one vehicle 47 s, 2 stacked). After the fix,
  // over 12 seeds: 0-9.6 vehicle-seconds stood, 0-2 collisions in the traffic's reach.
  it.each([8, 9, 10])("by Ruska and Lwowska, the player off the road (seed %i): none in one of its own route, few collisions, no vehicle held up (G-1081, G-999)", (seed) => {
    const after = drive(seed, 1081, 448, { x: 1067, z: 423 });
    expect(after.stacked).toBe(0);
    expect(after.collisions).toBeLessThanOrEqual(5);
    expect(after.longest).toBeLessThanOrEqual(20);
    expect(after.stood).toBeLessThanOrEqual(20);
  }, 120_000);

  // 3 Maja's left lane shifts across into the lane its right one turns out of into Żołnierzy
  // Niepodległej: vehicles appeared beside one on its way there and drove into it (G-075; measured
  // before the fix: 3 collisions in these seeds, 8 with Krakowskie reaching z = -270).
  it("by 3 Maja at Żołnierzy Niepodległej, a dozen seeds: no two vehicles meet (G-075)", () => {
    const collisions = Array.from({ length: 12 }, (_, k) => drive(k + 1, -105, 90).collisions);
    expect(collisions).toEqual(Array.from({ length: 12 }, () => 0));
  }, 240_000);

  // Cicha's 90-degree bend and Kołłątaja's at Zesłańców Sybiru: a vehicle's body turns at once with
  // its lane there and swings across the lane coming the other way, by centimetres short of the
  // vehicle on it (G-744; measured before the fix: 1 at Cicha in seeds 2, 8 and 30, 3 in seed 26,
  // and 1 at Kołłątaja in seed 10).
  it.each([
    ["Cicha", -188, 152, [2, 8, 26, 30]],
    ["Kołłątaja at Zesłańców Sybiru", -108, -149, [10]],
  ] as const)("by the bend of %s, the seeds that met there: no two vehicles meet (G-744)", (_, x, z, seeds) => {
    expect(seeds.map((seed) => drive(seed, x, z).collisions)).toEqual(seeds.map(() => 0));
  }, 240_000);
});
