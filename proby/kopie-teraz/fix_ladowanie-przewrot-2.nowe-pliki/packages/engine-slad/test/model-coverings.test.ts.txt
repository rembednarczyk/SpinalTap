// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { inflateSync } from "node:zlib";
import type { CastKey, ViewDescriptor } from "@seki/core";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Color3, type Mesh, type Scene, type ShaderMaterial, Vector3, VertexBuffer } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { filedOf } from "../src/renderer/filed-mesh";
import type { CharacterModels } from "../src/renderer/character-models";
import { CharacterViews } from "../src/renderer/character-views";
import { type CharacterModelManifest, toonSourceOf } from "../src/renderer/model-library";
import { childLookOf, variantOf, variantText } from "../src/renderer/model-variant";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, readModelFile, serveModels } from "./game-models";
import { type Rgba, decodePng } from "./png-rgba";
import { restHeightRule, texelRule } from "./toon-rules";

/**
 * No child shows the skin of its legs, and nobody on a one-piece's file the skin its holes bared
 * (ADR-0132 E0). The tests paint the characters' skin the way the toon shader does, from the
 * files' textures and the uniforms the materials carry, and look for bare skin below the waist.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const cast = (key: string): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, cast: key as CastKey });
const passerBy = (look: number, body?: "child" | "woman"): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, look, ...(body ? { body } : {}) });

/**
 * One set of characters for the whole file, as in the game: reading a model file is nine tenths of
 * a test's time, and the pools' looks borrow cloth from six of them, so each is read once.
 */
let stage: CharacterViews | null = null;
const stageOf = (): CharacterViews => {
  if (stage) return stage;
  const scene: Scene = modelScene();
  return (stage = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  }));
};
/** The models handed out so far: a test gets fresh ones, never one another test has dressed. */
const worn = new WeakSet<object>();

afterEach(() => {
  stage?.clear();
  vi.unstubAllGlobals();
});
afterAll(() => {
  stage = null;
  disposeModelScenes();
});

/** The meshes of `views` dressed by `manifest`, a list a character. */
const dressed = async (manifest: CharacterModelManifest, views: readonly ViewDescriptor[]): Promise<{ url: string; meshes: Mesh[] }[]> => {
  serveModels();
  const characters = stageOf();
  characters.setCharacterModels(manifest);
  views.forEach((v, i) => characters.spawn(i + 1, v as Parameters<CharacterViews["spawn"]>[1], { position: { x: i, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 }));
  await vi.waitFor(() => expect(characters.modelCounts).toEqual({ dressed: views.length, loading: 0 }), { timeout: 40_000, interval: 5 });
  return views.map((_, i) => {
    const d = (characters as unknown as { models: CharacterModels }).models.of(characters.rigOf(i + 1)!)!;
    expect(worn.has(d.model), d.url).toBe(false);
    worn.add(d.model);
    return { url: d.url, meshes: d.model.meshes.filter((m: AbstractMesh) => m.getTotalVertices() > 0) as Mesh[] };
  });
};

const definesOf = (m: AbstractMesh): readonly string[] => (m.material as ShaderMaterial).options.defines;
const uniformsOf = (m: AbstractMesh) => m.material as unknown as { _floats: Record<string, number>; _colors3: Record<string, Color3> };

interface Gltf {
  readonly materials: { readonly name: string; readonly pbrMetallicRoughness: { readonly baseColorTexture?: { readonly index: number } } }[];
  readonly textures: { readonly source: number }[];
  readonly images: { readonly bufferView: number }[];
  readonly bufferViews: { readonly byteOffset?: number; readonly byteLength: number }[];
}
const skins = new Map<string, Rgba>();
/** The texture of the body's skin in a model file. */
const bodySkinOf = (url: string): Rgba => {
  let skin = skins.get(url);
  if (skin) return skin;
  const b = readModelFile(url);
  const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as Gltf;
  const material = gltf.materials.find((m) => /Body_00_SKIN/.test(m.name))!;
  const view = gltf.bufferViews[gltf.images[gltf.textures[material.pbrMetallicRoughness.baseColorTexture!.index]!.source]!.bufferView]!;
  const at = 20 + length + 8 + (view.byteOffset ?? 0);
  skin = decodePng(b.subarray(at, at + view.byteLength), inflateSync as (bytes: Uint8Array) => Uint8Array);
  skins.set(url, skin);
  return skin;
};

/** The hips' bone of every file stands at 0.90 to 1.00 m at rest, the ankles at 0.1 to 0.15. */
const HIPS = 0.93;
const SHOE = 0.12;
/** The four samples of a triangle: its middle and one by each corner. */
const WEIGHTS = [[1 / 3, 1 / 3, 1 / 3], [0.8, 0.1, 0.1], [0.1, 0.8, 0.1], [0.1, 0.1, 0.8]] as const;

/**
 * Bare skin the character shows between the shoes and the hips: samples of the skin's triangles
 * that are opaque, the colour of skin and under no leggings, of all its samples there; and the
 * samples of blue stockings painted on the skin that no leggings hide. `high`: the samples of the
 * whole skin over the leggings' top that the cloth covers all the same (the arms, the chest).
 * What a sample looks like is what the toon shader's own source makes of it (`toon-rules.ts`), on
 * the uniforms of the mesh's material.
 */
const bareLegs = ({ url, meshes }: { url: string; meshes: Mesh[] }): { bare: number; samples: number; stockings: number; high: number } => {
  let n = 0;
  let high = 0;
  let stockings = 0;
  let samples = 0;
  for (const m of meshes) {
    if (toonSourceOf(m)?.source.part !== "skin" || !/body/i.test(m.name)) continue;
    // All of it the file has: under trousers the legs are not drawn (G-2238).
    const skin = bodySkinOf(url);
    const [pos, uv, idx] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.UVKind)!, filedOf(m).triangles!];
    const { _floats: f, _colors3: c } = uniformsOf(m);
    const legs = definesOf(m).includes("LEGGINGS");
    const rest = legs ? restHeightRule(definesOf(m)) : () => 0;
    const paint = texelRule(definesOf(m));
    const cloth = legs ? [c.leggings!.r, c.leggings!.g, c.leggings!.b] : [];
    const top = legs ? f.leggingsTop! : Infinity;
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const [i, j, k] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
      for (const [wi, wj, wk] of WEIGHTS) {
        const y = pos[i * 3 + 1]! * wi + pos[j * 3 + 1]! * wj + pos[k * 3 + 1]! * wk;
        const inLegs = y >= SHOE && y <= HIPS;
        if (!inLegs && y < top) continue;
        const u = uv[i * 2]! * wi + uv[j * 2]! * wj + uv[k * 2]! * wk;
        const v = uv[i * 2 + 1]! * wi + uv[j * 2 + 1]! * wj + uv[k * 2 + 1]! * wk;
        const texel = (Math.min(skin.height - 1, Math.floor(v * skin.height)) * skin.width + Math.min(skin.width - 1, Math.floor(u * skin.width))) * 4;
        const texels = [0, 1, 2, 3].map((o) => skin.data[texel + o]! / 255);
        const [r, , b] = texels as [number, number, number, number];
        if (inLegs) samples++;
        // The colour before the light, on a white base: the texel's own, or the cloth's over it.
        const x = pos[i * 3]! * wi + pos[j * 3]! * wj + pos[k * 3]! * wk;
        const z = pos[i * 3 + 2]! * wi + pos[j * 3 + 2]! * wj + pos[k * 3 + 2]! * wk;
        const shown = paint({ baseSampler: texels, vUV: [u, v], baseColor: [1, 1, 1], ...(legs ? { vRestHeight: rest([x, y, z]), leggings: cloth, leggingsTop: f.leggingsTop!, leggingsBare: f.leggingsBare! } : {}) });
        if (!shown) continue;
        const covered = shown.every((s, o) => s === cloth[o]);
        if (covered && y > top) high++;
        if (!inLegs) continue;
        if (!covered && r > b + 0.08) n++;
        if (!covered && b > r + 0.1) stockings++;
      }
    }
  }
  return { bare: n, samples, stockings, high };
};

/** The lowest point of a skin mesh further out than its legs: the arms of the T-pose. */
const armsOf = (m: Mesh): number => {
  const pos = m.getVerticesData(VertexBuffer.PositionKind)!;
  let low = Infinity;
  for (const i of m.getIndices()!) if (Math.abs(pos[i * 3]!) > 0.3) low = Math.min(low, pos[i * 3 + 1]!);
  return low;
};

/** Leggings are cloth of one dark colour, never the skin's. */
const expectDarkLeggings = (meshes: readonly Mesh[], who: string): void => {
  const body = meshes.filter((m) => toonSourceOf(m)?.source.part === "skin" && definesOf(m).includes("LEGGINGS"));
  expect(body.length, who).toBeGreaterThan(0);
  for (const m of body) {
    const c = uniformsOf(m)._colors3.leggings!;
    // Over the hips' bone and under the arms the file holds out at rest.
    expect(uniformsOf(m)._floats.leggingsTop, who).toBeGreaterThan(HIPS);
    expect(uniformsOf(m)._floats.leggingsTop, who).toBeLessThan(armsOf(m));
    expect(Math.max(c.r, c.g, c.b), who).toBeLessThanOrEqual(0.25);
    expect(Math.max(c.r, c.g, c.b), who).toBeGreaterThan(0.05);
  }
};

describe("the cloth on the legs (ADR-0132 E0)", () => {
  it("has no child and no passer-by on a file of the generator, a named grown one's own and Seki's (ADR-0132 E7, E8s)", () => {
    const { cast: named = {}, heroine, ...others } = GAME;
    expect(Object.entries(named).filter(([, s]) => isGenerated(s.url)).map(([key, s]) => [key, s.child ?? false])).toEqual([["mori", false]]);
    expect(heroine!.url).toBe("seki.vrm");
    expect(GAME_MODEL_FILES.filter((url) => isGenerated(url) && JSON.stringify(others).includes(url))).toEqual([]);
  });

  it.each(GAME_MODEL_FILES.filter((url) => !isGenerated(url)))("covers a child put on %s, by its entry or by the pool, and leaves the grown as they were", { timeout: 60_000 }, async (url) => {
    // Scales the game's manifest gives nobody on that file, so the later tests get models of their own.
    const manifest: CharacterModelManifest = { cast: { nao: { url, scale: 0.76, child: true }, mei: { url, scale: 0.97 } }, pools: { child: [{ url, scale: 0.73 }] } };
    const [nao, pooled, mei] = await dressed(manifest, [cast("nao"), passerBy(3, "child"), cast("mei")]);
    for (const child of [nao!, pooled!]) {
      expect(child.url).toBe(url);
      const seen = bareLegs(child);
      expect(seen.samples).toBeGreaterThan(1000);
      expect(seen.bare).toBe(0);
      expect(seen.high).toBe(0);
      expectDarkLeggings(child.meshes, url);
      expect(child.meshes.filter((m) => definesOf(m).includes("LEGGINGS")).every((m) => uniformsOf(m)._floats.leggingsBare === 0)).toBe(true);
    }
    // A grown woman's own outfit is the file's.
    if (url !== "mori.vrm") expect(mei!.meshes.filter((m) => definesOf(m).includes("LEGGINGS")).length).toBe(0);
    if (url === "civilian.vrm") expect(bareLegs(mei!).bare).toBeGreaterThan(500);
  });

  it("covers every named child of the game's manifest and the looks of the children's pool, from the hips to the shoes", { timeout: 60_000 }, async () => {
    const named = Object.entries(GAME.cast!).filter(([, s]) => s.child).map(([k]) => k);
    expect(named).toContain("hina");
    const people = [...named.map(cast), ...Array.from({ length: 6 }, (_, i) => passerBy(i * 101 + 3, "child"))];
    for (const [i, child] of (await dressed(GAME, people)).entries()) {
      const seen = bareLegs(child);
      expect(seen.samples, `child ${i}`).toBeGreaterThan(1000);
      expect(seen.bare, `child ${i}`).toBe(0);
      expect(seen.high, `child ${i}`).toBe(0);
      expectDarkLeggings(child.meshes, `child ${i}`);
    }
  });
});

describe("a child's look (ADR-0132 E0)", () => {
  it("has leggings in the hue of its skirt, darkened to one limit, and dark ones where the outfit names none", () => {
    const of = (bottom: string | null) => childLookOf({ ...variantOf(3), bottom }).leggings;
    expect([of("#ffffff"), of("#ff8000"), of("#343434"), of("#23262d"), of("#000000"), of(null)]).toEqual(["#343434", "#341a00", "#343434", "#23262d", "#000000", "#23262d"]);
    // Two looks that differ by them alone are not the same look.
    expect(variantText(childLookOf(variantOf(3)))).not.toBe(variantText(variantOf(3)));
    expect(variantOf(3).leggings).toBeNull();
  });
});

describe("the one-piece of mori.vrm (ADR-0132 E0)", () => {
  it("has its cut-out panels lined in every pass, and the thighs under it covered, on Hana and the background alike", { timeout: 60_000 }, async () => {
    const manifest: CharacterModelManifest = { ...GAME, pools: { ...GAME.pools, civilian: [{ url: "mori.vrm", scale: 0.98, body: "woman" }] } };
    const people = await dressed(manifest, [cast("hana"), ...[1, 2, 3, 4].map((l) => passerBy(l * 97, "woman"))]);
    for (const [i, woman] of people.entries()) {
      expect(woman.url).toBe("mori.vrm");
      const dress = woman.meshes.filter((m) => toonSourceOf(m)?.source.part === "torso");
      expect(dress.length, `${i}`).toBeGreaterThan(0);
      for (const m of dress) {
        expect(definesOf(m), `${i}`).toContain("LINING");
        expect(definesOf(m), `${i}`).not.toContain("ALPHATEST");
        // The ink, the shadow and the geometry buffer ask for this one: no hole there either.
        expect(m.material!.getAlphaTestTexture(), `${i}`).toBeNull();
        const c = uniformsOf(m)._colors3.lining!;
        expect(c.b > c.r && c.b > c.g && Math.max(c.r, c.g, c.b) < 0.35, `${i} navy`).toBe(true);
      }
      const seen = bareLegs(woman);
      expect(seen.samples, `${i}`).toBeGreaterThan(1000);
      expect(seen.bare, `${i}`).toBe(0);
      expect(seen.high, `${i}`).toBe(0);
      expectDarkLeggings(woman.meshes, `${i}`);
      // The stockings painted on the skin stay: only bare skin takes the cloth.
      expect(seen.stockings, `${i}`).toBeGreaterThan(1000);
    }
  });

  it("is lined where the file cuts it, up to the edge the other cut-outs have, and painted before the tint", () => {
    const lining = [0.1, 0.2, 0.4];
    const at = (alpha: number, defines: readonly string[], baseColor: readonly number[]) => texelRule(["LINING", ...defines])({ baseSampler: [0.8, 0.6, 0.5, alpha], vUV: [0, 0], baseColor, lining });
    const white = [1, 1, 1];
    expect([at(0, [], white), at(0.499, [], white), at(0.5, [], white), at(1, [], white)]).toEqual([lining, lining, [0.8, 0.6, 0.5], [0.8, 0.6, 0.5]]);
    // A recoloured dress: the lining shades the tint as the cloth does, not a hole of its old colour.
    const luma = (c: readonly number[]) => 0.3 + 0.85 * (0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!);
    expect(at(0.499, ["TINT"], [1, 0, 0])![0]).toBeCloseTo(luma(lining), 6);
    expect(at(0.5, ["TINT"], [1, 0, 0])![0]).toBeCloseTo(luma([0.8, 0.6, 0.5]), 6);
  });

  it("wears its leggings up to a height of the rest pose, over all the skin or only the bare", () => {
    expect(restHeightRule(["LEGGINGS"])([0.3, 0.7, 0.2])).toBe(0.7);
    const cloth = [0.1, 0.1, 0.2];
    const at = (texel: readonly number[], height: number, bare: number) => texelRule(["LEGGINGS"])({ baseSampler: texel, vUV: [0, 0], baseColor: [1, 1, 1], vRestHeight: height, leggings: cloth, leggingsTop: 1, leggingsBare: bare });
    const [skin, stocking] = [[0.9, 0.7, 0.6, 1], [0.2, 0.2, 0.4, 1]];
    expect([at(skin, 0.99, 0), at(skin, 1.01, 0), at(stocking, 0.99, 0)]).toEqual([cloth, skin.slice(0, 3), cloth]);
    expect([at(skin, 0.99, 1), at(skin, 1.01, 1), at(stocking, 0.99, 1)]).toEqual([cloth, skin.slice(0, 3), stocking.slice(0, 3)]);
    // The painted skin's shadows are only a little redder than blue; the stockings' lights no more than a grey is.
    expect([at([0.56, 0.5, 0.5, 1], 0.5, 1), at([0.54, 0.5, 0.5, 1], 0.5, 1)]).toEqual([cloth, [0.54, 0.5, 0.5]]);
  });
});
