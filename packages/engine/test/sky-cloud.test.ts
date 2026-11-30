import { describe, expect, it } from "vitest";
import { SKY_CLOUD, cloudBanks } from "../src/renderer/atmosphere";

/** The dome's cloud banks by the weather's cloud (ADR-0112 §4), visible since G-1050. */
describe("the sky's cloud by the weather (ADR-0112)", () => {
  it("draws the banks round the noise's mean at the reference frame's cloud (G-1050)", () => {
    expect(cloudBanks(SKY_CLOUD)).toEqual([0.42, 0.62]);
  });

  it("thins them under a clear sky and closes them in a storm, the thresholds always in order", () => {
    let prev = cloudBanks(0);
    for (let k = 1; k <= 100; k++) {
      const now = cloudBanks(k / 100);
      expect(now[0]).toBeLessThanOrEqual(prev[0]);
      expect(now[1]).toBeLessThanOrEqual(prev[1]);
      expect(now[1]).toBeGreaterThan(now[0] + 0.1);
      prev = now;
    }
    // A clear sky's typical cloud (0.35) leaves the banks to the noise's high crests, a storm's (0.95) low.
    expect(cloudBanks(0.35)[0]).toBeGreaterThan(0.57);
    expect(cloudBanks(0.95)[0]).toBeLessThan(0.4);
  });
});
