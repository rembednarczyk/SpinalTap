import { describe, expect, it } from "vitest";
import { CRASH_SPEC, type VehicleModel, crashShares, wallEnergy, wreckEnergy } from "../src";

/**
 * A crash's energy and its shares (ADR-0130 §1, stage 2): ½ μ v² at the reduced mass and the closing speed, each body
 * taking ½ mᵢ Δvᵢ², so a wall is the limit of an infinite mass, two equal cars head on at 50 km/h each take a wall's at
 * 50, a car into a trolleybus takes nearly a wall's, and a body's damage is (Δv / wreckSpeed)².
 */
const KMH_50 = 50 / 3.6;
const mass = (model: VehicleModel): number => CRASH_SPEC[model].mass;

describe("a crash's energy and its shares (ADR-0130 §1)", () => {
  it("gives a car into a wall its whole ½ m v², the limit of a heavy other", () => {
    const wall = crashShares(mass("sedan"), Infinity, KMH_50);
    expect(wall.a).toBeCloseTo(wallEnergy("sedan", KMH_50), 9);
    expect(wall.energy).toBeCloseTo(wall.a, 9);
    expect(wall.b).toBe(0);
    expect(wall.dvA).toBe(KMH_50);
    // The other way round, and the finite formula going there with the other's mass.
    expect(crashShares(Infinity, mass("sedan"), KMH_50).b).toBeCloseTo(wall.a, 9);
    expect(crashShares(mass("sedan"), 1e12, KMH_50).a / wall.a).toBeCloseTo(1, 6);
  });

  it("gives two equal cars head on at 50 km/h each what a wall at 50 does", () => {
    const head = crashShares(mass("sedan"), mass("sedan"), 2 * KMH_50);
    expect(head.a).toBeCloseTo(wallEnergy("sedan", KMH_50), 6);
    expect(head.b).toBeCloseTo(head.a, 9);
    // About 130 kJ each (ADR-0097: three leave the car running, the fourth wrecks it).
    expect(head.a / 1000).toBeCloseTo(130.2, 1);
  });

  it("lets a car into a trolleybus take nearly a wall's, the heavier the less", () => {
    const bus = crashShares(mass("sedan"), mass("trolleybus"), KMH_50);
    // The ADR's figures: ΔE about 118 kJ, the car about 106 kJ, the trolleybus about 11. The car's Δv is some 90% of
    // a wall's, so its share (Δv²) some 81% of a wall's 130 kJ.
    expect(bus.energy / 1000).toBeCloseTo(117.5, 0);
    expect(bus.a / 1000).toBeCloseTo(106.0, 0);
    expect(bus.b / 1000).toBeCloseTo(11.5, 0);
    expect(bus.dvA / KMH_50).toBeCloseTo(0.9, 1);
    expect(bus.a / wallEnergy("sedan", KMH_50)).toBeCloseTo(0.815, 3);
    // Into a delivery van: about 64 kJ and 27 kJ; the lighter car takes the more.
    const van = crashShares(mass("sedan"), mass("delivery"), KMH_50);
    expect(van.a / 1000).toBeCloseTo(64.5, 0);
    expect(van.b / 1000).toBeCloseTo(27.2, 0);
    expect(van.a).toBeGreaterThan(van.b);
  });

  it("shares the whole of the energy, in proportion to each change of speed", () => {
    const pairs: [VehicleModel, VehicleModel, number][] = [
      ["sedan", "trolleybus", 13.9],
      ["hatchback", "van", 7.5],
      ["datsun", "taxi", 22],
      ["delivery", "sedan", 3],
    ];
    for (const [a, b, v] of pairs) {
      const s = crashShares(mass(a), mass(b), v);
      const reduced = (mass(a) * mass(b)) / (mass(a) + mass(b));
      expect(s.energy, `${a} ${b}`).toBeCloseTo(0.5 * reduced * v * v, 6);
      expect(s.a + s.b, `${a} ${b}`).toBeCloseTo(s.energy, 6);
      expect(s.a / s.energy, `${a} ${b}`).toBeCloseTo(mass(b) / (mass(a) + mass(b)), 9);
      // Momentum: each body's change of speed times its mass is the same.
      expect(mass(a) * s.dvA, `${a} ${b}`).toBeCloseTo(mass(b) * s.dvB, 6);
      expect(s.dvA + s.dvB, `${a} ${b}`).toBeCloseTo(v, 9);
    }
  });

  it("damages each body by (Δv / its wreck speed)²", () => {
    const pairs: [VehicleModel, VehicleModel][] = [
      ["sedan", "trolleybus"],
      ["sedan", "delivery"],
      ["hatchback", "tessen-hover"],
    ];
    for (const [a, b] of pairs) {
      const s = crashShares(mass(a), mass(b), KMH_50);
      expect(s.a / wreckEnergy(a), `${a}`).toBeCloseTo((s.dvA / CRASH_SPEC[a].wreckSpeed) ** 2, 9);
      expect(s.b / wreckEnergy(b), `${b}`).toBeCloseTo((s.dvB / CRASH_SPEC[b].wreckSpeed) ** 2, 9);
    }
    // The trolleybus's quarter of a wreck from a car at 50 km/h (decision 5), the car's some 26.5%.
    const bus = crashShares(mass("sedan"), mass("trolleybus"), KMH_50);
    expect(bus.b / wreckEnergy("trolleybus")).toBeCloseTo(0.25, 1);
    expect(bus.a / wreckEnergy("sedan")).toBeCloseTo(0.265, 2);
  });
});
