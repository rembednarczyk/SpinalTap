import type { CostSwitch } from "./boot-params";
import { sameRefresh } from "./screen-period";

/** A look of `?look=` in its run. */
export type CostLook = "full-look" | "ink-look" | "rooms-look" | "towers-look";
/** The full look less a part (`?koszt=moc`); the last two less the wet street as well, which needs them (`shownLook`). */
export type CostLess = "no-rooms-look" | "dry-look" | "no-dusk-look" | "no-neons-look";
/** What `?koszt=karta` does to the graphics card and to the pacer. */
export type CostProbe = "still" | "tiles" | "read" | "two" | "first" | "even";
export type CostVariant = "base" | "mist" | CostSwitch | CostLook | CostLess | CostProbe;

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

/**
 * `?koszt=moc`: what each part of the full look costs, between two windows of the look with it. The ink and the mist of the
 * neons' light go out on one page, the others are compiled in. The dusk and the neons' light are held against the full look without the wet street, for that
 * goes with either. 13 windows, 3 min 35 s, and eight loadings: within five minutes where one takes under 10 s.
 */
export const POWER_RUN: readonly CostVariant[] = ["base", "ink", "base", "mist", "base", "no-rooms-look", "base", "dry-look", "no-dusk-look", "dry-look", "no-neons-look", "dry-look", "base"];

/** The runs that load a page for a look, with the word of each window's look; without one it is today's. */
const PAGED = {
  look: { variants: LOOK_RUN, words: { "full-look": "full", "ink-look": "kreska", "rooms-look": "okna", "towers-look": "wieze" } },
  power: {
    variants: POWER_RUN,
    words: {
      base: "full", ink: "full", mist: "full", "no-rooms-look": "kreska,wieze,mrok,neony,mokro", "dry-look": "kreska,okna,wieze,mrok,neony",
      "no-dusk-look": "kreska,okna,wieze,neony", "no-neons-look": "kreska,okna,wieze,mrok",
    },
  },
} as const satisfies Record<string, { readonly variants: readonly CostVariant[]; readonly words: Partial<Record<CostVariant, string>> }>;
export type PagedRun = keyof typeof PAGED;

export const isPaged = (run: string): run is PagedRun => run in PAGED;

const wordOf = (run: PagedRun, step: number): string | undefined => {
  const { variants, words }: { readonly variants: readonly CostVariant[]; readonly words: Partial<Record<CostVariant, string>> } = PAGED[run];
  return words[variants[step]!];
};

/** The address of the page that window `step` of a run is measured on; the painted fronts, no part of any look, stay with `moc`. */
export const lookPage = (href: string, step: number, run: PagedRun = "look"): string => {
  const url = new URL(href);
  const look = wordOf(run, step);
  const fronts = run === "power" && url.searchParams.get("look")?.split(",").includes("elewacje") ? ",elewacje" : "";
  url.searchParams.set("krok", String(step));
  if (look) url.searchParams.set("look", look + fronts);
  else url.searchParams.delete("look");
  return url.href;
};

/** The page at `href` draws the look of window `step`: a mistyped one must not be measured under another's name. */
export const drawsPage = (href: string, step: number, run: PagedRun = "look"): boolean =>
  new URL(href).searchParams.get("look") === new URL(lookPage(href, step, run)).searchParams.get("look");

/** The first window after `step` that needs another page, or the run's length. */
export const pageEnd = (run: PagedRun, step: number): number => {
  let end = step + 1;
  while (end < PAGED[run].variants.length && wordOf(run, end) === wordOf(run, step)) end++;
  return end;
};

/** How often the page is still loaded for the run once the windows before `end` are done. */
export const loadingsAfter = (run: PagedRun, end: number): number => {
  let loadings = 0;
  for (let i = end; i < PAGED[run].variants.length; i = pageEnd(run, i)) loadings++;
  return loadings;
};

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
    const loadings = (this.variants.length - this.to) * between;
    if (this.phase === "done") return (this.variants.length - this.to) * whole + loadings;
    const after = (this.variants.length - this.index - 1) * whole + loadings;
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

/** What a window is held against where that is not the whole frame. */
const AGAINST: Partial<Record<CostVariant, CostVariant>> = { "no-dusk-look": "dry-look", "no-neons-look": "dry-look" };

/**
 * Each measured window's mean against the whole frame's at its place in the run, drawn straight between the bases round it; null
 * of a base, "refresh" where one of them was measured on another refresh rate: the difference would be the screen's.
 */
export const againstBase = (windows: readonly { readonly variant: CostVariant; readonly mean: number; readonly period: number | null }[]): readonly (number | "refresh" | null)[] =>
  windows.map(({ variant, mean, period }, i) => {
    if (variant === "base") return null;
    const order = windows.map((w) => w.variant);
    const like = AGAINST[variant] ?? "base";
    const before = order.lastIndexOf(like, i);
    const after = order.indexOf(like, i);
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
 * The processor's time of each window as if it had been as fast as in the middle one of the run: it grows as much as the pace.
 * Not as in the first: that one may still have the page's own start in it. The whole frame's time does not grow so where the
 * screen holds it, so the frame's mean is not corrected.
 */
export const cpuAtUsualPace = <W extends { readonly variant: CostVariant; readonly cpu: number; readonly pace: number | null }>(windows: readonly W[]): readonly { readonly variant: CostVariant; readonly mean: number }[] => {
  const paces = windows.flatMap(({ pace }) => pace ?? []).sort((a, b) => a - b);
  const usual = paces[Math.floor((paces.length - 1) / 2)] ?? null;
  return windows.map(({ variant, cpu, pace }) => ({ variant, mean: usual === null || pace === null ? cpu : (cpu * usual) / pace }));
};
