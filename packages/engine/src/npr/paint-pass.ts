import { type Camera, GeometryBufferRenderer, type Material, PostProcess, type Scene, ShaderStore, Constants, outlinePixelShader } from "../babylon";
import type { CityLook } from "./city-look";
import { PAINT, PAINT_MARK, paintFragment, paintScale } from "./paint-look";
import type { RenderQuality } from "./quality";

export interface PaintOptions {
  readonly look: CityLook;
  readonly quality: RenderQuality;
  /** The line art's geometry buffer, null where the quality has none; asked each frame, since the line art is built after the paint. */
  readonly depth: (() => GeometryBufferRenderer | null) | null;
  /** How far the scanner is on, 0..1: it shows the street as it is. */
  readonly scan: () => number;
}

/**
 * The paint and the film's colour (`paint-look.ts`, `film-curve.ts`) in one full-screen pass on the scene's own picture, in
 * front of the contact shade and the line art. It must be built before them: the first pass of the camera's chain is the one
 * the scene renders into. Reflections of the wet street (P1c) belong in front of this one.
 */
export class PaintPass {
  readonly postProcess: PostProcess;

  constructor(scene: Scene, camera: Camera, { look, quality, depth, scan }: PaintOptions) {
    ShaderStore.ShadersStore["sekiPaintFragmentShader"] = paintFragment({ quality, depth: depth !== null, keepMarks: look.ink });
    markOutlines();
    const engine = scene.getEngine();
    const { radius } = PAINT.tiers[quality];
    this.postProcess = new PostProcess("paint", "sekiPaint", ["paint"], depth ? ["depthSampler"] : null, 1, camera);
    this.postProcess.onApply = (effect) => {
      const w = engine.getRenderWidth();
      const h = engine.getRenderHeight();
      const reach = radius * paintScale(w, h);
      effect.setFloat3("paint", reach / w, reach / h, 1 - Math.max(0, Math.min(1, scan())));
      const gbuffer = depth?.();
      if (depth) effect.setTexture("depthSampler", gbuffer?.getGBuffer().textures[gbuffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null);
    };
  }
}

/** The pass where the look has it, null in the player's game. */
export const paintPassFor = (scene: Scene, camera: Camera, options: PaintOptions): PaintPass | null => (options.look.paint ? new PaintPass(scene, camera, options) : null);

const END = "#define CUSTOM_FRAGMENT_MAIN_END";
/**
 * The characters' hull outline (Babylon's own program) with `PAINT_MARK.clean` in its alpha, so the brush does not smear it over
 * the wall. It draws without blending; the scanner's fill is the same program with blending and an alpha under 1, left alone.
 */
export const outlineProgram = (own: string): string => own.replace(END, `if (gl_FragColor.a >= 1.0) gl_FragColor.a = ${PAINT_MARK.clean.toFixed(5)};\n${END}`);
const markOutlines = (): void => {
  ShaderStore.ShadersStore[outlinePixelShader.name] = outlineProgram(outlinePixelShader.shader);
};

/** The blend factors of `keepMarkThrough` (GL): the colours as ever, the target's alpha as it was. */
export const KEEP_BLEND = [Constants.GL_ALPHA_FUNCTION_SRC_ALPHA, Constants.GL_ALPHA_FUNCTION_ONE_MINUS_SRC_ALPHA, 0, 1] as const;
/**
 * A character's see-through layer (the light in the eyes, a blended lock) leaves the mark of what it lies on: Babylon's own
 * blending adds the alphas up to 1, and the brush would take the eye for a wall. Set at each bind, as `markThroughAdditive`.
 */
export const keepMarkThrough = (m: Material): void => {
  m.alphaMode = Constants.ALPHA_ONEONE_ONEONE;
  m.onBindObservable.add(() => m.getScene().getEngine().alphaState.setAlphaBlendFunctionParameters(...KEEP_BLEND));
};
