import {
  type AbstractMesh,
  type AnimationGroup,
  type AssetContainer,
  type Mesh,
  type BaseTexture,
  type Scene,
  type Texture,
  type TransformNode,
  VertexBuffer,
  loadGltfPlugin,
} from "../babylon";
import type { CastKey } from "@seki/core";
import { type FileRetries, fileRetriesOf } from "../file-retry";
import { markSolid } from "../npr/cut-outs";
import { SHEET_OUTLINE_WIDTH, outlineModelMeshes } from "../npr/outline";
import { leggingsOn } from "./model-coverings";
import type { PresetName } from "../npr/presets";
import { type Steps, drain } from "./drones/plan-steps";
import { FrameWork } from "./frame-work";
import { roundSteps } from "./head-form";
import { fringeSteps } from "./fringe-shade";
import { type SourceMaterial, readSourceMaterial } from "./source-material";
import { importedWith, type ToonMaterials } from "../npr/toon-material";
import { FaceRig } from "./face";
import { boxSkinnedMeshes, cloneBoxed, loadUnboxed } from "./model-bounds";
import { shareBodyBox } from "./pose-room";
import { ModelBytes } from "./model-bytes";
import { mayHaveHoles } from "./model-holes";
import { readOrToday, reportTextures } from "./model-ktx2";
import { armBoneOf, isFootBone, isHeadBone } from "./model-rig";
import type { VariantDress } from "./model-variant";
import { type ArmsOut, readArmsOut } from "./arm-room";
import { type FileSoles, readSoles } from "./soles";
import { type FileParts, NO_PARTS, readFileParts } from "./file-parts";
import type { SheetSpec } from "./sheet-file";
import type { TissueSpec } from "./tissue-file";
import type { VrmSprings } from "./vrm-meta";

/** Which character views can be replaced by imported models. */
export type CharacterModelKey = "heroine" | "fixer" | "civilian" | "ripperdoc" | "ganger";

/** One entry of models/manifest.json. */
export interface CharacterModelSpec {
  readonly url: string;
  /** Uniform scale to metres (VRoid exports are already in metres: 1). */
  readonly scale?: number;
  /** Extra rotation around Y if the model does not face +Z. */
  readonly yaw?: number;
  /** Animation group names; matched case-insensitively, first match wins. */
  readonly idle?: string;
  readonly walk?: string;
  readonly run?: string;
  readonly preset?: PresetName;
  readonly outline?: boolean;
  /**
   * Which look of the file (ADR-0076 §3, `variantOf`): 0 is the file's own, 1..16 the
   * background's, the named characters' from 100 up. Part of the pool key.
   */
  readonly variant?: number;
  /** A named character's hand-made changes over its variant (hair, clothes, accessories). */
  readonly dress?: VariantDress;
  /**
   * The file lends its top and trousers to the variants though only named characters wear it
   * (`donorFiles`, ADR-0076 stage 4a): set on any of its cast entries.
   */
  readonly lends?: boolean;
  /**
   * The named character is a child (a pool's children are the `child` pool): on whatever file, the
   * body has no springs of its own (`hasStillBody`, G-2005).
   */
  readonly child?: boolean;
  /** Its pictures are painted brighter than their drawing, for today's shading: the sheet shading takes that back (`SHEET_FILM`, ADR-0142). */
  readonly film?: boolean;
}

/**
 * Background roles with a pool of models (ADR-0076). "driver": the street cars' drivers, a civilian's
 * files short enough for the low sports car's roof (ADR-0097, 3.12); without it the civilians'.
 */
export const MODEL_POOL_ROLES = ["civilian", "vendor", "ganger", "corpo", "driver", "child"] as const;

/** The roles come from the list, so the manifest's reader cannot drop a role the type knows (#1416). */
export type ModelPoolRole = (typeof MODEL_POOL_ROLES)[number];

/** One file of a background pool, drawn as often as its weight says (default 1). */
export interface PooledModelSpec extends CharacterModelSpec {
  readonly weight?: number;
  /** A woman's or a man's file, for a role that asks for one (ADR-0117 §6); none fits either. */
  readonly body?: "woman" | "man";
}

/**
 * models/manifest.json: a model per role (the fallback), a model per named character (`cast`)
 * and a pool per background role (`pools`, ADR-0076).
 */
export type CharacterModelManifest = Partial<Record<CharacterModelKey, CharacterModelSpec>> & {
  readonly cast?: Partial<Record<CastKey, CharacterModelSpec>>;
  readonly pools?: Partial<Record<ModelPoolRole, readonly PooledModelSpec[]>>;
};

/** What a file lends to the variants of other files of its base (`ModelLibrary.clothOf`). */
export interface ModelCloth {
  readonly family: string | null;
  readonly torso: Texture | null;
  readonly legs: Texture | null;
  /** The VRoid cut of the top and of the trousers or skirt ("M00_001"): only one cut shares a UV layout. */
  readonly cuts: { readonly torso: string | null; readonly legs: string | null };
}

interface Loaded extends FileParts {
  readonly container: AssetContainer;
  /** The boots its figures stand on, read once per file (G-2061). */
  readonly soles: FileSoles | null;
  /** How far its figures hold their arms out, read once per file (G-2011). */
  readonly armsOut: ArmsOut | null;
}

export interface ModelInstance {
  readonly root: TransformNode;
  readonly meshes: AbstractMesh[];
  readonly animations: AnimationGroup[];
  /** Spring bone data authored in the VRM file, if any. */
  readonly springs: VrmSprings | null;
  /** The loose sheets of the file's clothes, if any (ADR-0132 E3f). */
  readonly sheets: readonly SheetSpec[];
  /** Soft tissue of a grown figure of the generator's (ADR-0132 E3d). */
  readonly tissue: TissueSpec | null;
  /** Blink and mouth shapes, when the file has VRM expressions with morph targets. */
  readonly face: FaceRig | null;
  /** The file's boots, if it is a figure's (`readSoles`). */
  readonly soles: FileSoles | null;
  /** How far its arms lean out clear of its clothes, if it is a figure's (`readArmsOut`). */
  readonly armsOut: ArmsOut | null;
  /** Name prefix of this instance's nodes (to find bones by their file names). */
  readonly prefix: string;
  /** Puts every node back to its pose at instantiation, so a pooled instance can be reused. */
  resetPose(): void;
  dispose(): void;
}

export { type ModelPart, type SourceMaterial, ONE_PIECE_LINING, readSourceMaterial } from "./source-material";

/** What an imported mesh's toon material was made from, kept in `mesh.metadata.toonSource` to recolour it. */
export interface ToonSource {
  readonly preset: PresetName;
  readonly source: SourceMaterial;
}

export const toonSourceOf = (mesh: AbstractMesh): ToonSource | null => (mesh.metadata as { toonSource?: ToonSource } | null)?.toonSource ?? null;

/** Babylon's glTF loader reads VRM as GLB; the VRM extensions are skipped. */
export const pluginExtensionFor = (url: string): string | undefined =>
  url.startsWith("data:model/gltf-binary") ? ".glb" : url.startsWith("data:") ? ".gltf" : /\.vrm(\?|#|$)/i.test(url) ? ".glb" : undefined;

/** A file's heads for the sheet shading: the shades on them, then the egg's normals. */
export function* headSteps(container: AssetContainer): Steps<ReadonlyMap<AbstractMesh, Texture>> {
  const shades = yield* fringeSteps(container);
  yield* roundSteps(container);
  return shades;
}

/**
 * Swaps glTF materials for toon materials and folds primitives that end up with the same
 * material back into one mesh: VRoid splits a hairstyle into dozens of primitives over one
 * vertex buffer, which would otherwise cost a draw call (and an outline pass) each.
 *
 * `vertexColors: false` drops the meshes' COLOR_0 (VRM files: MToon does not read it). Babylon
 * compiles VERTEXCOLOR into the toon shader for any mesh with the buffer, and the albedo is
 * multiplied by it: `kaito.vrm` carries one of zeros and drew as a black figure (G-474).
 *
 * `hung`: the meshes with a light at the outline of their own instead of `preset` (`hungMeshes`). `film`: the file's `CharacterModelSpec.film`.
 * `shades`: what `headSteps` came to, when it was done before, over the frames.
 */
export const convertModelMaterials = (container: AssetContainer, materials: ToonMaterials, preset: PresetName, vertexColors = true, hung: ReadonlyMap<string, PresetName> = new Map(), film = false, shades = materials.sheet ? drain(headSteps(container)) : null): void => {
  const replaced = new Set<unknown>();
  const groups = new Map<string, AbstractMesh[]>();
  const dataIds = new Map<object, number>();
  const dropped: AbstractMesh[] = [];
  const read = new Set<BaseTexture>();
  let nextDataId = 0;
  const lining = container.meshes.map((m) => (m.material ? readSourceMaterial(m.material).lining : null)).find((l) => l !== null);
  for (const mesh of container.meshes) {
    if (!mesh.material || mesh.getTotalVertices() === 0) continue;
    if (!vertexColors && mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) (mesh as Mesh).removeVerticesData(VertexBuffer.ColorKind);
    // The loader marks a mesh with COLOR_0 as blended by it: `kaito.vrm` drew after everything solid and
    // without its depth, so its front hair and irises lay behind the face and no ink was drawn (G-2006).
    if (!vertexColors) mesh.hasVertexAlpha = false;
    const named = readSourceMaterial(mesh.material);
    // A head in the same skin as the body (`seki.vrm`) is a face by its mesh alone.
    const file = named.tone === "skin" && /\bface(\b|_)/i.test(mesh.name) ? { ...named, tone: "face" as const } : named;
    const own = { ...file, shade: file.shade ?? shades?.get(mesh) ?? null, film };
    const source = lining && own.part === "skin" ? { ...own, leggings: leggingsOn(mesh, lining, true) } : own;
    replaced.add(mesh.material);
    if (source.hidden) {
      dropped.push(mesh);
      continue;
    }
    if (source.texture) read.add(source.texture);
    if (source.shade && materials.sheet) read.add(source.shade);
    const worn = hung.get(mesh.name) ?? preset;
    mesh.material = materials.forImported(source.base, source.texture, worn, source);
    mesh.isPickable = false;
    const toonSource: ToonSource = { preset: worn, source };
    mesh.metadata = { ...(mesh.metadata as object | null), toonOutline: source.outline, toonSource };
    // Primitives of one glTF mesh have their own Geometry but share the vertex data.
    const data = mesh.getVertexBuffer("position")?.getData() ?? mesh;
    let dataId = dataIds.get(data);
    if (dataId === undefined) dataIds.set(data, (dataId = nextDataId++));
    const key = `${mesh.material.uniqueId}:${dataId}:${mesh.skeleton?.uniqueId ?? "-"}:${mesh.parent?.uniqueId ?? "-"}`;
    const list = groups.get(key);
    if (list) list.push(mesh);
    else groups.set(key, [mesh]);
  }
  for (const m of dropped) {
    container.meshes.splice(container.meshes.indexOf(m), 1);
    m.dispose(false, false);
  }
  for (const list of groups.values()) {
    const [first, ...rest] = list as Mesh[];
    if (!first || rest.length === 0) continue;
    const indices: number[] = [];
    for (const m of list as Mesh[]) {
      const own = m.getIndices();
      if (own) for (const i of own) indices.push(i);
    }
    first.setIndices(indices, first.getTotalVertices());
    for (const m of rest) {
      container.meshes.splice(container.meshes.indexOf(m), 1);
      m.dispose(false, false);
    }
  }
  for (const old of replaced) (old as { dispose?: (a?: boolean, b?: boolean) => void }).dispose?.(false, false);
  container.materials.length = 0;
  releaseUnreadTextures(container, read);
  if (shades) container.textures.push(...new Set(shades.values()));
};

/**
 * Frees the file's textures no toon material reads (ADR-0076 §4): the hidden layers', and any
 * normal or emission map a non-VRM glTF brings, its occlusion map too but for the sheet shading (ADR-0142).
 */
const releaseUnreadTextures = (container: AssetContainer, read: ReadonlySet<BaseTexture>): void => {
  const kept = container.textures.filter((t) => read.has(t));
  for (const t of container.textures) if (!read.has(t)) t.dispose();
  container.textures.length = 0;
  container.textures.push(...kept);
};

/**
 * Loads each model file once (as an asset container whose materials are converted to the
 * toon materials) and hands out independent instances with their own skeletons and
 * animation groups.
 */
export class ModelLibrary {
  private readonly containers = new Map<string, Promise<Loaded>>();
  /** Files whose container is ready (ADR-0076 stage 4a: the background fetch skips these). */
  private readonly ready = new Map<string, Loaded>();
  /** When to ask again for the files that failed (G-1940): the engine's clocks, one for both scenes. */
  readonly retries: FileRetries;
  /** What the files that come in need worked out, over the frames in play. */
  readonly work = new FrameWork();

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    /** The engine's downloads (`modelBytesOf`) when another library on it reads the same files (G-808). */
    private readonly bytes: ModelBytes = new ModelBytes(),
  ) {
    this.retries = fileRetriesOf(scene.getEngine());
  }

  async instantiate(spec: CharacterModelSpec, name: string): Promise<ModelInstance> {
    const { container, springs, sheets, tissue, expressions, soles, armsOut } = await this.load(spec);
    const entries = cloneBoxed(container, (n) => `${name}-${n}`);
    const root = entries.rootNodes[0] as TransformNode | undefined;
    if (!root) throw new Error(`Model ${spec.url} has no root node`);
    const meshes = root.getChildMeshes(false);
    for (const m of meshes) m.isPickable = false;
    // Off by default: the hull's second pass writes inflated depth that hides clothing layered
    // a centimetre above the skin. The line-art pass inks imported models instead; the sheet shading has a hull thinner than that.
    const drawn = spec.outline === undefined && this.materials.sheet;
    outlineModelMeshes(meshes, spec.outline ?? drawn, drawn ? SHEET_OUTLINE_WIDTH : undefined);
    if (spec.scale !== undefined) root.scaling.scaleInPlace(spec.scale);
    if (spec.yaw) root.rotation.y += spec.yaw;
    const bind = (root.getDescendants(false) as TransformNode[])
      .filter((n) => "rotation" in n)
      .map((n) => ({ n, q: n.rotationQuaternion?.clone() ?? null, r: n.rotation.clone(), p: n.position.clone() }));
    return {
      prefix: `${name}-`,
      resetPose: () => {
        for (const b of bind) {
          b.n.position.copyFrom(b.p);
          b.n.rotation.copyFrom(b.r);
          if (b.q) b.n.rotationQuaternion = b.q.clone();
          else b.n.rotationQuaternion = null;
        }
      },
      root,
      meshes,
      animations: entries.animationGroups,
      springs,
      sheets,
      tissue,
      soles,
      armsOut,
      face: FaceRig.create(meshes, expressions, `${name}-`),
      dispose: () => {
        for (const g of entries.animationGroups) g.dispose();
        for (const s of entries.skeletons) s.dispose();
        root.dispose(false, false);
      },
    };
  }

  /** Downloads and parses the file without making an instance (the loading screen, ADR-0057). */
  preload(spec: CharacterModelSpec): Promise<unknown> {
    return this.load(spec);
  }

  /** The file is loaded and its container ready for instances. */
  isLoaded(url: string): boolean {
    return this.ready.has(url);
  }

  /** The loaded files' own meshes, which their instances clone: the loading screen compiles their passes (ADR-0057). */
  templateMeshes(): AbstractMesh[] {
    return [...this.ready.values()].flatMap((l) => l.container.meshes);
  }

  /** The textures the loaded files keep for their instances (their memory in the crowd trial's panel, T0). */
  loadedTextures(): BaseTexture[] {
    return [...this.ready.values()].flatMap((l) => l.container.textures);
  }

  /** The files loaded now, in the order they finished. */
  loadedFiles(): string[] {
    return [...this.ready.keys()];
  }

  /**
   * Frees a loaded file (ADR-0076 stage 4b): its container with the meshes, skeletons, animation
   * groups and textures, and the toon materials painted with those textures. Its instances must be
   * disposed first. The next ask loads it again. False for a file not loaded or still on its way.
   */
  release(url: string): boolean {
    const loaded = this.ready.get(url);
    if (!loaded) return false;
    this.ready.delete(url);
    this.containers.delete(url);
    this.materials.release(importedWith(loaded.container.textures));
    loaded.container.dispose();
    return true;
  }

  /** The textures a loaded file keeps for its instances (a measure of its memory, ADR-0076). */
  async texturesOf(spec: CharacterModelSpec): Promise<readonly BaseTexture[]> {
    return [...(await this.load(spec)).container.textures];
  }

  /**
   * The cloth of a file for the variants of others (ADR-0076): its VRoid base (that of its top)
   * and the textures of its separate top ("Tops") and trousers or skirt ("Bottoms"), which share
   * their UV layout within a base and a cut. A one-piece dress lends nothing.
   */
  async clothOf(spec: CharacterModelSpec): Promise<ModelCloth> {
    const { container } = await this.load(spec);
    const sources = container.meshes.map((m) => toonSourceOf(m)?.source).filter((s): s is SourceMaterial => !!s);
    const garmentOf = (slot: "torso" | "legs") => sources.find((s) => s.garment === slot && s.texture);
    const [torso, legs] = [garmentOf("torso"), garmentOf("legs")];
    return {
      family: sources.find((s) => s.part === "torso")?.family ?? null,
      torso: torso?.texture ?? null,
      legs: legs?.texture ?? null,
      cuts: { torso: torso?.cut ?? null, legs: legs?.cut ?? null },
    };
  }

  private load(spec: CharacterModelSpec): Promise<Loaded> {
    let pending = this.containers.get(spec.url);
    if (!pending) {
      pending = (async () => {
        await loadGltfPlugin();
        const extension = pluginExtensionFor(spec.url);
        // Binary files are fetched here so the VRM spring data can be read from the JSON
        // chunk; a .gltf with external buffers loads by URL so its relative paths resolve.
        let parts = NO_PARTS;
        const read = (source: string | Uint8Array) => loadUnboxed(source, this.scene, extension ?? (typeof source === "string" ? undefined : ".glb"));
        let container: AssetContainer;
        if (extension === ".glb" || /\.glb(\?|#|$)/i.test(spec.url)) {
          const bytes = await this.bytes.get(spec.url);
          parts = readFileParts(bytes);
          container = await readOrToday(spec.url, bytes, (b) => read(new Uint8Array(b)));
        } else container = await read(spec.url);
        for (const m of container.materials) {
          const { texture } = readSourceMaterial(m);
          if (texture && !mayHaveHoles(spec.url, m.name)) markSolid(texture);
        }
        const shades = this.materials.sheet ? await this.work.do(headSteps(container)) : null;
        convertModelMaterials(container, this.materials, spec.preset ?? "importedCharacter", !parts.vrm, parts.hung, spec.film, shades);
        boxSkinnedMeshes(container.meshes);
        shareBodyBox(container.meshes);
        reportTextures(spec.url, container.textures);
        const loaded = { container, ...parts, soles: readSoles(container.meshes, isFootBone), armsOut: readArmsOut(container.meshes, { armBoneOf, isHeadBone }) };
        this.ready.set(spec.url, loaded);
        this.retries.loaded(spec.url);
        return loaded;
      })();
      this.containers.set(spec.url, pending);
      // A file that failed is forgotten, so the next ask fetches it again (G-562).
      const failed = pending;
      failed.catch(() => {
        if (this.containers.get(spec.url) === failed) this.containers.delete(spec.url);
        this.retries.failed(spec.url);
      });
    }
    return pending;
  }
}

/** Picks the animation group for a speed, by the names the manifest gives. */
export const pickAnimation = (groups: readonly AnimationGroup[], spec: CharacterModelSpec, speed: number): AnimationGroup | null => {
  const wanted = speed > 5 ? (spec.run ?? spec.walk) : speed > 0.3 ? spec.walk : spec.idle;
  if (!wanted) return groups[0] ?? null;
  const lower = wanted.toLowerCase();
  return groups.find((g) => g.name.toLowerCase().includes(lower)) ?? null;
};
