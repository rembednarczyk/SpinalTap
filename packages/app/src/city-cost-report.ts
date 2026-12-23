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
const signed = (ms: number): string => `${ms < 0 ? "-" : "+"}${Math.abs(ms).toFixed(1)}`;

export const partName = (variant: CostVariant, t: Translate): string => t(`cityCost.part.${variant}`);

/** The result short, for the screen: a line a variant with its mean and its difference to the base. */
export const costRows = (windows: readonly CostWindow[], t: Translate): readonly string[] => {
  const against = againstBase(windows);
  return windows.map((w, i) => `${partName(w.variant, t)}: ${w.mean.toFixed(1)}${against[i] == null ? "" : ` (${signed(against[i])})`}`);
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

/** The whole result in one line, to copy. */
export const costLine = (machine: CostMachine, windows: readonly CostWindow[], hitches: CostHitches, t: Translate): string => {
  const against = againstBase(windows);
  const image = windows[0]?.image ?? "";
  const entries = windows.map((w, i) =>
    t("cityCost.entry", {
      name: w.name ?? partName(w.variant, t),
      mean: w.mean.toFixed(1),
      diff: against[i] == null ? "" : ` (${signed(against[i])})`,
      p95: w.p95.toFixed(1),
      cpu: w.cpu.toFixed(1),
      step: w.step.toFixed(1),
      draw: w.draw.toFixed(1),
      card: w.gpu === null ? t("cityCost.no") : w.gpu.toFixed(1),
      calls: w.calls,
      triangles: `${Math.round(w.triangles / 1000)}k`,
      count: w.count,
      image: w.image === image ? "" : t("cityCost.otherImage", { image: w.image }),
    }),
  );
  const bases = windows.filter((w) => w.variant === "base").length;
  return [
    t("cityCost.header", { run: t(`cityCost.run.${machine.run}`), quality: machine.quality, image, screen: machine.screen, card: machine.card, gpu: t(machine.gpuTime ? "cityCost.yes" : "cityCost.no") }),
    ...entries,
    ...(bases > 1 ? [t("cityCost.spread", { spread: baseSpread(windows).toFixed(1) })] : []),
    ...hitchRows(hitches, t),
  ].join(" | ");
};
