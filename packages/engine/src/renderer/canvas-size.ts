import type { Engine } from "../babylon";

/**
 * A canvas larger than the picture drawn in it (ADR-0079 K2): the engine, its scene and every pass keep the picture's
 * size, as if the canvas were as small, and only the last pass draws the whole canvas (`npr/fewer-pixels.ts`).
 */
export class LargerCanvas {
  private readonly picture = { framebufferWidth: 0, framebufferHeight: 0 };
  private width = 0;
  private height = 0;

  /** `level`: the hardware scaling level the canvas would have with all of its pixels. */
  constructor(
    private readonly engine: Engine,
    private readonly level: () => number,
  ) {
    const setSize = engine.setSize.bind(engine);
    engine.setSize = (width, height, force = false) => {
      const larger = engine.getHardwareScalingLevel() / this.level();
      const [w, h, cw, ch] = [width | 0, height | 0, Math.round(width * larger), Math.round(height * larger)];
      if (!force && w === this.picture.framebufferWidth && h === this.picture.framebufferHeight && cw === this.width && ch === this.height) return false;
      Object.assign(this.picture, { framebufferWidth: w, framebufferHeight: h });
      [this.width, this.height] = [cw, ch];
      // Tells those that follow the size, as the canvas's own change below.
      engine.framebufferDimensionsObject = this.picture;
      return setSize(cw, ch, true);
    };
  }

  get canvasSize(): { readonly width: number; readonly height: number } {
    return { width: this.width, height: this.height };
  }

  /** What `draw` draws goes straight to the canvas, all of it: the character menu, which has no passes. */
  whole(draw: () => void): void {
    const { framebufferWidth, framebufferHeight } = this.picture;
    Object.assign(this.picture, { framebufferWidth: this.width, framebufferHeight: this.height });
    draw();
    Object.assign(this.picture, { framebufferWidth, framebufferHeight });
  }
}
