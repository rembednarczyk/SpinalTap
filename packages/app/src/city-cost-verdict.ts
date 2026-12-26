import { DRAW_PARTS, workOf } from "@seki/engine";
import type { Translate } from "@seki/ui";
import { type CostSample, NEAR } from "./city-cost-meter";
import { type CostVariant, againstBase, signed } from "./city-cost-run";
import { sameRefresh } from "./screen-period";

type MeasuredWindow = Pick<CostSample, "mean" | "cpu" | "work" | "idle" | "period" | "floor" | "refused" | "count" | "p95"> & { readonly variant: CostVariant };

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
  /** Of all the frames, of the bases and with half of the pixels. */
  readonly p95: number;
  readonly halfP95: number;
  /** The least and the most the card may take: the wait for it after the frame, without and with the drawing calls it may have run beside. */
  readonly card: readonly [number, number];
  /** The refreshes the pacer refused, a drawn frame's share of them: it does not hold a frame it let through. */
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
  const fewer = windows[at("resolution")];
  if (!read || !first || !fewer || at("three") < 0) return null;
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
    p95: meanOf(bases.map((w) => w.p95)),
    halfP95: fewer.p95,
    card: [wait, wait + (read.work ? workOf(read.work, DRAW_PARTS) : 0)],
    held: period * meanOf(bases.map((w) => w.refused / Math.max(1, w.count))),
    idle: meanOf(bases.map((w) => w.idle)),
    idleFirst: first.idle,
  };
};

/** How much shorter the frame is without the pacer in its way: the better of its two windows, but no more than it held back, nor than the processor and the screen leave unexplained. */
const pacerGain = ({ mean, floor, three, first, held }: CardEvidence): number => Math.min(held, mean - floor, -Math.min(three, first));

/** The refresh the processor would have to make next. */
const nextOf = ({ floor, period }: CardEvidence): number => Math.max(1, Math.ceil(floor / period - NEAR) - 1) * period;

/**
 * What holds the frame. Nothing: it is drawn on every refresh. The pacer: it holds frames back, and easing it takes off no
 * less than half of the pixels do, and at least half of what the processor and the screen do not explain. The card: it may
 * take as long as the frame, which lasts longer than explained, and fewer pixels shorten it or the pacer waits for the card.
 * The screen: the processor misses a refresh and the frame waits for the next one. Both: so it does, and fewer pixels
 * shorten it still.
 */
export const holderOf = (e: CardEvidence): Holder => {
  const everyRefresh = (1 + NEAR) * e.period;
  if (e.mean <= everyRefresh) return "nothing";
  const excess = e.mean - e.floor;
  const gain = pacerGain(e);
  if (gain > e.noise && gain >= -e.half && gain >= PACER_SHARE * excess) return "pacer";
  const fits = e.card[1] > e.mean - e.noise;
  const fewer = -e.half > e.noise;
  if (excess > e.noise) return fits && (fewer || e.held > e.noise) ? "card" : "unknown";
  if (e.floor <= everyRefresh) return "unknown";
  return fits && (fewer || e.late > e.lateNoise) ? "both" : "screen";
};

/**
 * Whether our pacer blocks the frame and what its empty turns cost, then in one sentence what holds the frame; no row of
 * another run. The pacer is blamed by the same rule in both: a gain past the noise alone comes of windows apart, too.
 */
export const verdictRows = (windows: readonly MeasuredWindow[], t: Translate): readonly string[] => {
  const e = cardEvidence(windows);
  if (e === null) return [];
  if (e === "refresh") return [t("cityCost.holds.refresh")];
  const gain = pacerGain(e);
  const next = nextOf(e);
  const holder = holderOf(e);
  const ms = (value: number) => value.toFixed(1);
  const values = {
    mean: ms(e.mean),
    cpu: ms(e.cpu),
    period: ms(e.period),
    floor: ms(e.floor),
    next: ms(next),
    noise: ms(e.noise),
    half: signed(e.half),
    three: signed(e.three),
    first: signed(e.first),
    gain: ms(gain),
    refused: Math.round((e.held / e.period) * 100),
    name: t(e.three <= e.first ? "cityCost.part.three" : "cityCost.part.first"),
    least: ms(e.card[0]),
    most: ms(e.card[1]),
    p95: ms(e.p95),
    halfP95: ms(e.halfP95),
    idle: ms(e.idle),
    idleFirst: ms(e.idleFirst),
  };
  // A card that may miss that refresh too: a faster processor would only wait for it instead.
  const held = holder === "screen" && e.card[1] > next ? "screenThenCard" : holder;
  return [`${t(holder === "pacer" ? "cityCost.pacer.blocks" : "cityCost.pacer.free", values)}; ${t("cityCost.pacer.idle", values)}`, t(`cityCost.holds.${held}`, values)];
};
