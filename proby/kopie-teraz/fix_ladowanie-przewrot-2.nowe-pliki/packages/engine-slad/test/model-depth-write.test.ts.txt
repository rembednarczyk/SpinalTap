import { afterEach, describe, expect, it, vi } from "vitest";
import { ToonMaterials } from "../src/npr/toon-material";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, serveModels } from "./game-models";

/**
 * Every solid or cut-out part of a character is drawn with its depth (G-2006): the loader took
 * `kaito.vrm`'s vertex colours for transparency, so all of him was blended, back to front.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  disposeModelScenes();
});

describe("the depth of the characters' materials (G-2006)", () => {
  it.each(GAME_MODEL_FILES)("%s: only its thin blended layers are drawn without depth", { timeout: 20_000 }, async (url) => {
    serveModels();
    const scene = modelScene();
    const model = await new ModelLibrary(scene, new ToonMaterials(scene)).instantiate({ url }, "one");
    const drawn = model.meshes.filter((m) => m.getTotalVertices() > 0 && toonSourceOf(m));
    expect(drawn.length).toBeGreaterThan(5);
    for (const m of drawn) {
      const { source } = toonSourceOf(m)!;
      expect(m.material!.needAlphaBlendingForMesh(m), `${m.name} (${m.material!.name})`).toBe(source.alphaBlend && source.texture !== null);
      expect(m.material!.disableDepthWrite, m.name).toBe(false);
    }
    // The hair and the irises, which vanished, are among the solid ones; the generator's file has nothing else.
    if (isGenerated(url)) expect(drawn.filter((m) => m.material!.needAlphaBlendingForMesh(m)).map((m) => m.name)).toEqual([]);
    else expect(drawn.some((m) => toonSourceOf(m)!.source.layer === 3 && !m.material!.needAlphaBlendingForMesh(m))).toBe(true);
  });
});
