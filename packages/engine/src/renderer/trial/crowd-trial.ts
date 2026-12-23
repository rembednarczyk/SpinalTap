import { BindBonesParameters, type Camera, CameraClass, type RenderTargetTexture, type Scene, ShaderMaterial, Texture } from "../../babylon";
import { applyOutline } from "../../npr/outline";
import { SHADOW_DEPTH_FRAGMENT, SHADOW_DEPTH_VERTEX } from "../../npr/shadow-depth-shader";
import { type ToonMaterials, theMaterial } from "../../npr/toon-material";
import { FAR_BONES, NEAR_BONES, type TrialLibrary, type TrialPlace, VERTEX_BYTES } from "./library";
import { LEVELS, type Level, NEAR_SLOTS, chooseLevels, pixelHeight } from "./lod";
import { MatrixSkeleton } from "./matrix-skeleton";
import { TrialPerson } from "./people";
import { TrialMesh } from "./trial-mesh";

export interface CrowdTrialDeps {
  readonly scene: Scene;
  readonly materials: Pick<ToonMaterials, "forImported" | "release">;
  /** The moon shadow's two maps and its list of moving casters; null draws the people without a shadow. */
  readonly shadow: { addCaster(mesh: TrialMesh["mesh"]): void; readonly texture: RenderTargetTexture; readonly movingTexture: RenderTargetTexture } | null;
  readonly outline: boolean;
  readonly camera: Camera;
  /** How far the picture lifts feet standing at (x, y, z) (the pavements). */
  readonly lift: (x: number, y: number, z: number) => number;
  /** The clock of the crowd's cost on the processor (ms). */
  readonly now: () => number;
}

/** What the trial's crowd costs now. */
export interface CrowdTrialCost {
  readonly people: number;
  /** People drawn in L0, L1, L2 and L3. */
  readonly levels: readonly [number, number, number, number];
  readonly drawCalls: number;
  /** Triangles of every pass: colour, outline (two), geometry buffer, shadow. */
  readonly triangles: number;
  /** Triangles of the colour pass alone. */
  readonly passTriangles: number;
  readonly bufferBytes: number;
  readonly textureBytes: number;
}

/** A person: its own vertices in the shared buffers, and what it draws now. */
interface Member {
  readonly person: TrialPerson;
  /** First vertex of its L1, L2 and L3. */
  readonly offsets: readonly [number, number, number];
  /** Its place among the bodies of L0, or null. */
  slot: number | null;
}

/** Babylon draws an outline twice: the hull behind the figure, then its depth alone, so nothing later draws over it. */
export const OUTLINE_PASSES = 2;
/** The mipmaps add a third to the picture. */
const ATLAS_MIPS = 4 / 3;

/**
 * The crowd of the feasibility trial (T0, `?tlum=proba`): people who are all different, each with vertices of its own,
 * in three meshes whatever their number: near (L0, eight bodies at once), middle (L1 and L2) and far (L3). The bones of
 * all of them are one texture (`MatrixSkeleton`), so the ink, the outline and the shadow draw the same pose. Made only
 * with the parameter in the address; the game without it never loads the people's file.
 */
export class CrowdTrial {
  private readonly members: Member[];
  private readonly levels: (Level | null)[];
  private readonly pixels: number[];
  private readonly nearBones: MatrixSkeleton;
  private readonly farBones: MatrixSkeleton;
  private readonly near: TrialMesh;
  private readonly middle: TrialMesh;
  private readonly far: TrialMesh;
  private readonly nearVertices: Uint8Array;
  private readonly slotSize: number;
  private readonly slots: (Member | null)[] = Array.from({ length: NEAR_SLOTS }, () => null);
  private readonly atlas: Texture | null;
  private readonly material: ShaderMaterial;
  /** The shadow's own material, null without a shadow. */
  private readonly depth: ShaderMaterial | null;
  /** The people hold still, for a picture; the levels still follow the camera. */
  still = false;

  constructor(
    private readonly deps: CrowdTrialDeps,
    private readonly library: TrialLibrary,
    places: readonly TrialPlace[],
  ) {
    const { scene } = deps;
    const people = places.map((p, i) => new TrialPerson(library.bodies, p, i));
    this.levels = people.map(() => null);
    this.pixels = people.map(() => 0);
    this.nearBones = new MatrixSkeleton("crowd-trial-near", NEAR_SLOTS * NEAR_BONES, scene);
    this.farBones = new MatrixSkeleton("crowd-trial-far", people.length * FAR_BONES, scene);
    const [middle, far] = [new VertexPlan(), new VertexPlan()];
    this.members = people.map((person) => ({ person, slot: null, offsets: [middle.take(person.body.levels[1]), middle.take(person.body.levels[2]), far.take(person.body.levels[3])] }));
    const [middleVertices, farVertices] = [middle.bytes(), far.bytes()];
    for (const { person, offsets } of this.members)
      for (const l of [1, 2, 3] as const) person.write(l === 3 ? farVertices : middleVertices, offsets[l - 1] as number, person.body.levels[l] as (typeof person.body.levels)[number], person.index * FAR_BONES);
    this.slotSize = Math.max(...library.bodies.map((b) => b.levels[0]?.vertexCount ?? 0));
    this.nearVertices = new Uint8Array(NEAR_SLOTS * this.slotSize * VERTEX_BYTES);
    this.atlas = atlasOf(scene, library);
    this.material = deps.materials.forImported("#ffffff", this.atlas);
    const most = (level: number) => Math.max(...library.bodies.map((b) => b.levels[level]?.indices.length ?? 0));
    const shared = { scene, material: this.material };
    this.near = new TrialMesh({ ...shared, name: "crowd-trial-near", skeleton: this.nearBones, vertices: this.nearVertices, maxIndices: NEAR_SLOTS * most(0), influences: 4 });
    this.middle = new TrialMesh({ ...shared, name: "crowd-trial-middle", skeleton: this.farBones, vertices: middleVertices, maxIndices: people.length * most(1), influences: 4 });
    this.far = new TrialMesh({ ...shared, name: "crowd-trial-far", skeleton: this.farBones, vertices: farVertices, maxIndices: people.length * most(3), influences: 2 });
    // L3 has no outline and no shadow: 18 mm is under half a pixel there (design of the crowd, §5).
    for (const m of [this.near.mesh, this.middle.mesh]) if (deps.outline) applyOutline(m);
    this.depth = deps.shadow && castShadows(scene, deps.shadow, [this.near.mesh, this.middle.mesh]);
  }

  /**
   * The people's next moment: their walk, their versions for the camera, their bones. Once a frame, before it is drawn.
   * Returns the processor's time on it (ms).
   */
  update(dt: number): number {
    const from = this.deps.now();
    const eye = this.deps.camera.position;
    const fov = verticalFov(this.deps.camera);
    this.members.forEach(({ person }, i) => {
      if (!this.still) person.step(dt);
      this.pixels[i] = pixelHeight(person.height, Math.hypot(person.x - eye.x, person.y + 1 - eye.y, person.z - eye.z), fov);
    });
    const before = this.levels.join("");
    chooseLevels(this.pixels, this.levels);
    if (this.levels.join("") !== before) this.relist();
    for (const m of this.members) {
      const lift = this.deps.lift(m.person.x, m.person.y, m.person.z);
      if (m.slot === null) m.person.pose(this.farBones.matrices, m.person.index * FAR_BONES, false, lift);
      else m.person.pose(this.nearBones.matrices, m.slot * NEAR_BONES, true, lift);
    }
    this.nearBones.upload();
    this.farBones.upload();
    return this.deps.now() - from;
  }

  /** The skeletons, for the control picture of the ink (`MatrixSkeleton.stopPose`). */
  get skeletons(): readonly MatrixSkeleton[] {
    return [this.nearBones, this.farBones];
  }

  /** Where everyone stands and the version drawn (pictures and tests). */
  get people(): readonly { readonly x: number; readonly y: number; readonly z: number; readonly level: Level | null }[] {
    return this.members.map(({ person: { x, y, z } }, i) => ({ x, y, z, level: this.levels[i] ?? null }));
  }

  get cost(): CrowdTrialCost {
    const passes = 1 + (this.deps.scene.geometryBufferRenderer ? 1 : 0);
    const figure = passes + (this.deps.outline ? OUTLINE_PASSES : 0) + (this.deps.shadow ? 1 : 0);
    const drawn = [[this.near, figure], [this.middle, figure], [this.far, passes]] as const;
    const sum = (of: (m: TrialMesh, passes: number) => number) => drawn.reduce((n, [m, p]) => n + (m.triangles > 0 ? of(m, p) : 0), 0);
    const { width, height } = this.library.atlas;
    return {
      people: this.members.length,
      levels: LEVELS.map((l) => this.levels.filter((x) => x === l).length) as unknown as CrowdTrialCost["levels"],
      drawCalls: sum((_, p) => p),
      triangles: sum((m, p) => m.triangles * p),
      passTriangles: sum((m) => m.triangles),
      bufferBytes: this.near.bytes + this.middle.bytes + this.far.bytes,
      textureBytes: this.nearBones.bytes + this.farBones.bytes + (this.atlas ? width * height * 4 * ATLAS_MIPS : 0),
    };
  }

  dispose(): void {
    for (const m of [this.near, this.middle, this.far]) m.dispose();
    this.nearBones.dispose();
    this.farBones.dispose();
    this.depth?.dispose();
    this.deps.materials.release(theMaterial(this.material));
    this.atlas?.dispose();
  }

  /** Somebody's version changed: the bodies of L0 come and go, and each mesh lists its triangles again. */
  private relist(): void {
    this.members.forEach((m, i) => {
      if (m.slot === null || this.levels[i] === 0) return;
      this.slots[m.slot] = null;
      m.slot = null;
    });
    this.members.forEach((m, i) => {
      if (this.levels[i] !== 0 || m.slot !== null) return;
      const slot = this.slots.indexOf(null);
      const level = m.person.body.levels[0];
      if (slot < 0 || !level) return;
      this.slots[slot] = m;
      m.slot = slot;
      m.person.write(this.nearVertices, slot * this.slotSize, level, slot * NEAR_BONES);
      this.near.upload(slot * this.slotSize, level.vertexCount);
    });
    const slices = (...wanted: Level[]) =>
      this.members.flatMap((m, i) => {
        const l = this.levels[i] as Level;
        const level = m.person.body.levels[l];
        if (!wanted.includes(l) || !level) return [];
        return [{ level, offset: l === 0 ? (m.slot ?? 0) * this.slotSize : (m.offsets[l - 1] as number) }];
      });
    this.near.draw(slices(0));
    this.middle.draw(slices(1, 2));
    this.far.draw(slices(3));
  }
}

/** Hands out vertices of one buffer. */
class VertexPlan {
  private count = 0;

  take(level: { readonly vertexCount: number } | undefined): number {
    const at = this.count;
    this.count += level?.vertexCount ?? 0;
    return at;
  }

  bytes(): Uint8Array {
    return new Uint8Array(this.count * VERTEX_BYTES);
  }
}

/** The camera's vertical field of view (radians), from the horizontal one where it holds that. */
const verticalFov = (camera: Camera): number => (camera.fovMode === CameraClass.FOVMODE_HORIZONTAL_FIXED ? 2 * Math.atan(Math.tan(camera.fov / 2) / camera.getEngine().getAspectRatio(camera)) : camera.fov);

/** The people's one picture, or null where there is nothing to decode it with (tests without a browser). */
const atlasOf = (scene: Scene, { atlas }: TrialLibrary): Texture | null => {
  if (typeof document === "undefined") return null;
  const url = URL.createObjectURL(new Blob([atlas.bytes as Uint8Array<ArrayBuffer>], { type: atlas.type }));
  return new Texture(url, scene, false, false, undefined, () => URL.revokeObjectURL(url));
};

/**
 * The meshes among the moving casters, with a depth material of their own: the shadow's shared one binds the bones only
 * when the material changes, so the middle mesh drawn right after the near one would take the near one's (as G-974).
 */
const castShadows = (scene: Scene, shadow: NonNullable<CrowdTrialDeps["shadow"]>, meshes: readonly TrialMesh["mesh"][]): ShaderMaterial => {
  const depth = new ShaderMaterial("crowd-trial-depth", scene, { vertexSource: SHADOW_DEPTH_VERTEX, fragmentSource: SHADOW_DEPTH_FRAGMENT }, { attributes: ["position"], uniforms: ["world", "viewProjection"] });
  depth.onBindObservable.add((mesh) => {
    const effect = depth.getEffect();
    if (effect) BindBonesParameters(mesh, effect);
  });
  for (const mesh of meshes) {
    shadow.addCaster(mesh);
    for (const map of [shadow.texture, shadow.movingTexture]) map.setMaterialForRendering(mesh, depth);
  }
  return depth;
};
