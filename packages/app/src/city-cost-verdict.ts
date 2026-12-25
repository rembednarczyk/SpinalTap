import { DRAW_PARTS, workOf } from "@seki/engine";
import type { Translate } from "@seki/ui";
import { type CostSample, NEAR } from "./city-cost-meter";
import { type CostVariant, againstBase, signed } from "./city-cost-run";
import { sameRefresh } from "./screen-period";

type MeasuredWindow = Pick<CostSample, "mean" | "cpu" | "work" | "idle" | "period" | "floor"> & { readonly variant: CostVariant };

/** The pacer holds the frame where easing it takes off at least this share of what neither the processor nor the screen explains. */
export const PACER_SHARE = 0.5;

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
  /** The most the card may take: the wait for it after the frame, with the drawing calls it may have run beside. */
  readonly card: number;
  /** The processor's time in turns that drew nothing, as the game is and with the pacer asked first. */
  readonly idle: number;
  readonly idleFirst: number;
}

export type Holder = "nothing" | "screen" | "card" | "pacer" | "unknown";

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
  const bases = windows.filter((w) => w.variant === "base");
  const periods = bases.flatMap((w) => w.period ?? []);
  const floors = bases.flatMap((w) => w.floor ?? []);
  if (half === "refresh" || three === "refresh" || asked === "refresh" || periods.length === 0 || floors.length === 0 || periods.some((p) => !sameRefresh(p, periods[0]!))) return "refresh";
  const period = meanOf(periods);
  const means = bases.map((w) => w.mean);
  return {
    mean: meanOf(means),
    cpu: meanOf(bases.map((w) => w.cpu)),
    period,
    floor: meanOf(floors),
    noise: Math.max(NEAR * period, noiseOf(means)),
    half,
    three,
    first: asked,
    card: read.work ? read.work.ask + workOf(read.work, DRAW_PARTS) : 0,
    idle: meanOf(bases.map((w) => w.idle)),
    idleFirst: first.idle,
  };
};

/** How much shorter the frame is without the pacer in its way: the better of its two windows. */
const pacerGain = ({ three, first }: CardEvidence): number => -Math.min(three, first);

/**
 * What holds the frame. Nothing: it is drawn on every refresh. The pacer: easing it takes off at least half of what the
 * processor and the screen do not explain. The card: fewer pixels shorten the frame, or it stays unexplained and the card may
 * take longer than the other two. The screen: the processor misses a refresh and the frame waits for the next one.
 */
export const holderOf = (e: CardEvidence): Holder => {
  const excess = e.mean - e.floor;
  const everyRefresh = (1 + NEAR) * e.period;
  if (e.mean <= everyRefresh) return "nothing";
  if (pacerGain(e) > e.noise && pacerGain(e) >= PACER_SHARE * excess) return "pacer";
  if (-e.half > e.noise || (excess > e.noise && e.card > e.floor)) return "card";
  return excess <= e.noise && e.floor > everyRefresh ? "screen" : "unknown";
};

/** Whether our pacer blocks the frame and what its empty turns cost, then in one sentence what holds the frame; no row of another run. */
export const verdictRows = (windows: readonly MeasuredWindow[], t: Translate): readonly string[] => {
  const e = cardEvidence(windows);
  if (e === null) return [];
  if (e === "refresh") return [t("cityCost.holds.refresh")];
  const gain = pacerGain(e);
  const values = {
    mean: e.mean.toFixed(1),
    cpu: e.cpu.toFixed(1),
    period: e.period.toFixed(1),
    floor: e.floor.toFixed(1),
    // The next refresh the processor would have to make.
    next: (Math.max(1, Math.ceil(e.floor / e.period - NEAR) - 1) * e.period).toFixed(1),
    noise: e.noise.toFixed(1),
    half: signed(e.half),
    three: signed(e.three),
    first: signed(e.first),
    gain: gain.toFixed(1),
    name: t(e.three <= e.first ? "cityCost.part.three" : "cityCost.part.first"),
    card: e.card.toFixed(1),
    idle: e.idle.toFixed(1),
    idleFirst: e.idleFirst.toFixed(1),
  };
  return [`${t(gain > e.noise ? "cityCost.pacer.blocks" : "cityCost.pacer.free", values)}; ${t("cityCost.pacer.idle", values)}`, t(`cityCost.holds.${holderOf(e)}`, values)];
};
