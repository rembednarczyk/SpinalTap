import { Color4, ColorCurves, type Camera, DefaultRenderingPipeline, type PostProcess, type Scene, ShaderStore } from "../babylon";
import { FlashLimiter } from "../effects/flash-limiter";
import { type CanvasSize, type FewerPixels, FewerPixelsPass } from "./fewer-pixels";
import { DISTRICT_PALETTES, type DistrictPalette } from "./district-palette";
import { PassGate } from "./pass-gate";
import { BLOOM_THRESHOLD } from "./quality";

/**
 * Bloom merge with room for the halo only around bright pixels, not on them: a large lit panel
 * seen up close keeps its colour instead of summing up to white (user's choice 13.11, option 1).
 * Replaces Babylon's `bloomMerge` (base + blur * weight) for the whole engine.
 */
export const BLOOM_MERGE_FRAGMENT = /* glsl */ `
uniform sampler2D textureSampler;
uniform sampler2D bloomBlur;
varying vec2 vUV;
uniform float bloomWeight;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) {
  vec4 base = texture2D(textureSampler, vUV);
  vec3 blurred = texture2D(bloomBlur, vUV).rgb;
  float lum = dot(base.rgb, vec3(0.2126, 0.7152, 0.0722));
  float room = 1.0 - smoothstep(0.45, 0.9, lum);
  gl_FragColor = vec4(base.rgb + blurred * bloomWeight * room, base.a);
}
`;

/** Wobble of the memory glitch, cycles per second: under the three-flashes-a-second ceiling. */
export const GLITCH_WOBBLE_HZ = 2.5;

/** The film grain of the picture, and under the trial look's paint (ADR-0143 P1d-1), whose even dabs it would break up. */
export const GRAIN = 6;
export const GRAIN_ON_PAINT = 3;

/**
 * Post-process colour grading: the district's colour script (ADR-0030) through ColorCurves,
 * plus the knobs the memory-glitch effect animates (chromatic aberration, grain).
 */
export class Grading {
  readonly pipeline: DefaultRenderingPipeline;
  private glitchTime = 0;
  private static readonly GLITCH_DURATION = 1.4;
  private readonly curves: ColorCurves;
  /** 0..1 blend towards the overdrive look. */
  private overdrive = 0;
  private overdriveTarget = 0;
  private pulseTime = 0;
  private pulseScale = 1;
  /** The running glitch may brighten the frame (it got a flash from the limiter). */
  private glitchFlash = true;
  private reduce = false;
  private palette: DistrictPalette = DISTRICT_PALETTES["shinsekai-7"];
  /** Chromatic aberration draws only while it shifts the channels (glitch, overdrive). */
  private readonly chromatic: PassGate<PostProcess>;
  /** The quality's bloom weight; 0 where it builds none (Low, Medium). */
  private readonly bloomWeight: number;
  /** The grain of the film, without the glitch's. */
  private readonly grain: number;

  constructor(
    scene: Scene,
    camera: Camera,
    options: { reference: boolean; sharpen?: number; bloom?: number; grain?: number; pixels?: FewerPixels & CanvasSize },
    private readonly limiter: FlashLimiter = new FlashLimiter(),
  ) {
    const p = new DefaultRenderingPipeline("grading", false, scene, [camera]);
    p.fxaaEnabled = true;
    p.imageProcessingEnabled = true;
    const ip = p.imageProcessing;
    ip.contrast = 1.18;
    ip.exposure = 1.08;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 2.2;
    ip.vignetteColor = new Color4(0.02, 0.05, 0.08, 0);
    ip.colorCurvesEnabled = true;
    const curves = new ColorCurves();
    ip.colorCurves = curves;
    this.curves = curves;
    this.setPalette(this.palette);
    p.chromaticAberrationEnabled = true;
    p.chromaticAberration.aberrationAmount = 0;
    // With fewer pixels its own last pass sharpens and grains (ADR-0079 K2).
    const ownLast = options.pixels && options.pixels.way !== "plain";
    p.grainEnabled = !options.reference && !ownLast;
    this.grain = options.grain ?? GRAIN;
    p.grain.intensity = this.grain;
    p.grain.animated = !options.reference;
    // After FXAA: gives back the crispness it takes from the ink lines (graphics backlog 13.11).
    const sharpen = ownLast ? 0 : (options.sharpen ?? 0);
    p.sharpenEnabled = sharpen > 0;
    if (sharpen > 0) {
      p.sharpen.edgeAmount = sharpen;
      p.sharpen.colorAmount = 1;
    }
    // Only the brightest pixels (neon, lamps, screens) bloom: a high threshold keeps lit walls and
    // the day sky clean, the halo the anime look of the neon (graphics backlog 13.11, step 3).
    const bloom = options.bloom ?? 0;
    if (bloom > 0) ShaderStore.ShadersStore["bloomMergePixelShader"] = BLOOM_MERGE_FRAGMENT;
    p.bloomEnabled = bloom > 0;
    if (bloom > 0) {
      p.bloomThreshold = BLOOM_THRESHOLD;
      p.bloomWeight = bloom;
      p.bloomKernel = 32;
      p.bloomScale = 0.5;
    }
    if (options.pixels && options.pixels.way !== "plain") new FewerPixelsPass(scene, camera, options.pixels.way, p, options.pixels.canvas, !options.reference);
    this.pipeline = p;
    this.bloomWeight = bloom;
    this.chromatic = new PassGate<PostProcess>(camera, () => this.pipeline.chromaticAberration);
    this.chromatic.set(false);
  }

  /** Whether the chromatic aberration pass is in the camera's chain (frame profile 14.11). */
  get chromaticDrawing(): boolean {
    return this.chromatic.drawing;
  }

  /** The quality has a bloom the player's setting can switch. */
  get hasBloom(): boolean {
    return this.bloomWeight > 0;
  }

  /**
   * The player's bloom setting, at once (graphics toggles 14.11). Babylon rebuilds the pipeline
   * and puts its post-processes back at the end of the camera's chain, so whatever must follow
   * the grade is moved behind it again by the caller. Returns whether the chain changed.
   */
  setBloom(on: boolean): boolean {
    if (!this.hasBloom || this.pipeline.bloomEnabled === on) return false;
    this.pipeline.bloomEnabled = on;
    // The rebuild put the aberration back on the camera; out again while it shows nothing.
    this.chromatic.set(this.pipeline.chromaticAberration.aberrationAmount > 0);
    return true;
  }

  glitch(): void {
    this.glitchTime = Grading.GLITCH_DURATION;
    // Over the flash budget the glitch still plays, without brightening the frame.
    this.glitchFlash = !this.reduce && this.limiter.tryFlash();
  }

  /** The district's tones and saturation (the renderer blends them). */
  setPalette(p: DistrictPalette): void {
    this.palette = p;
    const c = this.curves;
    c.shadowsHue = p.shadows.hue;
    c.shadowsDensity = p.shadows.density;
    c.shadowsSaturation = p.shadows.saturation;
    c.highlightsHue = p.highlights.hue;
    c.highlightsDensity = p.highlights.density;
    c.highlightsSaturation = p.highlights.saturation;
    c.globalSaturation = p.saturation - 55 * this.overdrive;
  }

  /** Accessibility (ADR-0028): no aberration, no brightening glitch, a softer heal pulse. */
  setReduceFlashes(on: boolean): void {
    this.reduce = on;
  }

  /** Reflex overdrive: drained colour, cold tint, fringing at the edges. */
  setOverdrive(active: boolean): void {
    this.overdriveTarget = active ? 1 : 0;
  }

  /** Short bright pulse (medkit). */
  pulse(): void {
    this.pulseTime = 0.35;
    this.pulseScale = this.reduce || !this.limiter.tryFlash() ? 0.3 : 1;
  }

  /** The overdrive, the glitch and the heal pulse off at once, without their fades (a new game, a load); the district's tones stay. */
  clear(): void {
    this.overdrive = 0;
    this.overdriveTarget = 0;
    this.glitchTime = 0;
    this.pulseTime = 0;
  }

  update(dt: number): void {
    this.overdrive += Math.sign(this.overdriveTarget - this.overdrive) * Math.min(Math.abs(this.overdriveTarget - this.overdrive), dt * 4);
    this.pulseTime = Math.max(0, this.pulseTime - dt);
    this.glitchTime = Math.max(0, this.glitchTime - dt);
    const t = this.glitchTime / Grading.GLITCH_DURATION;
    const elapsed = Grading.GLITCH_DURATION - this.glitchTime;
    // The wobble stays under three cycles a second; reduced flashes keep only the slow swell.
    const wobble = this.reduce ? 1 : 0.6 + 0.4 * Math.sin(elapsed * Math.PI * 2 * GLITCH_WOBBLE_HZ);
    const glitch = this.glitchTime > 0 ? Math.sin(t * Math.PI) * wobble : 0;
    const od = this.overdrive;
    this.curves.globalSaturation = this.palette.saturation - 55 * od;
    this.curves.globalHue = 200;
    this.curves.globalDensity = 30 * od;
    const aberration = this.reduce ? 0 : 70 * glitch + 10 * od;
    this.pipeline.chromaticAberration.aberrationAmount = aberration;
    // At amount 0 the pass is a copy of the frame; on the change only, never a pipeline rebuild.
    this.chromatic.set(aberration > 0);
    this.pipeline.grain.intensity = this.grain + (this.reduce ? 12 : 40) * glitch;
    const brighten = this.glitchFlash && !this.reduce ? 0.35 * glitch : 0;
    this.pipeline.imageProcessing.exposure = 1.08 + brighten + this.pulseTime * 0.8 * this.pulseScale;
  }
}
