import { describe, expect, it } from "vitest";
import type { DroneTemplate } from "../src/renderer/drones/drone-lenses";
import { reachOf } from "../src/renderer/drones/drone-slots";

/** How far from its place a drone's vertices reach, which says whether it is in the view (ADR-0079, stage 4). */
describe("a drone's reach", () => {
  /** A body 1 m out along x, then a part's vertex `at` (x, y, z). */
  const template = (at: readonly [number, number, number], parts: Partial<DroneTemplate> = {}): DroneTemplate => ({
    positions: Float32Array.from([1, 0, 0, ...at]), normals: new Float32Array(6), uvs: new Float32Array(4), colors: new Float32Array(8), indices: new Uint32Array(0), vertexCount: 2, ...parts,
  });

  it("is its furthest vertex", () => {
    expect(reachOf(template([0, 0, 0.5]))).toBe(1);
    expect(reachOf(template([0, 3, 4]))).toBe(5);
  });

  it("holds a rotor's blade wherever it turns: at rest toward the middle, half a turn on away from it", () => {
    const rotors: DroneTemplate["rotors"] = [{ from: 1, to: 2, at: [2, 0, 0], axis: [0, 1, 0], spin: 1 }];
    expect(reachOf(template([0.5, 0, 0]))).toBe(1);
    expect(reachOf(template([0.5, 0, 0], { rotors }))).toBeCloseTo(3.5, 5);
  });

  it("holds a lamp grown to its largest, six times one of 10 cm", () => {
    const lamps: DroneTemplate["lamps"] = [{ from: 1, to: 2, at: [0, 0, 1], size: 0.1 }];
    expect(reachOf(template([0, 0, 1.05], { lamps }))).toBeCloseTo(1.3, 5);
  });
});
