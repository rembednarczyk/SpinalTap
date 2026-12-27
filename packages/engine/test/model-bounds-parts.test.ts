import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AssetContainer, Bone, LoadAssetContainerAsync, Matrix, type Mesh, MeshClass, type Scene, Skeleton, VertexBuffer, VertexData, loadGltfPlugin } from "../src/babylon";
import { MorphTarget } from "@babylonjs/core/Morph/morphTarget";
import { MorphTargetManager } from "@babylonjs/core/Morph/morphTargetManager";
import { boxSkinnedMeshes, cloneBoxed, loadUnboxed } from "../src/renderer/model-bounds";
import { disposeModelScenes, modelScene, readModelFile } from "./game-models";

/** The measuring of a file's boxes by itself (G-622): which meshes share one, and what is left to Babylon. */

const refresh = MeshClass.prototype.refreshBoundingInfo;
beforeEach(loadGltfPlugin);
afterEach(() => {
  expect(MeshClass.prototype.refreshBoundingInfo).toBe(refresh);
  vi.restoreAllMocks();
  disposeModelScenes();
});

/** A bone that carries what hangs on it 2 m up, the other nowhere. */
const skeletonOf = (scene: Scene): Skeleton => {
  const s = new Skeleton("s", "s", scene);
  new Bone("still", s, null, Matrix.Identity());
  new Bone("up", s, null, Matrix.Translation(0, 2, 0), null, Matrix.Identity());
  return s;
};

/** A triangle 1 m wide, all of it on `bone`. */
const triangle = (scene: Scene, skeleton: Skeleton | null, bone: number, name = "t"): Mesh => {
  const m = new MeshClass(name, scene);
  const data = new VertexData();
  data.positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  data.indices = [0, 1, 2];
  data.matricesIndices = [bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0];
  data.matricesWeights = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  data.applyToMesh(m);
  m.skeleton = skeleton;
  return m;
};

/** A second mesh over the first's vertices. */
const over = (m: Mesh, kinds: readonly string[]): Mesh => {
  const other = triangle(m.getScene(), m.skeleton, 0, "other");
  for (const kind of kinds) other.setVerticesBuffer(m.getVertexBuffer(kind)!, false);
  return other;
};

const heights = (m: Mesh): [number, number] => [m.getBoundingInfo().minimum.y, m.getBoundingInfo().maximum.y];
const ALL = [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind];

describe("boxSkinnedMeshes", () => {
  it("measures a mesh as its bones carry it, once for all that share its vertices", () => {
    const scene = modelScene();
    const first = triangle(scene, skeletonOf(scene), 1);
    const other = over(first, ALL);
    const spy = vi.spyOn(MeshClass.prototype, "refreshBoundingInfo");
    boxSkinnedMeshes([first, other]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect([heights(first), heights(other)]).toEqual([[2, 3], [2, 3]]);
    expect(other.getBoundingInfo()).not.toBe(first.getBoundingInfo());
    vi.restoreAllMocks();
  });

  it("measures by itself a mesh of the same positions hung on other bones, or on another skeleton", () => {
    const scene = modelScene();
    const first = triangle(scene, skeletonOf(scene), 1);
    const otherBones = over(first, [VertexBuffer.PositionKind]);
    const still = over(first, ALL);
    still.skeleton = new Skeleton("n", "n", scene);
    new Bone("still", still.skeleton, null, Matrix.Identity());
    new Bone("still2", still.skeleton, null, Matrix.Identity());
    const light = over(first, [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind]);
    light.setVerticesData(VertexBuffer.MatricesWeightsKind, [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]);
    boxSkinnedMeshes([first, otherBones, still, light]);
    expect([first, otherBones, still, light].map(heights)).toEqual([[2, 3], [0, 1], [0, 1], [0, 1]]);
  });

  it("measures by itself a mesh with a blend shape on", () => {
    const scene = modelScene();
    const first = triangle(scene, skeletonOf(scene), 1);
    const smile = over(first, ALL);
    smile.morphTargetManager = new MorphTargetManager(scene);
    const shape = new MorphTarget("up", 1, scene);
    shape.setPositions(new Float32Array([0, 0, 0, 1, 0, 0, 0, 5, 0]));
    smile.morphTargetManager.addTarget(shape);
    boxSkinnedMeshes([first, smile]);
    expect([heights(first), heights(smile)]).toEqual([[2, 3], [2, 7]]);
  });

  it("leaves a mesh without bones as Babylon measured it", () => {
    const scene = modelScene();
    const plain = triangle(scene, null, 1);
    const spy = vi.spyOn(MeshClass.prototype, "refreshBoundingInfo");
    boxSkinnedMeshes([plain]);
    expect(spy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

describe("cloneBoxed and loadUnboxed", () => {
  it("clones a mesh without bones with Babylon's own box, and puts the measuring back though the cloning fails", async () => {
    const scene = modelScene();
    const prop = await loadUnboxed(PROP, scene, ".gltf");
    const spy = vi.spyOn(MeshClass.prototype, "refreshBoundingInfo");
    const figure = cloneBoxed(prop, (n) => `a-${n}`).rootNodes[0]!.getChildMeshes(false).find((m) => m.getTotalVertices() > 0) as Mesh;
    expect(spy).toHaveBeenCalled();
    expect(heights(figure)).toEqual([0, 1]);
    vi.restoreAllMocks();
    const broken = { instantiateModelsToScene: () => { throw new Error("no"); } } as unknown as AssetContainer;
    expect(() => cloneBoxed(broken, (n) => n)).toThrow("no");
  });

  it("measures no skinned mesh as it loads, and gives every mesh Babylon's measuring back", async () => {
    let skinned = 0;
    vi.spyOn(MeshClass.prototype, "refreshBoundingInfo").mockImplementation(function (this: MeshClass, ...of: Parameters<typeof refresh>) {
      if (this.skeleton) skinned++;
      return refresh.apply(this, of);
    });
    const file = await loadUnboxed(readModelFile("base-female.vrm"), modelScene(), ".glb");
    expect(skinned).toBe(0);
    expect(file.meshes.length).toBeGreaterThan(10);
    expect(file.meshes.filter((m) => Object.hasOwn(m, "refreshBoundingInfo"))).toEqual([]);
    vi.restoreAllMocks();
  });

  it("measures a mesh without bones as it loads", async () => {
    const [ours, babylons] = [await loadUnboxed(PROP, modelScene(), ".gltf"), await LoadAssetContainerAsync(PROP, modelScene(), { pluginExtension: ".gltf" })].map((c) => c.meshes.find((m) => m.getTotalVertices() > 0) as Mesh);
    expect(heights(ours!)).toEqual([0, 1]);
    expect(heights(babylons!)).toEqual([0, 1]);
  });
});

/** A triangle without bones whose file does not say how big it is, so that Babylon measures it. */
const PROP = `data:${JSON.stringify({
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3" }],
  bufferViews: [{ buffer: 0, byteLength: 36 }],
  buffers: [{ byteLength: 36, uri: `data:application/octet-stream;base64,${btoa(String.fromCharCode(...new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer)))}` }],
})}`;
