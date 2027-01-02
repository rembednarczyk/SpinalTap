import { type Steps, drain } from "./drones/plan-steps";

interface Job {
  /** Runs one step; whether that was the last. */
  readonly step: () => boolean;
}

/**
 * Work a file brings when it comes in the middle of a game, in a slice of each frame (ADR-0142 C4): the shade and the normals of a head took a tenth of a second in
 * one frame. Done one after another, in the order asked for. Until a frame has given a slice with an end to it (the loading screen, a game stepped by hand, the sheets
 * of characters, tests), all of it is done at once. Pattern: Update Method with time slicing, as `LanePlanner`.
 */
export class FrameWork {
  private readonly jobs: Job[] = [];
  private sliced = false;

  constructor(private readonly now: () => number = () => performance.now()) {}

  /** What the steps come to, once they are done. */
  do<T>(steps: Steps<T>): Promise<T> {
    if (!this.sliced) return new Promise((done) => done(drain(steps)));
    return new Promise((done, failed) => {
      const step = (): boolean => {
        try {
          const r = steps.next();
          if (r.done) done(r.value);
          return r.done === true;
        } catch (e) {
          failed(e);
          return true;
        }
      };
      this.jobs.push({ step });
    });
  }

  /** The frame's time for it (ms), a step at least; `Infinity`: all there is, and what comes after it at once. */
  run(slice: number): void {
    this.sliced = slice < Infinity;
    const until = this.now() + slice;
    while (this.jobs.length > 0) {
      if (this.jobs[0]!.step()) this.jobs.shift();
      if (this.now() >= until) return;
    }
  }
}
