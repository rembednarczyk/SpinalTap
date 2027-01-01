// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
// @ts-expect-error The engine is typed for the browser; the test inflates the skins in Node.
import { inflateSync } from "node:zlib";
import { TESSEN_HOVER, VEHICLE_MODELS, VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { hexRgb, parseCityKit } from "../src/renderer/city-kit-data";
import { kitUvs, parseCityProps, swatchAt } from "../src/renderer/city-props";
import { FACTION_COLORS } from "../src/renderer/faction-colors";
import { placeTemplate } from "../src/renderer/vehicle-closeups";
import { BEACON_PERIOD, HOVER_BOB, bobOf, darkLamp, hoverFx } from "../src/renderer/vehicle-hover-fx";
import { type VehicleTemplate, closeUpTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";
import { decodePng } from "./png-rgba";
import { paintGrey } from "./skin-probes";
import { glbExtras, normalsOff } from "./vehicle-probes";

/**
 * Tessen's patrol car on repulsors (ADR-0116 stage 2): Karol Miklas's Merc Hovercar baked as `veh-tessen`
 * (`tools/city_vehicle_hover.py`), its pods where the physics' repulsors push (`TESSEN_HOVER`: the drawing and the
 * body of one shape), its versions within their budgets and the body's box, Tessen's navy and lights, the bar's
 * halves flashing in turn and the car bobbing, all the renderer's. Positions as a template's: front +z, x as the
 * core's (to the driver's right), y up from the ground under the hovering car.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const near = parseCityProps(bytesOf("vehicles/veh-tessen.glb"));
const hiBytes = bytesOf("vehicles/veh-tessen-hi.glb");
const hi = parseCityProps(hiBytes);
const TESSEN = VEHICLE_VARIANTS["tessen-hover"][0]!;
const inflate = inflateSync as (bytes: Uint8Array) => Uint8Array;

/** The box of a template's vertices `first`.. `first + count` (all by default). */
const box = (t: VehicleTemplate, first = 0, count = t.vertexCount) => {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let v = first; v < first + count; v++) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k]!, t.positions[3 * v + k]!);
      hi[k] = Math.max(hi[k]!, t.positions[3 * v + k]!);
    }
  }
  return { lo, hi };
};

const tris = (key: string): number => (near.models.get(key) ?? hi.models.get(key))!.indices.length / 3;

describe("Tessen's patrol car (ADR-0116 stage 2)", () => {
  it("is the patrol car's look alone: no civilian body wears it", () => {
    expect(VEHICLE_VARIANTS["tessen-hover"].map((v) => v.key)).toEqual(["veh-tessen"]);
    for (const model of VEHICLE_MODELS) expect(VEHICLE_VARIANTS[model].some((v) => v.key === "veh-tessen"), model).toBe(false);
    expect(pickVariant("tessen-hover", 7, (k) => near.models.has(k))?.key).toBe("veh-tessen");
  });

  it("has its near, phone and far versions and its close-up within their budgets", () => {
    expect(tris("veh-tessen")).toBeLessThanOrEqual(2500);
    expect(tris("veh-tessen-lite")).toBeLessThanOrEqual(350);
    expect(tris("veh-tessen-far")).toBeLessThanOrEqual(150);
    expect(tris("veh-tessen-hi")).toBeLessThanOrEqual(12000);
    expect(near.models.get("veh-tessen")!.closeUp).toBe("veh-tessen-hi");
    expect(hi.models.get("veh-tessen-hi")!.skin).toBe("veh-tessen");
    expect(hi.skins?.has("veh-tessen")).toBe(true);
  });

  it("fits every version in the body's box, its pods' undersides on the hover", () => {
    const size = VEHICLE_SIZE["tessen-hover"];
    const look = { data: near, uvs: kitUvs(near, kit) };
    for (const lite of [false, true]) {
      const t = vehicleTemplates(kit, "tessen-hover", 0, { props: look, variant: TESSEN, lite })!;
      for (const v of [t.near, t.far]) {
        const { lo, hi: top } = box(v);
        expect(top[0]! - lo[0]!).toBeCloseTo(size.width, 1);
        expect(top[2]! - lo[2]!).toBeCloseTo(size.length, 1);
        // Its roof (and the bar's top) no higher than the body's, its lowest the pods' undersides.
        expect(top[1]!).toBeLessThanOrEqual(size.height + 0.005);
        expect(lo[1]!).toBeCloseTo(TESSEN_HOVER.repulsors.hover, 1);
      }
    }
  });

  it("draws its pods where the physics' repulsors push (TESSEN_HOVER)", () => {
    const t = closeUpTemplate(kit, hi, "veh-tessen-hi", "tessen-hover", 0, TESSEN.livery)!;
    const pods = glbExtras(hiBytes, "veh-tessen-hi").pods as { first: number; count: number }[];
    expect(pods).toHaveLength(4);
    pods.forEach((p, i) => {
      const spec = TESSEN_HOVER.repulsors.pods[i]!;
      const { lo } = box(t, p.first, p.count);
      // The pod's foot: its vertices within 10 cm of its lowest (its rings lean out above it).
      const foot = { lo: [Infinity, 0, Infinity], hi: [-Infinity, 0, -Infinity] };
      for (let v = p.first; v < p.first + p.count; v++) {
        if (t.positions[3 * v + 1]! > lo[1]! + 0.1) continue;
        for (const k of [0, 2]) {
          foot.lo[k] = Math.min(foot.lo[k]!, t.positions[3 * v + k]!);
          foot.hi[k] = Math.max(foot.hi[k]!, t.positions[3 * v + k]!);
        }
      }
      expect(Math.abs((foot.lo[0]! + foot.hi[0]!) / 2 - spec.x), `pod ${i} across`).toBeLessThan(0.03);
      expect(Math.abs((foot.lo[2]! + foot.hi[2]!) / 2 - spec.z), `pod ${i} along`).toBeLessThan(0.03);
      expect(Math.abs(lo[1]! - TESSEN_HOVER.repulsors.hover), `pod ${i} underside`).toBeLessThan(0.015);
    });
  });

  it("wears Tessen's navy as the street's cars wear their paint, in every version and in the close-up", () => {
    // The paint as seen, as a civilian's `PAINTS`: not a tint worked out to give the navy's albedo, which the light
    // and the outline brighten 1.3-1.7 times (the verifier of #1378).
    expect(TESSEN.livery?.paint).toBe(FACTION_COLORS.tessen);
    // The files keep the light's headroom as the other cars' do: the close-up's skin's body grey as the Porsche's
    // (`city_vehicle_skin.BODY`, 0.6), the near versions' paint swatch the palette's own.
    const porsche = parseCityProps(bytesOf("vehicles/veh-porsche-hi.glb")).skins!.get("veh-porsche")!;
    const grey = paintGrey(decodePng(hi.skins!.get("veh-tessen")!.color, inflate));
    expect(grey).toBeCloseTo(0.6, 1);
    expect(Math.abs(grey - paintGrey(decodePng(porsche.color, inflate)))).toBeLessThan(0.05);
    const look = { data: near, uvs: kitUvs(near, kit) };
    for (const paint of [0, 3]) {
      const t = vehicleTemplates(kit, "tessen-hover", paint, { props: look, variant: TESSEN })!;
      const c = closeUpTemplate(kit, hi, "veh-tessen-hi", "tessen-hover", paint, TESSEN.livery)!;
      const tint = hexRgb(FACTION_COLORS.tessen!);
      const same = (a: Float32Array, at: number) => [0, 1, 2].every((k) => Math.abs(a[at + k]! - tint[k]!) < 1e-6);
      expect(same(c.colors, 0)).toBe(true);
      const m = near.models.get("veh-tessen")!;
      let painted = 0;
      for (let v = 0; v < m.uvs.length / 2; v++) {
        const swatch = near.swatches[swatchAt(near, m.uvs[2 * v]!, m.uvs[2 * v + 1]!)];
        if (swatch?.name !== "paint") continue;
        painted++;
        expect(swatch.color.toLowerCase()).toBe("#c8ccd4");
        expect(same(t.near.colors, 4 * v), `vertex ${v}`).toBe(true);
      }
      expect(painted).toBeGreaterThan(100);
    }
  });

  it("keeps the source's white parts whole in its close-up's skin: the front bumper's lip, its corners, the sills", () => {
    // Each part's box in the skin's texels (2048; the source's 1024 twice) and its mirror's: the share of its texels
    // lit as they are and bright (the white the source paints them). The paint grown into one of them (#1378) left
    // the lip's right half 0.13 to its left's 0.33, the corners 0.03-0.04 and the sills none.
    const skin = decodePng(hi.skins!.get("veh-tessen")!.color, inflate);
    const lit = ([x0, y0, x1, y1]: readonly number[]) => {
      let n = 0;
      for (let y = y0!; y < y1!; y++) {
        for (let x = x0!; x < x1!; x++) {
          const i = 4 * (y * skin.width + x);
          if (skin.data[i + 3] === 255 && Math.max(skin.data[i]!, skin.data[i + 1]!, skin.data[i + 2]!) > 0.6 * 255) n++;
        }
      }
      return n / ((x1! - x0!) * (y1! - y0!));
    };
    const parts = [
      { name: "lip", least: 0.3, boxes: [[340, 36, 630, 110], [630, 36, 920, 110]] },
      { name: "corner", least: 0.6, boxes: [[60, 320, 112, 404], [1130, 320, 1180, 404]] },
      { name: "sill", least: 0.6, boxes: [[60, 750, 92, 1242], [1150, 696, 1182, 1234]] },
    ];
    for (const { name, least, boxes } of parts) {
      const [a, b] = boxes.map(lit) as [number, number];
      expect(Math.min(a, b), name).toBeGreaterThan(least);
      expect(Math.abs(a - b), `${name}: its mirror's`).toBeLessThan(0.06);
    }
  });

  it("flashes its bar's halves in turn near and close up, its far version's bar shining whole", () => {
    const look = { data: near, uvs: kitUvs(near, kit) };
    const t = vehicleTemplates(kit, "tessen-hover", 0, { props: look, variant: TESSEN })!;
    const c = closeUpTemplate(kit, hi, "veh-tessen-hi", "tessen-hover", 0, TESSEN.livery)!;
    expect(t.far.beacon).toBeUndefined();
    for (const v of [t.near, c]) {
      const b = v.beacon!;
      expect(b.red[1]).toBeGreaterThan(0);
      expect(b.cyan[0]).toBe(b.red[0] + b.red[1]);
      const pos = new Float32Array(v.positions.length);
      const nor = new Float32Array(v.positions.length);
      const tr = { position: { x: 10, y: 0, z: -4 }, yaw: 0.3, pitch: 0, speed: 0 };
      // The red half lit, the cyan one folded into a point, then the other way round.
      expect(darkLamp(0)).toBe("cyan");
      expect(darkLamp(BEACON_PERIOD * 0.75)).toBe("red");
      for (const dark of ["cyan", "red"] as const) {
        placeTemplate(v, pos, nor, 0, tr, dark);
        const span = (lamp: "red" | "cyan") => {
          const [first, count] = b[lamp];
          const xs = Array.from({ length: count }, (_, i) => pos[3 * (first + i)]!);
          return Math.max(...xs) - Math.min(...xs);
        };
        expect(span(dark)).toBe(0);
        expect(span(dark === "red" ? "cyan" : "red")).toBeGreaterThan(0.2);
      }
    }
  });

  // The user's decision of 17.12 (the 930's close-up shredded, Tessen's by the same lane): its normals its decimated
  // faces' (Blender), not the source's carried through meshoptimizer's collapses (551 of 11 351 before).
  it("shades its close-up by its own faces: no corner's normal far off its triangle", () => {
    expect(normalsOff(hi.models.get("veh-tessen-hi")!), "triangles with a corner's normal over 60 degrees off the face").toBeLessThanOrEqual(12);
  });

  it("bobs ±3 cm in a phase of its own, the simulation's transform untouched", () => {
    const tr = { position: { x: 1, y: 2, z: 3 }, yaw: 0, pitch: 0, speed: 0 };
    const ys = Array.from({ length: 64 }, (_, i) => hoverFx(17, tr, true, i * 0.05).tr.position.y - 2);
    expect(Math.max(...ys)).toBeLessThanOrEqual(HOVER_BOB + 1e-9);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(HOVER_BOB);
    // A row of them out of step: their bobs at one moment spread over most of the swing.
    const row = Array.from({ length: 8 }, (_, id) => bobOf(id + 1, 0));
    expect(Math.max(...row) - Math.min(...row)).toBeGreaterThan(HOVER_BOB);
    expect(tr.position.y).toBe(2);
    expect(hoverFx(17, tr, false, 1)).toEqual({ tr, dark: null });
  });
});
