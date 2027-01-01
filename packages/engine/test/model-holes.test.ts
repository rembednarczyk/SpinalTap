// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { inflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Texture } from "../src/babylon";
import { CUT_EDGE, mayCut } from "../src/npr/cut-outs";
import { ToonMaterials } from "../src/npr/toon-material";
import { mayHaveHoles } from "../src/renderer/model-holes";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, readModelFile, serveModels } from "./game-models";
import { decodePng } from "./png-rgba";

/**
 * Which cut-out textures of the character files have holes (ADR-0132 E0), against the texels
 * themselves: a hole left off the list would be painted over, a solid cloth on it only costs time.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  disposeModelScenes();
});

interface Gltf {
  readonly materials: { readonly name: string; readonly alphaMode?: string; readonly pbrMetallicRoughness: { readonly baseColorTexture: { readonly index: number } } }[];
  readonly textures: { readonly source: number }[];
  readonly images: { readonly bufferView: number }[];
  readonly bufferViews: { readonly byteOffset?: number; readonly byteLength: number }[];
}

/** The lowest alpha of the texture of each material the file calls cut out or blended, by the material's name. */
const alphasOf = (file: string): Map<string, number> => {
  const b = readModelFile(file);
  const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as Gltf;
  const out = new Map<string, number>();
  for (const m of gltf.materials.filter((x) => x.alphaMode === "MASK" || x.alphaMode === "BLEND")) {
    const view = gltf.bufferViews[gltf.images[gltf.textures[m.pbrMetallicRoughness.baseColorTexture.index]!.source]!.bufferView]!;
    const at = 20 + length + 8 + (view.byteOffset ?? 0);
    const { data } = decodePng(b.subarray(at, at + view.byteLength), inflateSync as (bytes: Uint8Array) => Uint8Array);
    let low = 255;
    for (let i = 3; i < data.length; i += 4) if (data[i]! < low) low = data[i]!;
    out.set(m.name, low / 255);
  }
  return out;
};

describe("the holes in the character files' textures (ADR-0132 E0)", () => {
  // Every material the engine would cut by the file's word (the back of the hair too, which is BLEND
  // there), loaded as the game loads it, against the lowest alpha of its texture.
  it.each(GAME_MODEL_FILES.filter((file) => !isGenerated(file)))("%s: cut are the materials with texels under the edge, and no other", { timeout: 60_000 }, async (file) => {
    const alphas = alphasOf(file);
    serveModels();
    const scene = modelScene();
    const { meshes } = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url: file }, "one");
    const cut = new Map<string, boolean>();
    for (const m of meshes) {
      const source = toonSourceOf(m)?.source;
      // The one-piece is lined: opaque, whatever its texture has.
      if (!source?.alphaTest || source.alphaBlend || source.lining || !source.texture) continue;
      cut.set(source.texture.name.replace(/ \(Base Color\)$/, ""), m.material!.getAlphaTestTexture() !== null);
    }
    expect(cut.size).toBeGreaterThan(5);
    expect(Object.fromEntries(cut)).toEqual(Object.fromEntries([...cut.keys()].map((name) => [name, alphas.get(name)! < CUT_EDGE])));
    expect([...cut.values()]).toContain(true);
    expect([...cut.values()]).toContain(false);
  });

  it.each(GAME_MODEL_FILES.filter(isGenerated))("%s of the generator: cut is what its file calls cut out, which has holes, and nothing is blended", { timeout: 60_000 }, async (file) => {
    const holed = [...alphasOf(file)];
    expect(holed.map(([name]) => name)).toEqual(file === "seki.vrm" ? ["F00_B_Eye_Mech"] : []);
    for (const [name, low] of holed) expect(low, name).toBeLessThan(CUT_EDGE);
    serveModels();
    const scene = modelScene();
    const { meshes } = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url: file }, "one");
    const drawn = meshes.filter((m) => toonSourceOf(m));
    expect(drawn.length).toBeGreaterThan(7);
    expect(drawn.filter((m) => m.material!.needAlphaBlending()).map((m) => m.name)).toEqual([]);
    const cut = drawn.filter((m) => m.material!.getAlphaTestTexture() !== null).map((m) => toonSourceOf(m)!.source.texture!.name.replace(/ \(Base Color\)$/, ""));
    expect([...new Set(cut)]).toEqual(holed.map(([name]) => name));
  });

  it("knows a file by its name, and takes a file or a texture nobody measured for one with holes", () => {
    const top = "F00_001_01_Tops_01_CLOTH";
    expect([mayHaveHoles("./models/seki.vrm?v=3", top), mayHaveHoles("seki.vrm#1", top), mayHaveHoles("models/new.vrm", top)]).toEqual([false, false, true]);
    expect(mayCut({} as Texture)).toBe(true);
    // Megabytes of a file in its address: read at once, not once a slash.
    const at = performance.now();
    expect(mayHaveHoles(`data:model/gltf-binary;base64,${"AAAAAAAAAAAAAAA/".repeat(300_000)}==`, top)).toBe(true);
    expect(performance.now() - at).toBeLessThan(1000);
  });
});
