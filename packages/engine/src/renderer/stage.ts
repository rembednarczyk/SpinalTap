import { Color4, Engine, GlowLayer, Scene } from "../babylon";
import type { FewerPixels } from "../npr/fewer-pixels";
import type { RenderQuality } from "../npr/quality";
import { LargerCanvas } from "./canvas-size";
import { dropLateCompiles } from "./effect-sources";
import { GpuPacer } from "./gpu-pacer";

export type { RenderQuality } from "../npr/quality";
export { GpuPacer, type FenceGl } from "./gpu-pacer";

export interface StageOptions {
  /** Reference mode: deterministic frame for snapshot tests (no rain, no grain, fixed camera). */
  readonly reference: boolean;
  /**
   * "low" trims the expensive passes (smaller shadow map, no screen-space line art) for phones;
   * "medium" keeps the line art and adds the wet-asphalt probe at a smaller size (ADR-0036).
   */
  readonly quality?: RenderQuality;
  /** The trial of fewer pixels (ADR-0079 K2, `?piksele=`); all of them without it. */
  readonly pixels?: FewerPixels;
}

/** Most device pixels per CSS pixel the low preset renders: sharp on phones, still cheap. */
export const LOW_QUALITY_MAX_RATIO = 1.5;

/**
 * Babylon's hardware scaling level for the low preset: the canvas renders at
 * cssSize / level, so 1 / ratio gives `ratio` device pixels per CSS pixel. A phone with a
 * device pixel ratio of 2.5 renders at 1.5x its CSS size, never below it.
 */
export const lowQualityScaling = (devicePixelRatio: number): number => 1 / Math.max(1, Math.min(devicePixelRatio || 1, LOW_QUALITY_MAX_RATIO));

/** Share of the full render resolution the player's slider allows (graphics options 14.11). */
export const RENDER_RESOLUTION_RANGE: readonly [number, number] = [0.5, 1];

/**
 * Hardware scaling level for a quality, a device pixel ratio and the player's render resolution
 * (graphics options 14.11): 1 / (ratio × share). The ratio is the device's, as Babylon adapts to
 * it, and on Low still capped by `lowQualityScaling`, so 100% renders exactly as before the slider.
 */
export const renderScaling = (quality: RenderQuality | undefined, devicePixelRatio: number, share: number): number => {
  const ratio = quality === "low" ? 1 / lowQualityScaling(devicePixelRatio) : devicePixelRatio || 1;
  const [min, max] = RENDER_RESOLUTION_RANGE;
  const s = Number.isFinite(share) ? Math.min(max, Math.max(min, share)) : max;
  return 1 / (ratio * s);
};

/**
 * Calls `fn` once `scene` is ready, however long its files and shaders take (G-1595). Babylon 9
 * stops checking after `onReadyTimeoutDuration` (2 min by default) and drops every waiting callback
 * without a word: under SwiftShader on a busy machine the title's Lublin took longer than that, and
 * `__seki.ready` never came. Set on the scene, so its other waits (the loading screen's
 * `whenReadyAsync`, which joins the same check) are not dropped either.
 */
export const whenSceneReady = (scene: Scene, fn: () => void): void => {
  scene.onReadyTimeoutDuration = 0;
  scene.executeWhenReady(fn);
};

/** Engine + scene + glow layer. WebGL2 baseline (ADR-0004). */
export class Stage {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly glow: GlowLayer;
  /** Draw a frame only when `pacer.canDraw`, then call `pacer.drawn()` (G-029). */
  readonly pacer: GpuPacer;
  /** The canvas of a picture drawn up to it (`?piksele=…,skala`), else null: the picture is the canvas. */
  readonly larger: LargerCanvas | null;
  /** The player's render resolution. */
  private share = 1;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly options: StageOptions,
  ) {
    const low = options.quality === "low";
    dropLateCompiles();
    this.engine = new Engine(canvas, !low, { preserveDrawingBuffer: true, stencil: true, antialias: !low }, true);
    // Phones report device pixel ratios of 2-3; cap the render resolution on low quality.
    if (low) this.engine.setHardwareScalingLevel(lowQualityScaling(window.devicePixelRatio));
    this.larger = options.pixels?.way === "upscale" ? new LargerCanvas(this.engine, () => renderScaling(options.quality, window.devicePixelRatio, this.share)) : null;
    if (options.pixels) this.setRenderResolution(1);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.06, 0.09, 0.12, 1);
    this.scene.skipPointerMovePicking = true;
    this.glow = new GlowLayer("glow", this.scene, { mainTextureSamples: 2, blurKernelSize: 40 });
    this.glow.intensity = 0.85;
    this.pacer = new GpuPacer(this.engine.webGLVersion >= 2 ? this.engine._gl : null);
    this.engine.onContextLostObservable.add(() => this.pacer.reset());
    this.engine.onContextRestoredObservable.add(() => this.pacer.reset());
    window.addEventListener("resize", () => this.engine.resize());
  }

  /**
   * The player's render resolution, 0.5..1 of the full one, at once: Babylon resizes the canvas's
   * drawing buffer and the post-processes follow it on their next frame (High's sharpening too).
   */
  setRenderResolution(share: number): void {
    this.share = share;
    // The trial's share is of the pixels, the slider's of the picture's sides.
    const level = renderScaling(this.options.quality, window.devicePixelRatio, share) / Math.sqrt(this.options.pixels?.share ?? 1);
    if (!this.larger && Math.abs(level - this.engine.getHardwareScalingLevel()) < 1e-6) return;
    this.engine.setHardwareScalingLevel(level);
    this.engine.resize();
  }

  /** `draw` has the whole canvas and no passes of the game's (the character menu). */
  wholeCanvas(draw: () => void): void {
    if (this.larger) this.larger.whole(draw);
    else draw();
  }

  dispose(): void {
    this.scene.dispose();
    this.engine.dispose();
  }
}
