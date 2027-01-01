import { describe, expect, it } from "vitest";
import { drive } from "./traffic-drive";

/**
 * The narrow bend of Chmielna at (-93; 325) in the morning rush, as the city drives it (G-2375): the lanes the two ways
 * run too close for two cars there, and the one giving way learned too late where and stopped in the other's way.
 * Measured before the fix with the player by Cicha's bend: seeds 5, 6 and 22 of 1-24 met there. Each seed only as
 * long as it took them to meet: 3.6 s and 24.2 s. The rule itself: `traffic-narrows.test.ts`.
 */
describe("oncoming traffic on Chmielna's narrow bend (G-2375)", () => {
  it.each([
    [5, 8],
    [6, 27],
  ])("seed %i, its first %i s: no two vehicles meet", (seed, seconds) => {
    expect(drive(seed, -188, 152, undefined, seconds).collisions).toBe(0);
  });
});
