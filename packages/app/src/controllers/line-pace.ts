import type { Locale } from "@seki/core";

/**
 * How long a line of a conversation is on before the next one (ADR-0124 §2): the time it takes to say it.
 * Without a recording it is a lead plus the characters at a speaking pace, held between a floor and a
 * ceiling. Pattern: subtitle timing by reading speed (Netflix Timed Text: about 17 characters a second,
 * 0.83-7 s an event); spoken pace is slower than reading, and ink's longest lines run to 255 characters,
 * so the ceiling is longer than the standard's.
 */
export const LINE_PACE = {
  /** Characters a second, spaces included: Polish words run longer for the same syllables a second. */
  charsPerSecond: { en: 15, pl: 14 } satisfies Record<Locale, number>,
  /** Before the first word: the eye finds the line. */
  leadSeconds: 0.4,
  /** The shortest line ("Closed.") still stays up this long. */
  minSeconds: 1.5,
  /** The longest line moves on after this; the player can skip it any time. */
  maxSeconds: 9,
} as const;

/** Seconds `text` stays on as the line being said, in `locale`. */
export const lineSeconds = (text: string, locale: Locale): number => {
  const said = LINE_PACE.leadSeconds + text.trim().length / LINE_PACE.charsPerSecond[locale];
  return Math.min(LINE_PACE.maxSeconds, Math.max(LINE_PACE.minSeconds, said));
};

/**
 * The lines of one step of a conversation said one at a time (ADR-0124 §1, Update Method: `tick` in the
 * session's step). `spoken` counts the lines out so far, the one being said included; the step is `done`
 * once the last one has had its time or was skipped, and only then the options come up.
 */
export class LinePacer {
  private said = 0;
  private elapsed = 0;
  private finished: boolean;

  constructor(private readonly seconds: readonly number[]) {
    this.said = Math.min(1, seconds.length);
    this.finished = seconds.length === 0;
  }

  get spoken(): number {
    return this.said;
  }

  get done(): boolean {
    return this.finished;
  }

  /** Seconds of the line being said now (0 once done). */
  get current(): number {
    return this.finished ? 0 : (this.seconds[this.said - 1] ?? 0);
  }

  /** Time goes on by `dt` seconds; true when a new line came out or the step was done. */
  tick(dt: number): boolean {
    if (this.finished) return false;
    this.elapsed += dt;
    let moved = false;
    while (!this.finished && this.elapsed >= this.current) {
      this.elapsed -= this.current;
      this.next();
      moved = true;
    }
    return moved;
  }

  /** The player skipped the line being said; false when there was none. */
  skip(): boolean {
    if (this.finished) return false;
    this.elapsed = 0;
    this.next();
    return true;
  }

  /** The player held the key: straight to the end of the step; false when it was already there. */
  skipAll(): boolean {
    if (this.finished) return false;
    this.said = this.seconds.length;
    this.finished = true;
    return true;
  }

  private next(): void {
    if (this.said < this.seconds.length) this.said += 1;
    else this.finished = true;
  }
}
