import type { Translate } from "@seki/ui";
import type { CostSample, LongFrame } from "./city-cost-meter";
import { type CostVariant, againstBase, baseSpread } from "./city-cost-run";

/** One variant's window with what was drawn in it. */
export interface CostWindow extends CostSample {
  readonly variant: CostVariant;
  readonly calls: number;
  readonly triangles: number;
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

/** The result short, for the screen: a line a variant with its mean and its difference to the base. */
export const costRows = (windows: readonly CostWindow[], t: Translate): readonly string[] => {
  const against = againstBase(windows);
  return windows.map((w, i) => `${partName(w.variant, t)}: ${w.mean.toFixed(1)}${against[i] == null ? "" : ` (${signed(against[i])})`}${atLimit(w, t)}`);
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

/** One window with everything measured in it; `image`: the drawn size already told. */
const entry = (w: CostWindow, against: number | null, image: string, t: Translate): string =>
  t("cityCost.entry", {
    name: w.name ?? partName(w.variant, t),
    mean: w.mean.toFixed(1),
    diff: against === null ? "" : ` (${signed(against)})`,
    limit: atLimit(w, t),
    p95: w.p95.toFixed(1),
    cpu: w.cpu.toFixed(1),
    step: w.step.toFixed(1),
    draw: w.draw.toFixed(1),
    card: w.gpu === null ? t("cityCost.no") : w.gpu.toFixed(1),
    calls: w.calls,
    triangles: `${Math.round(w.triangles / 1000)}k`,
    count: w.count,
    image: w.image === image ? "" : t("cityCost.otherImage", { image: w.image }),
  });

/** What `?koszt=panel` shows: the window and the last hitches, the newest first, short enough for a phone on its side. */
export const manualText = (window: CostWindow, { count, long }: CostHitches, t: Translate): string =>
  [
    entry(window, null, window.image, t),
    t("cityCost.long", { count }),
    ...long.slice(-LONG_SHOWN).reverse().map(({ second, frame }) =>
      t("cityCost.longShort", { at: second, ms: frame.ms.toFixed(0), cpu: frame.cpu.toFixed(0), programs: frame.programs, mib: (frame.bufferBytes / MIB).toFixed(1), textures: frame.textures }),
    ),
  ].join("\n");

/** The screen's shortest period of all the windows: "8.3 ms (120 Hz)". */
const periodText = (windows: readonly CostWindow[], t: Translate): string => {
  const known = windows.flatMap((w) => w.period ?? []);
  if (known.length === 0) return t("cityCost.no");
  const period = Math.min(...known);
  return `${period.toFixed(1)} ms (${Math.round(1000 / period)} Hz)`;
};

/** The whole result in one line, to copy. */
export const costLine = (machine: CostMachine, windows: readonly CostWindow[], hitches: CostHitches, t: Translate): string => {
  const against = againstBase(windows);
  const image = windows[0]?.image ?? "";
  const bases = windows.filter((w) => w.variant === "base").length;
  return [
    t("cityCost.header", { run: t(`cityCost.run.${machine.run}`), quality: machine.quality, image, screen: machine.screen, period: periodText(windows, t), card: machine.card, gpu: t(machine.gpuTime ? "cityCost.yes" : "cityCost.no") }),
    ...windows.map((w, i) => entry(w, against[i] ?? null, image, t)),
    ...(bases > 1 ? [t("cityCost.spread", { spread: baseSpread(windows).toFixed(1) })] : []),
    ...hitchRows(hitches, t),
  ].join(" | ");
};
