import { DRAW_PARTS, type FrameWork, REST_PARTS, type WorkPart, workOf } from "@seki/engine";
import type { Translate } from "@seki/ui";
import { type CostSample, type LongFrame, meanWork } from "./city-cost-meter";
import { type CostVariant, againstBase, baseSpread, cpuAtFirstPace } from "./city-cost-run";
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
  readonly run: "city" | "look" | "panel";
  readonly quality: string;
  /** The page's size with the pixel ratio. */
  readonly screen: string;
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
const signed = (ms: number): string => `${ms < 0 ? "-" : "+"}${Math.abs(ms).toFixed(1)}`;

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
}

/** One window with everything measured in it but what is `told`; `scene`: what was drawn, too. */
const entry = (w: CostWindow, against: number | "refresh" | null, told: Told, t: Translate, scene = true): string =>
  t("cityCost.entry", {
    name: w.name ?? partName(w.variant, t),
    mean: w.mean.toFixed(1),
    diff: difference(against, t),
    refresh: ownRefresh(w, told.period, t),
    limit: atLimit(w, t),
    p95: w.p95.toFixed(1),
    cpu: w.cpu.toFixed(1),
    step: w.step.toFixed(1),
    draw: w.draw.toFixed(1),
    card: told.gpuTime ? t("cityCost.card", { ms: w.gpu === null ? t("cityCost.no") : w.gpu.toFixed(1) }) : "",
    pace: w.pace === null ? "" : t("cityCost.pace", { ms: w.pace.toFixed(2) }),
    scene: scene ? t("cityCost.scene", { calls: w.calls, triangles: `${Math.round(w.triangles / 1000)}k` }) : "",
    count: w.count,
    image: w.image === told.image ? "" : t("cityCost.otherImage", { image: w.image }),
  });

/** What `?koszt=panel` shows: the window and the last hitches, the newest first, short enough for a phone on its side. */
export const manualText = (window: CostWindow, { count, long }: CostHitches, t: Translate): string =>
  [
    entry(window, null, { ...window, gpuTime: window.gpu !== null }, t),
    ...workRows([window], t),
    t("cityCost.long", { count }),
    ...long.slice(-LONG_SHOWN).reverse().map(({ second, frame }) =>
      t("cityCost.longShort", { at: second, ms: frame.ms.toFixed(0), cpu: frame.cpu.toFixed(0), programs: frame.programs, mib: (frame.bufferBytes / MIB).toFixed(1), textures: frame.textures }),
    ),
  ].join("\n");

/** "8.3 ms (120 Hz)". */
const periodText = (period: number | null, t: Translate): string => (period === null ? t("cityCost.no") : `${period.toFixed(1)} ms (${hertz(period)} Hz)`);

/** The whole result in one line, to copy. */
export const costLine = (machine: CostMachine, windows: readonly CostWindow[], hitches: CostHitches, t: Translate): string => {
  const against = againstBase(windows);
  const told = { image: windows[0]?.image ?? "", period: shortestPeriod(windows), gpuTime: machine.gpuTime };
  const bases = windows.filter((w) => w.variant === "base").length;
  return [
    t("cityCost.header", { run: t(`cityCost.run.${machine.run}`), quality: machine.quality, image: told.image, screen: machine.screen, period: periodText(told.period, t), card: machine.card, gpu: t(machine.gpuTime ? "cityCost.yes" : "cityCost.no") }),
    // Every base draws what the first one does: the line is to be pasted on a phone.
    ...windows.map((w, i) => entry(w, against[i]!, told, t, i === 0 || w.variant !== "base")),
    ...workRows(windows, t),
    ...(bases > 1 ? [spreadRow(windows, t)] : []),
    ...hitchRows(hitches, t),
  ].join(" | ");
};
