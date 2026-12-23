import type { FrameRecord } from "@seki/engine";

/** A frame longer than this is a hitch (G-2042): listed with what happened in it, and kept out of the means. */
export const LONG_MS = 100;
/** How far back the numbers of `?koszt=panel` reach (ms); a run's window lasts from one `reset` to the next. */
export const PANEL_SPAN = 30_000;
/** Hitches kept for the result: the last ones. */
export const LONG_KEPT = 8;

/** A hitch and where in the trial it fell. */
export interface LongFrame {
  readonly tag: string;
  /** Seconds since the measurement's start. */
  readonly second: number;
  readonly frame: Omit<FrameRecord, "at">;
}

/** What one variant's window measured (ms a frame). */
export interface CostSample {
  /** Means without the hitches, of all the frames only where each is one. */
  readonly mean: number;
  readonly cpu: number;
  readonly step: number;
  readonly draw: number;
  /** Of all the frames. */
  readonly p95: number;
  readonly count: number;
  /** The graphics card's time; null where the browser does not give it. */
  readonly gpu: number | null;
}

const meanOf = (ms: readonly number[]): number => (ms.length === 0 ? 0 : ms.reduce((a, b) => a + b, 0) / ms.length);

/** The frames of the measured window and the hitches of the whole trial. */
export class CostMeter {
  private frames: FrameRecord[] = [];
  private gpu: { readonly at: number; readonly ms: number }[] = [];
  readonly long: LongFrame[] = [];
  /** Every hitch, also those `long` no longer keeps. */
  longCount = 0;

  /** `span`: how far back the window reaches (ms). */
  constructor(
    private readonly start: number,
    private readonly span: number = PANEL_SPAN,
  ) {}

  /** `tag` names a hitch's place; null leaves it off the list (a switch's own frames). */
  add(frame: FrameRecord, tag: string | null): void {
    this.frames.push(frame);
    const from = frame.at - this.span;
    while (this.frames[0]!.at < from) this.frames.shift();
    while (this.gpu.length > 0 && this.gpu[0]!.at < from) this.gpu.shift();
    if (frame.ms <= LONG_MS || tag === null) return;
    const { at, ...rest } = frame;
    this.long.push({ tag, second: Math.round((at - this.start) / 1000), frame: rest });
    this.longCount++;
    if (this.long.length > LONG_KEPT) this.long.shift();
  }

  addGpu(at: number, ms: number): void {
    this.gpu.push({ at, ms });
  }

  /** A new window; the hitches stay. */
  reset(): void {
    this.frames = [];
    this.gpu = [];
  }

  sample(): CostSample {
    const calm = this.frames.filter((f) => f.ms <= LONG_MS);
    const of = calm.length > 0 ? calm : this.frames;
    const sorted = this.frames.map((f) => f.ms).sort((a, b) => a - b);
    return {
      mean: meanOf(of.map((f) => f.ms)),
      cpu: meanOf(of.map((f) => f.cpu)),
      step: meanOf(of.map((f) => f.step)),
      draw: meanOf(of.map((f) => f.draw)),
      p95: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0,
      count: this.frames.length,
      gpu: this.gpu.length > 0 ? meanOf(this.gpu.map((g) => g.ms)) : null,
    };
  }
}
