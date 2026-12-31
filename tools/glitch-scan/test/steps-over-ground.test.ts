import { STEP_NORM } from "../../../packages/core/src";
import { describe, expect, it } from "vitest";
import type { StepFace } from "./steps-faces";
import { stepsOverGround } from "./steps-osm";

/** A band 2 m wide along x with one level tread 4 m long at height `y`. */
const band = (y: number) => {
  const c = (x: number, z: number) => ({ x, y, z });
  const faces: StepFace[] = [
    { up: true, corners: [c(0, 0), c(4, 0), c(4, 2)] },
    { up: true, corners: [c(0, 0), c(4, 2), c(0, 2)] },
  ];
  return { id: "c", band: { ring: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 2 }, { x: 0, z: 2 }], faces } };
};
const everywhere = () => true;

describe("the glitch scan's check steps-over-ground (G-2276)", () => {
  it("finds a tread more than 0.45 m over the ground, and none at 0.45 m", () => {
    expect(STEP_NORM.overGround).toBe(0.45);
    expect(stepsOverGround([band(0.44)], () => 0, everywhere)).toEqual([]);
    expect(stepsOverGround([band(0.46)], () => 0, everywhere)).toEqual([{ at: expect.any(String), what: "c tread 0.46 m over the ground" }]);
  });

  it("passes a band laid as paving on a slope: its faces are the ground's own", () => {
    const c = (x: number, z: number) => ({ x, y: x * 0.2, z });
    const laid = { id: "c", band: { ...band(0).band, faces: [{ up: true, corners: [c(0, 0), c(4, 0), c(4, 2)] as const }, { up: true, corners: [c(0, 0), c(4, 2), c(0, 2)] as const }] } };
    expect(stepsOverGround([laid], (p) => p.x * 0.2 - 0.05, everywhere)).toEqual([]);
  });

  it("names the place where it stands highest, on the map only", () => {
    const slope = (p: { readonly x: number }) => p.x * 0.2;
    expect(stepsOverGround([band(1)], slope, everywhere)[0]!.what).toBe("c tread 0.99 m over the ground");
    expect(stepsOverGround([band(1)], slope, (p) => p.x > 2)[0]!.what).toBe("c tread 0.59 m over the ground");
    expect(stepsOverGround([band(1)], slope, (p) => p.x > 3)).toEqual([]);
  });
});
