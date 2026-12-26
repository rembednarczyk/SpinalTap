import type { FrameRecord, FrameWork } from "@seki/engine";
import { periodOf } from "./screen-period";

/** A frame longer than this is a hitch (G-2042): listed with what happened in it, and kept out of the means. */
export const LONG_MS = 100;
/** How far back the numbers of `?koszt=panel` reach (ms); a run's window lasts from one `reset` to the next. */
export const PANEL_SPAN = 30_000;
/** Hitches kept for the result: the last ones. */
export const LONG_KEPT = 8;
/** So near its limit (a share of the screen's period) a frame no longer tells its cost. */
export const NEAR = 0.1;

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
  /** `cpu` by part; null without a frame. */
  readonly work: FrameWork | null;
  /** Of all the frames. */
  readonly p95: number;
  readonly count: number;
  /** The graphics card's time; null where the browser does not give it. */
  readonly gpu: number | null;
  /** The screen's period; null until it is known. */
  readonly period: number | null;
  /** The mean if the card took no time and the pacer held nothing back; null until the period is known. */
  readonly floor: number | null;
  /** The shares of the frames that stood one, two, and three or more of the screen's periods; null until it is known. */
  readonly beats: readonly [number, number, number] | null;
  /** How many times the pacer held a frame back. */
  readonly refused: number;
  /** Of `cpu` the turns that drew nothing. */
  readonly idle: number;
  /** The shortest mean the screen and the processor allow, when `mean` is at it: the card may do with less, and it does not show. */
  readonly limit: number | null;
}

const meanOf = (ms: readonly number[]): number => (ms.length === 0 ? 0 : ms.reduce((a, b) => a + b, 0) / ms.length);

/** Each part's mean over `all`. */
export const meanWork = (all: readonly FrameWork[]): FrameWork | null =>
  all.length === 0 ? null : (Object.fromEntries(Object.keys(all[0]!).map((part) => [part, meanOf(all.map((w) => w[part as keyof FrameWork]))])) as unknown as FrameWork);

/** How many of the screen's periods a frame stood. */
const stoodOf = ({ gap }: FrameRecord, period: number): number => Math.max(1, Math.round(gap / period));

/**
 * The mean of `frames` if the card took no time: each waits for the screen's first beat after its longest turn. A turn that
 * ends just before a beat may make it or miss it; how long the frame stood tells which.
 */
const floorOf = (frames: readonly FrameRecord[], period: number): number =>
  meanOf(frames.map((f) => Math.min(stoodOf(f, period), Math.ceil(f.turn / period + NEAR)) * period));

/** The shares of `frames` by how many periods they stood: one, two, more. */
const beatsOf = (frames: readonly FrameRecord[], period: number): readonly [number, number, number] => {
  const shares: [number, number, number] = [0, 0, 0];
  for (const f of frames) shares[Math.min(3, stoodOf(f, period)) - 1]! += 1 / frames.length;
  return shares;
};

/** The frames of the measured window and the hitches of the whole trial. */
export class CostMeter {
  private frames: FrameRecord[] = [];
  private turns: number[] = [];
  private gpu: { readonly at: number; readonly ms: number }[] = [];
  readonly long: LongFrame[] = [];
  /** Every hitch, also those `long` no longer keeps. */
  longCount = 0;

  /** `span`: how far back the window reaches (ms). `rest`: the screen's period with nothing drawn (`restPeriod`), of a run the last one measured: a phone changes it on the way. */
  constructor(
    private readonly start: number,
    private readonly span: number = PANEL_SPAN,
    public rest: number | null = null,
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

  /** A turn of the page began at `at` (the time `requestAnimationFrame` gives, on the screen's beat). */
  addTurn(at: number): void {
    this.turns.push(at);
    while (this.turns[0]! < at - this.span) this.turns.shift();
  }

  addGpu(at: number, ms: number): void {
    this.gpu.push({ at, ms });
  }

  /** A new window; the hitches stay. */
  reset(): void {
    this.turns = [];
    this.frames = [];
    this.gpu = [];
  }

  sample(): CostSample {
    const calm = this.frames.filter((f) => f.ms <= LONG_MS);
    const of = calm.length > 0 ? calm : this.frames;
    const sorted = this.frames.map((f) => f.ms).sort((a, b) => a - b);
    const mean = meanOf(of.map((f) => f.ms));
    // A screen that quickened since shows it in the turns; a busy card only makes them rarer.
    const beat = Math.min(this.rest ?? Infinity, periodOf(this.turns) ?? Infinity);
    const period = beat < Infinity ? beat : null;
    const floor = period === null || of.length === 0 ? null : floorOf(of, period);
    return {
      mean,
      cpu: meanOf(of.map((f) => f.cpu)),
      step: meanOf(of.map((f) => f.step)),
      draw: meanOf(of.map((f) => f.draw)),
      work: meanWork(of.map((f) => f.work)),
      p95: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0,
      count: this.frames.length,
      gpu: this.gpu.length > 0 ? meanOf(this.gpu.map((g) => g.ms)) : null,
      period,
      floor,
      beats: period === null || this.frames.length === 0 ? null : beatsOf(this.frames, period),
      refused: this.frames.reduce((sum, f) => sum + f.refused, 0),
      idle: meanOf(of.map((f) => f.idle)),
      limit: floor !== null && mean <= floor + NEAR * period! ? floor : null,
    };
  }
}
