import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type AssetContainer, Bone, LoadAssetContainerAsync, Matrix, type Mesh, MeshClass, type Scene, Skeleton, VertexBuffer, VertexData, loadGltfPlugin } from "../src/babylon";
import { MorphTarget } from "@babylonjs/core/Morph/morphTarget";
import { MorphTargetManager } from "@babylonjs/core/Morph/morphTargetManager";
import { boxSkinnedMeshes, cloneBoxed, loadUnboxed } from "../src/renderer/model-bounds";
import { roomToMove, setRoom, shareBodyBox } from "../src/renderer/pose-room";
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

/** From where to where a mesh's box is up, without the room for its figure's poses (0.45 m on either side, G-2131) when it has bones. */
const heights = (m: Mesh): [number, number] => {
  const room = m.skeleton ? 0.45 : 0;
  const { minimum, maximum } = m.getBoundingInfo();
  return [Math.round((minimum.y + room) * 1e5) / 1e5, Math.round((maximum.y - room) * 1e5) / 1e5];
};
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
    // Nor does it leave a vector for every vertex behind.
    expect([first._positions, other._positions]).toEqual([null, null]);
    vi.restoreAllMocks();
  });

  it("measures by itself a mesh of the same positions hung on other bones, or on another skeleton", () => {
    const scene = modelScene();
    const first = triangle(scene, skeletonOf(scene), 1);
    const otherBones = over(first, [VertexBuffer.PositionKind, VertexBuffer.MatricesWeightsKind]);
    const still = over(first, ALL);
    still.skeleton = new Skeleton("n", "n", scene);
    new Bone("still", still.skeleton, null, Matrix.Identity());
    new Bone("still2", still.skeleton, null, Matrix.Identity());
    const light = over(first, [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind]);
    light.setVerticesData(VertexBuffer.MatricesWeightsKind, [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]);
    const tall = over(first, [VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind]);
    tall.setVerticesData(VertexBuffer.PositionKind, [0, 0, 0, 1, 0, 0, 0, 4, 0]);
    boxSkinnedMeshes([first, otherBones, still, light, tall]);
    expect([first, otherBones, still, light, tall].map(heights)).toEqual([[2, 3], [0, 1], [0, 1], [0, 1], [2, 6]]);
  });

  it("measures by itself a mesh whose fifth bone on is another, or weighs otherwise", () => {
    const scene = modelScene();
    const EXTRA = [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind] as const;
    const [up, still] = [1, 0].map((bone) => [bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0]);
    const all = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const first = triangle(scene, skeletonOf(scene), 1);
    // The fifth bone carries it all.
    first.setVerticesData(VertexBuffer.MatricesWeightsKind, all.map(() => 0));
    const eight = (kinds: readonly string[], bones: number[], weights: number[]): Mesh => {
      const m = over(first, [...ALL, ...kinds]);
      if (!kinds.includes(EXTRA[0])) m.setVerticesData(EXTRA[0], bones);
      if (!kinds.includes(EXTRA[1])) m.setVerticesData(EXTRA[1], weights);
      m.numBoneInfluencers = 8;
      return m;
    };
    first.setVerticesData(EXTRA[0], up!);
    first.setVerticesData(EXTRA[1], all);
    first.numBoneInfluencers = 8;
    const otherBone = eight([EXTRA[1]], still!, all);
    const otherWeight = eight([EXTRA[0]], up!, all.map((_, i) => (i % 4 === 1 ? 1 : 0)));
    boxSkinnedMeshes([first, otherBone, otherWeight]);
    expect([first, otherBone, otherWeight].map(heights)).toEqual([[2, 3], [0, 1], [0, 1]]);
  });

  it.each([1, 0.3])("measures by itself a mesh with a blend shape on at %f", (on) => {
    const scene = modelScene();
    const first = triangle(scene, skeletonOf(scene), 1);
    const smile = over(first, ALL);
    smile.morphTargetManager = new MorphTargetManager(scene);
    const shape = new MorphTarget("up", on, scene);
    shape.setPositions(new Float32Array([0, 0, 0, 1, 0, 0, 0, 5, 0]));
    smile.morphTargetManager.addTarget(shape);
    boxSkinnedMeshes([first, smile]);
    expect(heights(first)).toEqual([2, 3]);
    expect(heights(smile)[1]).toBeCloseTo(3 + 4 * on, 5);
  });

  /** A figure's skeleton with a head and a lock of hair on it, a mesh of each part, and one with a corner on the head. */
  const figure = (scene: Scene) => {
    const skeleton = skeletonOf(scene);
    const head = new Bone("J_Bip_C_Head", skeleton, null, Matrix.Identity());
    new Bone("J_Sec_Hair1", skeleton, head, Matrix.Identity());
    const parts = { body: triangle(scene, skeleton, 0), face: triangle(scene, skeleton, 2), lock: triangle(scene, skeleton, 3), collar: triangle(scene, skeleton, 2), fringe: triangle(scene, skeleton, 2) };
    parts.collar.setVerticesData(VertexBuffer.MatricesIndicesKind, [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]);
    parts.fringe.setVerticesData(VertexBuffer.MatricesIndicesKind, [3, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]);
    return { skeleton, ...parts };
  };
  /** How far a mesh's box is past the triangle on every side; the two sides are the same. */
  const roomOf = (m: Mesh): number[] => {
    const { minimum, maximum } = m.getBoundingInfo();
    const [lo, hi] = [[-minimum.x, -minimum.y, -minimum.z], [maximum.x - 1, maximum.y - 1, maximum.z]].map((side) => side.map((x) => Math.round(x * 1e4) / 1e4));
    expect(lo).toEqual(hi);
    return lo!;
  };

  it("gives a mesh the room of what carries it, the wide one till its figure is known to stand or walk (G-2131)", () => {
    const { skeleton, body, face, lock, collar, fringe } = figure(modelScene());
    const meshes = [body, face, lock, collar, fringe];
    boxSkinnedMeshes(meshes);
    const wide = [[0.45, 0.45, 1.15], [0.1, 0.12, 0.25], [0.25, 0.2, 0.35], [0.45, 0.45, 1.15], [0.25, 0.2, 0.35]];
    const easy = [[0.05, 0.1, 0.85], [0.05, 0.08, 0.165], [0.25, 0.2, 0.35], [0.05, 0.1, 0.85], [0.25, 0.2, 0.35]];
    expect(meshes.map(roomOf)).toEqual(wide);
    for (let i = 0; i < 3; i++) {
      setRoom(skeleton, true);
      setRoom(skeleton, true);
      expect(meshes.map(roomOf)).toEqual(easy);
      setRoom(skeleton, false);
      setRoom(skeleton, false);
      expect(meshes.map(roomOf)).toEqual(wide);
    }
  });

  it("gives the body and all on its skeleton one box, what is on another its own, in the smaller room too (ADR-0132 E7)", () => {
    const scene = modelScene();
    const { skeleton, body, face } = figure(scene);
    const [boots, apart, none] = [triangle(scene, skeleton, 0), figure(scene), triangle(scene, null, 0)];
    boots.setVerticesData(VertexBuffer.PositionKind, [0, -3, 0, 5, 0, 0, 0, 0, 2]);
    const { face: head, lock } = apart;
    const meshes = [face, body, boots, head, lock, none];
    boxSkinnedMeshes(meshes);
    shareBodyBox(meshes);
    const box = (m: Mesh): number[] => [m.getBoundingInfo().minimum, m.getBoundingInfo().maximum].flatMap((v) => v.asArray()).map((v) => Math.round(v * 1e3) / 1e3);
    const [whole, less] = [[-0.45, -3.45, -1.15, 5.45, 1.45, 3.15], [-0.05, -3.1, -0.85, 5.05, 1.1, 2.85]];
    expect(meshes.map(box)).toEqual([whole, whole, whole, [-0.1, -0.12, -0.25, 1.1, 1.12, 0.25], [-0.25, -0.2, -0.35, 1.25, 1.2, 0.35], [0, 0, 0, 1, 1, 0]]);
    setRoom(skeleton, true);
    expect([face, body, boots].map(box)).toEqual([less, less, less]);
  });

  it("swings that box out to the sides as well where the hair is one of them (ADR-0132 E8s)", () => {
    const { skeleton, body, lock } = figure(modelScene());
    boxSkinnedMeshes([body, lock]);
    shareBodyBox([body, lock]);
    setRoom(skeleton, true);
    for (const mesh of [body, lock]) expect(roomOf(mesh)).toEqual([0.25, 0.2, 0.85]);
  });

  it("gives the figure built of parts its own, and a garment put on meanwhile what the figure has", () => {
    const scene = modelScene();
    const { skeleton } = figure(scene);
    const mesh = (of?: "parts") => {
      const m = triangle(scene, skeleton, 0);
      m.refreshBoundingInfo();
      roomToMove(m, of);
      return m;
    };
    const parts = mesh("parts");
    expect(roomOf(parts)).toEqual([2.9, 1.8, 2.05]);
    setRoom(skeleton, true);
    const vest = mesh();
    expect([parts, vest].map(roomOf)).toEqual([[1.15, 0.9, 1.35], [0.05, 0.1, 0.85]]);
    parts.dispose();
    const after = vi.spyOn(parts, "buildBoundingInfo");
    setRoom(skeleton, false);
    expect(roomOf(vest)).toEqual([0.45, 0.45, 1.15]);
    expect(after).not.toHaveBeenCalled();
  });

  it("gives meshes over the same vertices, and a figure's copies, the room of the one measured, each figure's by itself", async () => {
    const scene = modelScene();
    const file = await loadUnboxed(readModelFile("civilian.vrm"), scene, ".glb");
    boxSkinnedMeshes(file.meshes);
    const [a, b] = ["a", "b"].map((name) => cloneBoxed(file, (n) => `${name}-${n}`).rootNodes.flatMap((n) => n.getChildMeshes(false)).filter((m) => m.skeleton && m.getTotalVertices() > 0));
    const depth = (m: AbstractMesh): number => m.getBoundingInfo().maximum.z - m.getBoundingInfo().minimum.z;
    const was = a!.map(depth);
    for (const skeleton of new Set(a!.map((m) => m.skeleton!))) setRoom(skeleton, true);
    const less = (m: AbstractMesh): number => (/Face/.test(m.name) ? 0.17 : /Hair/.test(m.name) ? 0 : 0.6);
    expect(a!.map((m, i) => [m.name, Math.round((was[i]! - depth(m)) * 1e4) / 1e4])).toEqual(a!.map((m) => [m.name, less(m)]));
    expect(b!.map(depth)).toEqual(was);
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
    expect(heights(figure)).toEqual([0, 3]);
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
    // Its blend shape stands on in the file, which the geometry alone does not tell.
    expect(heights(babylons!)).toEqual([0, 3]);
    expect(heights(ours!)).toEqual([0, 3]);
  });
});

const floats = (...of: number[]): string => String.fromCharCode(...new Uint8Array(new Float32Array(of).buffer));

/** A triangle without bones whose blend shape, on in the file, lifts its top by 2 m; the file does not say how big it is, so Babylon measures it. */
const PROP = `data:${JSON.stringify({
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, targets: [{ POSITION: 1 }] }], weights: [1] }],
  accessors: [0, 1].map((bufferView) => ({ bufferView, componentType: 5126, count: 3, type: "VEC3" })),
  bufferViews: [0, 36].map((byteOffset) => ({ buffer: 0, byteOffset, byteLength: 36 })),
  buffers: [{ byteLength: 72, uri: `data:application/octet-stream;base64,${btoa(floats(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0))}` }],
})}`;
