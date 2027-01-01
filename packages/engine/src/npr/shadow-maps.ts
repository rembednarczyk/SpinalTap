import { type AbstractMesh, BindBonesParameters, type Camera, Color4, Constants, RenderTargetTexture, type Scene, ShaderMaterial } from "../babylon";
import { SHADOW_DEPTH_FRAGMENT, SHADOW_DEPTH_VERTEX } from "./shadow-depth-shader";
import type { ShadowSquare } from "./shadow-square";

/**
 * Frames the square must stay put before the statics are kept. Walking moves it nearly every
 * frame (a texel is 6 to 27 mm): there every caster goes into one map as before, and the moving
 * ones get their own pass only once the player stands (aims, talks, looks round).
 */
export const SETTLE_FRAMES = 3;

/**
 * The moon shadow's two depth maps (plan 14.11, step 6). Receivers take the nearer of the two,
 * which is what one map with every caster holds. While the square moves, `statics` gets every
 * caster each frame and `moving` stays clear. Once it has stood `SETTLE_FRAMES`, `statics` is drawn
 * once with the static casters alone (the merged proxy and the fixed meshes) and kept; only
 * `moving` (characters, cars) redraws each frame. A static caster built, released, shown or hidden,
 * or a moved square, draws the statics again. Both maps leave out the figures wholly out of the
 * square (`ShadowSquare`): walking, the moving casters are in `statics`, standing in `moving`.
 */
export class ShadowMaps {
  readonly statics: RenderTargetTexture;
  readonly moving: RenderTargetTexture;
  private readonly depthMaterial: ShaderMaterial;
  /** The same for a character's cut-out cloth and hair, whose holes cast no shadow (G-493). */
  private readonly cutMaterial: ShaderMaterial;
  private readonly casters: AbstractMesh[] = [];
  private readonly fixed: AbstractMesh[] = [];
  private proxy: AbstractMesh | null = null;
  private split = false;
  private still = 0;
  /** Kept statics not drawn since they were laid out or changed: the next frame draws them. */
  private pending = false;
  /** What each map drew in its last frame, after the square left its meshes out. */
  private readonly drawn = { statics: [] as AbstractMesh[], moving: [] as AbstractMesh[] };

  constructor(
    scene: Scene,
    size: number,
    camera: Camera,
    square: ShadowSquare,
    /** Never one map for all: while the square moves the statics are drawn again each frame, by themselves. */
    private readonly apart = false,
  ) {
    this.statics = depthMap("moon-shadow", scene, size, camera);
    this.moving = depthMap("moon-shadow-moving", scene, size, camera);
    this.statics.getCustomRenderList = (_face, list) => square.within(list, this.drawn.statics);
    this.moving.getCustomRenderList = (_face, list) => square.within(list, this.drawn.moving);
    // One depth buffer for both: each pass clears it, and they never draw at once.
    if (this.statics.renderTarget && this.moving.renderTarget) this.statics.renderTarget.shareDepth(this.moving.renderTarget);
    const depth = { vertexSource: SHADOW_DEPTH_VERTEX, fragmentSource: SHADOW_DEPTH_FRAGMENT };
    this.depthMaterial = new ShaderMaterial("moon-shadow-depth", scene, depth, { attributes: ["position"], uniforms: ["world", "viewProjection"] });
    this.cutMaterial = new ShaderMaterial("moon-shadow-depth-cut", scene, depth, {
      attributes: ["position", "uv"],
      uniforms: ["world", "viewProjection"],
      samplers: ["baseSampler"],
      defines: ["ALPHATEST"],
    });
    // Per mesh, as the toon material does (G-974): one material draws many meshes, each with the
    // texture it wears now and its own bones. The whole ones too: the faces' skin of the figures, one
    // after the other, took the pose of the first, and who is first changes with the square's figures.
    for (const material of [this.depthMaterial, this.cutMaterial])
      material.onBindObservable.add((mesh) => {
        const effect = material.getEffect();
        if (!effect) return;
        if (material === this.cutMaterial) effect.setTexture("baseSampler", mesh.material?.getAlphaTestTexture() ?? null);
        if (mesh.skeleton && mesh.useBones && mesh.computeBonesUsingShaders) BindBonesParameters(mesh, effect);
      });
    // The moving map starts clear: drawn once with nothing in it.
    this.moving.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    this.statics.onAfterRenderObservable.add(() => (this.pending = false));
    scene.customRenderTargets.push(this.statics, this.moving);
  }

  addMoving(mesh: AbstractMesh): void {
    this.casters.push(mesh);
    const material = mesh.material?.getAlphaTestTexture() ? this.cutMaterial : this.depthMaterial;
    this.statics.setMaterialForRendering(mesh, material);
    this.moving.setMaterialForRendering(mesh, material);
    this.fill();
  }

  removeMoving(mesh: AbstractMesh): void {
    const i = this.casters.indexOf(mesh);
    if (i >= 0) this.casters.splice(i, 1);
    this.fill();
  }

  /** The merged static casters changed (or are gone): kept statics are drawn again. */
  setProxy(mesh: AbstractMesh | null): void {
    this.proxy = mesh;
    if (mesh) this.statics.setMaterialForRendering(mesh, this.depthMaterial);
    this.staticsChanged();
  }

  /** A never-moving mesh drawn as itself among the statics; shown or hidden, the statics redraw. */
  addFixed(mesh: AbstractMesh): void {
    if (this.fixed.includes(mesh)) return;
    this.fixed.push(mesh);
    this.statics.setMaterialForRendering(mesh, this.depthMaterial);
    const shown = mesh.onEnabledStateChangedObservable.add(() => this.staticsChanged(false));
    mesh.onDisposeObservable.addOnce(() => {
      mesh.onEnabledStateChangedObservable.remove(shown);
      const i = this.fixed.indexOf(mesh);
      if (i >= 0) this.fixed.splice(i, 1);
      this.staticsChanged();
    });
    this.staticsChanged();
  }

  /** One frame: `moved` when the light matrix changed since the last one. */
  frame(moved: boolean): void {
    if (this.apart) {
      if (!this.split) this.layout(true);
      else if (moved) this.staticsChanged(false);
    } else if (moved) {
      this.still = 0;
      if (this.split) this.layout(false);
    } else if (!this.split && ++this.still >= SETTLE_FRAMES) this.layout(true);
  }

  /** Meshes the shadow drew in the last frame, the figures out of the square left out; the kept statics are not among them. */
  get passMeshes(): number {
    return (this.split ? this.drawn.moving : this.drawn.statics).length;
  }

  /** Statics kept between frames (only the moving casters redraw). */
  get kept(): boolean {
    return this.split;
  }

  /**
   * The statics are kept and drawn: every frame on costs what this one did while the square stands.
   * Not while it settles (every caster in one map) nor on the frame the kept statics are drawn
   * again, `passMeshes` more calls than the frames after.
   */
  get settled(): boolean {
    return this.split && !this.pending;
  }

  private layout(split: boolean): void {
    this.split = split;
    this.pending = split;
    this.fill();
    // Merged: every caster each frame, the moving map cleared once. Split: statics once, then kept.
    this.statics.refreshRate = split ? RenderTargetTexture.REFRESHRATE_RENDER_ONCE : RenderTargetTexture.REFRESHRATE_RENDER_ONEVERYFRAME;
    this.moving.refreshRate = split ? RenderTargetTexture.REFRESHRATE_RENDER_ONEVERYFRAME : RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  }

  /** Kept statics are drawn again on the next frame (the lists change only with `refill`). */
  private staticsChanged(refill = true): void {
    if (refill) this.fill();
    if (!this.split) return;
    this.statics.resetRefreshCounter();
    this.pending = true;
  }

  private fill(): void {
    const statics = (this.proxy ? [this.proxy] : []).concat(this.fixed);
    this.statics.renderList = this.split ? statics : statics.concat(this.casters);
    this.moving.renderList = this.split ? this.casters.slice() : [];
  }
}

/** Nearest-sampled light depth in one float channel, cleared to the far plane. */
const depthMap = (name: string, scene: Scene, size: number, camera: Camera): RenderTargetTexture => {
  const caps = scene.getEngine().getCaps();
  const t = new RenderTargetTexture(name, size, scene, {
    generateMipMaps: false,
    type: caps.textureFloatRender ? Constants.TEXTURETYPE_FLOAT : Constants.TEXTURETYPE_HALF_FLOAT,
    format: Constants.TEXTUREFORMAT_R,
    samplingMode: Constants.TEXTURE_NEAREST_SAMPLINGMODE,
    generateDepthBuffer: true,
  });
  t.wrapU = Constants.TEXTURE_CLAMP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
  t.clearColor = new Color4(1, 1, 1, 1);
  t.renderList = [];
  t.enableOutlineRendering = false;
  t.renderParticles = false;
  t.renderSprites = false;
  t.activeCamera = camera;
  return t;
};
