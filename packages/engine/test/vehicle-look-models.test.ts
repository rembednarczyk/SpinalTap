// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
// @ts-expect-error The engine is typed for the browser.
import { inflateSync } from "node:zlib";
import { VEHICLE_SIZE, type VehicleModel, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps, triangleCount } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { decodePng } from "./png-rgba";
import { doorFaults } from "./vehicle-door-probes";
import { openRays, pillarSlivers, seatFaults, windowHits } from "./vehicle-probes";

/**
 * The models of the looks with files of their own (ADR-0058, user's decision of 4.12 "option 3"), each held to
 * the same measure: `city/vehicles/<look>.glb` (near, phone, far on the props' palette, fitted to its body) and
 * `<look>-hi.glb` (some 12 thousand triangles on its own skin of 2048 texels, four wheels on the ground, the driver's door, the
 * seat's room where the simulation seats her, a closed cabin, the door lined so its window is clear). Lionsharp
 * Studios' Porsche 911 930 Turbo on the hatchback's body, Karol Miklas's Datsun 240K GT on its own (`datsun`, 4.12).
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
/** A PNG's width (its IHDR's first field). */
const pngSide = (png: Uint8Array): number => new DataView(png.buffer, png.byteOffset + 16, 4).getUint32(0);
const vehicleProps = parseCityProps(bytesOf("vehicle-props.glb"));

interface Look {
  readonly key: string;
  readonly name: string;
  readonly body: VehicleModel;
  /** The bodies that wear it (`VEHICLE_VARIANTS`): its close-up stretched to each, the driver seated in each. */
  readonly bodies: readonly VehicleModel[];
  readonly credit: string;
  /** The real car's width (m): its own body's within 3 %, and every body that wears it (the Datsun on the sedan's was 12 % over). */
  readonly realWidth: number;
  /** Its height: the real car's (m), within a few centimetres. */
  readonly height: readonly [number, number];
  /**
   * Its phone's version over this (m): a look's own, its roof's crown flattened to 350 triangles by as much as it is
   * measured (verifier of PR #1352: one threshold for both, 7 cm under the lowest, let the 930's fall to 1.03 m).
   */
  readonly liteHeight: number;
  /** Its axles apart at least (m): the real car's wheelbase on the fitted body. */
  readonly wheelbase: number;
  /**
   * The close-up's file under this (bytes): its skin of the source's textures, or of flat cells. The decision of 4.12
   * (some 12 thousand triangles, a skin of 2048 texels) lets it grow, measured, by 10 % at most over the bake.
   */
  readonly hiBytes: number;
  /** Its skin's colour texture over this (bytes): the source's textures, or cells of flat colour. */
  readonly skinBytes: number;
  /** Its headlights' self-lit cell of the skin (`lamp` in `tools/city_vehicle_look_table.py`): x, y, w, h of 1024 texels. */
  readonly lampCell: readonly [number, number, number, number];
  /** No triangle of that cell under this (m): its lit lamps' foot, the bumper below (the 930's indicators from 0.38 m). */
  readonly litFrom: number;
  /**
   * Its close-up's normals its decimated faces' (Blender, `hi.blender` in the look's table, 17.12): at most this many
   * triangles with a corner's normal over 60 degrees off its face (by meshoptimizer, the source's normals carried
   * through: the 930's 2247 of 11 350, the Datsun's 2761 of 11 383).
   */
  readonly normalsOff: number;
}

const LOOKS: readonly Look[] = [
  // The 930: 1.31 m high on 4.29 m (stretched up from 1.21 m in proportion), wheelbase 2.27 m; its phone's 1.277 m.
  { key: "veh-porsche", name: "Porsche 930", body: "hatchback", bodies: ["hatchback", "sedan"], credit: "sketchfab-porsche-911-930-turbo", realWidth: 1.775, height: [1.1, Number.POSITIVE_INFINITY], liteHeight: 1.1, wheelbase: 2.0, hiBytes: 2600 * 1024, skinBytes: 1_500_000, lampCell: [0, 512, 256, 256], litFrom: 0.34, normalsOff: 12 },
  // The 240K GT (Skyline C110 hardtop): 1.63 m wide and 1.375 m high on 4.46 m, wheelbase 2.61 m, on its own body
  // (4.12; on the sedan's 1.82 x 4.5 m before, 2.63 m between its axles); its phone's 1.36 m, its roof's crown kept
  // (`lite_height`; 1.284 m before, 8 cm lower).
  { key: "veh-datsun", name: "Datsun 240K GT", body: "datsun", bodies: ["datsun"], credit: "sketchfab-datsun-240k-gt", realWidth: 1.63, height: [1.33, 1.4], liteHeight: 1.33, wheelbase: 2.55, hiBytes: 580 * 1024, skinBytes: 100_000, lampCell: [576, 256, 64, 64], litFrom: 0.4, normalsOff: 12 },
];

describe.each(LOOKS)("the $name's files (4.12)", (look) => {
  const nearBytes = bytesOf(`vehicles/${look.key}.glb`);
  const hiBytes = bytesOf(`vehicles/${look.key}-hi.glb`);
  const near = parseCityProps(nearBytes);
  const hiFile = parseCityProps(hiBytes);
  const hiKey = `${look.key}-hi`;
  const template = (body: VehicleModel = look.body) => closeUpTemplate(kit, hiFile, hiKey, body, 0)!;
  const seat = driverSeat(vehicleSpec(look.body));
  const seatIn = (body: VehicleModel) => driverSeat(vehicleSpec(body));

  it("is on the props' palette with its near, phone and far versions fitted to its body, light and credited", () => {
    expect(near.swatches).toEqual(vehicleProps.swatches);
    const size = VEHICLE_SIZE[look.body];
    for (const [k, cap] of [[look.key, 2500], [`${look.key}-lite`, 350], [`${look.key}-far`, 200]] as const) {
      const m = near.models.get(k)!;
      expect(m, k).toBeDefined();
      expect(triangleCount(m), k).toBeLessThanOrEqual(cap);
      expect(m.size.x, k).toBeCloseTo(size.width, 2);
      expect(m.size.z, k).toBeCloseTo(size.length, 2);
      // As high as the real car, under the body's; the phone's version over its own threshold.
      expect(m.size.y, k).toBeGreaterThan(k.endsWith("-lite") ? look.liteHeight : look.height[0]);
      expect(m.size.y, k).toBeLessThanOrEqual(Math.min(look.height[1], size.height));
    }
    expect(near.models.get(look.key)!.closeUp).toBe(hiKey);
    // Its file comes with the props; its close-up's (its skin, 2048 texels square) only near one.
    expect(nearBytes.byteLength).toBeLessThan(256 * 1024);
    expect(hiBytes.byteLength).toBeLessThan(look.hiBytes);
    for (const b of [nearBytes, hiBytes]) {
      const json = new TextDecoder().decode(new Uint8Array(b, 20, new DataView(b, 12, 4).getUint32(0, true)));
      expect(json).toContain(`"credit":"${look.credit}"`);
    }
  });

  // The user's decision of 4.12: the Datsun 240K GT was 1.82 m wide on the sedan's body, the real car 1.63 m. Its
  // files are as wide as its own body, the engine stretches none of its versions across (`propsVehicle`: the body's
  // width over the model's), and what she bumps into is where its widest point shows.
  it("is as wide as its body on every version, unstretched by the engine, its body as wide as the real car", () => {
    expect(Math.abs(VEHICLE_SIZE[look.body].width / look.realWidth - 1)).toBeLessThan(0.03);
    const models = [look.key, `${look.key}-lite`, `${look.key}-far`].map((k) => near.models.get(k)!);
    for (const m of [...models, hiFile.models.get(hiKey)!]) {
      expect(VEHICLE_SIZE[look.body].width / m.size.x, m.key).toBeCloseTo(1, 2);
      expect(VEHICLE_SIZE[look.body].length / m.size.z, m.key).toBeCloseTo(1, 2);
    }
    for (const body of look.bodies) {
      expect(Math.abs(VEHICLE_SIZE[body].width / look.realWidth - 1), body).toBeLessThan(0.03);
      const t = template(body);
      let wide = 0;
      for (let i = 0; i < t.positions.length; i += 3) wide = Math.max(wide, Math.abs(t.positions[i]!));
      expect(wide * 2, body).toBeCloseTo(vehicleSpec(body).half.x * 2, 2);
    }
  });

  it("has a close-up of some 12 thousand triangles on its own skin of 2048 texels, its four wheels on the ground and its driver's door", () => {
    const hi = hiFile.models.get(hiKey)!;
    // The decision of 4.12: some 12 thousand triangles (at first some 2500; the sports car's is whole, 11.4 thousand).
    expect(triangleCount(hi)).toBeGreaterThan(10_000);
    expect(triangleCount(hi)).toBeLessThanOrEqual(12_000);
    expect(hi.skin).toBe(look.key);
    const skin = hiFile.skins!.get(look.key)!;
    expect(skin.color.length).toBeGreaterThan(look.skinBytes);
    // Its skin at 2048 texels square (at first 1024), its glow (the lamps', blurred by the glow layer) at 1024.
    expect(pngSide(skin.color)).toBe(2048);
    expect(pngSide(skin.glow!)).toBe(1024);
    expect(new Set(Array.from(hi.uvs, (u) => Math.round(u * 1000))).size).toBeGreaterThan(300);
    expect(hi.wheels).toHaveLength(4);
    const t = template();
    expect(t.wheels).toHaveLength(4);
    for (const w of t.wheels!) {
      expect(w.axle.y - w.ry, "on the ground").toBeLessThan(0.02);
      // Round, straight ahead (the sources' front wheels steered, rebuilt in their arches).
      expect(w.rz / w.ry).toBeCloseTo(1, 1);
    }
    // Front and rear axles apart as the real car's, left and right alike, each pair on one axle.
    const zs = t.wheels!.map((w) => w.axle.z).sort((a, b) => a - b);
    expect(zs[3]! - zs[0]!).toBeGreaterThan(look.wheelbase);
    expect(Math.abs(t.wheels![0]!.axle.x + t.wheels![1]!.axle.x)).toBeLessThan(0.02);
    expect(Math.abs(t.wheels![0]!.axle.z - t.wheels![1]!.axle.z)).toBeLessThan(0.02);
    expect(Math.abs(t.wheels![2]!.axle.z - t.wheels![3]!.axle.z)).toBeLessThan(0.02);
    expect(t.door).toBeDefined();
    expect(t.door!.count).toBeGreaterThan(50);
  });

  // On each body that wears it: the 930's close-up, baked on the hatchback's 4.1 m, is stretched 1.0976 times up and
  // along on the sedan's 4.5 m, its cushion's front with it (0.26 m, 7 cm under her hips, verifier of PR #1352).
  it("seats the driver where the simulation does on each body that wears it: the floor under her, her seat under her hips, no part up to her chest, the roof over her head", () => {
    for (const body of look.bodies) expect(seatFaults(template(body), seatIn(body)), body).toEqual([]);
  });

  it("closes its cabin on each body that wears it: from the driver's eye, down all round and up, a face turned to her (the road never through the floor)", () => {
    for (const body of look.bodies) expect(openRays(template(body), seatIn(body)), `${body}: rays out of the cabin with no face turned to the eye`).toEqual([]);
  });

  // The coordinator's review of 4.12: the first close-up of 12 thousand triangles stood loose black slivers of the door's
  // frame's lining in the windscreen's corner, with slits of street between them and the pillar.
  it("shows its A-pillar whole from the driver's eye on each body that wears it: no loose sliver, no slit of street in it", () => {
    for (const body of look.bodies) expect(pillarSlivers(template(body), seatIn(body)), body).toEqual([]);
  });

  // The user's decision of 6.12: the 930's door had strips of its wing, sill and quarter cut into it along a box
  // (three, along some 1 m of cut), the 240K's door's front stayed on the body, and the 930's card stood 16-20 cm out
  // of its door's leaning rear edge. The door is the source's own door's pieces (`city_vehicle_doors`, own mode).
  it("cuts its driver's door along the car's own line on each body that wears it: no strip of the body on it, its opening and its card clear of paint and street, its outline the side's", () => {
    const skin = decodePng(hiFile.skins!.get(look.key)!.color, inflateSync);
    for (const body of look.bodies) expect(doorFaults(template(body), skin, seatIn(body)), body).toEqual({ strips: [], opening: [], card: [], shape: [] });
  });

  // The verifier's review of #1361: the 930's fog lamps' chrome reflectors (some 10 triangles a side, 0.23-0.31 m up)
  // came through the close-up's smaller speck on the headlights' self-lit cell, two white blotches under its bumper by
  // night, grey by day. The small lamps are the windows' dark glass, their reflectors with them.
  it("lights its lamps' glass only at its lamps: no triangle of its headlights' self-lit cell down in its bumper", () => {
    const hi = hiFile.models.get(hiKey)!;
    const [cx, cy, cw, ch] = look.lampCell.map((v) => v / 1024) as [number, number, number, number];
    const low: number[] = [];
    for (let i = 0; i < hi.indices.length; i += 3) {
      let u = 0;
      let v = 0;
      let y = 0;
      for (let k = 0; k < 3; k++) {
        const a = hi.indices[i + k]!;
        u += hi.uvs[2 * a]! / 3;
        v += hi.uvs[2 * a + 1]! / 3;
        y += hi.positions[3 * a + 1]! / 3;
      }
      if (u >= cx && u < cx + cw && v >= cy && v < cy + ch && y < look.litFrom) low.push(Math.round(y * 1000) / 1000);
    }
    expect(low, "heights (m) of self-lit triangles under the lamps").toEqual([]);
  });

  // The user's word of 17.12: the 930's close-up came out shredded (the Datsun's, the same, by the same decision). Its normals were the source's (241 thousand
  // triangles) carried through the collapses to 12 thousand: a corner over 60 degrees off its face on 2248 of 11 350
  // triangles (a fifth of the paint's, half the plastics'), which the toon shader's bands drew as patches.
  it("shades its close-up by its own faces: no corner's normal far off its triangle", () => {
    const hi = hiFile.models.get(hiKey)!;
    const p = hi.positions;
    const n = hi.normals;
    const at = (a: number, k: number): number => p[3 * a + k]!;
    let off = 0;
    let along = 0;
    const tris = hi.indices.length / 3;
    const dots: number[][] = [];
    for (let i = 0; i < hi.indices.length; i += 3) {
      const [a, b, c] = [hi.indices[i]!, hi.indices[i + 1]!, hi.indices[i + 2]!];
      const e1 = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)];
      const e2 = [at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
      const f = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      const len = Math.hypot(f[0]!, f[1]!, f[2]!) || 1;
      const d = [a, b, c].map((v) => (n[3 * v]! * f[0]! + n[3 * v + 1]! * f[1]! + n[3 * v + 2]! * f[2]!) / len / (Math.hypot(n[3 * v]!, n[3 * v + 1]!, n[3 * v + 2]!) || 1));
      along += d.filter((x) => x > 0).length;
      dots.push(d);
    }
    // The file's winding either way round (the engine's frame): the normals agree with most faces' turn.
    const sign = along > (3 * tris) / 2 ? 1 : -1;
    for (const d of dots) if (Math.min(...d.map((x) => sign * x)) < 0.5) off++;
    expect(off, "triangles with a corner's normal over 60 degrees off the face").toBeLessThanOrEqual(look.normalsOff);
  });

  it("lines its own door, so that its window is clear from the seat (the engine's copy of it showed a black slab)", () => {
    const hi = hiFile.models.get(hiKey)!;
    expect(hi.doorLined).toBe(true);
    const t = template();
    // Out through the driver's window (her side, -x), from its rear to its front: the street, no face.
    expect(windowHits(t, seat)).toEqual([]);
    // As the file has it: no inside added by the engine (`solidDoor`).
    expect(t.door!.count).toBe(hi.door![1]);
  });
});
