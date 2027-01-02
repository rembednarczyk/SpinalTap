import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS, projectOn } from "../src/content/traffic";
import { lanePose } from "../src/world/traffic";
import { drive, driving } from "./traffic-drive";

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

  // The player's car left half way through the bend, on the lane down from Chmielna: the one behind it stands on the narrow
  // place for good, and the other way waited for it as long (105 s of 120 in this seed). There is room to drive by.
  it("a car left standing on the bend holds its own lane, not the one coming the other way", () => {
    const laneBy = (x: number, z: number): number => TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && projectOn(r.points, x, z).d < 0.5);
    const [up, down] = [TRAFFIC_ROUTES[laneBy(-92.9, 324.8)]!, TRAFFIC_ROWS[laneBy(-89, 323.4)]!.id];
    const run = driving(43, -93, 325, { x: -93, z: 265 }, (id) => id === down, lanePose(up, 120)).to(40);
    expect(run.longest).toBeGreaterThan(10);
    expect(run.held.longest).toBeLessThan(5);
    expect(run.collisions).toBe(0);
  });
});
