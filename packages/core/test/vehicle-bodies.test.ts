import { describe, expect, it } from "vitest";
import { BODY_SHARES, VEHICLE_MODELS, VEHICLE_SIZE, bodiesOf, bodyOf, bodySpec, driverSeat, isDrivable, seedHash, vehicleSpec } from "../src";

/**
 * The Datsun 240K GT on a body of its own (the user's decision of 4.12, ADR-0058): the real car's 4.46 x 1.63 m,
 * not the sedan's 1.82 m it wore before, its collision as wide as its look; a third of the drawn sedans get it,
 * by their seed, and the other bodies are as they were.
 */
describe("the Datsun's own body (4.12)", () => {
  it("is the real car's size, its collision as wide, and drivable from a seat inside it", () => {
    expect(VEHICLE_SIZE.datsun).toEqual({ width: 1.63, length: 4.46, height: 1.375 });
    const spec = vehicleSpec("datsun");
    expect(spec.half.x * 2).toBeCloseTo(1.63, 6);
    expect(spec.half.z * 2).toBeCloseTo(4.46, 6);
    expect(bodySpec("datsun")).toEqual(spec);
    // The wheelbase off the shared rule (0.59 of the length): 2.63 m against the real car's 2.61 m.
    expect(spec.wheelbase).toBe(2.63);
    expect(spec.track).toBe(1.39);
    expect(isDrivable("datsun")).toBe(true);
    expect(VEHICLE_MODELS).toContain("datsun");
    // Her hips a fifth of the width left of the middle, as in every car: 0.342 m, inside its 0.815 m half.
    expect(driverSeat(spec)).toEqual({ x: -0.342, y: 0.33, z: -0.29 });
  });

  it("leaves the other bodies as they were", () => {
    const widths = Object.fromEntries(VEHICLE_MODELS.map((m) => [m, vehicleSpec(m).half.x * 2]));
    expect(widths).toEqual({ sedan: 1.82, hatchback: 1.75, taxi: 1.82, van: 1.95, delivery: 2.05, trolleybus: 2.55, datsun: 1.63 });
  });

  it("gives a third of the drawn sedans the Datsun's body by their seed, the ones that wore its look, and no other body any", () => {
    const tints = Array.from({ length: 3000 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);
    const datsuns = tints.filter((t) => bodyOf("sedan", t) === "datsun");
    expect(datsuns.length / tints.length).toBeGreaterThan(0.3);
    expect(datsuns.length / tints.length).toBeLessThan(0.37);
    // The renderer's draw of a sedan's look (salt 11) put the Datsun third of three: the same seeds.
    for (const t of tints) expect(bodyOf("sedan", t) === "datsun").toBe(seedHash(t, 11) % 3 === 2);
    for (const m of VEHICLE_MODELS.filter((m) => m !== "sedan")) for (const t of tints.slice(0, 200)) expect(bodyOf(m, t)).toBe(m);
    expect(Object.keys(BODY_SHARES)).toEqual(["sedan"]);
    expect(bodiesOf("sedan")).toEqual(["sedan", "datsun"]);
    expect(bodiesOf("van")).toEqual(["van"]);
  });
});
