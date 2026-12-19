// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { CYBER_HOVER, VEHICLE_MODELS, VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { kitUvs, parseCityProps } from "../src/renderer/city-props";
import { vehicleTemplates } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";

/**
 * The civilian hovercar (ADR-0116 stage 7a): Karol Miklas's Cyberpunk Hovercar baked as `veh-cyber`
 * (`tools/city_vehicle_cyber.py`) from 87 thousand triangles into the phone's budgets, its three rings' undersides on the
 * hover of `CYBER_HOVER` where the physics' repulsors push.
 */
const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const file = parseCityProps(bytesOf("vehicles/veh-cyber.glb"));
const model = (key: string) => file.models.get(key)!;
const tris = (key: string): number => model(key).indices.length / 3;

/** The lowest point of a model within `r` m of (x, z) across and along. */
const lowestAt = (key: string, x: number, z: number, r = 0.25): number => {
  const p = model(key).positions;
  let low = Infinity;
  for (let v = 0; v < p.length; v += 3) if (Math.hypot(p[v]! - x, p[v + 2]! - z) < r) low = Math.min(low, p[v + 1]!);
  return low;
};

describe("the civilian hovercar's look (ADR-0116 stage 7a)", () => {
  it("is the hovercar's look alone, and its body wears no other", () => {
    expect(VEHICLE_VARIANTS["cyber-hover"].map((v) => v.key)).toEqual(["veh-cyber"]);
    for (const m of [...VEHICLE_MODELS, "tessen-hover" as const]) expect(VEHICLE_VARIANTS[m].some((v) => v.key === "veh-cyber"), m).toBe(false);
    expect(pickVariant("cyber-hover", 7, (k) => file.models.has(k))?.key).toBe("veh-cyber");
  });

  it("has its near, phone and far versions within the street cars' budgets", () => {
    expect(tris("veh-cyber")).toBeLessThanOrEqual(2500);
    expect(tris("veh-cyber-lite")).toBeLessThanOrEqual(350);
    expect(tris("veh-cyber-far")).toBeLessThanOrEqual(150);
    expect(tris("veh-cyber")).toBeGreaterThan(2000);
  });

  it("is as long and as wide as its body, and no taller", () => {
    const size = VEHICLE_SIZE["cyber-hover"];
    for (const key of ["veh-cyber", "veh-cyber-lite", "veh-cyber-far"]) {
      expect(model(key).size.z, key).toBeCloseTo(size.length, 2);
      expect(model(key).size.x, key).toBeLessThanOrEqual(size.width + 0.01);
    }
    expect(model("veh-cyber").size.x).toBeCloseTo(size.width, 1);
    expect(model("veh-cyber").size.y + CYBER_HOVER.repulsors.hover).toBeCloseTo(size.height, 1);
  });

  // G-1625: the phone's version, 1.93 m wide and 3 cm off the middle (its rings' hoops alone, the tyres round them left
  // out), was stretched to the body's 2.14 m by its own width: its side at 1.10 m, past the body's 1.09 m.
  it("draws its phone version in the near one's frame, no wider than the near one", () => {
    const kit = parseCityKit(bytesOf("city-kit.glb"));
    const props = { data: file, uvs: kitUvs(file, kit) };
    const variant = VEHICLE_VARIANTS["cyber-hover"][0]!;
    const across = (lite: boolean) => {
      const p = vehicleTemplates(kit, "cyber-hover", 0, { props, variant, lite })!.near.positions;
      return Math.max(...p.filter((_, i) => i % 3 === 0).map(Math.abs));
    };
    expect(across(true)).toBeLessThanOrEqual(across(false));
    expect(across(true)).toBeLessThanOrEqual(VEHICLE_SIZE["cyber-hover"].width / 2);
  });

  it("has its rings' undersides on the hover where the repulsors push, near and on the phone", () => {
    // The parsed model's z is the file's turned (glTF's right hand into Babylon's left): the nose's ring at -z here.
    const { pods, hover } = CYBER_HOVER.repulsors;
    for (const p of pods) expect(Math.abs(lowestAt("veh-cyber", p.x, -p.z) - hover), `near ${p.x} ${p.z}`).toBeLessThan(0.03);
    // The phone's rings are their lit hoops alone, the tyre round them left out: their undersides some 6 cm higher.
    for (const p of pods) expect(Math.abs(lowestAt("veh-cyber-lite", p.x, -p.z) - hover - 0.06), `phone ${p.x} ${p.z}`).toBeLessThan(0.03);
    // Nothing of the body hangs lower than the rings.
    expect(Math.min(...model("veh-cyber").positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(hover - 0.01);
  });
});
