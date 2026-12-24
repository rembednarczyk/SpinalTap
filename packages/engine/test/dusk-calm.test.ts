import { type RemembrancePlace, REMEMBRANCE_PLACES } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { DuskCalm, calmAt } from "../src/renderer/dusk-calm";

/** The failing lamps of the dusk look (ADR-0143 P1b) burn still by the places of remembrance (ADR-0074 §6). */
const STONE: RemembrancePlace = { name: "a stone", x0: 0, x1: 0, z0: 0, z1: 0 };

describe("the lamps by a place of remembrance", () => {
  it("burn still wherever one within 20 m of it could be seen to flicker, and unevenly a street away", () => {
    // A failing lamp is seen to 60 m; the place's zone is 20 m; the eye is looked up every 2 m.
    expect(calmAt(0, 0, [STONE])).toBe(1);
    expect(calmAt(82, 0, [STONE])).toBe(1);
    expect(calmAt(83, 0, [STONE])).toBeLessThan(1);
    expect(calmAt(92, 0, [STONE])).toBeCloseTo(0.5, 9);
    expect(calmAt(101, 0, [STONE])).toBeGreaterThan(0);
    expect(calmAt(102, 0, [STONE])).toBe(0);
    expect(calmAt(0, 0, [])).toBe(0);
  });

  it("follows the eye through the city: still by every place, looked up anew after two metres", () => {
    const calm = new DuskCalm();
    for (const p of REMEMBRANCE_PLACES) expect(calm.at(p.x0 - 60, p.z0), p.name).toBe(1);
    expect(calm.at(322, -80)).toBe(0);
    const [x, z] = [REMEMBRANCE_PLACES[0]!.x0, REMEMBRANCE_PLACES[0]!.z0];
    const edge = Array.from({ length: 200 }, (_, i) => x - i).find((at) => new DuskCalm().at(at, z) < 1)!;
    const near = new DuskCalm();
    expect(near.at(edge + 1, z)).toBe(1);
    expect(near.at(edge - 0.9, z)).toBe(1);
    expect(near.at(edge - 1.1, z)).toBeLessThan(1);
  });
});
