import { ThirdFrame } from "./third-frame";

/** The WebGL2 fence calls the pacer needs (a fake in tests). */
export interface FenceGl {
  readonly SYNC_GPU_COMMANDS_COMPLETE: number;
  readonly SYNC_STATUS: number;
  readonly SIGNALED: number;
  fenceSync(condition: number, flags: number): WebGLSync | null;
  getSyncParameter(sync: WebGLSync, pname: number): unknown;
  deleteSync(sync: WebGLSync | null): void;
  isContextLost(): boolean;
}

/** Frames in flight on a card that keeps up, where the third shortens the frame (`ThirdFrame`). */
export const MOST_IN_FLIGHT = 3;
/** On one that does not, and under the loading screen. */
export const SLOW_IN_FLIGHT = 2;
/**
 * Keeps the GPU at most `maxInFlight` drawn frames behind the page (G-029). A slow GPU (Chrome's
 * SwiftShader in CI, a weak phone) takes the frames the page hands it into a queue that nothing
 * waits for, until a synchronous call (a shader's link status, a texture upload, a readback)
 * waits it all out and blocks the page for seconds: the title screen built a 12 s queue, and a
 * click on it hung. A frame is drawn only once the GPU has finished all but the last ones; on a
 * GPU that keeps up the fences are done by the next frame, so nothing is skipped.
 *
 * Three in flight where the card keeps up and the third frame shortens the wait (`third-frame.ts`, ADR-0079): the times are
 * measured, not told by the card's name. Two anywhere else, so also while the title starts under SwiftShader (some 30
 * frames). Two at least, because Chrome may report a fence finished only a frame late.
 * Without WebGL2 fences (`gl` null) every frame is drawn.
 */
export class GpuPacer {
  private readonly inFlight: { readonly sync: WebGLSync; readonly at: number }[] = [];
  private readonly third = new ThirdFrame();
  /**
   * False only in the measurement (`?koszt=`): three in flight on every card that keeps up, for its windows are compared with
   * one another and with the runs before, and the one with two tells what the third is worth.
   */
  weighsThird = true;

  constructor(
    private readonly gl: FenceGl | null,
    /** Lowered only by the measurement (`?koszt=karta`). */
    public maxInFlight = MOST_IN_FLIGHT,
    private readonly clock: () => number = () => performance.now(),
  ) {}

  /** The GPU has caught up enough for another frame. Polls the fences, never waits for them. */
  get canDraw(): boolean {
    const waiting = this.waiting();
    const can = waiting < (this.mayThird ? this.maxInFlight : Math.min(this.maxInFlight, SLOW_IN_FLIGHT));
    if (!can && this.mayThird && this.weighsThird) this.third.refused();
    return can;
  }

  private get mayThird(): boolean {
    return this.maxInFlight > SLOW_IN_FLIGHT && (this.weighsThird ? this.third.allowed : this.third.keptUp);
  }

  /** The same with no more than `SLOW_IN_FLIGHT` however fast the card is: the warm-up's frames compile shaders. */
  get canWarmUp(): boolean {
    return this.waiting() < SLOW_IN_FLIGHT;
  }

  /** Frames the GPU has not finished yet. */
  private waiting(): number {
    const { gl, inFlight } = this;
    if (!gl) return 0;
    // Fences from a lost context never signal (the status reads null): counted as done, or the
    // pacer would hold every frame after a context loss and the picture would freeze.
    if (gl.isContextLost()) this.reset();
    while (inFlight.length > 0 && this.finished(gl, inFlight[0]!.sync)) {
      const { sync, at } = inFlight.shift()!;
      gl.deleteSync(sync);
      this.third.finished(this.clock() - at);
    }
    return inFlight.length;
  }

  /** Forgets the fences in flight: the context they belong to was lost or restored. */
  reset(): void {
    this.inFlight.length = 0;
    this.third.reset();
  }

  private finished(gl: FenceGl, sync: WebGLSync): boolean {
    const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
    return status === null || status === gl.SIGNALED;
  }

  /** Call right after a frame was drawn: marks where its GPU work ends. */
  drawn(): void {
    const gl = this.gl;
    const sync = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) return;
    const at = this.clock();
    this.third.drawn(at, this.mayThird);
    this.inFlight.push({ sync, at });
  }
}
