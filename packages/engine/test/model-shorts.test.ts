import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Mesh, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterModelManifest, type ModelInstance, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/*
 * Shorts under her skirt (ADR-0125 4b2a): a hip-high kick opens the skirt, so the game's own manifest dresses her in
 * them, in the skirt's cloth, over the skin of the hips and the tops of the thighs and above the skirt's hem.
 */

const heroine = (JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest).heroine!;
const isShorts = (m: AbstractMesh): boolean => m.name.endsWith("-shorts");

let library: ModelLibrary;
let her: ModelInstance;
beforeAll(async () => {
  serveModels();
  const scene = modelScene();
  library = new ModelLibrary(scene, new ToonMaterials(scene));
  her = await library.instantiate(heroine, "her");
});
afterAll(disposeModelScenes);
afterEach(() => vi.unstubAllGlobals());

const bone = (name: string): TransformNode => her.root.getDescendants(false).find((n) => n.name === `her-J_Bip_${name}`) as TransformNode;
/** The heights of the corners of a mesh's own triangles, in the world. */
const heights = (m: AbstractMesh): number[] => {
  const at = m.getVerticesData(VertexBuffer.PositionKind)!;
  const w = m.computeWorldMatrix(true);
  return [...new Set(m.getIndices()!)].map((v) => Vector3.TransformCoordinates(new Vector3(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]), w).y);
};

describe("shorts under her skirt (ADR-0125 4b2a)", () => {
  it("the game's heroine wears one pair, in the skirt's cloth, turned the way her skin is", () => {
    const shorts = her.meshes.filter(isShorts) as Mesh[];
    expect(shorts).toHaveLength(1);
    const skirt = her.meshes.find((m) => toonSourceOf(m)?.source.part === "legs" && !isShorts(m))!;
    const skin = her.meshes.find((m) => `${m.name}-shorts` === shorts[0]!.name) as Mesh;
    expect(toonSourceOf(skin)!.source.part).toBe("skin");
    expect(shorts[0]!.material).toBe(skirt.material);
    // A new mesh faces the other way: lit from inside, the shorts shone grey.
    expect(shorts[0]!.sideOrientation).toBe(skin.sideOrientation);
    expect(shorts[0]!.skeleton).toBe(skin.skeleton);
  });

  it("they cover the hips and a third of the thigh, and end above the skirt's hem", () => {
    const [thigh, knee] = [bone("L_UpperLeg"), bone("L_LowerLeg")].map((n) => (n.computeWorldMatrix(true), n.getAbsolutePosition().y));
    const down = (y: number): number => (thigh! - y) / (thigh! - knee!);
    const shorts = heights(her.meshes.find(isShorts)!);
    const skirt = heights(her.meshes.find((m) => toonSourceOf(m)?.source.part === "legs" && !isShorts(m))!);
    expect(down(Math.min(...shorts))).toBeGreaterThan(0.25);
    expect(down(Math.min(...shorts))).toBeLessThan(0.37);
    expect(Math.min(...skirt)).toBeLessThan(Math.min(...shorts) - 0.02);
    expect(Math.max(...shorts)).toBeGreaterThan(thigh! + 0.03);
  });

  it("they lie 3 mm off the skin, all over", () => {
    const shorts = her.meshes.find(isShorts)!;
    const skin = her.meshes.find((m) => `${m.name}-shorts` === shorts.name)!;
    const [a, s, n] = [shorts.getVerticesData(VertexBuffer.PositionKind)!, skin.getVerticesData(VertexBuffer.PositionKind)!, shorts.getVerticesData(VertexBuffer.NormalKind)!];
    const own = new Set<string>();
    const key = (x: number, y: number, z: number): string => [x, y, z].map((v) => Math.round(v * 1e4)).join();
    for (let i = 0; i < s.length; i += 3) own.add(key(s[i]!, s[i + 1]!, s[i + 2]!));
    let on = 0;
    for (let i = 0; i < a.length; i += 3) if (own.has(key(a[i]! - n[i]! * 0.003, a[i + 1]! - n[i + 1]! * 0.003, a[i + 2]! - n[i + 2]! * 0.003))) on++;
    expect(on / (a.length / 3)).toBeGreaterThan(0.9);
  });

  it("none without the manifest's word, and none on a figure in trousers", async () => {
    serveModels();
    const plain = await library.instantiate({ ...heroine, shorts: false }, "plain");
    expect(plain.meshes.filter(isShorts)).toHaveLength(0);
    const trousers = await library.instantiate({ url: "ganger.vrm", shorts: true }, "trousers");
    expect(trousers.meshes.length).toBeGreaterThan(0);
    expect(trousers.meshes.filter(isShorts)).toHaveLength(0);
  });
});
