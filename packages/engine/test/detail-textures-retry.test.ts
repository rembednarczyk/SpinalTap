import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type BaseTexture, Scene, type Texture } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { DETAIL_FILES, DETAIL_SAMPLERS } from "../src/npr/detail-layers";
import { DetailTextures } from "../src/npr/detail-textures";

/** A detail texture lost to the connection (G-2130) comes in by the file's clock, through `onSwap`; the start does not wait for it. */

const BASE = "https://x.pl/gra/detail/";
const KINDS = Object.keys(DETAIL_FILES) as (keyof typeof DETAIL_FILES)[];
const [KIND] = KINDS;
const URL_ = new URL(DETAIL_FILES[KIND!], BASE).href;
const settle = () => new Promise((ok) => setTimeout(ok, 0));

type Create = NullEngine["createTexture"];

/** The textures over an engine whose images fail `fails` times (`URL_` alone), and what it was asked for. */
const stage = (fails: number) => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const asked: string[] = [];
  const real = engine.createTexture.bind(engine) as Create;
  engine.createTexture = ((...args: Parameters<Create>) => {
    const url = String(args[0]);
    asked.push(url);
    if (url !== URL_ || fails-- <= 0) return real(...args);
    const onError = args[6];
    const [address, noMipmap, invertY, on, sampling] = args;
    const texture = real(address, noMipmap, invertY, on, sampling);
    texture.isReady = false;
    setTimeout(() => onError?.("offline", undefined), 0);
    return texture;
  }) as Create;
  // A texture let go of leaves the cache by address, as in the browser's engine (the NullEngine keeps it).
  const cache = engine.getLoadedTexturesCache();
  engine._releaseTexture = (texture) => void (cache.includes(texture) && cache.splice(cache.indexOf(texture), 1));
  const swapped: [string, BaseTexture][] = [];
  const detail = new DetailTextures(scene);
  detail.setSwap((sampler, tex) => swapped.push([sampler, tex]));
  detail.load(BASE);
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s += 5) {
      fileRetriesOf(engine).update(5);
      await settle();
      await settle();
    }
  };
  const shown = () => detail.binding.find(([sampler]) => sampler === DETAIL_SAMPLERS[KIND!])![1] as Texture;
  return { engine, scene, detail, swapped, seconds, shown, times: () => asked.filter((u) => u === URL_).length, held: () => scene.textures.filter((t) => (t as Texture).url === URL_).length };
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("a detail texture lost to the connection (G-2130)", () => {
  it.each([
    [1, 5],
    [3, 35],
  ])("lost %i times: grey till its file comes after %i s, then in every material that samples it", async (times, after) => {
    const s = stage(times);
    await s.detail.ready;
    const grey = s.shown();
    expect(grey.url).not.toBe(URL_);
    expect(s.swapped.map(([sampler]) => sampler)).not.toContain(DETAIL_SAMPLERS[KIND!]);
    expect(s.swapped).toHaveLength(KINDS.length - 1);
    await s.seconds(after - 5);
    expect(s.times()).toBe(times);
    expect(s.shown()).toBe(grey);
    // The failed ones are let go of.
    expect(s.held()).toBe(0);
    await s.seconds(5);
    expect(s.shown().url).toBe(URL_);
    expect(s.swapped.filter(([sampler]) => sampler === DETAIL_SAMPLERS[KIND!]).map(([, t]) => t)).toEqual([s.shown()]);
    expect(s.held()).toBe(1);
    await s.seconds(200);
    expect(s.times()).toBe(times + 1);
  });

  it("is asked for once a minute at most while it never comes, and leaves nothing behind", async () => {
    const s = stage(Number.POSITIVE_INFINITY);
    await s.detail.ready;
    await s.seconds(75);
    expect(s.times()).toBe(5);
    await s.seconds(60);
    expect(s.times()).toBe(6);
    expect(s.held()).toBe(0);
  });

  it("is asked for no more once the scene is closed", async () => {
    const s = stage(1);
    await s.detail.ready;
    s.scene.dispose();
    await s.seconds(100);
    expect(s.times()).toBe(1);
  });
});
