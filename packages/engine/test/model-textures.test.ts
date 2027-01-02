import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { GAME_MODEL_FILES, basePixelsOf, disposeModelScenes, gpuMiB, modelScene, serveModels } from "./game-models";

afterEach(() => {
  disposeModelScenes();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * ADR-0076 §4: what a loaded model keeps in memory. VRoid materials are KHR_materials_unlit, so
 * Babylon decodes their base textures only (no normal maps, matcaps or emission); the loader then
 * lets go of every texture no toon material reads, such as the hidden "EyeExtra" layer's.
 */
describe("the cast's models keep only the textures the toon shader reads (ADR-0076)", () => {
  for (const url of GAME_MODEL_FILES) {
    it(`${url}: every kept texture paints a drawn mesh`, async () => {
      serveModels();
      const scene = new Scene(new NullEngine());
      const library = new ModelLibrary(scene, new ToonMaterials(scene));
      const model = await library.instantiate({ url }, "m");
      const all = await library.texturesOf({ url });
      // The sheet's maps of shade (ADR-0142), a byte a texel and no mips: one for the face, one for the neck.
      const shades = new Set<unknown>(model.meshes.map((m) => toonSourceOf(m)?.source.shade).filter((t) => t));
      const [kept, laid] = [all.filter((t) => !shades.has(t)), all.filter((t) => shades.has(t))];
      expect(laid.length).toBe(shades.size);
      const laidMib = laid.reduce((sum, t) => sum + t.getSize().width * t.getSize().height, 0) / 2 ** 20;
      expect(laidMib).toBeLessThanOrEqual(1.25);
      const painting = new Set<unknown>(model.meshes.map((m) => toonSourceOf(m)?.source.texture).filter((t) => t));
      const pixels = basePixelsOf(url);
      // Five materials of the generator's file read one picture, which the card has once.
      const cards = new Map(kept.map((t) => [t.getInternalTexture(), pixels.get(t.name)]));
      expect(cards.size).toBe(new Set(kept.map((t) => pixels.get(t.name)?.image)).size);
      const mib = [...cards.values()].reduce((sum, p) => sum + gpuMiB(p?.pixels ?? 0), 0);
      console.info(`[textures] ${url}: ${kept.length} textures, ${mib.toFixed(1)} MiB (RGBA8 + mips)`);
      for (const t of kept) {
        expect(painting.has(t), `${t.name}: read by no toon material`).toBe(true);
        expect(pixels.has(t.name), `${t.name}: a base colour texture`).toBe(true);
      }
      expect(kept.some((t) => /eyeextra/i.test(t.name))).toBe(false);
      // Base colour only: 41.7-47.0 MiB a file after the release, 44.3-49.7 before (ADR-0076 §4).
      expect(mib + laidMib).toBeLessThan(50);
      model.dispose();
    });
  }
});

/**
 * The character preview and the arena start their chance over for every picture, so that two runs draw the same. Babylon
 * draws a loaded file's address in its texture cache by the same chance: the second file got the first one's textures.
 */
it("a file loaded on the same run of chance as another keeps its own textures (G-2123)", async () => {
  serveModels();
  const scene = modelScene();
  const library = new ModelLibrary(scene, new ToonMaterials(scene));
  const from = new Map<unknown, string>();
  for (const url of ["seki.vrm", "mori.vrm"]) {
    let drawn = 0;
    vi.spyOn(Math, "random").mockImplementation(() => (drawn = (drawn + 0.137) % 1));
    const textures = await library.texturesOf({ url });
    expect(textures.length).toBeGreaterThan(4);
    for (const t of textures) {
      const inCard = t.getInternalTexture();
      expect([t.name, from.get(inCard) ?? url]).toEqual([t.name, url]);
      from.set(inCard, url);
    }
  }
});
