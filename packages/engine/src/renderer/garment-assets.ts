import type { GarmentMeshId } from "@seki/core";
import { type AbstractMesh, Matrix, type Mesh, MeshClass, type Scene, type Skeleton, type Texture, VertexBuffer, loadGltfPlugin } from "../babylon";
import { type ToonMaterials, inLayer } from "../npr/toon-material";
import { garmentRoom, hasDents, wornOf } from "./cloth-room";
import { filedOf } from "./filed-mesh";
import { type ClothRest, clothRemainder, coveredBy, uncoveredTriangles, withoutPatches } from "./garment-cover";
import { BodyGrid, type BodySurface, type FittedGarment, type GarmentGeometry, type TargetSkeleton, fitGarment } from "./garment-fit";
import { byOpening, collarsUnder, openingOf, tuckedIn } from "./garment-opening";
import { loadUnboxed } from "./model-bounds";
import { roomToMove } from "./pose-room";
import { knownFigure } from "./upper-fit";
import { type SourceMaterial, readSourceMaterial, toonSourceOf } from "./model-library";
import { type FileRetries, fileRetriesOf } from "../file-retry";
import { modelBytesOf } from "./model-bytes";
import { fetchModelBytes } from "./model-fetch";

/**
 * Garments as assets of their own on VRoid characters (ADR-0086, way A): a skinned mesh cut out of
 * a VRoid file by `tools/garments` (`public/garments/<id>.glb`, bones `J_Bip_*`), put on an imported
 * model's skeleton by bone names and fitted to its body (`garment-fit.ts`), with the cloth it covers
 * not drawn (`garment-cover.ts`). The procedural rig wears none of these: it keeps its tints (ADR-0036).
 */

export interface GarmentAssetSpec {
  /** The file, relative to the page like `models/manifest.json`. */
  readonly url: string;
  /**
   * VRoid cloth whose triangles under the garment are not drawn while it is worn: "torso" is the
   * top (a separate "Tops" or a one-piece dress), "tie" what is worn over it, "skin" the body's
   * skin of the arms and the torso (`HIDEABLE_SKIN`).
   */
  readonly covers: readonly ("torso" | "tie" | "skin")[];
}

export const GARMENT_ASSETS = {
  // "Kimi || Desktop Mate Model" by Toriss (VRoid Hub), the techwear jacket, cut at the hips (no coats, user 20.11).
  "jacket-techwear": { url: "./garments/jacket-techwear.glb", covers: ["torso", "tie", "skin"] },
} as const satisfies Partial<Record<GarmentMeshId, GarmentAssetSpec>>;

export type SkinnedGarmentId = keyof typeof GARMENT_ASSETS;

export const isSkinnedGarment = (id: GarmentMeshId): id is SkinnedGarmentId => id in GARMENT_ASSETS;

/** A garment file, read once: its geometry and its texture. */
export interface GarmentTemplate {
  readonly geometry: GarmentGeometry;
  readonly texture: Texture | null;
  readonly source: SourceMaterial;
}

/** A garment on one character, with the cloth it covers: hidden, and drawn instead by its uncovered rest. */
export interface WornGarment {
  readonly id: SkinnedGarmentId;
  readonly mesh: Mesh;
  readonly hidden: readonly AbstractMesh[];
  /** The uncovered triangles of each hidden cloth, `rest[i]` for `hidden[i]` (none when it is covered whole). */
  readonly rest: readonly (Mesh | null)[];
}

/** A fit to one cast file: the garment's geometry and, per covered cloth (its index buffer), what is left of it. */
interface Fit {
  readonly garment: FittedGarment;
  /** Its weights with the room it has to give way under an arm (`cloth-room.ts`); null on a file nobody reads one for. */
  readonly giving: Float32Array | null;
  readonly uncovered: WeakMap<object, ClothRest>;
  /** The edges of its open front (`openingOf`). */
  readonly opening: Float32Array;
  /** The trousers' points: a top's hem over them is neither drawn in nor pressed in, or they come through it. */
  readonly legs: BodyGrid;
}

/** A top's point so near (m) to the trousers' is over them. */
const OVER_LEGS = 0.035;

/** Depth bias of the garment's material over the body (ADR-0086, second layer against clipping). */
const GARMENT_LAYER = 2;
/**
 * Under straps (ADR-0132 E14i) the garment has none, and the cloth under it goes back instead: the bias grows with how
 * steep a fold is to the eye and with the distance, and a fold came through a strap 8 mm over it.
 */
const STRAPPED = { garment: 0, under: -3 } as const;

const translationOf = (inverseBind: Matrix): [number, number, number] => {
  const t = Matrix.Invert(inverseBind).getTranslation();
  return [t.x, t.y, t.z];
};

/** The garment file's geometry, read off the mesh the glTF loader made. */
export const readTemplate = (mesh: Mesh, skeleton: Skeleton): GarmentGeometry => {
  const read = (kind: string) => Float32Array.from(mesh.getVerticesData(kind) ?? []);
  const bones = skeleton.bones;
  return {
    positions: read(VertexBuffer.PositionKind),
    normals: read(VertexBuffer.NormalKind),
    uvs: read(VertexBuffer.UVKind),
    indices: Uint32Array.from(mesh.getIndices() ?? []),
    joints: read(VertexBuffer.MatricesIndicesKind),
    weights: read(VertexBuffer.MatricesWeightsKind),
    bones: bones.map((b) => b.name),
    bind: bones.map((b) => translationOf(b.getAbsoluteInverseBindMatrix())),
    parents: bones.map((b) => {
      const p = b.getParent();
      return p ? bones.indexOf(p) : -1;
    }),
  };
};

/** The cast file's skeleton as the fit reads it: bone names without the instance's prefix. */
export const targetSkeletonOf = (skeleton: Skeleton, prefix = ""): TargetSkeleton => ({
  names: skeleton.bones.map((b) => (prefix && b.name.startsWith(prefix) ? b.name.slice(prefix.length) : b.name)),
  bind: skeleton.bones.map((b) => translationOf(b.getAbsoluteInverseBindMatrix())),
});

/** What a mesh is to a garment over it: a top ("Tops" or a one-piece dress), what is worn over a top, the body's skin, or neither. */
const coverKindOf = (m: AbstractMesh): "torso" | "tie" | "skin" | null => {
  const part = toonSourceOf(m)?.source.part;
  return part === "torso" || part === "tie" ? part : part === "skin" && /body/i.test(m.name) ? "skin" : null;
};

/**
 * The skin a garment may hide, by the bone it follows most: the arms and the torso. Not the legs
 * (under a jacket's hem they show as it swings), the hands, the neck or the hips.
 */
const HIDEABLE_SKIN = /(Spine|Chest|UpperChest|Shoulder|UpperArm|LowerArm)$/;

/** Per vertex of a skinned mesh: whether the bone it follows most is one whose skin a garment may hide. */
const hideableSkin = (m: AbstractMesh): ((v: number) => boolean) => {
  const j = m.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const w = m.getVerticesData(VertexBuffer.MatricesWeightsKind);
  const bones = m.skeleton?.bones ?? [];
  if (!j || !w) return () => false;
  const ok = bones.map((b) => HIDEABLE_SKIN.test(b.name));
  return (v) => {
    let k = 0;
    for (let i = 1; i < 4; i++) if (w[v * 4 + i]! > w[v * 4 + k]!) k = i;
    return ok[j[v * 4 + k]!] ?? false;
  };
};

/** The points of the figure's trousers, to look for the nearest in. */
const legsOf = (meshes: readonly AbstractMesh[], skeleton: Skeleton): BodyGrid => {
  const at = meshes.flatMap((m) => (m.skeleton === skeleton && toonSourceOf(m)?.source.part === "legs" ? [...(m.getVerticesData(VertexBuffer.PositionKind) ?? [])] : []));
  const positions = Float32Array.from(at);
  return new BodyGrid({ positions, normals: positions });
};

/** Whether a top's vertex lies over the trousers. */
const overLegs = (legs: BodyGrid, at: ArrayLike<number>, v: number): boolean => {
  const [x, y, z] = [at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!];
  const p = legs.body.positions;
  return legs.any(x, y, z, (q) => Math.hypot(p[q * 3]! - x, p[q * 3 + 1]! - y, p[q * 3 + 2]! - z) < OVER_LEGS);
};

/** Per vertex of a fitted garment or a cloth: how much of its weight is on the arms. */
const onArms = ({ joints, weights }: { readonly joints: ArrayLike<number>; readonly weights: ArrayLike<number> }, skeleton: Skeleton): ((v: number) => number) => {
  const arm = skeleton.bones.map((b) => /(UpperArm|LowerArm|Hand)$/.test(b.name));
  return (v) => [0, 1, 2, 3].reduce((sum, k) => sum + (arm[joints[v * 4 + k]!] ? weights[v * 4 + k]! : 0), 0);
};

/**
 * Bones whose skin lends a garment no weights (garment-fit.ts, step 3): the legs (a jacket's hem
 * would part with each of them), the hands and the fingers (the cuffs would bend with them), the
 * head (the collar would turn with it).
 */
const KEEP_OWN = /(UpperLeg|LowerLeg|Foot|Toe|Hand|Thumb\d|Index\d|Middle\d|Ring\d|Little\d|Head)$/;

/** The parts of a model a garment must stay off: skin, trousers or skirt, the top and what is worn over it. */
const UNDER: readonly (string | null | undefined)[] = ["skin", "legs", "torso", "tie"];

/** The vertices of the model's body and cloth on one skeleton (`UNDER`), which the garment must stay off. */
export const bodySurfaceOf = (meshes: readonly AbstractMesh[], skeleton: Skeleton): BodySurface | null => {
  const used = new Map<ArrayLike<number>, Set<number>>();
  const extra = new Map<ArrayLike<number>, { n: ArrayLike<number>; j: ArrayLike<number> | null; w: ArrayLike<number> | null }>();
  for (const m of meshes) {
    const part = toonSourceOf(m)?.source.part;
    if (m.skeleton !== skeleton || !UNDER.includes(part)) continue;
    // As the file has it: what gives way under an arm has other weights and lies closer (G-2110).
    const { at: pos, bones, weights, triangles } = filedOf(m);
    const nor = m.getVerticesData(VertexBuffer.NormalKind);
    if (!pos || !nor || !triangles) continue;
    const set = used.get(pos) ?? new Set<number>();
    used.set(pos, set);
    extra.set(pos, { n: nor, j: bones, w: weights });
    for (let i = 0; i < triangles.length; i++) set.add(triangles[i]!);
  }
  const p: number[] = [];
  const n: number[] = [];
  const j: number[] = [];
  const w: number[] = [];
  let skinned = true;
  for (const [pos, set] of used) {
    const e = extra.get(pos)!;
    if (!e.j || !e.w) skinned = false;
    for (const i of [...set].sort((a, b) => a - b)) {
      p.push(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!);
      n.push(e.n[i * 3]!, e.n[i * 3 + 1]!, e.n[i * 3 + 2]!);
      for (let k = 0; k < 4; k++) {
        j.push(e.j?.[i * 4 + k] ?? 0);
        w.push(e.w?.[i * 4 + k] ?? 0);
      }
    }
  }
  if (p.length === 0) return null;
  // The legs, the hands and the head lend no weights to a garment (garment-fit.ts, step 3).
  const keepOwn = new Set(skeleton.bones.flatMap((b, i) => (KEEP_OWN.test(b.name) ? [i] : [])));
  return {
    positions: Float32Array.from(p),
    normals: Float32Array.from(n),
    ...(skinned ? { joints: Float32Array.from(j), weights: Float32Array.from(w), keepOwn } : {}),
  };
};

/**
 * Loads each garment file once and puts copies of it on dressed models. The fit to a cast file is
 * made once and kept with the body's vertex data, which every instance of one file shares
 * (`instantiateModelsToScene` with `doNotInstantiate`); each copy has its own small buffers.
 */
export class GarmentAssets {
  private readonly templates = new Map<SkinnedGarmentId, Promise<GarmentTemplate | null>>();
  private readonly fits = new WeakMap<object, Map<SkinnedGarmentId, Fit>>();
  private readonly retries: FileRetries;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    /** One download at a time for the game's scene and the menu's preview, each with its own garments (G-2130). */
    private readonly fetchBytes: (url: string) => Promise<ArrayBuffer> = (url) => modelBytesOf(scene.getEngine()).get(url, fetchModelBytes),
  ) {
    this.retries = fileRetriesOf(scene.getEngine());
  }

  /** The garment file, or null when it cannot be had (the character keeps its own cloth). */
  template(id: SkinnedGarmentId): Promise<GarmentTemplate | null> {
    let pending = this.templates.get(id);
    if (!pending) {
      const { url } = GARMENT_ASSETS[id];
      pending = this.load(id).then((t) => {
        this.retries.loaded(url);
        return t;
      }, () => {
        this.templates.delete(id);
        this.retries.failed(url);
        return null;
      });
      this.templates.set(id, pending);
    }
    return pending;
  }

  /** Resolves once a garment's file may be asked for again, or has come; null when it has not failed lately (G-2130). */
  again(id: SkinnedGarmentId): Promise<void> | null {
    const { url } = GARMENT_ASSETS[id];
    return this.retries.waits(url) ? this.retries.due([url]) : null;
  }

  /** The garment's file failed and has not come since. */
  lost(id: SkinnedGarmentId): boolean {
    return this.retries.lost(GARMENT_ASSETS[id].url);
  }

  /**
   * Puts the garment on a dressed model's skeleton (that of its body) and draws only the uncovered
   * triangles of the cloth under it.
   * Null when the model has no VRoid top on a skeleton to follow. At once: awaiting the file in
   * here would leave a gap for the model to change in (G-2141).
   */
  wear(id: SkinnedGarmentId, template: GarmentTemplate, meshes: readonly AbstractMesh[], name: string, tint: string | null, strapped = false): WornGarment | null {
    const anchor = meshes.find((m) => m.skeleton && toonSourceOf(m)?.source.part === "skin" && m.getTotalVertices() > 0 && /body/i.test(m.name));
    if (!anchor?.skeleton || anchor.isDisposed()) return null;
    const fit = this.fitFor(id, template, meshes, anchor);
    const fitted = fit.garment;
    const mesh = new MeshClass(`${name}-${id}`, this.scene);
    mesh.setVerticesData(VertexBuffer.PositionKind, fitted.positions, false, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, fitted.normals, false, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, template.geometry.uvs, false, 2);
    mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, fitted.joints, false, 4);
    mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, (hasDents(anchor.skeleton) ? fit.giving : null) ?? fitted.weights, false, 4);
    mesh.setIndices(template.geometry.indices);
    mesh.skeleton = anchor.skeleton;
    mesh.numBoneInfluencers = 4;
    // As the body's (G-2012): drawn from both sides, a jacket turned about is lit as if its front were its back.
    mesh.sideOrientation = (anchor as Mesh).sideOrientation;
    mesh.parent = anchor.parent;
    mesh.position.copyFrom(anchor.position);
    mesh.rotationQuaternion = anchor.rotationQuaternion?.clone() ?? null;
    mesh.rotation.copyFrom(anchor.rotation);
    mesh.scaling.copyFrom(anchor.scaling);
    mesh.isPickable = false;
    mesh.metadata = { garmentAsset: id };
    roomToMove(mesh);
    this.paint(mesh, template, tint, strapped);
    const covers: readonly string[] = GARMENT_ASSETS[id].covers;
    const hidden = meshes.filter((m) => {
      const kind = coverKindOf(m);
      return m.skeleton === anchor.skeleton && kind !== null && covers.includes(kind) && m.isEnabled(false);
    });
    const rest = hidden.map((m) => {
      const left = this.uncoveredOf(fit, m);
      return left && clothRemainder(this.scene, m, left, `${m.name}-${id}-rest`);
    });
    for (const m of hidden) m.setEnabled(false);
    const worn = { id, mesh, hidden, rest };
    this.follow(worn, strapped);
    return worn;
  }

  /** The new meshes a worn garment brings: itself and the uncovered rest of the cloth under it. */
  static meshesOf(worn: WornGarment): Mesh[] {
    return [worn.mesh, ...worn.rest.filter((m): m is Mesh => m !== null)];
  }

  /** The rest of each covered cloth takes its cloth's material again (a garment tint recolours the top). */
  follow(worn: WornGarment, strapped = false): void {
    worn.rest.forEach((r, i) => {
      if (!r) return;
      const own = worn.hidden[i]!.material;
      const material = strapped ? inLayer(this.materials, own, STRAPPED.under) : own;
      if (r.material !== material) r.material = material;
    });
  }

  /** Paints the garment again, e.g. with another tint (null: its own colours); `strapped`: belts go over it. */
  paint(mesh: Mesh, template: GarmentTemplate, tint: string | null, strapped = false): void {
    const base = tint ?? template.source.base;
    mesh.material = this.materials.forImported(base, template.texture, "importedCharacter", { ...template.source, layer: strapped ? STRAPPED.garment : GARMENT_LAYER, tint: tint !== null });
  }

  /** Takes the garment off: the hidden cloth shows again. */
  takeOff(worn: WornGarment): void {
    for (const m of worn.hidden) if (!m.isDisposed()) m.setEnabled(true);
    for (const r of worn.rest) r?.dispose(false, false);
    worn.mesh.dispose(false, false);
  }

  private fitFor(id: SkinnedGarmentId, template: GarmentTemplate, meshes: readonly AbstractMesh[], anchor: AbstractMesh): Fit {
    // Every instance of one file shares the body's vertex data; its fit is the same.
    const key = anchor.getVertexBuffer(VertexBuffer.PositionKind)?.getData() ?? anchor;
    const known = this.fits.get(key as object) ?? new Map<SkinnedGarmentId, Fit>();
    this.fits.set(key as object, known);
    let fit = known.get(id);
    if (!fit) {
      const garment = fitGarment(template.geometry, targetSkeletonOf(anchor.skeleton!), bodySurfaceOf(meshes, anchor.skeleton!));
      const body = knownFigure(meshes);
      const worn = { at: garment.positions, bones: garment.joints, weights: garment.weights, triangles: template.geometry.indices };
      fit = { garment, giving: body && garmentRoom(worn, anchor.skeleton!, body.skin, wornOf(meshes, anchor.skeleton!)), uncovered: new WeakMap(), opening: openingOf(garment.positions, template.geometry.indices, onArms(garment, anchor.skeleton!)), legs: legsOf(meshes, anchor.skeleton!) };
      known.set(id, fit);
    }
    return fit;
  }

  /** What the fitted garment leaves of a cloth, once per cloth of a file (its shared index buffer); null for one that cannot be read. */
  private uncoveredOf(fit: Fit, cloth: AbstractMesh): ClothRest | null {
    const indices = cloth.getIndices();
    const positions = cloth.getVerticesData(VertexBuffer.PositionKind);
    const normals = cloth.getVerticesData(VertexBuffer.NormalKind);
    if (!indices || !positions || !normals) return null;
    let left = fit.uncovered.get(indices);
    if (!left) {
      const covered = coveredBy({ positions, normals, indices }, fit.garment.positions);
      if (coverKindOf(cloth) === "skin") {
        const may = hideableSkin(cloth);
        left = { indices: uncoveredTriangles(indices, (v) => may(v) && covered(v)), at: positions };
      } else {
        const shows = byOpening(fit.opening, positions);
        const onLegs = (v: number): boolean => overLegs(fit.legs, positions, v);
        const [joints, weights] = [cloth.getVerticesData(VertexBuffer.MatricesIndicesKind), cloth.getVerticesData(VertexBuffer.MatricesWeightsKind)];
        const sleeve = joints && weights && cloth.skeleton ? onArms({ joints, weights }, cloth.skeleton) : () => 0;
        const garment = fit.garment.positions;
        const collar = collarsUnder(positions, indices, garment.reduce((top, y, i) => (i % 3 === 1 ? Math.max(top, y) : top), -Infinity), covered);
        left = {
          indices: withoutPatches(uncoveredTriangles(indices, (v) => collar.has(v) || (covered(v) && !shows(v))), indices, positions, (v) => sleeve(v) > 0.5),
          at: tuckedIn(positions, normals, indices, (v) => covered(v) && !onLegs(v)),
          // The jacket keeps off the cloth as it hangs; the arm pressing that in too brought the trousers out through its hem.
          firm: (v) => covered(v) || onLegs(v),
        };
      }
      fit.uncovered.set(indices, left);
    }
    return left;
  }

  private async load(id: SkinnedGarmentId): Promise<GarmentTemplate | null> {
    await loadGltfPlugin();
    const bytes = await this.fetchBytes(GARMENT_ASSETS[id].url);
    const container = await loadUnboxed(new Uint8Array(bytes), this.scene, ".glb");
    try {
      const mesh = container.meshes.find((m): m is Mesh => m instanceof MeshClass && m.getTotalVertices() > 0 && m.skeleton !== null);
      if (!mesh?.skeleton) return null;
      const source = readSourceMaterial(mesh.material);
      const texture = source.texture;
      // The texture stays for the toon material; the rest of the file goes.
      container.textures.splice(0, container.textures.length, ...container.textures.filter((t) => t !== texture));
      return { geometry: readTemplate(mesh, mesh.skeleton), texture, source };
    } finally {
      container.dispose();
    }
  }
}
