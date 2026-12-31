import type { ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { isClinicDoor } from "../src/renderer/clinic-door";
import { isClinicSign } from "../src/renderer/clinic-sign";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";

/** The pieces of the ornament on the fronts of 2077 (ADR-0143 P3a-3 c): how much there is of them all, and which door and sign of the game are the clinic's. */

describe("the mesh of the fronts", () => {
  const { fronts, over } = clinicCell();
  /** Its triangles, how many square metres they have, and their middle (world m along x, up, along z), each triangle by its area. */
  const measured = (lite: boolean): string[] => fronts.map((c) => {
    const s = new MeshSink();
    planFacade2077(s, c.f, lite, over);
    const p = (i: number): number[] => [0, 1, 2].map((k) => s.positions[3 * i + k]!);
    let area = 0;
    const middle = [0, 0, 0];
    for (let t = 0; t < s.indices.length; t += 3) {
      const [a, b, d] = [p(s.indices[t]!), p(s.indices[t + 1]!), p(s.indices[t + 2]!)] as [number[], number[], number[]];
      const [u, v] = [b, d].map((q) => q.map((x, k) => x - a[k]!)) as [number[], number[]];
      const own = Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
      area += own;
      middle.forEach((_, k) => (middle[k]! += (own * (a[k]! + b[k]! + d[k]!)) / 3));
    }
    return `${c.d.id} ${s.indices.length / 3} tri ${area.toFixed(2)} m2 at ${middle.map((x) => (x / area).toFixed(2)).join(" ")}`;
  });

  // A piece lost, moved or grown shows here; when the drawing is changed on purpose, look at the pictures first.
  it("is as it was looked at, near", () => {
    expect(measured(false)).toMatchInlineSnapshot(`
      [
        "w67499295 1346 tri 207.70 m2 at 271.12 10.20 -53.23",
        "w67499280 2330 tri 218.95 m2 at 282.47 8.41 -63.88",
        "w67499283 1400 tri 258.67 m2 at 298.72 10.37 -62.18",
        "w67499274 838 tri 116.02 m2 at 306.76 8.99 -69.86",
        "w67499276 804 tri 171.12 m2 at 313.44 9.27 -67.85",
        "w67499277 2872 tri 169.21 m2 at 322.50 8.03 -72.68",
        "w67499278 919 tri 228.01 m2 at 334.60 7.10 -64.59",
        "w67498732 1656 tri 265.87 m2 at 358.87 5.65 -78.59",
        "w67504364 1812 tri 347.91 m2 at 272.20 9.91 -88.05",
        "w66330642 1200 tri 181.07 m2 at 297.13 9.03 -95.93",
        "w66330644 2646 tri 330.77 m2 at 314.51 8.89 -96.27",
        "w66330638 1240 tri 337.94 m2 at 328.71 10.50 -107.22",
        "w67498760 2609 tri 421.54 m2 at 351.63 8.97 -104.78",
        "r1156579 700 tri 215.35 m2 at 369.93 8.50 -114.85",
      ]
    `);
  });
  it("is as it was looked at, on a phone", () => {
    expect(measured(true)).toMatchInlineSnapshot(`
      [
        "w67499295 310 tri 164.59 m2 at 271.74 10.71 -50.86",
        "w67499280 224 tri 122.71 m2 at 283.01 9.55 -62.62",
        "w67499283 183 tri 189.62 m2 at 299.32 11.59 -59.48",
        "w67499274 138 tri 55.60 m2 at 307.14 10.75 -67.90",
        "w67499276 158 tri 130.23 m2 at 313.40 10.30 -66.42",
        "w67499277 535 tri 96.50 m2 at 322.81 9.14 -72.70",
        "w67499278 248 tri 174.03 m2 at 335.33 7.82 -62.30",
        "w67498732 322 tri 164.50 m2 at 358.70 6.90 -76.33",
        "w67504364 148 tri 165.91 m2 at 272.87 11.81 -91.43",
        "w66330642 152 tri 119.85 m2 at 296.20 10.12 -97.83",
        "w66330644 298 tri 194.74 m2 at 314.20 10.69 -97.94",
        "w66330638 94 tri 241.17 m2 at 328.12 11.30 -112.09",
        "w67498760 217 tri 294.41 m2 at 351.01 10.28 -106.45",
        "r1156579 169 tri 160.51 m2 at 369.04 9.73 -117.86",
      ]
    `);
  });
});

describe("what of the game's is the clinic's", () => {
  type Of<K> = Extract<ViewDescriptor, { kind: K }>;
  it("is the plate of glass of its size in its place, no other", () => {
    const door = (material: string, x: number, z: number, wide = 1.6, high = 2.6): boolean => isClinicDoor({ kind: "block", material, size: { x: wide, y: high, z: 0.08 } } as Of<"block">, { x, z });
    expect(door("glass", 321.4, -72.35)).toBe(true);
    expect(door("concrete", 321.4, -72.35)).toBe(false);
    expect([door("glass", 323.3, -72.35), door("glass", 323.5, -72.35)]).toEqual([true, false]);
    expect([door("glass", 321.4, -71.9), door("glass", 321.4, -71.8)]).toEqual([true, false]);
    expect([door("glass", 321.4, -72.35, 1.62), door("glass", 321.4, -72.35, 1.6, 2.62)]).toEqual([false, false]);
  });

  it("is KLINIKA over the street", () => {
    const sign = (label: string, facing: string): boolean => isClinicSign({ kind: "neon", label, facing } as Of<"neon">);
    expect([sign("KLINIKA", "z-"), sign("RAMEN", "z-"), sign("KLINIKA", "z+")]).toEqual([true, false, false]);
  });
});
