import { describe, expect, it } from "vitest";
import { driving, readAt } from "./traffic-drive";

/**
 * 3 Maja at Żołnierzy Niepodległej, out of `traffic-junction-drive.test.ts` and `-meets` (G-2248): a dozen seeds, each driven
 * once for both tests that look at it.
 */

const maja = readAt((seed) => driving(seed, -105, 90), [60]);

/** The city before the turns (7e034bb), the same minute: collisions and vehicle-seconds stood. */
const BEFORE: readonly (readonly [string, number, number, number])[] = [
  ["3 Maja", 3, 6, 59],
  ["3 Maja", 7, 2, 40],
];

describe("the traffic through the junctions (ADR-0055, G-006)", () => {
  it.each(BEFORE)("by %s (seed %i): none in one of its own route, no more collisions or hold-ups than before", (_, seed, collisions, stood) => {
    const after = maja(seed, 60);
    expect(after.stacked).toBe(0);
    expect(after.collisions).toBeLessThanOrEqual(collisions);
    expect(after.stood).toBeLessThanOrEqual(stood);
  }, 120_000);

  // 3 Maja's left lane shifts across into the lane its right one turns out of into Żołnierzy
  // Niepodległej: vehicles appeared beside one on its way there and drove into it (G-075; measured
  // before the fix: 3 collisions in these seeds, 8 with Krakowskie reaching z = -270).
  it("by 3 Maja at Żołnierzy Niepodległej, a dozen seeds: no two vehicles meet (G-075)", () => {
    const collisions = Array.from({ length: 12 }, (_, k) => maja(k + 1, 60).collisions);
    expect(collisions).toEqual(Array.from({ length: 12 }, () => 0));
  }, 240_000);
});
