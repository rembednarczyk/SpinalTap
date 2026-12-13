import { describe, expect, it } from "vitest";
import { add, pointAt, qnormalize, toWorld, v3 } from "../src/world/vehicle/frame";

/** A seeded stream of numbers in [0, 1) (mulberry32): the same poses every run. */
const stream = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

describe("the car's frame (ADR-0097 §2a)", () => {
  // The body's reads of the ground each substep place its points with `pointAt`, which makes no vector: a bit off
  // `add(pos, toWorld(q, local))` and a point's ground is read elsewhere, and the simulation is no longer the same.
  it("places a point of a body in the world as `add(pos, toWorld(q, local))` does, to the bit", () => {
    const next = stream(1270);
    const at = v3(0, 0, 0);
    let off = 0;
    for (let k = 0; k < 20000; k++) {
      const q = qnormalize({ w: next() - 0.5, x: next() - 0.5, y: next() - 0.5, z: next() - 0.5 });
      // Lublin's coordinates (thousands of metres), a body's points within a few metres of its centre of mass.
      const pos = v3(4000 * (next() - 0.5), 300 * (next() - 0.5), 4000 * (next() - 0.5));
      const local = v3(5 * (next() - 0.5), 3 * (next() - 0.5), 7 * (next() - 0.5));
      const want = add(pos, toWorld(q, local));
      const got = pointAt(pos, q, local, at);
      if (!Object.is(got.x, want.x) || !Object.is(got.y, want.y) || !Object.is(got.z, want.z)) off++;
    }
    expect(off).toBe(0);
  });
});
