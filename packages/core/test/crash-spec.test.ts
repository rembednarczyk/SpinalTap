import { describe, expect, it } from "vitest";
import { CRASH_SPEC, VEHICLE_MODELS, VEHICLE_SIZE, type VehicleModel, bodySpec, wallEnergy, wreckEnergy } from "../src";

/**
 * Each body's crash parameters (ADR-0130 stage 1): a mass and a wreck speed for every body there is (one added
 * later without them fails here), a wall damaging each car as it did before the table, and the trolleybus that a
 * car can wreck (the user's decision 5 of 18.12).
 */

/** The energy (J) that wrecked every car before the table (ADR-0097 §5, `DAMAGE_ENERGY` of `sim`). */
const BEFORE = 400_000;
const KMH = [10, 30, 50, 80];

describe("the crash parameters of each body (ADR-0130 §2)", () => {
  it("has a mass and a wreck speed for every body", () => {
    const bodies = new Set<VehicleModel>([...(Object.keys(VEHICLE_SIZE) as VehicleModel[]), ...VEHICLE_MODELS, "tessen-hover", "cyber-hover"]);
    expect(new Set(Object.keys(CRASH_SPEC))).toEqual(bodies);
    for (const model of bodies) {
      expect(CRASH_SPEC[model].mass, model).toBeGreaterThan(0);
      expect(CRASH_SPEC[model].wreckSpeed, model).toBeGreaterThan(0);
      expect(wreckEnergy(model), model).toBeCloseTo(0.5 * CRASH_SPEC[model].mass * CRASH_SPEC[model].wreckSpeed ** 2, 6);
    }
  });

  it("damages each car hitting a wall as before the table, whatever its mass in a crash", () => {
    for (const model of Object.keys(VEHICLE_SIZE) as VehicleModel[]) {
      if (model === "trolleybus") continue;
      for (const kmh of KMH) {
        const v = kmh / 3.6;
        const before = (0.5 * bodySpec(model).mass * v * v) / BEFORE;
        expect(wallEnergy(model, v) / wreckEnergy(model), `${model} ${kmh} km/h`).toBeCloseTo(before, 9);
      }
    }
    // The wreck speeds the cars had: 87.6 km/h at 1350 kg, the patrol car's 80.5 km/h at 1600 kg.
    expect(CRASH_SPEC.sedan.wreckSpeed * 3.6).toBeCloseTo(87.64, 2);
    expect(CRASH_SPEC["tessen-hover"].wreckSpeed * 3.6).toBeCloseTo(80.5, 1);
    expect(wreckEnergy("sedan")).toBeCloseTo(BEFORE, 6);
    expect(wreckEnergy("delivery")).toBeCloseTo((BEFORE * 3200) / 1350, 6);
  });

  it("lets four hard hits of a car at 50 km/h wreck the trolleybus, three not (decision 5)", () => {
    // Car into trolleybus (ADR-0130 §1): each takes ½ mᵢ Δvᵢ², Δvᵢ = μ v / mᵢ with μ the reduced mass.
    const car = CRASH_SPEC.sedan.mass;
    const bus = CRASH_SPEC.trolleybus.mass;
    const v = 50 / 3.6;
    const dv = ((car * bus) / (car + bus)) * (v / bus);
    const hit = (0.5 * bus * dv * dv) / wreckEnergy("trolleybus");
    expect(hit).toBeGreaterThan(0.25);
    expect(hit).toBeLessThan(0.3);
    expect(3 * hit).toBeLessThan(1);
    expect(4 * hit).toBeGreaterThanOrEqual(1);
    expect(bus).toBe(12_500);
  });
});
