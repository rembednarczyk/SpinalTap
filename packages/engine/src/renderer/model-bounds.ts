import { type AbstractMesh, type AssetContainer, type BoundingInfo, LoadAssetContainerAsync, type Mesh, MeshClass, type Scene, VertexBuffer } from "../babylon";
import { isHeadBone } from "./model-rig";
import { roomToMove } from "./pose-room";

/**
 * The boxes round the meshes of a skinned file (G-622). Babylon measures one by skinning every vertex on the processor,
 * for each primitive as it loads and again for each clone, though the primitives of one glTF mesh share their vertices
 * and a clone stands as its file does. Here a file's boxes are measured once, and its figures take them over.
 */

const refreshOf = (): Mesh["refreshBoundingInfo"] => MeshClass.prototype.refreshBoundingInfo;

let filesOfBytes = 0;

/**
 * Where a file's textures are kept in Babylon's cache, which a file given as bytes has no address for. Babylon makes one up
 * by `Math.random`, and a page that starts its chance over (the character preview, the arena) got the last file's textures
 * for the next one's (G-2123); so the files are counted.
 */
const addressOf = (source: string | Uint8Array): { rootUrl?: string } => (typeof source === "string" ? {} : { rootUrl: `bytes-${++filesOfBytes}/` });

/** Loads a glTF file without the boxes of its skinned meshes: `boxSkinnedMeshes` measures them when they are wanted. */
export const loadUnboxed = async (source: string | Uint8Array, scene: Scene, pluginExtension: string | undefined): Promise<AssetContainer> => {
  const held: AbstractMesh[] = [];
  const hold = (mesh: AbstractMesh): void => {
    held.push(mesh);
    (mesh as Mesh).refreshBoundingInfo = function (this: Mesh, ...of) {
      return this.skeleton ? this : refreshOf().apply(this, of);
    };
  };
  const container = await LoadAssetContainerAsync(source, scene, { ...addressOf(source), pluginExtension, pluginOptions: { gltf: { onMeshLoaded: hold } } });
  for (const mesh of held) Reflect.deleteProperty(mesh, "refreshBoundingInfo");
  return container;
};

const BY_BONES = [
  [VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind],
  [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind],
] as const;

/** Whether the head or what hangs on it carries every vertex of the mesh. */
const isOfHead = (mesh: AbstractMesh): boolean => {
  const onHead = mesh.skeleton!.bones.map((b) => {
    for (let at: typeof b | null = b; at; at = at.getParent()) if (isHeadBone(at.name)) return true;
    return false;
  });
  return BY_BONES.every(([joints, weights]) => {
    const of = mesh.getVerticesData(joints);
    return mesh.getVerticesData(weights)?.every((w, i) => w === 0 || onHead[of?.[i] ?? -1] === true) ?? true;
  });
};

const SKINNED_BY = [VertexBuffer.PositionKind, ...BY_BONES.flat()] as const;

const isMorphed = (mesh: AbstractMesh): boolean => {
  const morphs = mesh.morphTargetManager;
  return !!morphs && Array.from({ length: morphs.numTargets }, (_, i) => morphs.getTarget(i).influence).some((v) => v !== 0);
};

/** Measures the boxes of a loaded file's skinned meshes as they stand, with room for their poses, once for all that share their vertices. */
export const boxSkinnedMeshes = (meshes: readonly AbstractMesh[]): void => {
  const ids = new Map<unknown, number>();
  const idOf = (of: unknown): number => ids.get(of) ?? (ids.set(of, ids.size), ids.size - 1);
  const boxes = new Map<string, BoundingInfo>();
  for (const mesh of meshes) {
    if (!mesh.skeleton || mesh.getTotalVertices() === 0) continue;
    // A mesh with a blend shape on stands by itself: the shapes are each mesh's own.
    const key = [mesh.skeleton, isMorphed(mesh) ? mesh : null, ...SKINNED_BY.map((kind) => (mesh as Mesh).getVertexBuffer(kind))].map(idOf).join();
    const box = boxes.get(key);
    if (box) mesh.buildBoundingInfo(box.minimum, box.maximum, mesh.worldMatrixFromCache);
    else {
      // Without the vertices kept as vectors, which only picking reads.
      mesh.refreshBoundingInfo({ applySkeleton: true, applyMorph: true, updatePositionsArray: false });
      roomToMove(mesh, isOfHead(mesh) ? "head" : "body");
      boxes.set(key, mesh.getBoundingInfo());
    }
  }
};

/**
 * A new figure of a loaded file, its boxes taken over from the file's meshes. Babylon measures inside a clone's constructor
 * and has no switch for it, so the measuring is swapped for the length of this one synchronous call.
 */
export const cloneBoxed = (container: AssetContainer, nameOf: (name: string) => string): ReturnType<AssetContainer["instantiateModelsToScene"]> => {
  const refresh = refreshOf();
  MeshClass.prototype.refreshBoundingInfo = function (this: Mesh, ...of) {
    const from = this.skeleton ? this.source : null;
    if (!from) return refresh.apply(this, of);
    const { minimum, maximum } = from.getBoundingInfo();
    this.buildBoundingInfo(minimum, maximum, this.worldMatrixFromCache);
    return this;
  };
  try {
    return container.instantiateModelsToScene(nameOf, false, { doNotInstantiate: true });
  } finally {
    MeshClass.prototype.refreshBoundingInfo = refresh;
  }
};
