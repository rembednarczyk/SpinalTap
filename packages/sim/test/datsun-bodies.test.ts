import { describe, expect, it } from "vitest";
import { bodyOf } from "@seki/core";
import { PARKED_CARS, parkedProp } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { vehiclePlan } from "../src/world/traffic";

const SEEDS = [7, 11, 42];
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/**
 * The Datsun 240K GT on a body of its own (the user's decision of 4.12, ADR-0058): the draws of the parked cars and of
 * the traffic draw sedans as before, and a third of them, by their tint seed, get the Datsun's body (`bodyOf`), its
 * solid the real car's 1.63 x 4.46 m.
 */
describe("the Datsuns of the city (4.12)", () => {
  it("parks a third of the sedans' cars as Datsuns, by their seed, each as solid as the real car", () => {
    const datsuns = PARKED_CARS.filter((c) => c.model === "datsun");
    const sedans = PARKED_CARS.filter((c) => c.model === "sedan");
    expect(datsuns.length).toBeGreaterThan(15);
    const share = datsuns.length / (datsuns.length + sedans.length);
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.42);
    for (const c of datsuns) expect(bodyOf("sedan", c.tint), `${c.x},${c.z}`).toBe("datsun");
    for (const c of sedans) expect(bodyOf("sedan", c.tint), `${c.x},${c.z}`).toBe("sedan");
    for (const c of datsuns.slice(0, 40)) {
      const [a, b, d] = parkedProp(c).prisms![0]!.points;
      expect(Math.hypot(b!.x - a!.x, b!.z - a!.z), "across").toBeCloseTo(1.63, 6);
      expect(Math.hypot(d!.x - b!.x, d!.z - b!.z), "along").toBeCloseTo(4.46, 6);
    }
  });

  it("drives a third of the traffic's sedans as Datsuns, the same seeds drawing the same cars but their body", () => {
    // The median of three seeds (a draw with a threshold, CLAUDE.md): one seed's count sits on the threshold.
    const counts = SEEDS.map((seed) => {
      const plans = TRAFFIC_ROUTES.flatMap((r, route) => (r.use === "cars" ? Array.from({ length: 4 }, (_, i) => vehiclePlan(seed, route, i)) : []));
      const datsuns = plans.filter((p) => p.model === "datsun");
      const sedans = plans.filter((p) => p.model === "sedan");
      for (const p of [...datsuns, ...sedans]) expect(bodyOf("sedan", p.tint)).toBe(p.model);
      for (const p of plans.filter((p) => p.model !== "datsun" && p.model !== "sedan")) expect(bodyOf(p.model, p.tint)).toBe(p.model);
      return { datsuns: datsuns.length, share: datsuns.length / (datsuns.length + sedans.length) };
    });
    expect(median(counts.map((c) => c.datsuns))).toBeGreaterThan(30);
    expect(median(counts.map((c) => c.share))).toBeGreaterThan(0.25);
    expect(median(counts.map((c) => c.share))).toBeLessThan(0.42);
  });
});
