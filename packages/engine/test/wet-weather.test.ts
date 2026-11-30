import { describe, expect, it } from "vitest";
import type { ShaderMaterial } from "../src/babylon";
import { ToonWetGround, wetLook } from "../src/npr/toon-wet-ground";

/**
 * Wet streets by the weather (ADR-0112 stage 2b): the toon materials' `wetness` follows the sky's,
 * the rain's look of ADR-0084 at 1, dry at 0. Before, the streets were wet always.
 */

/** A material that keeps its float uniforms. */
const material = () => {
  const floats = new Map<string, number>();
  const m = { setFloat: (k: string, v: number) => void floats.set(k, v), setColor3: () => m, setArray4: () => m };
  return { m: m as unknown as ShaderMaterial, floats };
};

describe("wet streets by the weather (ADR-0112)", () => {
  it("are dry in a dry spell, as wet as in the rain while it falls, half wet in a drizzle", () => {
    expect(wetLook(0)).toBe(0);
    expect(wetLook(0.04)).toBe(0);
    // The rain's wetness (`min(1, rain * 3)` at rain 0.25 and more): the look of the snapshots.
    expect(wetLook(0.73)).toBe(1);
    expect(wetLook(1)).toBe(1);
    expect(wetLook(0.3)).toBeGreaterThan(0.35);
    expect(wetLook(0.3)).toBeLessThan(0.65);
    for (let k = 1; k <= 100; k++) expect(wetLook(k / 100)).toBeGreaterThanOrEqual(wetLook((k - 1) / 100));
  });

  it("keeps the rain's look until a weather comes, then follows it on every material, a new one too", () => {
    const a = material();
    const wet = new ToonWetGround(new Map([["street", a.m]]));
    wet.apply("street", a.m);
    expect(a.floats.get("wetness")).toBe(1);
    const b = material();
    const all = new Map([["street", a.m], ["wall", b.m]]);
    const ground = new ToonWetGround(all);
    ground.setWetness(0);
    // Nothing set the new uniform before: a material built now starts dry, as the street is.
    ground.apply("wall", b.m);
    expect(a.floats.get("wetness")).toBe(0);
    expect(b.floats.get("wetness")).toBe(0);
    ground.setWetness(0.9);
    expect(a.floats.get("wetness")).toBe(1);
    expect(b.floats.get("wetness")).toBe(1);
  });
});
