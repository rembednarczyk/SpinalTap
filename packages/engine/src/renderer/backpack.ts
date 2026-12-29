import { type AbstractMesh, GeometryClass, MeshClass, type Mesh, type Scene, type Skeleton, SubMesh, type Texture, VertexBuffer, loadGltfPlugin } from "../babylon";
import { lookScaleFor } from "../camera/camera-rig";
import { type FileRetries, fileRetriesOf } from "../file-retry";
import type { ToonMaterials } from "../npr/toon-material";
import { PACK_COLOURS } from "./crowd-look";
import { readTemplate, targetSkeletonOf } from "./garment-assets";
import type { GarmentGeometry } from "./garment-fit";
import { loadUnboxed } from "./model-bounds";
import { modelBytesOf } from "./model-bytes";
import { readOrToday } from "./model-ktx2";
import { type SourceMaterial, readSourceMaterial, toonSourceOf } from "./model-library";
import { roomToMove } from "./pose-room";

/**
 * The backpack of the imported models (G-2149): one skinned mesh on the model's own skeleton, so its sack leans with the back
 * and its straps go with the shoulders. The file (`tools/blender/garments/plecak`) has it fitted to each body in four levels
 * of detail over one picture, whose rows are the colours; its normals are its own and are never worked out again.
 */
export const PACK_URL = "./garments/backpack.glb";

/** The bodies the pack is fitted to. */
export type PackBody = "child" | "civilian" | "ganger" | "kaito";

/** From here on (m) the next level is drawn. */
export const PACK_LEVELS = [14, 32, 63] as const;

/** Of the picture's height, one row of colour. */
const ROW = 80 / 512;

/** The fit a model wears: its own, or that of the body nearest to it (a woman's file, else a man's). */
export const packBodyOf = (url: string, child: boolean): PackBody => {
  if (child) return "child";
  // Cut at the marks, no pattern run from every letter: a test's address holds the whole model (5 s for ganger.vrm).
  const path = url.split(/[?#]/, 1)[0]!;
  const file = path.slice(path.lastIndexOf("/") + 1).replace(/\.\w+$/, "");
  if (file === "ganger" || file === "kaito") return file;
  return ["civilian", "mori", "base-female", "seki"].includes(file) ? "civilian" : "ganger";
};

/** The picture's row of a colour: its own, or the nearest one's. */
export const packRowOf = (hex: string): number => {
  const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const own = rgb(hex);
  const off = PACK_COLOURS.map((c) => rgb(c).reduce((sum, v, i) => sum + (v - own[i]!) ** 2, 0));
  return off.indexOf(Math.min(...off));
};

export const packLevelAt = (metres: number): number => PACK_LEVELS.filter((from) => metres >= from).length;

interface PackFile {
  readonly pieces: ReadonlyMap<string, GarmentGeometry>;
  readonly texture: Texture;
  readonly source: SourceMaterial;
}

/** A pack on one character; `mesh` is null while its file is on the way. */
export interface WornPack {
  readonly mesh: Mesh | null;
  /** Draws the level for how far off the camera is. */
  follow(): void;
  takeOff(): void;
}

export interface PackOn {
  readonly name: string;
  readonly meshes: readonly AbstractMesh[];
  readonly body: PackBody;
  readonly color: string;
  readonly onMesh: (mesh: Mesh) => void;
}

/** The pack's file, read once per scene, and what of it the scene's characters share: a level's buffers per model file and colour. */
export class PackShelf {
  private file: PackFile | null = null;
  private coming: Promise<void> | null = null;
  private readonly shared = new WeakMap<object, Map<string, InstanceType<typeof GeometryClass>>>();
  private readonly retries: FileRetries;
  private made = 0;

  constructor(private readonly scene: Scene) {
    this.retries = fileRetriesOf(scene.getEngine());
  }

  get ready(): boolean {
    return this.file !== null;
  }

  /** Resolves once the file is in, or this try has failed: the character is then dressed without it, and gets it later. */
  load(): Promise<void> {
    // Lost, it is asked for again by its own clock, not by whoever comes next (G-1940).
    if (this.file || this.retries.waits(PACK_URL)) return Promise.resolve();
    this.coming ??= this.read()
      .then((file) => {
        this.file = file;
        this.retries.loaded(PACK_URL);
      })
      .catch((err: unknown) => console.warn(`[models] ${PACK_URL} failed to load, asking again in ${this.retries.failed(PACK_URL)} s`, err))
      .finally(() => {
        this.coming = null;
      });
    return this.coming;
  }

  wear(materials: ToonMaterials, on: PackOn): WornPack {
    let off = false;
    let mesh: Mesh | null = null;
    let level = -1;
    const show = (): void => {
      const camera = this.scene.activeCamera;
      if (!mesh || !this.file) return;
      const now = camera ? packLevelAt(mesh.getAbsolutePosition().subtract(camera.globalPosition).length() * lookScaleFor(camera.fov)) : 0;
      if (now === level) return;
      level = now;
      this.draw(mesh, on, level);
    };
    const put = (): void => {
      const body = on.meshes.find((m) => m.skeleton && toonSourceOf(m)?.source.part === "skin" && m.getTotalVertices() > 0 && /body/i.test(m.name)) as Mesh | undefined;
      if (!this.file || !body) return;
      mesh = new MeshClass(on.name, this.scene);
      mesh.skeleton = body.skeleton;
      mesh.numBoneInfluencers = 4;
      mesh.sideOrientation = body.sideOrientation;
      mesh.parent = body.parent;
      mesh.position.copyFrom(body.position);
      mesh.rotationQuaternion = body.rotationQuaternion?.clone() ?? null;
      mesh.rotation.copyFrom(body.rotation);
      mesh.scaling.copyFrom(body.scaling);
      mesh.isPickable = false;
      mesh.material = materials.forImported(this.file.source.base, this.file.texture, "pack", this.file.source);
      this.draw(mesh, on, (level = 0));
      roomToMove(mesh);
      on.onMesh(mesh);
      show();
    };
    const bring = async (): Promise<void> => {
      while (!this.file && !off) {
        await this.retries.due([PACK_URL]);
        await this.load();
      }
      if (!off) put();
    };
    if (this.file) put();
    else void bring();
    return {
      get mesh() {
        return mesh;
      },
      follow: show,
      takeOff: () => {
        off = true;
        mesh?.dispose();
        mesh = null;
      },
    };
  }

  /** Puts a level's buffers on the mesh, which keeps its box: the levels are one shape. */
  private draw(mesh: Mesh, on: PackOn, level: number): void {
    const boxed = mesh.geometry !== null;
    const { minimum, maximum } = mesh.getBoundingInfo();
    const [low, high] = [minimum.clone(), maximum.clone()];
    this.buffersOf(mesh.skeleton!, on, level).applyToMesh(mesh);
    // Babylon keeps the part it draws when the new buffers are the longer ones: come nearer, a pack was cut to the far level's count.
    mesh.releaseSubMeshes();
    new SubMesh(0, 0, mesh.getTotalVertices(), 0, mesh.getTotalIndices(), mesh);
    if (boxed) mesh.buildBoundingInfo(low, high, mesh.worldMatrixFromCache);
  }

  private buffersOf(skeleton: Skeleton, on: PackOn, level: number): InstanceType<typeof GeometryClass> {
    const body = on.meshes.find((m) => m.skeleton === skeleton)!;
    // The instances of one file share the body's vertex data, and the bones' order with it.
    const file = (body.getVertexBuffer(VertexBuffer.PositionKind)?.getData() ?? body) as object;
    const known = this.shared.get(file) ?? new Map<string, InstanceType<typeof GeometryClass>>();
    this.shared.set(file, known);
    const row = packRowOf(on.color);
    const key = `${on.body}-L${level}-${row}`;
    const had = known.get(key);
    // Babylon lets go of buffers with the last mesh on them.
    if (had && !had.isDisposed()) return had;
    const piece = this.file!.pieces.get(`${on.body}-L${level}`)!;
    const geometry = new GeometryClass(`backpack-${key}-${++this.made}`, this.scene);
    const { positions, joints } = onSkeleton(piece, skeleton);
    geometry.setVerticesData(VertexBuffer.PositionKind, positions, false, 3);
    geometry.setVerticesData(VertexBuffer.NormalKind, piece.normals, false, 3);
    geometry.setVerticesData(VertexBuffer.UVKind, piece.uvs.map((v, i) => (i % 2 ? v + row * ROW : v)), false, 2);
    geometry.setVerticesData(VertexBuffer.MatricesIndicesKind, joints, false, 4);
    geometry.setVerticesData(VertexBuffer.MatricesWeightsKind, piece.weights, false, 4);
    geometry.setIndices(piece.indices);
    known.set(key, geometry);
    return geometry;
  }

  private async read(): Promise<PackFile> {
    await loadGltfPlugin();
    const bytes = await modelBytesOf(this.scene.getEngine()).get(PACK_URL);
    const container = await readOrToday(PACK_URL, bytes, (b) => loadUnboxed(new Uint8Array(b), this.scene, ".glb"));
    try {
      const pieces = container.meshes.filter((m): m is Mesh => m instanceof MeshClass && m.getTotalVertices() > 0 && m.skeleton !== null);
      const source = readSourceMaterial(pieces[0]?.material);
      const { texture } = source;
      if (!texture) throw new Error("no pack in the file");
      // The picture stays for the toon material; the rest of the file goes.
      container.textures.splice(0, container.textures.length, ...container.textures.filter((t) => t !== texture));
      return { pieces: new Map(pieces.map((m) => [m.name, readTemplate(m, m.skeleton!)])), texture, source };
    } finally {
      container.dispose();
    }
  }
}

/** A piece on a model's bones, by their names; on a body it is not fitted to, moved with the bones it hangs on. */
const onSkeleton = (piece: GarmentGeometry, skeleton: Skeleton): { positions: Float32Array; joints: Float32Array } => {
  const model = targetSkeletonOf(skeleton);
  const bare = (name: string): string => name.replace(/^.*(?=J_(Bip|Sec|Adj)_)/, "");
  const names = model.names.map(bare);
  // A bone the model has not (the breasts' of another body) gives its points to the chest.
  const at = piece.bones.map((b) => (names.includes(bare(b)) ? names.indexOf(bare(b)) : names.indexOf("J_Bip_C_UpperChest")));
  const moved = at.map((to, i) => (piece.bones[i] && names[to] === bare(piece.bones[i]!) ? model.bind[to]!.map((v, k) => v - piece.bind[i]![k]!) : [0, 0, 0]));
  const positions = Float32Array.from(piece.positions);
  for (let i = 0; i < piece.weights.length; i++) {
    const by = moved[piece.joints[i]!]!;
    for (let k = 0; k < 3; k++) positions[Math.floor(i / 4) * 3 + k]! += by[k]! * piece.weights[i]!;
  }
  return { positions, joints: piece.joints.map((j) => at[j]!) };
};

const shelves = new WeakMap<Scene, PackShelf>();

/** The scene's pack: the game's and the menu's preview have one each. */
export const packShelfOf = (scene: Scene): PackShelf => {
  let shelf = shelves.get(scene);
  if (!shelf) shelves.set(scene, (shelf = new PackShelf(scene)));
  return shelf;
};
