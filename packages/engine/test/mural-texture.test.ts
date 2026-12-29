import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type BaseTexture, Constants, Scene, type ShaderMaterial, Texture } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { MURAL_FILE, MURAL_LOW_FILE, MURAL_SAMPLER, muralTexture, noMural } from "../src/npr/wall-mural";

/** The file of the patron saint's picture (ADR-0143 P4): which one, how it is read, that it reaches the facades and is asked for again when it fails. */

const BASE = "https://x.pl/gra/textures/";
const settle = () => new Promise((ok) => setTimeout(ok, 0));
type Create = NullEngine["createTexture"];

/** An engine whose pictures of the mural fail `fails` times, and what it was asked for. */
const stage = (fails: number) => {
  const engine = new NullEngine();
  const asked: string[] = [];
  const real = engine.createTexture.bind(engine) as Create;
  engine.createTexture = ((...args: Parameters<Create>) => {
    const url = String(args[0]);
    if (!url.includes("mural")) return real(...args);
    asked.push(url);
    if (fails-- <= 0) return real(...args);
    const texture = real(args[0], args[1], args[2], args[3], args[4]);
    texture.isReady = false;
    setTimeout(() => args[6]?.("offline", undefined), 0);
    return texture;
  }) as Create;
  const cache = engine.getLoadedTexturesCache();
  engine._releaseTexture = (texture) => void (cache.includes(texture) && cache.splice(cache.indexOf(texture), 1));
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s += 5) {
      fileRetriesOf(engine).update(5);
      await settle();
      await settle();
    }
  };
  return { engine, scene: new Scene(engine), asked, seconds };
};

afterEach(() => void vi.restoreAllMocks());

describe("the picture's file", () => {
  it("is the phone's or the desk's, with its mipmaps, still at its edges", async () => {
    for (const [low, file] of [[true, MURAL_LOW_FILE], [false, MURAL_FILE]] as const) {
      const s = stage(0);
      const got: Texture[] = [];
      muralTexture(s.scene, BASE, low, (t) => got.push(t));
      await settle();
      expect(s.asked).toEqual([BASE + file]);
      expect(got).toHaveLength(1);
      const [t] = got;
      expect([t!.noMipmap, t!.invertY, t!.samplingMode, t!.wrapU, t!.wrapV, t!.anisotropicFilteringLevel]).toEqual([false, true, Texture.TRILINEAR_SAMPLINGMODE, Texture.CLAMP_ADDRESSMODE, Texture.CLAMP_ADDRESSMODE, 4]);
    }
  });

  it("is asked for again after it failed, and the failed one is let go of", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const s = stage(1);
    const got: Texture[] = [];
    muralTexture(s.scene, BASE, false, (t) => got.push(t));
    await settle();
    await settle();
    expect([got.length, s.asked.length, s.scene.textures.length]).toEqual([0, 1, 0]);
    await s.seconds(5);
    expect([got.length, s.asked.length]).toEqual([1, 2]);
    // None for a city that is gone.
    const gone = stage(1);
    muralTexture(gone.scene, BASE, false, () => undefined);
    await settle();
    await settle();
    gone.scene.dispose();
    await gone.seconds(40);
    expect(gone.asked).toHaveLength(1);
  });

  it("reaches the fronts of 2077 alone: till then one clear pixel, and no file asked for without them", async () => {
    const sampler = (m: ShaderMaterial) => (m as unknown as { _textures: Record<string, BaseTexture> })._textures[MURAL_SAMPLER];
    const s = stage(0);
    const materials = new ToonMaterials(s.scene, undefined, BASE, { ...TODAY_LOOK, facades: true });
    const facade = materials.get("facade");
    expect(sampler(facade)!.getSize()).toEqual({ width: 1, height: 1 });
    materials.get("mapGround");
    await settle();
    expect(s.asked).toEqual([BASE + MURAL_FILE]);
    expect((sampler(facade) as Texture).url).toBe(BASE + MURAL_FILE);
    expect(sampler(materials.get("mapGround"))).toBeUndefined();
    const today = stage(0);
    expect(sampler(new ToonMaterials(today.scene, undefined, BASE, TODAY_LOOK).get("facade"))).toBeUndefined();
    await settle();
    expect(today.asked).toEqual([]);
    // Clear, for the shader cuts out what is: a solid one would stand as a plain board before the wall and its windows.
    const raw = vi.spyOn(s.engine, "createRawTexture");
    const pixel = noMural(s.scene);
    expect([...(raw.mock.calls[0]![0] as Uint8Array)]).toEqual([0, 0, 0, 0]);
    expect([pixel.getSize().width, pixel.getInternalTexture()!.generateMipMaps, pixel.getInternalTexture()!.format]).toEqual([1, false, Constants.TEXTUREFORMAT_RGBA]);
    // The phone's, which has no line art.
    const phone = stage(0);
    new ToonMaterials(phone.scene, undefined, BASE, { ...TODAY_LOOK, facades: true }, false).get("facade");
    await settle();
    expect(phone.asked).toEqual([BASE + MURAL_LOW_FILE]);
  });
});
