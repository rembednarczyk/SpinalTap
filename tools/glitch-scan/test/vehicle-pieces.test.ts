import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE, driverSeat, vehicleSpec } from "../../../packages/core/src";
import type { VehicleTemplate } from "../../../packages/engine/src/renderer/vehicle-models";
import { sourceRemnants } from "../../../packages/engine/test/skin-probes";
import { type GlassKind, windowHits } from "../../../packages/engine/test/vehicle-probes";
import { fittedLooks, loadLooks, lookFiles, vehicleFaults } from "./vehicle-pieces";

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

  it("finds a part of the cabin over the panes of a close-up that says them, not a frame with no pane behind it (G-1635)", () => {
    const seat = driverSeat(vehicleSpec("sedan"));
    const sx = Math.sign(seat.x);
    // Quads at her side (x out from her hips), 0.5 to 2 m up, the door's length and more, turned to her or away.
    const quad = (x: number, facing: number) => ({ p: [x, 0.5, -1, x, 2, -1, x, 2, 3, x, 0.5, 3], n: [0, 1, 2, 3].flatMap(() => [-sx * facing, 0, 0]) });
    const of = (...qs: ReturnType<typeof quad>[]): VehicleTemplate => ({
      positions: new Float32Array(qs.flatMap((q) => q.p)),
      normals: new Float32Array(qs.flatMap((q) => q.n)),
      uvs: new Float32Array(qs.length * 8),
      colors: new Float32Array(qs.length * 16),
      indices: new Uint32Array(qs.flatMap((_, k) => [0, 1, 2, 0, 2, 3].map((v) => v + k * 4))),
      vertexCount: qs.length * 4,
    });
    const pane = quad(seat.x + sx * 0.7, -1);
    const [glass, lined]: ((i: number) => GlassKind)[] = [() => "glass", (i) => (i < 2 ? "glass" : "inside")];
    expect(windowHits(of(pane), seat, glass)).toEqual([]);
    // A lining 15 cm off her eye: turned to her it hides the pane, turned away it is culled.
    expect(windowHits(of(pane, quad(seat.x + sx * 0.15, 1)), seat, lined).length).toBeGreaterThan(100);
    expect(windowHits(of(pane, quad(seat.x + sx * 0.15, -1)), seat, lined)).toEqual([]);
    // The body's paint turned to her (a hovercar's frame, lined) with no pane behind it: a sedan's window meets it, hers not.
    expect(windowHits(of(quad(seat.x + sx * 0.7, 1)), seat)).toHaveLength(3);
    expect(windowHits(of(quad(seat.x + sx * 0.7, 1)), seat, () => "body")).toEqual([]);
  });

  it("measures a hover's lowest point from its hover, not from the road (ADR-0116)", () => {
    const t = VEHICLE_SIZE["tessen-hover"];
    const at = (y: number) => box(-t.width / 2, y, -t.length / 2, t.width / 2, t.height, t.length / 2);
    expect(vehicleFaults("tessen-hover", "hi", at(0.6))).toEqual({});
    expect(vehicleFaults("tessen-hover", "near", at(0))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("tessen-hover", "far", at(0.7))).toHaveProperty("vehicle-floating");
  });

  it("checks every look the game loads, the civilian hovercar and its close-up with them (G-1612)", () => {
    // The looks with files of their own the game loads with the props (`main.tsx`), the close-ups aside.
    const game = readFileSync(new URL("../../../packages/app/src/main.tsx", import.meta.url), "utf8");
    const loaded = [...game.matchAll(/city\/vehicles\/(veh-[a-z-]+)\.glb/g)].map((m) => m[1]!).filter((k) => !k.endsWith("-hi"));
    expect(loaded).toContain("veh-cyber");
    expect(lookFiles().sort()).toEqual(loaded.sort());
    // Every look of every body is in the props the checks fit, so none falls back to the kit's car or none at all.
    const { kit, look } = loadLooks();
    const fits = fittedLooks(kit, look);
    expect(fits.filter((f) => !look.data.models.has(f.variant.key)).map((f) => `${f.model}:${f.variant.key}`)).toEqual([]);
    const cyber = fits.find((f) => f.model === "cyber-hover" && f.variant.key === "veh-cyber");
    expect(cyber?.pair?.closeUp).toBe("veh-cyber-hi");
  });

  it("lets a hover's phone version stand off its hover by its rings' hoops, not its near version or a car's (G-1612)", () => {
    const c = VEHICLE_SIZE["cyber-hover"];
    // The civilian hovercar's hover 0.35 m; its phone's rings' undersides 6 cm over it.
    const at = (y: number) => box(-c.width / 2, y, -c.length / 2, c.width / 2, c.height, c.length / 2);
    expect(vehicleFaults("cyber-hover", "lite", at(0.41))).toEqual({});
    expect(vehicleFaults("cyber-hover", "lite", at(0.45))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("cyber-hover", "near", at(0.41))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("sedan", "lite", box(-w / 2, 0.06, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-floating");
  });

  it("finds a look short of its body, and one off the road", () => {
    expect(vehicleFaults("sedan", "near", box(-w / 2, 0, -l / 2 + 0.4, w / 2, h, l / 2))).toHaveProperty("vehicle-short-of-body");
    expect(vehicleFaults("sedan", "near", box(-w / 3, 0, -l / 2, w / 3, h, l / 2))).toHaveProperty("vehicle-short-of-body");
    expect(vehicleFaults("sedan", "near", box(-w / 2, 0.2, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-floating");
    expect(vehicleFaults("sedan", "near", box(-w / 2, -0.1, -l / 2, w / 2, h, l / 2))).toHaveProperty("vehicle-floating");
  });

  it("finds a skin's source colour or white left lit amid its paint, not its own decals, lamps, lines or white parts (#1378)", () => {
    // A tinted grey field of 64 texels with a speck of 2 x 2 in the middle (or a lit quarter, `part`), in the kit's
    // alpha code (ADR-0022).
    const skin = (rgb: [number, number, number], alpha: number, part = false) => {
      const data = new Uint8Array(64 * 64 * 4);
      for (let i = 0; i < 64 * 64; i++) data.set([153, 153, 153, 128], 4 * i);
      const [lo, hi] = part ? [32, 64] : [30, 32];
      for (let y = lo; y < hi; y++) for (let x = lo; x < hi; x++) data.set([...rgb, alpha], 4 * (y * 64 + x));
      return { width: 64, height: 64, data };
    };
    const own = ["#4fa85c"];
    // The Merc's cream yellow, lit as it is, and a white speck: remnants.
    expect(sourceRemnants(skin([247, 232, 171], 255), own)).toEqual({ count: 4, at: [30, 30] });
    expect(sourceRemnants(skin([235, 235, 230], 255), own).count).toBe(4);
    // Its own stripe's green, a lamp self-lit, a dark panel line: none.
    expect(sourceRemnants(skin([79, 168, 92], 255), own).count).toBe(0);
    expect(sourceRemnants(skin([247, 232, 171], 0), own).count).toBe(0);
    expect(sourceRemnants(skin([90, 40, 20], 255), own).count).toBe(0);
    // A white part the source keeps lit (a bumper's lip): its edges and its corner amid the paint are not specks.
    expect(sourceRemnants(skin([235, 235, 230], 255, true), own).count).toBe(0);
  });
});
