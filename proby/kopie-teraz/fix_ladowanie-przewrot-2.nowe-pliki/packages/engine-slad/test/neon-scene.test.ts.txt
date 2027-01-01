import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { InternalTexture, InternalTextureSource } from "@babylonjs/core/Materials/Textures/internalTexture";
import { STEAM_VENTS } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type BaseTexture, Constants, type ParticleSystem, RawTexture, Scene } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { DUSK } from "../src/npr/dusk-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "../src/npr/neon-air";
import { NEON, NEON_SAMPLER } from "../src/npr/neon-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { MapCity } from "../src/renderer/mapcity/map-city";
import { PropHaloMaterial } from "../src/renderer/mapcity/prop-halo";
import type { ScreenFx } from "../src/renderer/screen-fx";
import { nullRenderer } from "./fixtures/null-renderer";
import { glslProgram, preprocess } from "./glsl-functions";

/** The neons' light on the street and in the mist in a whole renderer, and none of it without them (ADR-0143 P1d-2), without a browser. */

const NEONS: CityLook = { ...TODAY_LOOK, neons: true };
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
interface Parts {
  readonly materials: BabylonRenderer["materials"];
  readonly stage: { readonly scene: Scene };
  readonly fx: ScreenFx;
}
const partsOf = (look: CityLook | undefined, quality: "low" | "medium" = "medium"): Parts => nullRenderer(look ? { look } : {}, { quality }) as unknown as Parts;

describe("a look without the neons", () => {
  const PRESETS = ["facade", "mapGround", "mapTerrain", "dressing", "cyberDark", "importedProp"] as const;
  /** Each part of the look alone, none of them, and all but the neons. */
  const PARTS = ["ink", "rooms", "towers", "facades", "dusk", "paint"] as const;
  const LOOKS: CityLook[] = [TODAY_LOOK, ...PARTS.map((part) => ({ ...TODAY_LOOK, [part]: true })), { ...(Object.fromEntries(PARTS.map((part) => [part, true])) as unknown as CityLook), neons: false }];
  /** What of the programs is the neons' alone. */
  const THEIRS = /neon(Air|Around|Behind|Glint|Haze|House|Known|Mist|OnGround|OnStreet|Pane|Street|Wall)|streetDrawn|mod\(floor\(seed/;

  it("has no word of them in any program, no texture and no grid", () => {
    const scene = new Scene(new NullEngine());
    const texts = new Set<string>();
    for (const look of LOOKS) {
      const m = new ToonMaterials(scene, NIGHT_RIG, null, look);
      expect(m.neon.field).toBeNull();
      for (const preset of PRESETS) {
        const { defines, samplers } = m.get(preset).options;
        for (const word of [NEON, NEON_AIR]) expect(defines, preset).not.toContain(word);
        for (const word of [NEON_SAMPLER, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER]) expect(samplers, preset).not.toContain(word);
        texts.add(defines.map((d) => d.split(" ")[0]!).sort().join(" "));
      }
    }
    expect(texts.size).toBeGreaterThan(10);
    for (const defines of texts) expect(preprocess(TOON_FRAGMENT, defines.split(" "))).not.toMatch(THEIRS);
    // And with them it has.
    expect(preprocess(TOON_FRAGMENT, ["FACADE", DUSK, NEON, NEON_AIR])).toMatch(THEIRS);
  });

  it("has the player's shop fronts: the old rolls and none of the new", () => {
    const text = preprocess(TOON_FRAGMENT, ["FACADE", DUSK, "ROOMS"]);
    expect(text.split("hash(vec2(c, seed * 53.0))").length - 1, "the wall's glass, its room, the light on the wall and a door's pane").toBe(4);
    expect(text.split("hash(vec2(c, seed * 7.0))").length - 1).toBe(3);
  });

  it("has the dusk's own sky; the neons' plum over the roofs comes with both", () => {
    const sky = (look: CityLook) => (partsOf(look).stage.scene.getMaterialByName("sky") as ShaderMaterial).options.defines;
    expect(sky({ ...TODAY_LOOK, dusk: true })).toEqual([DUSK]);
    expect(sky({ ...TODAY_LOOK, dusk: true, neons: true })).toEqual([DUSK, NEON]);
    for (const look of [TODAY_LOOK, NEONS]) expect(sky(look) ?? []).toEqual([]);
  });
});

describe("the street's light and the mist's on the materials", () => {
  it("are there, smooth and going round at the window's edge, the field's own bytes, and the uniforms the ones that are written", () => {
    const engine = new NullEngine();
    const solid: { data: unknown; size: number[]; sampling: number }[] = [];
    const flat: { data: unknown; size: number[]; sampling: number }[] = [];
    const card = { TEXTURE_2D: 2, TEXTURE_3D: 3, pixelStorei: () => {}, texSubImage3D: () => {}, texSubImage2D: () => {} };
    Object.assign(engine, {
      _gl: card, _bindTextureDirectly: () => true, _unpackFlipY: () => {},
      createRawTexture3D: (data: unknown, w: number, h: number, d: number, _f: number, _m: boolean, _i: boolean, sampling: number) => (solid.push({ data, size: [w, h, d], sampling }), new InternalTexture(engine, InternalTextureSource.Raw3D, true)),
      createRawTexture: (data: unknown, w: number, h: number, _f: number, _m: boolean, _i: boolean, sampling: number) => (flat.push({ data, size: [w, h], sampling }), new InternalTexture(engine, InternalTextureSource.Raw, true)),
    });
    const materials = new ToonMaterials(new Scene(engine), NIGHT_RIG, null, NEONS);
    const held = (preset: "mapGround" | "dressing" | "facade") => materials.get(preset) as unknown as { _textures: Record<string, BaseTexture | undefined>; _vectors4: Record<string, { x: number; w: number } | undefined> };
    const [ground, thing, wall] = [held("mapGround"), held("dressing"), held("facade")];
    const { field } = materials.neon;
    const smooth = Constants.TEXTURE_BILINEAR_SAMPLINGMODE;
    const street = ground._textures[NEON_STREET_SAMPLER]!;
    expect([street.name, street.wrapU, street.wrapV]).toEqual(["neon-street", Constants.TEXTURE_WRAP_ADDRESSMODE, Constants.TEXTURE_WRAP_ADDRESSMODE]);
    const [its] = flat.filter((t) => t.data === field!.street);
    expect([its!.size, its!.sampling]).toEqual([[256, 256], smooth]);
    const mist = thing._textures[NEON_AIR_SAMPLER]!;
    expect([mist.name, mist.wrapU, mist.wrapV, mist.wrapR]).toEqual(["neon-mist", ...[1, 1, 1].map(() => Constants.TEXTURE_WRAP_ADDRESSMODE)]);
    const [air] = solid.filter((t) => t.data === field!.mist);
    expect([air!.size, air!.sampling]).toEqual([[64, 10, 64], smooth]);
    // One of each for all of them.
    for (const m of [ground, wall]) expect(m._textures[NEON_AIR_SAMPLER]).toBe(mist);
    expect(solid).toHaveLength(2);
    materials.neon.update(0.1, { x: 30, z: -20 }, 5, Infinity, () => 0);
    for (const m of [ground, thing, wall]) expect(m._vectors4["neonAir"]).toMatchObject({ x: 5, w: 96 });
    for (const m of [ground, wall]) expect(m._vectors4["neonAt"]).toMatchObject({ x: 30, w: 1 });
  });
});

describe("the city under the neons", () => {
  const cityOf = () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, NEONS);
    const city = new MapCity({ scene, materials, shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    city.pace = "whole";
    return { city, neon: materials.neon };
  };

  it("has as much of the mist as it is night", () => {
    const { city, neon } = cityOf();
    expect([0, 0.3, 1, 1.4, -0.2].map((d) => (city.setDaylight(d), neon.night))).toEqual([1, near(0.7), 0, 0, 1]);
  });

  it("has the street's light where its ground is", () => {
    const { city, neon } = cityOf();
    city.spawn(1, { kind: "terrain", grid: { originX: 0, originZ: -40, cell: 10, cols: 9, rows: 9, heights: Array.from({ length: 81 }, () => 27) } }, { x: 0, y: 0, z: 0 });
    city.flush();
    expect(neon.heightAt(30, -10)).toBeCloseTo(27, 5);
    neon.field!.give("sign", [{ x: 30.5, y: 29.42, z: -10.5, color: [1, 0, 0], power: 1, reach: 8, by: "own" }]);
    city.update(0.016, { x: 30, y: 29, z: -20 }, false);
    // 2 m over the place the street's light is taken at.
    const f = neon.field!;
    const at = (f.street[4 * (((-11 % 256) + 256) % 256 * 256 + 30) + 3]! / 255) ** 2 * 12;
    expect(at).toBeCloseTo(1.02 * ((1 - (2 / 8) ** 4) ** 2 / (4 * 0.55 + 0.6)), 1);
    expect(at).toBeGreaterThan(0.3);
  });

  it("has its steam in the light it rises in, by night, and in its own colour by day", () => {
    const { materials, stage, fx } = partsOf(NEONS);
    const [vent] = STEAM_VENTS;
    const ps = stage.scene.particleSystems.find((p) => p.name === `steam-${vent!.x}-${vent!.z}`) as ParticleSystem;
    const own = ps.color1.clone();
    materials.neon.field!.give("sign", [{ x: vent!.x + 0.5, y: (ps.emitter as { y: number }).y + 2, z: vent!.z + 0.5, color: [1, 0, 0.2], power: 4, reach: 8 }]);
    const camera = (fx as unknown as { deps: { camera: { camera: { position: { set(x: number, y: number, z: number): void } } } } }).deps.camera.camera;
    const seen = (night: number) => {
      camera.position.set(vent!.x + 3, 2, vent!.z);
      materials.neon.night = night;
      materials.neon.update(0.1, { x: vent!.x, z: vent!.z }, 0, Infinity, () => 0);
      for (let i = 0; i < 2; i++) fx.update(0.016);
      return ps.color1;
    };
    const night = seen(1);
    expect(night.r).toBeGreaterThan(1.3 * night.g);
    expect(seen(0)).toMatchObject({ r: near(own.r), g: near(own.g), b: near(own.b) });
  });
});

describe("a lamp's pool on the street among the neons", () => {
  it("is 45% of it, three quarters over to a pale violet as bright as its red or green", () => {
    const scene = new Scene(new NullEngine());
    const pool = (soft: boolean, color: readonly number[], kind = 1): number[] => {
      const { fragment, fragmentSource } = new PropHaloMaterial(scene, soft).material.shaderPath as { fragment?: string; fragmentSource?: string };
      const [r, g, b, a] = glslProgram(fragmentSource ?? fragment!, []).call("main", [], { vUV: [0.2, 0], vColor: [...color], vKind: kind, vDist: 0, intensity: 1, fogDensity: 0, gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as [number, number, number, number];
      return [r / a, g / a, b / a];
    };
    for (const color of [[1, 0.7, 0.4], [0.3, 0.8, 0.9]]) {
      const bright = Math.max(color[0]!, color[1]!);
      expect(pool(true, color)).toEqual([0.62, 0.54, 0.86].map((v, i) => near(0.45 * (color[i]! + (v * bright - color[i]!) * 0.75), 5)));
      expect(pool(false, color)).toEqual(color.map((v) => near(v, 6)));
      // The light round the lamp itself keeps its colour.
      expect(pool(true, color, 0)).toEqual(color.map((v) => near(v, 6)));
    }
  });
});
