import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { InternalTexture, InternalTextureSource } from "@babylonjs/core/Materials/Textures/internalTexture";
import { Constants, Scene } from "../src/babylon";
import { NeonField, type NeonSource } from "../src/npr/neon-field";
import { ToonNeon } from "../src/npr/toon-neon";
import { STREET_CABLES, streetLanterns } from "../src/renderer/mapcity/lantern-lines";
import { hungSources } from "../src/renderer/mapcity/neon-sources";
import { ease } from "./wet-look";

/** Where lanterns and curtains hang over the ground (ADR-0143, G-2152): what the strokes in the wet street go by, without a renderer. */

const lantern = (x: number, z: number, more: Partial<NeonSource> = {}): NeonSource => ({ x, y: 6, z, color: [1, 0.2, 0], power: 0.1, reach: 3.8, hangs: true, ...more });
const fieldOf = (sources: readonly NeonSource[], x = 0, z = 0, lite = false): NeonField => {
  const f = new NeonField(lite, () => []);
  f.give("a", sources);
  f.aim(x, z, 0);
  f.write(() => false);
  return f;
};
/** How far a place is under what hangs, as the shader reads it off the cell there. */
const hung = (f: NeonField, x: number, z: number): number => {
  const m = (a: number): number => ((Math.floor(a / f.step) % f.cells) + f.cells) % f.cells;
  return f.hung[m(z) * f.cells + m(x)]! / 255;
};

const most = (bytes: Uint8Array): number => bytes.reduce((a, b) => Math.max(a, b), 0);

describe("where lanterns and curtains hang over the ground", () => {
  it("is wholly to 7 m beside one and not at all from 9.5 m on, every way, over the blocks' borders", () => {
    // From the middle of a cell by the border of two blocks.
    const f = fieldOf([lantern(15.5, 15.5)]);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const at = (d: number) => hung(f, 15.5 + d * dx, 15.5 + d * dz);
      expect([0, 1, 3, 5, 6, 7].map(at), `${dx} ${dz}`).toEqual([1, 1, 1, 1, 1, 1]);
      expect(at(8)).toBeCloseTo(ease(0, 2.5, 1.5), 2);
      expect(at(9)).toBeCloseTo(ease(0, 2.5, 0.5), 2);
      expect([10, 12, 30].map(at)).toEqual([0, 0, 0]);
    }
    // The far side of its own block is 15 m off, as no row of it takes the next block's light.
    for (let z = 0.5; z < 16; z++) expect(hung(f, 0.5, z), `${z}`).toBe(0);
    // 7.28 m, past the first by a hair, and 9.49 m, before the second by one.
    expect(hung(f, 17.5, 22.5)).toBeLessThan(0.97);
    expect(hung(f, 18.5, 24.5)).toBeLessThan(0.01);
  });

  it("is the nearest one's where several hang, and goes with them", () => {
    const f = fieldOf([lantern(0.5, 0.5), lantern(12.5, 0.5)]);
    for (const x of [0.5, 6.5, 12.5, 19.5]) expect(hung(f, x, 0.5)).toBe(1);
    expect(hung(f, 20.5, 0.5)).toBeCloseTo(ease(0, 2.5, 1.5), 2);
    f.give("a", []);
    f.write(() => false);
    expect(most(f.hung)).toBe(0);
  });

  it("is nowhere under a shop front, a street lamp, a sign or a venue, however bright", () => {
    const f = fieldOf([...(["shop", "lamp", "own", "venue"] as const).map((by, i) => ({ x: 8 * i, y: 3, z: 0, color: [0, 0.8, 1] as const, power: 5, reach: 14, by })), { x: -8, y: 3, z: 0, color: [1, 0, 0.5], power: 5, reach: 11 }]);
    expect(most(f.data)).toBeGreaterThan(100);
    expect(most(f.hung)).toBe(0);
  });

  it("has a lantern that only hangs there as well, and no light of it", () => {
    const f = fieldOf(hungSources([{ x: 0.5, y: 6, z: 0.5 }]));
    expect(hung(f, 0.5, 0.5)).toBe(1);
    expect([most(f.data), most(f.street), most(f.mist)]).toEqual([0, 0, 0]);
    // A real one, a tenth strong, lights the air as well.
    expect(most(fieldOf([lantern(0.5, 0.5)]).data)).toBeGreaterThan(20);
  });

  it("is on a phone's grid of 2 m too", () => {
    const f = fieldOf([lantern(1, 1)], 0, 0, true);
    expect([1, 7, 11].map((x) => hung(f, x, 1))).toEqual([1, 1, 0]);
  });
});

describe("what hangs as a texture", () => {
  it("is a byte to a cell, smooth, going round at the window's edge, and each block of it goes to its place on the card", () => {
    const engine = new NullEngine();
    const card = new Uint8Array(256 * 256);
    const store: Record<number, number> = {};
    const made: unknown[] = [];
    const gl = {
      TEXTURE_2D: 2, TEXTURE_3D: 3, UNPACK_ALIGNMENT: 4, UNPACK_ROW_LENGTH: 5, UNPACK_IMAGE_HEIGHT: 6, RGBA: 7, RED: 8, UNSIGNED_BYTE: 9,
      pixelStorei: (key: number, v: number) => (store[key] = v),
      texSubImage2D: (_t: number, _l: number, x: number, y: number, w: number, h: number, format: number, type: number, data: Uint8Array, from: number) => {
        expect([format, type]).toEqual([8, 9]);
        for (let k = 0; k < h; k++) card.set(data.subarray(from + k * store[5]!, from + k * store[5]! + w), (y + k) * 256 + x);
      },
    };
    Object.assign(engine, {
      _bindTextureDirectly: () => true, _unpackFlipY: () => {},
      createRawTexture: (data: unknown, w: number, h: number, format: number, _m: boolean, _i: boolean, sampling: number) => (made.push([data, w, h, format, sampling]), new InternalTexture(engine, InternalTextureSource.Raw, true)),
    });
    const neon = new ToonNeon(new Scene(engine), true, false, true);
    expect(neon.hung, "without a card").toBeNull();
    Object.assign(engine, { _gl: gl });
    const texture = neon.hung!;
    expect(neon.hung).toBe(texture);
    const field = neon.field!;
    expect(made).toEqual([[field.hung, 256, 256, Constants.TEXTUREFORMAT_RED, Constants.TEXTURE_BILINEAR_SAMPLINGMODE]]);
    expect([texture.wrapU, texture.wrapV]).toEqual([Constants.TEXTURE_WRAP_ADDRESSMODE, Constants.TEXTURE_WRAP_ADDRESSMODE]);
    field.give("a", [lantern(-40, 100), lantern(70, -3), lantern(3, 7)]);
    neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
    expect(most(card)).toBe(255);
    expect(field.hung.findIndex((v, i) => v !== card[i])).toBe(-1);
  });
});

describe("the strokes' place in the city of the full look", () => {
  const fans = hungSources(streetLanterns().map((l) => l.at));

  it("is all the deptak under the fans, and neither the Rynek nor the gate by the city's museum", () => {
    const f = fieldOf(fans, 330, -88);
    // Halfway along every cable, and between each and the next.
    const mid = STREET_CABLES.map((c) => [(c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2] as const);
    for (const [x, z] of mid) expect(hung(f, x, z), `${x} ${z}`).toBe(1);
    mid.slice(1).forEach(([x, z], i) => expect(hung(f, (x + mid[i]![0]) / 2, (z + mid[i]![1]) / 2), `${x} ${z}`).toBeGreaterThan(0.8));
    for (const [x, z] of [[345, -90], [330, -92.6], [322, -83.5]] as const) expect(hung(f, x, z), `${x}`).toBeGreaterThan(0.95);
    // By the gate at x 455 there are signs, windows and a tube 38 m from the last lantern; at x 575 the Rynek's shop fronts.
    for (const [x, z] of [[455, -92], [575, -75]] as const) {
      const there = fieldOf(fans, x, z);
      for (let dx = -25; dx <= 25; dx += 5) for (let dz = -25; dz <= 25; dz += 5) expect(hung(there, x + dx, z + dz), `${x + dx} ${z + dz}`).toBe(0);
    }
  });
});
