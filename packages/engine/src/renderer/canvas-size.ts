import type { Engine } from "../babylon";

/** So that 900 CSS pixels at 1.5 stay 1350 and do not come out as 1349.99…: a share of a pixel. */
const ROUNDING = 1e-3;

/**
 * A canvas larger than the picture drawn in it (ADR-0079 K2): the engine, its scene and every pass keep the picture's
 * size, as if the canvas were as small, and only the last pass draws the whole canvas (`npr/fewer-pixels.ts`).
 */
export class LargerCanvas {
  private readonly picture = { framebufferWidth: 0, framebufferHeight: 0 };
  private width = 0;
  private height = 0;

  /** `larger`: the canvas's side over the picture's. The engine's scaling level is the picture's. */
  constructor(engine: Engine, larger: number) {
    const setSize = engine.setSize.bind(engine);
    engine.setSize = (width, height, force = false) => {
      const [w, h, cw, ch] = [width, height, width * larger, height * larger].map((side) => Math.floor(side + ROUNDING)) as [number, number, number, number];
      if (!force && w === this.picture.framebufferWidth && h === this.picture.framebufferHeight && cw === this.width && ch === this.height) return false;
      Object.assign(this.picture, { framebufferWidth: w, framebufferHeight: h });
      [this.width, this.height] = [cw, ch];
      // By force: the picture may have changed where the canvas did not, and those that follow the size are told here.
      return setSize(cw, ch, true);
    };
    engine.resize();
    engine.framebufferDimensionsObject = this.picture;
  }

  get canvasSize(): { readonly width: number; readonly height: number } {
    return { width: this.width, height: this.height };
  }

  /** What `draw` draws goes straight to the canvas, all of it: the character menu, which has no passes. */
  whole(draw: () => void): void {
    const { framebufferWidth, framebufferHeight } = this.picture;
    Object.assign(this.picture, { framebufferWidth: this.width, framebufferHeight: this.height });
    try {
      draw();
    } finally {
      Object.assign(this.picture, { framebufferWidth, framebufferHeight });
    }
  }
}
