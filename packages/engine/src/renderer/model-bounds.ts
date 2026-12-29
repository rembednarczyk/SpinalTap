import { type AbstractMesh, type AssetContainer, BYTES_ADDRESS, LoadAssetContainerAsync, type Mesh, MeshClass, type Scene, VertexBuffer } from "../babylon";
import { fileNumberOf } from "./model-bytes";
import { roomAsOf, roomToMove } from "./pose-room";

/**
 * The boxes round the meshes of a skinned file (G-622). Babylon measures one by skinning every vertex on the processor,
 * for each primitive as it loads and again for each clone, though the primitives of one glTF mesh share their vertices
 * and a clone stands as its file does. Here a file's boxes are measured once, and its figures take them over.
 */

const refreshOf = (): Mesh["refreshBoundingInfo"] => MeshClass.prototype.refreshBoundingInfo;

/**
 * Where a file's textures are kept in Babylon's cache, which a file given as bytes has no address for. Babylon makes one up
 * by `Math.random`, and a page that starts its chance over (the character preview, the arena) got the last file's textures
 * for the next one's (G-2123); so the files are counted. The cache is the engine's: a file two of its scenes read (Seki in
 * the game and in the menu) has one address, and its textures are in the card once (G-2041).
 */
const addressOf = (source: Uint8Array): string => `${BYTES_ADDRESS}${fileNumberOf(source.buffer)}/`;

/** The last load of each address under way on an engine. */
const UNDER_WAY = new WeakMap<object, Map<string, Promise<unknown>>>();

/**
 * One load of an address at a time: the second finds the first's textures whole. Babylon would hang it on a texture still on
 * its way for good, should that one fail.
 */
const inTurn = async <T>(engine: object, address: string, load: () => Promise<T>): Promise<T> => {
  let loads = UNDER_WAY.get(engine);
  if (!loads) UNDER_WAY.set(engine, (loads = new Map()));
  const before = loads.get(address);
  const mine = before ? before.then(load, load) : load();
  loads.set(address, mine);
  try {
    return await mine;
  } finally {
    if (loads.get(address) === mine) loads.delete(address);
  }
};

/** Loads a glTF file without the boxes of its skinned meshes: `boxSkinnedMeshes` measures them when they are wanted. */
export const loadUnboxed = async (source: string | Uint8Array, scene: Scene, pluginExtension: string | undefined): Promise<AssetContainer> => {
  const held: AbstractMesh[] = [];
  const hold = (mesh: AbstractMesh): void => {
    held.push(mesh);
    (mesh as Mesh).refreshBoundingInfo = function (this: Mesh, ...of) {
      return this.skeleton ? this : refreshOf().apply(this, of);
    };
  };
  const options = { pluginExtension, pluginOptions: { gltf: { onMeshLoaded: hold } } };
  const rootUrl = typeof source === "string" ? null : addressOf(source);
  const load = (): Promise<AssetContainer> => LoadAssetContainerAsync(source, scene, { ...(rootUrl ? { rootUrl } : {}), ...options });
  const container = await (rootUrl ? inTurn(scene.getEngine(), rootUrl, load) : load());
  for (const mesh of held) Reflect.deleteProperty(mesh, "refreshBoundingInfo");
  return container;
};

const SKINNED_BY = [
  VertexBuffer.PositionKind,
  VertexBuffer.MatricesIndicesKind,
  VertexBuffer.MatricesWeightsKind,
  VertexBuffer.MatricesIndicesExtraKind,
  VertexBuffer.MatricesWeightsExtraKind,
] as const;

const isMorphed = (mesh: AbstractMesh): boolean => {
  const morphs = mesh.morphTargetManager;
  return !!morphs && Array.from({ length: morphs.numTargets }, (_, i) => morphs.getTarget(i).influence).some((v) => v !== 0);
};

/** Measures the boxes of a loaded file's skinned meshes as they stand, with room for their poses, once for all that share their vertices. */
export const boxSkinnedMeshes = (meshes: readonly AbstractMesh[]): void => {
  const ids = new Map<unknown, number>();
  const idOf = (of: unknown): number => ids.get(of) ?? (ids.set(of, ids.size), ids.size - 1);
  const measured = new Map<string, AbstractMesh>();
  for (const mesh of meshes) {
    if (!mesh.skeleton || mesh.getTotalVertices() === 0) continue;
    // A mesh with a blend shape on stands by itself: the shapes are each mesh's own.
    const key = [mesh.skeleton, isMorphed(mesh) ? mesh : null, ...SKINNED_BY.map((kind) => (mesh as Mesh).getVertexBuffer(kind))].map(idOf).join();
    const same = measured.get(key);
    if (same) {
      const { minimum, maximum } = same.getBoundingInfo();
      mesh.buildBoundingInfo(minimum, maximum, mesh.worldMatrixFromCache);
      roomAsOf(mesh, same);
    } else {
      // Without the vertices kept as vectors, which only picking reads.
      mesh.refreshBoundingInfo({ applySkeleton: true, applyMorph: true, updatePositionsArray: false });
      roomToMove(mesh);
      measured.set(key, mesh);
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
    const figure = container.instantiateModelsToScene(nameOf, false, { doNotInstantiate: true });
    // Its own skeletons are hung on the meshes only after they are cloned.
    for (const mesh of figure.rootNodes.flatMap((n) => n.getChildMeshes(false)) as Mesh[]) if (mesh.skeleton && mesh.source) roomAsOf(mesh, mesh.source);
    return figure;
  } finally {
    MeshClass.prototype.refreshBoundingInfo = refresh;
  }
};
