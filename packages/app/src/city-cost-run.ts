import type { CostSwitch } from "./boot-params";
import { sameRefresh } from "./screen-period";

/** A look of `?look=` in its run. */
export type CostLook = "full-look" | "ink-look" | "rooms-look" | "towers-look";
/** What `?koszt=karta` does to the graphics card and to the pacer. */
export type CostProbe = "still" | "tiles" | "read" | "two" | "first" | "even";
export type CostVariant = "base" | CostSwitch | CostLook | CostProbe;

/** The first frames of a variant are its switch's (programs, targets): the measurement begins this much later. */
export const SETTLE_MS = 12_000;
export const MEASURE_MS = 15_000;
/** This far into the settling the screen's period is measured with nothing drawn, about a second: past the switch's first frames. */
export const REST_AT_MS = 5_000;
/** What the picture has at least to settle again after it; only a very slow page waits longer than `SETTLE_MS` for that. */
export const AFTER_REST_MS = 5_000;

/** A run's times (ms), as the four above. */
export interface RunTimes {
  readonly settle: number;
  readonly measure: number;
  readonly restAt: number;
  readonly afterRest: number;
}
const CITY_TIMES: RunTimes = { settle: SETTLE_MS, measure: MEASURE_MS, restAt: REST_AT_MS, afterRest: AFTER_REST_MS };
/** Shorter, for the run of the card to end within five minutes: its switches build no new programs. */
export const CARD_TIMES: RunTimes = { settle: 7_000, measure: 9_500, restAt: 3_000, afterRest: 3_000 };

/**
 * `?koszt=miasto`: the whole frame before, between and after the parts, so a phone that warms up or slows down in half a
 * minute does not count as a part's cost. 13 windows, 5 min 51 s. The other parts have `?koszt=panel,…`.
 */
export const CITY_RUN: readonly CostVariant[] = ["base", "shadow", "base", "ink", "base", "post", "base", "furniture", "base", "far", "base", "simulation", "base"];

/**
 * `?koszt=karta`: what holds the frame, the screen, the card or our pacer, and what of the card's work could go. Half of the
 * pixels, a geometry buffer standing still under the ink that reads it and then no ink at all, a wait for the card after each
 * frame, two frames in flight in place of three, the pacer asked first, 30 even frames a second. The furniture in view alone comes three
 * times, each between two bases: what tiles would save is less than two windows of the same picture may differ by. 17
 * windows, 4 min 41 s.
 */
export const CARD_RUN: readonly CostVariant[] = ["base", "tiles", "base", "resolution", "base", "tiles", "base", "still", "ink", "base", "tiles", "base", "read", "two", "first", "even", "base"];

/** `?koszt=wyglad`: the looks of ADR-0143, compiled in, so each is a page of its own. 7 windows, 3 min 9 s and the loadings. */
export const LOOK_RUN: readonly CostVariant[] = ["base", "full-look", "ink-look", "base", "rooms-look", "towers-look", "base"];

const LOOK_WORD: Readonly<Record<CostLook, string>> = { "full-look": "full", "ink-look": "kreska", "rooms-look": "okna", "towers-look": "wieze" };

/** The address of page `step` of the run of looks. */
export const lookPage = (href: string, step: number): string => {
  const url = new URL(href);
  const look = LOOK_WORD[LOOK_RUN[step] as CostLook];
  url.searchParams.set("krok", String(step));
  if (look) url.searchParams.set("look", look);
  else url.searchParams.delete("look");
  return url.href;
};

/** The page at `href` draws the look of page `step`: a mistyped one must not be measured under another's name. */
export const drawsPage = (href: string, step: number): boolean =>
  new URL(href).searchParams.get("look") === new URL(lookPage(href, step)).searchParams.get("look");

/** A download that never ends must not hold the run for ever. */
export const LOAD_MS = 60_000;

/** The first window may open: the city round the player and the cast are in, or `waited` (ms) long enough. */
export const loadedBy = (waited: number, citySettled: boolean, modelsLoading: number): boolean => waited >= LOAD_MS || (citySettled && modelsLoading === 0);

/** What the run does to the game around its windows. */
export interface CostRunHooks {
  /** The variant goes on the screen. */
  readonly apply: (variant: CostVariant) => void;
  /** The screen's period is to be measured for its window; `CostRun.rested` when it is. */
  readonly rest: () => void;
  /** Its window opens. */
  readonly open: () => void;
  /** Its window is over; after the last one the run is done. */
  readonly close: (variant: CostVariant) => void;
  /** The game stopped: what comes next belongs to no window. */
  readonly stop: () => void;
}

export type CostPhase = "waiting" | "settle" | "measure" | "done";

/** The variants `from`..`to` of `variants` one after another; a game that stops (a call, a locked screen) starts its variant again. */
export class CostRun {
  phase: CostPhase = "waiting";
  private until = 0;
  /** This settling's measurement of the screen's period is still to begin. */
  private restDue = false;
  /** One is on, maybe since before the game stopped. */
  private resting = false;

  constructor(
    private readonly variants: readonly CostVariant[],
    private readonly hooks: CostRunHooks,
    private index = 0,
    private readonly to = variants.length,
    private readonly times: RunTimes = CITY_TIMES,
  ) {}

  /** The variant on the screen, and its place in the run from 1. */
  get variant(): CostVariant {
    return this.variants[Math.min(this.index, this.to - 1)]!;
  }

  get at(): number {
    return Math.min(this.index, this.to - 1) + 1;
  }

  /** What is left of the phase (ms). */
  left(now: number): number {
    return this.phase === "settle" || this.phase === "measure" ? Math.max(0, this.until - now) : 0;
  }

  /** What is left of the whole run (ms), with `between` for each page to load. */
  leftOfAll(now: number, between = 0): number {
    const { settle, measure } = this.times;
    const whole = settle + measure;
    const after = (this.variants.length - this.index - 1) * (whole + between);
    if (this.phase === "done") return (this.variants.length - this.to) * (whole + between);
    return after + (this.phase === "waiting" ? whole : this.left(now) + (this.phase === "settle" ? measure : 0));
  }

  /** Moves the run on; `playing`: the game runs and its page is on the screen. */
  tick(now: number, playing: boolean): void {
    const { settle, measure, restAt } = this.times;
    if (this.phase === "done") return;
    if (!playing) {
      this.phase = "waiting";
      this.hooks.stop();
    } else if (this.phase === "waiting") {
      this.settle(now);
    } else if (this.restDue && now >= this.until - settle + restAt) {
      this.restDue = false;
      if (this.resting) return;
      this.resting = true;
      this.hooks.rest();
    } else if (this.phase === "settle" && this.resting) {
      return;
    } else if (now >= this.until && this.phase === "settle") {
      this.phase = "measure";
      this.until = now + measure;
      this.hooks.open();
    } else if (now >= this.until) {
      this.hooks.close(this.variant);
      this.index++;
      if (this.index < this.to) this.settle(now);
      else this.phase = "done";
    }
  }

  /** The screen's period is measured and the picture drawn again. */
  rested(now: number): void {
    this.resting = false;
    if (this.phase === "settle") this.until = Math.max(this.until, now + this.times.afterRest);
  }

  private settle(now: number): void {
    this.phase = "settle";
    this.restDue = true;
    this.until = now + this.times.settle;
    this.hooks.apply(this.variant);
  }
}

/**
 * Each measured window's mean against the whole frame's at its place in the run, drawn straight between the bases round it; null
 * of a base, "refresh" where one of them was measured on another refresh rate: the difference would be the screen's.
 */
export const againstBase = (windows: readonly { readonly variant: CostVariant; readonly mean: number; readonly period: number | null }[]): readonly (number | "refresh" | null)[] =>
  windows.map(({ variant, mean, period }, i) => {
    if (variant === "base") return null;
    const order = windows.map((w) => w.variant);
    const before = order.lastIndexOf("base", i);
    const after = order.indexOf("base", i);
    if (before < 0) return null;
    if (![before, after].every((b) => sameRefresh(windows[b]?.period ?? null, period))) return "refresh";
    const from = windows[before]!.mean;
    const base = after < 0 ? from : from + ((windows[after]!.mean - from) * (i - before)) / (after - before);
    return mean - base;
  });

/** A difference as it is written: "-2.4", "+0.6", "0.0". */
export const signed = (ms: number): string => {
  const size = Math.abs(ms).toFixed(1);
  return `${Number(size) === 0 ? "" : ms < 0 ? "-" : "+"}${size}`;
};

/** How far apart the bases are (ms): a difference smaller than that says nothing. */
export const baseSpread = (windows: readonly { readonly variant: CostVariant; readonly mean: number }[]): number => {
  const bases = windows.flatMap((w) => (w.variant === "base" ? [w.mean] : []));
  return bases.length === 0 ? 0 : Math.max(...bases) - Math.min(...bases);
};

/**
 * The processor's time of each window as if it had stayed as fast as before the first one: it grows as much as the pace. The
 * whole frame's does not where the screen holds it, so the frame's mean is not corrected.
 */
export const cpuAtFirstPace = <W extends { readonly variant: CostVariant; readonly cpu: number; readonly pace: number | null }>(windows: readonly W[]): readonly { readonly variant: CostVariant; readonly mean: number }[] => {
  const first = windows[0]?.pace ?? null;
  return windows.map(({ variant, cpu, pace }) => ({ variant, mean: first === null || pace === null ? cpu : (cpu * first) / pace }));
};
