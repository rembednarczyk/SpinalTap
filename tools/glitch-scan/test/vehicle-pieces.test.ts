import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE, driverSeat, vehicleSpec } from "../../../packages/core/src";
import type { VehicleTemplate } from "../../../packages/engine/src/renderer/vehicle-models";
import { windowHits } from "../../../packages/engine/test/vehicle-probes";
import { vehicleFaults } from "./vehicle-pieces";

/**
 * The glitch scan's checks of the vehicles' looks (ADR-0058 stage 4) on boxes of their own: each
 * check finds the look that misses its body, and nothing in a look that fills it.
 */

/** A box from (x0, y0, z0) to (x1, y1, z1) as a template's corners (triangles do not matter here). */
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): VehicleTemplate => {
  const positions = new Float32Array([x0, y0, z0, x1, y1, z1]);
  return { positions, normals: new Float32Array(6), uvs: new Float32Array(4), colors: new Float32Array(8), indices: new Uint32Array(0), vertexCount: 2 };
};
const { width: w, length: l, height: h } = VEHICLE_SIZE.sedan;

describe("vehicle checks of the glitch scan (ADR-0058 stage 4)", () => {
  it("passes a look that fills its body", () => {
    expect(vehicleFaults("sedan", "near", box(-w / 2, 0, -l / 2, w / 2, h, l / 2))).toEqual({});
  });

  it("finds a look out of its body: wider, longer or taller", () => {
    expect(vehicleFaults("sedan", "near", box(-w / 2 - 0.1, 0, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-off-body");
    expect(vehicleFaults("sedan", "far", box(-w / 2, 0, -l / 2, w / 2, h, l / 2 + 0.3))).toHaveProperty("vehicle-off-body");
    expect(vehicleFaults("sedan", "lite", box(-w / 2, 0, -l / 2, w / 2, h + 0.2, l / 2))).toHaveProperty("vehicle-off-body");
    // The trolleybus's booms reach up to the wires near; its far version has none.
    const t = VEHICLE_SIZE.trolleybus;
    expect(vehicleFaults("trolleybus", "near", box(-t.width / 2, 0, -t.length / 2, t.width / 2, 6.05, t.length / 2))).toEqual({});
    expect(vehicleFaults("trolleybus", "far", box(-t.width / 2, 0, -t.length / 2, t.width / 2, 6.05, t.length / 2))).toHaveProperty("vehicle-off-body");
  });

  it("finds a close-up's window hidden from the driver's seat by a face turned to her, not by one turned away (G-1104)", () => {
    const seat = driverSeat(vehicleSpec("sedan"));
    const side = Math.sign(seat.x) * 0.7;
    // A slab over the driver's door from inside: a quad at her side, 0.5 to 2 m up, the door's length and more.
    const slab = (facing: number): VehicleTemplate => {
      const positions = new Float32Array([side, 0.5, -1, side, 2, -1, side, 2, 3, side, 0.5, 3]);
      const normals = new Float32Array([0, 1, 2, 3].flatMap(() => [-Math.sign(seat.x) * facing, 0, 0]));
      return { positions, normals, uvs: new Float32Array(8), colors: new Float32Array(16), indices: new Uint32Array([0, 1, 2, 0, 2, 3]), vertexCount: 4 };
    };
    expect(windowHits(slab(1), seat)).toHaveLength(3);
    expect(windowHits(slab(-1), seat)).toEqual([]);
  });

  it("measures a hover's lowest point from its hover, not from the road (ADR-0116)", () => {
    const t = VEHICLE_SIZE["tessen-hover"];
    const at = (y: number) => box(-t.width / 2, y, -t.length / 2, t.width / 2, t.height, t.length / 2);
    expect(vehicleFaults("tessen-hover", "hi", at(0.6))).toEqual({});
    expect(vehicleFaults("tessen-hover", "near", at(0))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("tessen-hover", "far", at(0.7))).toHaveProperty("vehicle-floating");
  });

  it("finds a look short of its body, and one off the road", () => {
    expect(vehicleFaults("sedan", "near", box(-w / 2, 0, -l / 2 + 0.4, w / 2, h, l / 2))).toHaveProperty("vehicle-short-of-body");
    expect(vehicleFaults("sedan", "near", box(-w / 3, 0, -l / 2, w / 3, h, l / 2))).toHaveProperty("vehicle-short-of-body");
    expect(vehicleFaults("sedan", "near", box(-w / 2, 0.2, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("sedan", "near", box(-w / 2, -0.1, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-floating");
  });
});
