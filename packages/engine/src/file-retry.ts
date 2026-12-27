/**
 * Seconds of frames before a model file that failed to load is asked for again, doubled after each
 * failure up to the longest wait (G-807): a download cut off once must not leave Seki, who is
 * never spawned again, a procedural rig for the rest of the game, nor a missing file be asked
 * for every frame.
 */
export const MODEL_RETRY_S = 5;
export const MODEL_RETRY_MAX_S = 60;

interface Failure {
  /** Seconds between the last failure and the next ask. */
  wait: number;
  /** Seconds left of it; below zero the file may be asked for. */
  left: number;
  waiting: (() => void)[];
}

/**
 * When to ask again for the files that failed, one clock per file for everyone who needs it
 * (G-1940): characters, the donors of their clothes, weapons. However many wait for a file, it is asked for
 * as often as for one. The clocks run on the frames' time (`update`).
 */
export class ModelRetries {
  private readonly failures = new Map<string, Failure>();

  /** The file failed; returns the seconds until the next ask. A second failure during a wait does not lengthen it. */
  failed(url: string): number {
    const last = this.failures.get(url);
    if (last && last.left > 0) return last.wait;
    const wait = last ? Math.min(MODEL_RETRY_MAX_S, last.wait * 2) : MODEL_RETRY_S;
    this.failures.set(url, { wait, left: wait, waiting: [] });
    return wait;
  }

  /** The file came: whoever waited for it goes on at once. */
  loaded(url: string): void {
    const last = this.failures.get(url);
    this.failures.delete(url);
    for (const go of last?.waiting ?? []) go();
  }

  /** The file failed and its next ask is still to come. */
  waits(url: string): boolean {
    return (this.failures.get(url)?.left ?? 0) > 0;
  }

  /** Resolves once none of the files waits; at once when none does. */
  async due(urls: readonly string[]): Promise<void> {
    for (;;) {
      const failure = urls.map((url) => this.failures.get(url)).find((f) => f !== undefined && f.left > 0);
      if (!failure) return;
      await new Promise<void>((go) => failure.waiting.push(go));
    }
  }

  update(dt: number): void {
    for (const [url, f] of this.failures) {
      f.left -= dt;
      if (f.left <= 0) for (const go of f.waiting.splice(0)) go();
      // Nobody has asked since: a failure long after starts from the short wait again.
      if (f.left <= -MODEL_RETRY_MAX_S) this.failures.delete(url);
    }
  }
}
