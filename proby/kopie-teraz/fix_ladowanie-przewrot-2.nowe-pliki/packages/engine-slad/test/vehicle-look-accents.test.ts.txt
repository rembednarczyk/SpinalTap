// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type KitModel, hexRgb, parseCityKit } from "../src/renderer/city-kit-data";
import { type CityProps, kitUvs, parseCityProps, swatchAt } from "../src/renderer/city-props";
import { FACTION_COLORS } from "../src/renderer/faction-colors";
import { vehicleTemplates } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";

/**
 * The Porsche 930's Lublin 2077 accents (the user's decision of 4.12, "porsche dostaje cyberpunkowe akcenty",
 * ADR-0058): a restomod, its shape the source's, the accents in its own files' skin and palette (no mesh and no draw
 * call of their own), in every version: LED strips along the sills and the spoiler's trailing edge, lit number plates,
 * the faction's stripe along the sides in Hebi's green, and in the close-up the dashboard's navigation screen.
 * Positions as parsed: Babylon's, the file's z negated (the car's front at -z), its +x the game's left.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const porsche = parseCityProps(bytesOf("vehicles/veh-porsche.glb"));
const porscheHi = parseCityProps(bytesOf("vehicles/veh-porsche-hi.glb")).models.get("veh-porsche-hi")!;
const datsun = parseCityProps(bytesOf("vehicles/veh-datsun.glb"));

interface Tri {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly u: number;
  readonly v: number;
}

/** Each triangle's middle and its UVs' middle. */
const triangles = (m: KitModel): Tri[] => {
  const out: Tri[] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const t = { x: 0, y: 0, z: 0, u: 0, v: 0 };
    for (let k = 0; k < 3; k++) {
      const a = m.indices[i + k]!;
      t.x += m.positions[3 * a]! / 3;
      t.y += m.positions[3 * a + 1]! / 3;
      t.z += m.positions[3 * a + 2]! / 3;
      t.u += m.uvs[2 * a]! / 3;
      t.v += m.uvs[2 * a + 1]! / 3;
    }
    out.push(t);
  }
  return out;
};

/** The triangles of a palette model on a swatch. */
const onSwatch = (file: CityProps, key: string, swatch: string): Tri[] =>
  triangles(file.models.get(key)!).filter((t) => file.swatches[swatchAt(file, t.u, t.v)]?.name === swatch);

/** The close-up's triangles in a cell of its skin (`tools/city_vehicle_look_table.py`: x, y, w, h of 1024 texels). */
const inCell = (cell: readonly [number, number, number, number]): Tri[] => {
  const [x, y, w, h] = cell.map((c) => c / 1024) as [number, number, number, number];
  return triangles(porscheHi).filter((t) => t.u >= x && t.u < x + w && t.v >= y && t.v < y + h);
};

/** The corners (x, y) of the close-up's triangles in a cell, each triangle's by its UVs' middle. */
const cornersIn = (cell: readonly [number, number, number, number]): [number, number][] => {
  const [x, y, w, h] = cell.map((c) => c / 1024) as [number, number, number, number];
  const m = porscheHi;
  const out: [number, number][] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const at = [0, 1, 2].map((k) => m.indices[i + k]!);
    const u = at.reduce((s, a) => s + m.uvs[2 * a]! / 3, 0);
    const v = at.reduce((s, a) => s + m.uvs[2 * a + 1]! / 3, 0);
    if (u >= x && u < x + w && v >= y && v < y + h) for (const a of at) out.push([m.positions[3 * a]!, m.positions[3 * a + 1]!]);
  }
  return out;
};

/** The skin's cells of the accents (`tools/city_vehicle_look_table.py`). */
const CELLS = { nav: [256, 832, 128, 80], plate: [384, 832, 128, 32], led: [384, 864, 32, 32], livery: [256, 960, 256, 64] } as const;

/** The sills' LEDs (low, on both sides), the spoiler's (over the engine lid, at the back), the plates (both ends). */
const placed = (led: readonly Tri[], plate: readonly Tri[], stripe: readonly Tri[]) => ({
  sills: [1, -1].map((s) => led.filter((t) => t.y < 0.3 && s * t.x > 0.6).length > 0),
  spoiler: led.some((t) => t.y > 0.8 && t.z > 1.6),
  plates: [1, -1].map((s) => plate.some((t) => s * t.z > 1.8)),
  stripe: [1, -1].map((s) => stripe.filter((t) => t.y > 0.3 && t.y < 0.5 && s * t.x > 0.6).length > 0),
});

describe("the Porsche 930's Lublin 2077 accents (4.12)", () => {
  it.each(["veh-porsche", "veh-porsche-lite", "veh-porsche-far"])("wears them in its palette version %s: LEDs, lit plates, the stripe", (key) => {
    const at = placed(onSwatch(porsche, key, "neon-cyan"), onSwatch(porsche, key, "win-white"), onSwatch(porsche, key, "wall"));
    expect(at).toEqual({ sills: [true, true], spoiler: true, plates: [true, true], stripe: [true, true] });
  });

  it("wears them in its close-up's skin: LEDs, lit plates, the stripe, and the dashboard's navigation screen", () => {
    expect(placed(inCell(CELLS.led), inCell(CELLS.plate), inCell(CELLS.livery))).toEqual({ sills: [true, true], spoiler: true, plates: [true, true], stripe: [true, true] });
    // The screen: in the dash's middle under the windscreen (the front at -z), its face to the cabin.
    const nav = inCell(CELLS.nav);
    expect(nav.length).toBe(2);
    for (const t of nav) {
      expect(Math.abs(t.x)).toBeLessThan(0.12);
      expect(t.y).toBeGreaterThan(0.6);
      expect(t.y).toBeLessThan(0.85);
      expect(t.z).toBeLessThan(-0.35);
      expect(t.z).toBeGreaterThan(-0.5);
    }
  });

  it("keeps the navigation screen clear of the gauges, by a centimetre at least", () => {
    // At first its corner stood 3.3 cm from the rightmost gauge's middle (radius 4.2 cm), its bezel through the drum
    // (verifier of #1366). The gauges' cell: `gauge` of the 930's skin.
    const nav = cornersIn(CELLS.nav);
    const [x0, x1] = [Math.min(...nav.map((p) => p[0])), Math.max(...nav.map((p) => p[0]))];
    const [y0, y1] = [Math.min(...nav.map((p) => p[1])), Math.max(...nav.map((p) => p[1]))];
    const gauges = cornersIn([768, 768, 128, 128]);
    expect(gauges.length).toBeGreaterThan(100);
    const inside = gauges.filter(([x, y]) => x > x0 - 0.01 && x < x1 + 0.01 && y > y0 - 0.01 && y < y1 + 0.01);
    expect(inside).toEqual([]);
  });

  it("paints its stripe in Hebi's green on every body that wears it, whatever the car's paint", () => {
    // The street gang's green, its gangers' jackets' (`GARMENT_TINT`).
    const want = hexRgb(FACTION_COLORS.hebi!);
    const wall = hexRgb(porsche.swatches.find((s) => s.name === "wall")!.color);
    const props = { data: porsche, uvs: kitUvs(porsche, kit) };
    for (const body of ["hatchback", "sedan"] as VehicleModel[]) {
      const variant = VEHICLE_VARIANTS[body].find((v) => v.key === "veh-porsche")!;
      for (const paint of [0, 3]) {
        const t = vehicleTemplates(kit, body, paint, { props, variant })!;
        const m = porsche.models.get("veh-porsche")!;
        let seen = 0;
        for (let v = 0; 2 * v < m.uvs.length; v++) {
          if (porsche.swatches[swatchAt(porsche, m.uvs[2 * v]!, m.uvs[2 * v + 1]!)]?.name !== "wall") continue;
          seen++;
          for (let k = 0; k < 3; k++) expect(Math.abs(t.near.colors[4 * v + k]! * wall[k]! - want[k]!), `${body} paint ${paint}`).toBeLessThan(2 / 255);
        }
        expect(seen).toBeGreaterThan(20);
      }
    }
  });

  it("leaves the Datsun as it is: no LED, no lit plate, no stripe", () => {
    for (const key of ["veh-datsun", "veh-datsun-lite", "veh-datsun-far"]) {
      for (const swatch of ["neon-cyan", "win-white", "wall"]) expect(onSwatch(datsun, key, swatch), `${key} ${swatch}`).toEqual([]);
    }
  });
});
