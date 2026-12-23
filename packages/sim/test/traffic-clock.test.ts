import { describe, expect, it } from "vitest";
import { trafficStep } from "../src/systems/traffic-clock";

/** The traffic's clock behind the day's (G-1015): by the time the slowed world lost, at most 4 s (`BEHIND_MAX`), made up at a car's hurry (1.3). */
describe("the traffic's clock", () => {
  it("falls behind by what the slowed world lost, never further than 4 s", () => {
    expect(trafficStep(3.8, 0.2, 0.5)).toEqual({ behind: 3.9, dt: 0.1, slowed: true });
    expect(trafficStep(3.8, 1, 0.5)).toEqual({ behind: 4, dt: 0.5, slowed: true });
  });

  it("makes it up at 1.3 of the day's pace once the world is unslowed, and no further than the day's", () => {
    const step = trafficStep(1, 1, 1);
    expect(step.behind).toBeCloseTo(0.7, 9);
    expect(step.dt).toBeCloseTo(1.3, 9);
    expect(trafficStep(0.1, 1, 1)).toEqual({ behind: 0, dt: 1.1, slowed: false });
    expect(trafficStep(0, 1, 1)).toEqual({ behind: 0, dt: 1, slowed: false });
  });
});
