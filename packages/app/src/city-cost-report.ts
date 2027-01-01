import { DRAW_PARTS, type FrameWork, REST_PARTS, type WorkPart, workOf } from "@seki/engine";
import type { Translate } from "@seki/ui";
import type { CityCostParams } from "./boot-params";
import { type CostSample, type LongFrame, meanWork } from "./city-cost-meter";
import { powerRows } from "./city-cost-power";
import { type CostVariant, againstBase, baseSpread, cpuAtFirstPace, signed } from "./city-cost-run";
import { savingRows, verdictRows } from "./city-cost-verdict";
import { sameRefresh } from "./screen-period";

/** One variant's window with what was drawn in it. */
export interface CostWindow extends CostSample {
  readonly variant: CostVariant;
  readonly calls: number;
  readonly triangles: number;
  /** How long the fixed loop took just before it (ms, `paceNow`); null where it does not run (`?koszt=panel`). */
  readonly pace: number | null;
  /** For several parts out at once (`?koszt=panel,…`), in place of the variant's name. */
  readonly name?: string;
  /** The drawn size. */
  readonly image: string;
}

/** What the machine is; only on the screen and in the copied line. */
export interface CostMachine {
  readonly run: CityCostParams["run"];
  /** On Krakowskie Przedmieście in place of the Rynek (`,ulica`). */
  readonly street: boolean;
  readonly quality: string;
  /** The page's size with the pixel ratio. */
  readonly screen: string;
  /** Its name, main version and whether it is a WebView (`browserName`): each leaves the page another height. */
  readonly browser: string;
  /** The graphics card's name as the browser gives it. */
  readonly card: string;
  readonly gpuTime: boolean;
}

export interface CostHitches {
  readonly count: number;
  readonly long: readonly LongFrame[];
}

const MIB = 1024 * 1024;
/** Hitches on the screen of `?koszt=panel`: more would cover the game (all kept ones are in the line). */
export const LONG_SHOWN = 3;

export const partName = (variant: CostVariant, t: Translate): string => t(`cityCost.part.${variant}`);

/** Marks a window whose frames the screen or the processor held: the parts it leaves out cost at least the difference. */
const atLimit = ({ limit }: CostWindow, t: Translate): string => (limit === null ? "" : t("cityCost.limit", { limit: limit.toFixed(1) }));

/** Its difference to the base, or that the two are not compared. */
const difference = (against: number | "refresh" | null, t: Translate): string =>
  against === null ? "" : ` (${against === "refresh" ? t("cityCost.otherBase") : signed(against)})`;

const hertz = (period: number): number => Math.round(1000 / period);

/** The screen's shortest period of all the windows; null while none is known. */
const shortestPeriod = (windows: readonly CostWindow[]): number | null => {
  const known = windows.flatMap((w) => w.period ?? []);
  return known.length === 0 ? null : Math.min(...known);
};

/** A window's own refresh rate where it is not the header's. */
const ownRefresh = ({ period }: CostWindow, header: number | null, t: Translate): string =>
  period === null || sameRefresh(period, header) ? "" : t("cityCost.otherRefresh", { hz: hertz(period) });

const partsText = (work: FrameWork, parts: readonly Exclude<WorkPart, "step">[], t: Translate): string => parts.map((p) => `${t(`cityCost.work.${p}`)} ${work[p].toFixed(2)}`).join(", ");

/** What the whole frame's processor time is made of, the mean of the bases (of a window on its own, its own): the drawing, then all but it and the steps. */
export const workRows = (windows: readonly CostWindow[], t: Translate): readonly string[] => {
  const bases = windows.filter((w) => w.variant === "base");
  const work = meanWork((bases.length > 0 ? bases : windows).flatMap((w) => w.work ?? []));
  if (!work) return [];
  return ([["drawing", DRAW_PARTS], ["rest", REST_PARTS]] as const).map(([of, parts]) => t(`cityCost.work.of.${of}`, { all: workOf(work, parts).toFixed(1), parts: partsText(work, parts, t) }));
};

/** How far apart the bases are, and how far their processor's times would be at the first one's pace. */
export const spreadRow = (windows: readonly CostWindow[], t: Translate): string =>
  t("cityCost.spread", { spread: baseSpread(windows).toFixed(1), paced: baseSpread(cpuAtFirstPace(windows)).toFixed(1) });

/** The result short, for the screen: a line a variant with its mean and its difference to the base. */
export const costRows = (windows: readonly CostWindow[], t: Translate): readonly string[] => {
  const against = againstBase(windows);
  const period = shortestPeriod(windows);
  return windows.map((w, i) => `${partName(w.variant, t)}: ${w.mean.toFixed(1)}${difference(against[i]!, t)}${ownRefresh(w, period, t)}${atLimit(w, t)}`);
};

const hitch = ({ tag, second, frame }: LongFrame, t: Translate): string =>
  t("cityCost.longOne", {
    at: second,
    name: tag,
    ms: frame.ms.toFixed(0),
    cpu: frame.cpu.toFixed(0),
    step: frame.step.toFixed(0),
    draw: frame.draw.toFixed(0),
    programs: frame.programs,
    names: frame.names.map((n) => ` ${n}`).join(""),
    buffers: frame.buffers,
    mib: (frame.bufferBytes / MIB).toFixed(1),
    textures: frame.textures,
  });

/** The hitches: how many, then the last of them. */
export const hitchRows = ({ count, long }: CostHitches, t: Translate): readonly string[] => [t("cityCost.long", { count }), ...long.map((l) => hitch(l, t))];

/** What the header tells of all the windows. */
interface Told {
  readonly image: string;
  readonly period: number | null;
  readonly gpuTime: boolean;
  /** The bases, already written: a part that draws what they do does not say so again. */
  readonly bases: readonly CostWindow[];
}

const within = (v: number, of: readonly number[]): boolean => v >= Math.min(...of) && v <= Math.max(...of);

/** "19.4–20.5", or one number where they are written the same. */
const range = (of: readonly number[], digits: number): string => [...new Set([Math.min(...of), Math.max(...of)].map((v) => v.toFixed(digits)))].join("–");

/** The windows of one variant with everything measured in them but what is `told`: each one's mean, of the rest from the least to the most. */
const entry = (all: readonly CostWindow[], against: number | "refresh" | null, told: Told, t: Translate): string => {
  const first = all[0]!;
  const of = (value: (w: CostWindow) => number, digits = 1): string => range(all.map(value), digits);
  const limits = all.flatMap((w) => w.limit ?? []);
  const beats = all.flatMap((w) => (w.beats ? [w.beats] : []));
  const gpu = all.flatMap((w) => w.gpu ?? []);
  const sameScene = within(first.calls, told.bases.map((w) => w.calls)) && within(first.triangles, told.bases.map((w) => w.triangles));
  const images = [...new Set(all.map((w) => w.image))].filter((image) => image !== told.image);
  const pace = all.flatMap((w) => w.pace ?? []);
  return t("cityCost.entry", {
    name: `${first.name ?? partName(first.variant, t)}${all.length > 1 ? ` ×${all.length}` : ""}`,
    mean: all.map((w) => `${w.mean.toFixed(1)}${all.length > 1 ? ownRefresh(w, told.period, t) : ""}`).join(" / "),
    diff: difference(against, t),
    refresh: all.length > 1 ? "" : ownRefresh(first, told.period, t),
    limit: limits.length === 0 ? "" : `${t("cityCost.limit", { limit: range(limits, 1) })}${limits.length < all.length ? ` (${limits.length}/${all.length})` : ""}`,
    p95: of((w) => w.p95),
    cpu: of((w) => w.cpu),
    step: of((w) => w.step),
    draw: of((w) => w.draw),
    beats: beats.length === 0 ? "" : t("cityCost.beats", { shares: [0, 1, 2].map((n) => Math.round((beats.reduce((sum, b) => sum + b[n]!, 0) / beats.length) * 100)).join("/") }),
    refused: all.every((w) => w.refused === 0 && w.idle === 0) ? "" : t("cityCost.refused", { count: of((w) => w.refused, 0), idle: of((w) => w.idle) }),
    card: told.gpuTime ? t("cityCost.card", { ms: gpu.length === 0 ? t("cityCost.no") : range(gpu, 1) }) : "",
    pace: pace.length === 0 ? "" : t("cityCost.pace", { ms: range(pace, 2) }),
    scene: sameScene ? "" : t("cityCost.scene", { calls: of((w) => w.calls, 0), triangles: `${of((w) => w.triangles / 1000, 0)}k` }),
    count: of((w) => w.count, 0),
    image: images.length === 0 ? "" : t("cityCost.otherImage", { image: images.join(" / ") }),
  });
};

/** What `?koszt=panel` shows: the window and the last hitches, the newest first, short enough for a phone on its side. */
export const manualText = (window: CostWindow, { count, long }: CostHitches, t: Translate): string =>
  [
    entry([window], null, { ...window, gpuTime: window.gpu !== null, bases: [] }, t),
    ...workRows([window], t),
    t("cityCost.long", { count }),
    ...long.slice(-LONG_SHOWN).reverse().map(({ second, frame }) =>
      t("cityCost.longShort", { at: second, ms: frame.ms.toFixed(0), cpu: frame.cpu.toFixed(0), programs: frame.programs, mib: (frame.bufferBytes / MIB).toFixed(1), textures: frame.textures }),
    ),
  ].join("\n");

/** "8.3 ms (120 Hz)". */
const periodText = (period: number | null, t: Translate): string => (period === null ? t("cityCost.no") : `${period.toFixed(1)} ms (${hertz(period)} Hz)`);

/** The whole result in one line, to copy on a phone: the bases together, for each draws what the others do. */
export const costLine = (machine: CostMachine, windows: readonly CostWindow[], hitches: CostHitches, t: Translate): string => {
  const against = againstBase(windows);
  const bases = windows.filter((w) => w.variant === "base");
  const told = { image: windows[0]?.image ?? "", period: shortestPeriod(windows), gpuTime: machine.gpuTime, bases };
  return [
    t("cityCost.header", { run: `${t(`cityCost.run.${machine.run}`)}${machine.street ? `, ${partName("street", t)}` : ""}`, quality: machine.quality, image: told.image, screen: machine.screen, browser: machine.browser, period: periodText(told.period, t), card: machine.card, gpu: t(machine.gpuTime ? "cityCost.yes" : "cityCost.no") }),
    ...(bases.length > 0 ? [entry(bases, null, { ...told, bases: [] }, t)] : []),
    ...windows.flatMap((w, i) => (w.variant === "base" ? [] : [entry([w], against[i]!, told, t)])),
    ...workRows(windows, t),
    ...(bases.length > 1 ? [spreadRow(windows, t)] : []),
    ...hitchRows(hitches, t),
    ...verdictRows(windows, t),
    ...savingRows(windows, t),
    ...powerRows(windows, t),
  ].join(" | ");
};
