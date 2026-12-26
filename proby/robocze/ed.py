f='packages/app/src/city-cost-verdict.ts'
s=open(f).read()
a=s.index('type MeasuredWindow'); b=s.index('/** Whether our pacer blocks')
s=s[:a]+'''type MeasuredWindow = Pick<CostSample, "mean" | "cpu" | "work" | "idle" | "period" | "floor" | "refused" | "count"> & { readonly variant: CostVariant };

/** The pacer holds the frame where easing it takes off at least this share of what neither the processor nor the screen explains. */
export const PACER_SHARE = 0.5;
/** Frames a refresh late are worth telling from one in twenty: those are what p95 shows. */
export const LATE_SHARE = 0.05;

/** What `?koszt=karta` measured, a frame's ms; the differences are against the bases round the window. */
export interface CardEvidence {
  readonly mean: number;
  readonly cpu: number;
  readonly period: number;
  /** What the frame would last if only the processor and the screen held it. */
  readonly floor: number;
  /** So far apart two windows of the same picture may be. */
  readonly noise: number;
  readonly half: number;
  readonly three: number;
  readonly first: number;
  /** What half of the pixels take off the time past `floor`: that time stands still where the processor's own wanders. */
  readonly late: number;
  /** So far apart that time may be in two windows of the same picture. */
  readonly lateNoise: number;
  /** The least and the most the card may take: the wait for it after the frame, without and with the drawing calls it may have run beside. */
  readonly card: readonly [number, number];
  /** The refreshes the pacer refused, their time a drawn frame: more than that it cannot cost. */
  readonly held: number;
  /** The processor's time in turns that drew nothing, as the game is and with the pacer asked first. */
  readonly idle: number;
  readonly idleFirst: number;
}

export type Holder = "nothing" | "screen" | "card" | "both" | "pacer" | "unknown";

const meanOf = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;

/** The furthest a base stands from the line between the two round it: the same line the parts are held against. */
const noiseOf = (bases: readonly number[]): number => Math.max(0, ...bases.slice(1, -1).map((b, i) => Math.abs(b - (bases[i]! + bases[i + 2]!) / 2)));

/** The evidence of a whole run; "refresh" where the screen changed its rate on the way, null of any other run. */
export const cardEvidence = (windows: readonly MeasuredWindow[]): CardEvidence | "refresh" | null => {
  const against = againstBase(windows);
  const at = (variant: CostVariant) => windows.findIndex((w) => w.variant === variant);
  const read = windows[at("read")];
  const first = windows[at("first")];
  if (!read || !first || at("resolution") < 0 || at("three") < 0) return null;
  const [half, three, asked] = [against[at("resolution")]!, against[at("three")]!, against[at("first")]!];
  const past = windows.map((w) => ({ ...w, mean: w.mean - (w.floor ?? 0) }));
  const late = againstBase(past)[at("resolution")]!;
  const bases = windows.filter((w) => w.variant === "base");
  const periods = bases.flatMap((w) => w.period ?? []);
  const floors = bases.flatMap((w) => w.floor ?? []);
  if (half === "refresh" || late === "refresh" || three === "refresh" || asked === "refresh" || periods.length === 0 || floors.length === 0 || periods.some((p) => !sameRefresh(p, periods[0]!))) return "refresh";
  const period = meanOf(periods);
  const means = bases.map((w) => w.mean);
  const wait = read.work?.ask ?? 0;
  return {
    mean: meanOf(means),
    cpu: meanOf(bases.map((w) => w.cpu)),
    period,
    floor: meanOf(floors),
    noise: Math.max(NEAR * period, noiseOf(means)),
    half,
    three,
    first: asked,
    late: -late,
    lateNoise: Math.max(LATE_SHARE * period, noiseOf(past.flatMap((w) => (w.variant === "base" ? [w.mean] : [])))),
    card: [wait, wait + (read.work ? workOf(read.work, DRAW_PARTS) : 0)],
    held: period * meanOf(bases.map((w) => w.refused / Math.max(1, w.count))),
    idle: meanOf(bases.map((w) => w.idle)),
    idleFirst: first.idle,
  };
};

/** How much shorter the frame is without the pacer in its way: the better of its two windows, of which it answers for what it held back. */
const pacerGain = ({ three, first, held }: CardEvidence): number => Math.min(held, -Math.min(three, first));

/** The refresh the processor would have to make next. */
const nextOf = ({ floor, period }: CardEvidence): number => Math.max(1, Math.ceil(floor / period - NEAR) - 1) * period;

/**
 * What holds the frame. Nothing: it is drawn on every refresh. The pacer: it holds frames back, and easing it takes off at
 * least half of what the processor and the screen do not explain. The card: it may take as long as the frame lasts, and fewer
 * pixels shorten the frame, or the frame is longer than explained while the pacer waits for the card. The screen: the
 * processor misses a refresh and the frame waits for the next one. Both: so it does, and the card makes frames later still.
 */
export const holderOf = (e: CardEvidence): Holder => {
  const excess = e.mean - e.floor;
  const everyRefresh = (1 + NEAR) * e.period;
  if (e.mean <= everyRefresh) return "nothing";
  if (pacerGain(e) > e.noise && pacerGain(e) >= PACER_SHARE * excess) return "pacer";
  const fits = e.card[1] > e.mean - e.noise;
  if (fits && (-e.half > e.noise || (excess > e.noise && e.held > e.noise))) return "card";
  if (excess > e.noise || e.floor <= everyRefresh) return "unknown";
  return fits && e.late > e.lateNoise ? "both" : "screen";
};

'''+s[b:]
open(f,'w').write(s)
