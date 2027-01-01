import type { Translate } from "@seki/ui";
import { type CostSample, NEAR } from "./city-cost-meter";
import { type CostVariant, againstBase, signed } from "./city-cost-run";
import { meanOf, noiseOf } from "./city-cost-verdict";

/** What it goes by of a window (`CostWindow`). */
type PowerWindow = Pick<CostSample, "mean" | "period" | "limit"> & { readonly variant: CostVariant; readonly pace: number | null };

/** The loop took this much longer than before an earlier window: the phone slowed down on the way, and the differences are its, too. */
export const SLOWED = 1.1;

/** The most a pace rose over an earlier one, 1 where none did or none is known. */
export const slowdown = (windows: readonly Pick<PowerWindow, "pace">[]): number => {
  let [least, most] = [Infinity, 1];
  for (const { pace } of windows) {
    if (pace === null) continue;
    least = Math.min(least, pace);
    most = Math.max(most, pace / least);
  }
  return most;
};

/**
 * What `?koszt=moc` tells: what each part of the full look costs a frame, how fast the phone was at each window, and that
 * it slowed down where it did. "≥" where the screen or the processor held the window without the part: it may cost more. No row
 * of another run, nor of one cut short.
 */
export const powerRows = (windows: readonly PowerWindow[], t: Translate): readonly string[] => {
  const against = againstBase(windows);
  const costs = (variant: CostVariant): string[] =>
    windows.flatMap((w, i) => {
      const off = against[i];
      if (w.variant !== variant || off === null || off === undefined) return [];
      return off === "refresh" ? ["?"] : [`${w.limit === null ? "" : "≥"}${signed(-off).replace("+", "")}`];
    });
  const [[ink], [mist], [rooms], wet, [dusk], [neons]] = [costs("ink"), costs("mist"), costs("no-rooms-look"), costs("dry-look"), costs("no-dusk-look"), costs("no-neons-look")];
  if (!ink || !mist || !rooms || !dusk || !neons || wet.length === 0) return [];
  const noise = Math.max(NEAR * (windows[0]!.period ?? 0), noiseOf(windows), noiseOf(windows, "dry-look"));
  const known = against.flatMap((off, i) => (windows[i]!.variant === "dry-look" && typeof off === "number" ? [off] : []));
  const slowed = slowdown(windows);
  return [
    t("cityCost.power", { ink, mist, rooms, dusk, neons, wet: known.length === 0 ? "?" : signed(-meanOf(known)).replace("+", ""), each: wet.join(" / "), noise: noise.toFixed(1) }),
    t("cityCost.paces", { all: windows.map(({ pace }) => pace?.toFixed(2) ?? "?").join(" / ") }),
    ...(slowed > SLOWED ? [t("cityCost.slowed", { percent: Math.round((slowed - 1) * 100) })] : []),
  ];
};
