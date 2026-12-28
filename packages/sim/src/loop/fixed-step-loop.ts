import type { ClockPort } from "@seki/core";

export interface LoopCallbacks {
  /** One fixed simulation step. */
  update(): void;
  /** Render with alpha ∈ [0, 1) = progress towards the next step. */
  render(alpha: number): void;
  /**
   * True while `update` does not step the world (the pause, a menu that stands the clock): the picture then holds
   * where it was between the last two steps, and goes on from there, owing nothing for the time it stood (G-1941).
   */
  stands?(): boolean;
}

/**
 * Fixed-timestep accumulator loop. Simulation runs at a constant rate; rendering runs once
 * per frame. Long frames are clamped to maxSteps to avoid a spiral of death.
 */
export class FixedStepLoop {
  private accumulator = 0;
  private last: number | null = null;
  /** How far past the last step (ms) the picture holds while the world stands; null while it goes. */
  private stood: number | null = null;
  paused = false;

  constructor(
    private readonly clock: ClockPort,
    private readonly callbacks: LoopCallbacks,
    private readonly stepMs = 1000 / 60,
    private readonly maxSteps = 5,
  ) {}

  /** Call once per display frame. Returns the number of simulation steps executed. */
  frame(): number {
    const now = this.clock.now();
    const elapsed = this.last === null ? 0 : now - this.last;
    this.last = now;
    let steps = 0;
    if (!this.paused) {
      const stands = this.stands();
      if (stands) this.stood ??= this.accumulator;
      if (!stands && this.stood !== null) {
        // On again since the last frame: the time between them was the pause's.
        this.accumulator = this.stood;
        this.stood = null;
      } else this.accumulator += elapsed;
      while (this.accumulator >= this.stepMs && steps < this.maxSteps) {
        this.callbacks.update();
        this.accumulator -= this.stepMs;
        steps += 1;
        this.turned();
      }
      if (steps === this.maxSteps) this.accumulator = 0;
    }
    this.callbacks.render(this.paused ? 0 : (this.stood ?? this.accumulator) / this.stepMs);
    return steps;
  }

  private stands(): boolean {
    return this.callbacks.stands?.() ?? false;
  }

  /** The world stopped or went on within an update: the picture ends the step it was in, never goes back in it. */
  private turned(): void {
    const stands = this.stands();
    if (stands) this.stood ??= this.stepMs;
    else if (this.stood !== null) {
      this.stood = null;
      this.accumulator = 0;
    }
  }
}
