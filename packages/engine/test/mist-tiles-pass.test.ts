import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { InternalTexture, InternalTextureSource } from "@babylonjs/core/Materials/Textures/internalTexture";
import { describe, expect, it } from "vitest";
import { type BaseTexture, FreeCamera, type Matrix, type ProceduralTexture, Scene, ShaderStore, Vector3 } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MIST_TILES, MIST_TILES_SAMPLER, mistTilesFragment } from "../src/npr/mist-tiles";
import { MIST_MOST, NEON_AIR_SAMPLER, NEON_SCATTER_GLSL } from "../src/npr/neon-air";
import { ToonMaterials } from "../src/npr/toon-material";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WET_MIRROR } from "../src/npr/wet-mirror";
import { preprocess } from "./glsl-functions";

/** The tiles of the neons' mist in the city's programs (`mist-tiles-pass.ts`, ADR-0079): whose eye they are of, and when they are drawn. */

interface Vec4 { x: number; y: number; z: number; w: number }
interface Held { _textures: Record<string, BaseTexture | undefined>; _vectors4: Record<string, Vec4 | undefined>; _vectors3: Record<string, Vector3 | undefined>; _matrices: Record<string, Matrix | undefined> }

const city = (look: Partial<CityLook> = {}) => {
  const engine = new NullEngine({ renderWidth: 1833, renderHeight: 616, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 1 });
  Object.assign(engine, {
    _gl: { pixelStorei: () => {}, texSubImage3D: () => {}, texSubImage2D: () => {} }, _bindTextureDirectly: () => true, _unpackFlipY: () => {},
    createRawTexture3D: () => new InternalTexture(engine, InternalTextureSource.Raw3D, true),
  });
  const scene = new Scene(engine);
  const materials = new ToonMaterials(scene, NIGHT_RIG, null, { ...TODAY_LOOK, neons: true, ...look });
  const facade = materials.get("facade") as unknown as Held;
  const tiles = facade._textures[MIST_TILES_SAMPLER] as ProceduralTexture;
  const drawn = () => tiles.onBeforeGenerationObservable.notifyObservers(tiles);
  return { scene, materials, facade, tiles, held: tiles as unknown as Held, drawn };
};

describe("the tiles of the neons' mist", () => {
  it("are one flat texture for every surface in the mist, one reading of it never drawn out over two tiles", () => {
    const { materials, facade, tiles, held } = city();
    expect(tiles.getSize()).toEqual({ width: MIST_TILES.across, height: MIST_TILES.up * MIST_TILES.deep });
    expect(tiles.anisotropicFilteringLevel).toBe(1);
    expect((materials.get("mapGround") as unknown as Held)._textures[MIST_TILES_SAMPLER]).toBe(tiles);
    expect(held._textures[NEON_AIR_SAMPLER]).toBe(facade._textures[NEON_AIR_SAMPLER]);
    // Drawn as shares of the same most light the surfaces read them by.
    expect(ShaderStore.ShadersStore["sekiMistTilesFragmentShader"]).toBe(mistTilesFragment(NEON_SCATTER_GLSL, MIST_MOST));
    // The mist's height, readings and reach are those the surfaces go by.
    expect(held._vectors4["neonAir"]).toBe(facade._vectors4["neonAir"]);
  });

  it("are the wet look's own where the city has it", () => {
    expect([city({ ink: true, dusk: true, wet: true }), city()].map(({ tiles }) => String(tiles.defines).includes(WET_MIRROR))).toEqual([true, false]);
  });

  it("leave every surface of the full look within the 16 textures a phone's card has for one", () => {
    const all = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, wet: true, figures: true };
    const { materials } = city(all);
    const textures = (["facade", "mapGround", "mapTerrain", "dressing"] as const).map((preset) => {
      const text = preprocess(TOON_FRAGMENT, (materials.get(preset) as unknown as { options: { defines: string[] } }).options.defines);
      const named = [...text.matchAll(/^\s*uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?sampler\w+\s+(\w+)\s*;/gm)].map((m) => m[1]!);
      return [preset, named.filter((name) => text.split(new RegExp(`\\b${name}\\b`)).length > 2)] as const;
    });
    for (const [preset, names] of textures) {
      expect(names, preset).toContain(MIST_TILES_SAMPLER);
      expect(names.length, `${preset}: ${names.join(" ")}`).toBeLessThanOrEqual(16);
    }
  });

  it("are nobody's till they are drawn, then the camera's: its place, its way, its lens and a pixel of its picture", () => {
    const { scene, facade, held, drawn } = city();
    drawn();
    expect(facade._vectors4["neonEye"]).toMatchObject({ w: 0 });
    const camera = new FreeCamera("eye", new Vector3(3, 2, -7), scene);
    camera.rotation.y = Math.PI / 2;
    camera.fov = 1;
    scene.activeCamera = camera;
    camera.computeWorldMatrix();
    drawn();
    expect(facade._vectors4["neonEye"]).toEqual({ x: 3, y: 2, z: -7, w: 1 });
    expect(facade._vectors4["neonPixel"]).toMatchObject({ x: 1 / 1833, y: 1 / 616 });
    expect(held._vectors3["cameraPosition"]).toMatchObject({ _x: 3, _y: 2, _z: -7 });
    const lens = held._vectors4["lens"]!;
    expect(lens.y).toBeCloseTo(1 / Math.tan(0.5), 5);
    expect(lens.x).toBeCloseTo((616 / 1833) / Math.tan(0.5), 5);
    expect([lens.z, lens.w]).toEqual([0, 0]);
    // Ahead of it is the world's x.
    const ahead = Vector3.TransformNormal(new Vector3(0, 0, 1), held._matrices["toWorld"]!);
    expect([ahead.x, ahead.y, ahead.z].map((v) => Math.round(v * 1e5) / 1e5 + 0)).toEqual([1, 0, 0]);
  });

  it("are not for the scene's other targets, as the wet street's probe, whose pixels are not the picture's", () => {
    const { scene, facade, drawn } = city();
    const eye = facade._vectors4["neonEye"]!;
    const targets = (): number[] => {
      scene.onBeforeRenderTargetsRenderObservable.notifyObservers(scene);
      const within = eye.w;
      scene.onAfterRenderTargetsRenderObservable.notifyObservers(scene);
      return [within, eye.w];
    };
    expect(targets()).toEqual([0, 0]);
    scene.activeCamera = new FreeCamera("eye", new Vector3(3, 2, -7), scene);
    drawn();
    expect(targets()).toEqual([0, 1]);
  });

  it("are drawn by night alone, and not while the cost trial has the mist out", () => {
    const { materials, facade, tiles } = city();
    const { neon } = materials;
    const on = (night: number, misty = true): unknown[] => {
      neon.night = night;
      neon.misty = misty;
      neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
      return [tiles.isEnabled, facade._vectors4["neonAir"]!.z];
    };
    expect([on(1), on(0.01), on(0), on(1, false), on(1)]).toEqual([[true, 1], [true, 0.01], [false, 0], [false, 0], [true, 1]]);
  });
});
