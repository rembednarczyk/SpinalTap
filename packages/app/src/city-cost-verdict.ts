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
  /** With two frames in flight in place of the game's three: what the third one gives, as the game never lets a fourth. */
  readonly two: number;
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

export const meanOf = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;

/** The furthest a base (`of`: the windows others are held against) stands from the line between the two round it, each at its place in the run: the same line the parts are held against. */
export const noiseOf = (windows: readonly { readonly variant: CostVariant; readonly mean: number }[], of: CostVariant = "base"): number => {
  const bases = windows.flatMap(({ variant, mean }, at) => (variant === of ? [{ at, mean }] : []));
  return Math.max(0, ...bases.slice(1, -1).map(({ at, mean }, i) => {
    const [from, to] = [bases[i]!, bases[i + 2]!];
    return Math.abs(mean - from.mean - ((to.mean - from.mean) * (at - from.at)) / (to.at - from.at));
  }));
};

/** The evidence of a whole run; "refresh" where the screen changed its rate on the way, null of any other run. */
export const cardEvidence = (windows: readonly MeasuredWindow[]): CardEvidence | "refresh" | null => {
  const against = againstBase(windows);
  const at = (variant: CostVariant) => windows.findIndex((w) => w.variant === variant);
  const read = windows[at("read")];
  const first = windows[at("first")];
  const fewer = windows[at("resolution")];
  if (!read || !first || !fewer || at("two") < 0) return null;
  const [half, two, asked] = [against[at("resolution")]!, against[at("two")]!, against[at("first")]!];
  const past = windows.map((w) => ({ ...w, mean: w.mean - (w.floor ?? 0) }));
  const late = againstBase(past)[at("resolution")]!;
  const bases = windows.filter((w) => w.variant === "base");
  const periods = bases.flatMap((w) => w.period ?? []);
  const floors = bases.flatMap((w) => w.floor ?? []);
  if (half === "refresh" || late === "refresh" || two === "refresh" || asked === "refresh" || periods.length === 0 || floors.length === 0 || periods.some((p) => !sameRefresh(p, periods[0]!))) return "refresh";
  const period = meanOf(periods);
  const wait = read.work?.ask ?? 0;
  return {
    mean: meanOf(bases.map((w) => w.mean)),
    cpu: meanOf(bases.map((w) => w.cpu)),
    period,
    floor: meanOf(floors),
    noise: Math.max(NEAR * period, noiseOf(windows)),
    half,
    two,
    first: asked,
    late: -late,
    lateNoise: Math.max(LATE_SHARE * period, noiseOf(past)),
    p95: meanOf(bases.map((w) => w.p95)),
    halfP95: fewer.p95,
    card: [wait, wait + (read.work ? workOf(read.work, DRAW_PARTS) : 0)],
    held: period * meanOf(bases.map((w) => w.refused / Math.max(1, w.count))),
    idle: meanOf(bases.map((w) => w.idle)),
    idleFirst: first.idle,
  };
};

/** How much shorter the frame is with the pacer asked first, but no more than it held back, nor than the processor and the screen leave unexplained. */
const pacerGain = ({ mean, floor, first, held }: CardEvidence): number => Math.min(held, mean - floor, -first);

/** The refresh the processor would have to make next. */
const nextOf = ({ floor, period }: CardEvidence): number => Math.max(1, Math.ceil(floor / period - NEAR) - 1) * period;

/**
 * What holds the frame. Nothing: it is drawn on every refresh. The pacer: it holds frames back, and asking it first takes off
 * no less than half of the pixels do, and at least half of what the processor and the screen do not explain. The card: it may
 * take as long as the frame, which lasts longer than explained, and fewer pixels shorten it, or the pacer waits for a card that
 * surely takes that long (no window eases the pacer, and a browser that tells late of a finished frame makes it wait, too).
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
  if (excess > e.noise) return fits && (fewer || (e.held > e.noise && e.card[0] > e.mean - e.noise)) ? "card" : "unknown";
  if (e.floor <= everyRefresh) return "unknown";
  return fits && (fewer || e.late > e.lateNoise) ? "both" : "screen";
};

/**
 * Whether our pacer blocks the frame and what its empty turns cost, then in one sentence what holds the frame; no row of
 * another run. The pacer is blamed by the same rule in both: a gain past the noise alone comes of windows apart, too. Where it
 * held back more than the noise and is not to blame, the row says only that: no window lets more frames in flight than the game.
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
    two: signed(e.two),
    first: signed(e.first),
    gain: ms(gain),
    refused: Math.round((e.held / e.period) * 100),
    name: t("cityCost.part.first"),
    least: ms(e.card[0]),
    most: ms(e.card[1]),
    p95: ms(e.p95),
    halfP95: ms(e.halfP95),
    idle: ms(e.idle),
    idleFirst: ms(e.idleFirst),
  };
  // A card that may miss that refresh too: a faster processor would only wait for it instead.
  const held = holder === "screen" && e.card[1] > next ? "screenThenCard" : holder;
  const pacer = holder === "pacer" ? "blocks" : e.held > e.noise ? "waits" : "free";
  return [`${t(`cityCost.pacer.${pacer}`, values)}; ${t("cityCost.pacer.idle", values)}`, t(`cityCost.holds.${held}`, values)];
};

/**
 * What of the card's work could go without a change of the picture: the ink's cost told apart, the city drawn again for its
 * geometry buffer and the passes that read it, then what the furniture out of view costs, the mean of its windows with how far
 * that mean may be off (its standard error). "≥" where the screen or the processor held a window: it may have saved more. No row
 * where the run has no such windows, or the screen changed its rate.
 */
export const savingRows = (windows: readonly (MeasuredWindow & Pick<CostSample, "limit"> & { readonly triangles: number })[], t: Translate): readonly string[] => {
  const e = cardEvidence(windows);
  if (e === null || e === "refresh") return [];
  const against = againstBase(windows);
  const of = (variant: CostVariant) => windows.flatMap((w, i) => (w.variant === variant ? [{ saved: -Number(against[i]), least: w.limit !== null, triangles: w.triangles }] : []));
  const ms = (value: number, least = false) => `${least ? "≥" : ""}${signed(value).replace("+", "")}`;
  const [[ink], [still], tiles] = [of("ink"), of("still"), of("tiles")];
  const rows: string[] = [];
  if (ink && still) {
    const passes = still.least ? "?" : ms(ink.saved - still.saved, ink.least);
    rows.push(t("cityCost.saves.ink", { ink: ms(ink.saved, ink.least), geometry: ms(still.saved, still.least), passes, noise: ms(e.noise) }));
  }
  if (tiles.length > 1) {
    const mean = meanOf(tiles.map((w) => w.saved));
    const error = Math.sqrt(tiles.reduce((sum, w) => sum + (w.saved - mean) ** 2, 0) / (tiles.length - 1) / tiles.length);
    const triangles = meanOf(of("base").map((w) => w.triangles)) - meanOf(tiles.map((w) => w.triangles));
    const held = tiles.some((w) => w.least);
    rows.push(t(held ? "cityCost.saves.tilesHeld" : "cityCost.saves.tiles", { mean: ms(mean, held), error: ms(error), each: tiles.map((w) => ms(w.saved)).join(" / "), triangles: Math.round(triangles / 1000) }));
  }
  return rows;
};
