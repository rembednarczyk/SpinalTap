import { type Camera, Color4, Constants, GeometryBufferRenderer, PostProcess, type Scene, ShaderStore, Vector3 } from "../babylon";
import { normalDefines } from "./gbuffer-formats";
import { INK_FLAT_FRAGMENT, INK_REACH_FRAGMENT, INK_TILE, inkLimits } from "./ink-reach";
import { PAINTED_SIDE } from "./painted-ink";

/** What a pass that asks sets of its effect. */
type Effect = Parameters<NonNullable<PostProcess["onApply"]>>[0];

export interface InkReachOptions {
  /** The buffer's normals are stored as n * 0.5 + 0.5. */
  readonly encodedNormals: boolean;
  /** Its depths have 16 bits. */
  readonly halfDepth: boolean;
  /** The ink's step from ring to ring in pixels, for a picture so many pixels high. */
  readonly step: (height: number) => number;
}

/**
 * Draws the tiles of `ink-reach.ts` right after the geometry buffer, whenever that is drawn, off the camera's chain of passes:
 * the contact shade's blur and the painted ink ask them. Until its programs are there the tiles are empty and nothing is left out.
 */
export class InkReachPass {
  /** Never drawn itself: its input holds the second pass's tiles. */
  private readonly tiles: PostProcess;
  private readonly up = new Vector3();
  private readonly side = new Vector3();

  constructor(
    private readonly scene: Scene,
    camera: Camera,
    gbuffer: GeometryBufferRenderer,
    { encodedNormals, halfDepth, step }: InkReachOptions,
  ) {
    ShaderStore.ShadersStore["sekiInkFlatFragmentShader"] = INK_FLAT_FRAGMENT;
    ShaderStore.ShadersStore["sekiInkReachFragmentShader"] = INK_REACH_FRAGMENT;
    const engine = scene.getEngine();
    const size = 1 / INK_TILE;
    const flat = new PostProcess("ink-flat", "sekiInkFlat", { engine, camera: null, size: 1, uniforms: ["texel", "tiles", "lens", "shares", "upView", "inkSide", "limits"], samplers: ["depthSampler", "normalSampler"], defines: normalDefines(encodedNormals) });
    const reach = new PostProcess("ink-reach", "sekiInkReach", { engine, camera: null, size, uniforms: ["tiles", "wide"], samplingMode: Constants.TEXTURE_BILINEAR_SAMPLINGMODE });
    this.tiles = new PostProcess("ink-tiles", "sekiInkReach", { engine, camera: null, size, blockCompilation: true });
    // What it holds before the programs are there: nothing told, not the scene's own colour.
    this.tiles.clearColor = new Color4(0, 0, 0, 0);
    // The geometry buffer and nothing else is its input.
    flat.externalTextureSamplerBinding = true;
    const width = (): number => engine.getRenderWidth(true);
    const height = (): number => engine.getRenderHeight(true);
    const wide = (): boolean => step(height()) > 1;
    flat.onApply = (effect) => {
      const targets = gbuffer.getGBuffer().textures;
      const of = (type: number) => targets[gbuffer.getTextureIndex(type)] ?? null;
      effect.setTexture("depthSampler", of(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE));
      effect.setTexture("normalSampler", of(GeometryBufferRenderer.NORMAL_TEXTURE_TYPE));
      effect.setFloat2("texel", 1 / width(), 1 / height());
      this.setTiles(effect);
      const lens = camera.getProjectionMatrix().m;
      effect.setFloat4("lens", lens[0]!, lens[5]!, lens[8]!, lens[9]!);
      // The contact shade's picture is half as large, as Babylon rounds it.
      effect.setFloat2("shares", Math.floor(width() / 2), Math.floor(height() / 2));
      const view = camera.getViewMatrix();
      effect.setVector3("upView", Vector3.TransformNormalToRef(Vector3.UpReadOnly, view, this.up).normalize());
      effect.setVector3("inkSide", Vector3.TransformNormalToRef(PAINTED_SIDE, view, this.side));
      effect.setFloat3("limits", ...inkLimits(wide(), halfDepth));
    };
    reach.onApply = (effect) => {
      this.setTiles(effect);
      effect.setFloat("wide", wide() ? 1 : 0);
    };
    const passes = [flat, reach, this.tiles];
    gbuffer.getGBuffer().onAfterUnbindObservable.add(() => {
      // Two of the three: each draws into the next one's input.
      scene.postProcessManager.directRender(passes, null, true, 0, 0, false, 2);
      engine.unBindFramebuffer(this.tiles.inputTexture, true);
    });
  }

  private setTiles(effect: Effect): void {
    const engine = this.scene.getEngine();
    effect.setFloat2("tiles", Math.floor(engine.getRenderWidth(true) / INK_TILE), Math.floor(engine.getRenderHeight(true) / INK_TILE));
  }

  /** Hands a pass what `INK_REACH_GLSL` asks for. */
  apply(effect: Effect): void {
    effect.setTextureFromPostProcess("reachSampler", this.tiles);
    this.setTiles(effect);
  }
}

/** The uniform and the sampler of `INK_REACH_GLSL`. */
export const INK_REACH_NAMES = { uniforms: ["tiles"], samplers: ["reachSampler"] } as const;
