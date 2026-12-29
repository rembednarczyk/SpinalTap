import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, LoadAssetContainerAsync, type Mesh, MeshClass, VertexBuffer, loadGltfPlugin } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { GARMENT_ASSETS, GarmentAssets, type SkinnedGarmentId } from "../src/renderer/garment-assets";
import { ModelLibrary } from "../src/renderer/model-library";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, readModelFile, serveModels } from "./game-models";

/**
 * The boxes of a character's meshes, by which Babylon leaves out what is off the screen and sorts the see-through ones,
 * are measured once for each file and copied to its figures (G-622): on main `kurosawa.vrm` skinned all its vertices
 * on the processor 131 times as it loaded and 13 times more for each figure.
 */

beforeEach(async () => {
  serveModels();
  await loadGltfPlugin();
});

afterEach(() => {
  disposeModelScenes();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Counts the times a skinned mesh is measured from now on. */
const measures = (): (() => number) => {
  const real = MeshClass.prototype.refreshBoundingInfo;
  let n = 0;
  vi.spyOn(MeshClass.prototype, "refreshBoundingInfo").mockImplementation(function (this: MeshClass, ...of: Parameters<typeof real>) {
    if (this.skeleton) n++;
    return real.apply(this, of);
  });
  return () => n;
};

const isSkinned = (m: AbstractMesh): boolean => m.skeleton !== null && m.getTotalVertices() > 0;
const boxOf = (m: AbstractMesh): number[] => [m.getBoundingInfo().minimum, m.getBoundingInfo().maximum].flatMap((v) => v.asArray());
/** The generator's hair, the one mesh of its files on the head alone. */
const OWN_HAIR = /Body_primitive1$/;
/** A box with the room for the figure's poses on either side (G-2131), of the body or of what hangs on its head. The generator's face goes on down the neck, which the body carries, and its hair is a part of `Body` on the head alone. */
const roomy = (box: readonly number[], name: string, url: string): number[] => {
  const room = (isGenerated(url) ? OWN_HAIR : /Face/).test(name) ? [0.1, 0.12, 0.25] : /Hair/.test(name) ? [0.25, 0.2, 0.35] : [0.45, 0.45, 1.15];
  return box.map((v, i) => v + (i < 3 ? -1 : 1) * room[i % 3]!);
};
const rounded = (box: readonly number[]): number[] => box.map((v) => Math.round(v * 1e4) / 1e4);

describe("the boxes of a character's meshes (G-622)", () => {
  it.each(GAME_MODEL_FILES)("%s: measured once for the vertices its meshes share, not again for a figure, and as Babylon measures them, with room for its poses", async (url) => {
    const babylons = (await LoadAssetContainerAsync(readModelFile(url), modelScene(), { pluginExtension: ".glb" })).meshes.filter(isSkinned);
    const shared = new Set(babylons.map((m) => (m as Mesh).getVertexBuffer(VertexBuffer.PositionKind))).size;
    const today = new Map(babylons.map((m) => [m.name, boxOf(m)]));

    // The generator's body and clothes are meshes of their own vertices: one box for all of them, or the boots leave theirs (ADR-0132 E7).
    const body = [...today].filter(([name]) => isGenerated(url) && !OWN_HAIR.test(name));
    if (body.length > 0) {
      const all = Array.from({ length: 6 }, (_, i) => (i < 3 ? Math.min : Math.max)(...body.map(([, box]) => box[i]!)));
      for (const [name] of body) today.set(name, all);
    }

    const measured = measures();
    const scene = modelScene();
    const library = new ModelLibrary(scene, new ToonMaterials(scene));
    await library.preload({ url });
    expect(measured()).toBe(shared);
    const figures = [await library.instantiate({ url }, "a"), await library.instantiate({ url }, "b")];
    expect(measured()).toBe(shared);

    for (const { meshes, prefix } of [{ meshes: library.templateMeshes(), prefix: "" }, ...figures]) {
      const skinned = meshes.filter(isSkinned);
      expect(skinned.length).toBeGreaterThan(isGenerated(url) ? 7 : 10);
      for (const m of skinned) expect([m.name, rounded(boxOf(m))]).toEqual([m.name, rounded(roomy(today.get(m.name.slice(prefix.length))!, m.name, url))]);
    }
    // Each figure's are its own: they follow it, not the other.
    const [a, b] = figures.map((f) => f.meshes.find(isSkinned)!);
    figures[1]!.root.position.x += 50;
    for (const m of [a!, b!]) {
      m.computeWorldMatrix(true);
      (m.parent as AbstractMesh | null)?.computeWorldMatrix(true);
      m.computeWorldMatrix(true);
    }
    const [boxA, boxB] = [a!.getBoundingInfo().boundingBox, b!.getBoundingInfo().boundingBox];
    expect(boxB.centerWorld.x - boxA.centerWorld.x).toBeCloseTo(50, 3);
  });

  it("does not measure a garment's file, of which only the cloth is read", async () => {
    const measured = measures();
    const scene = modelScene();
    const garments = new GarmentAssets(scene, new ToonMaterials(scene));
    for (const id of Object.keys(GARMENT_ASSETS) as SkinnedGarmentId[]) expect((await garments.template(id))!.geometry.positions.length).toBeGreaterThan(300);
    expect(measured()).toBe(0);
  });
});
