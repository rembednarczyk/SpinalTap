import type { CrowdTrialCost } from "@seki/engine";
import type { Translate } from "@seki/ui";
import type { FrameTimes } from "./frame-times";
import { MeasurePanel } from "./measure-panel";

/** What the panel shows in one line: the variant, the machine's screen, the frames, the crowd's cost, the memory. */
export interface PanelState {
  readonly variant: string;
  readonly quality: string;
  /** The drawn size, and the page's with the pixel ratio. */
  readonly render: string;
  readonly screen: string;
  readonly times: Pick<FrameTimes, "mean" | "percentile" | "longest" | "count">;
  /** The processor's time on the new crowd, every frame of the same window. */
  readonly cpu: Pick<FrameTimes, "mean" | "percentile">;
  /** The new crowd's cost; null with today's, whose calls and triangles are `today`. */
  readonly cost: CrowdTrialCost | null;
  readonly today: { readonly drawCalls: number; readonly triangles: number };
  /** The whole frame's, of every pass. */
  readonly scene: { readonly drawCalls: number; readonly triangles: number };
  readonly castBytes: number;
  readonly allTextureBytes: number;
  readonly limitMiB: number;
}

const MIB = 1024 * 1024;
const mib = (bytes: number): string => (bytes / MIB).toFixed(1);
const thousands = (n: number): string => `${Math.round(n / 1000)}k`;

/** The panel's rows: a name and a value each. The copied result is the same rows in one line. */
export const panelRows = (s: PanelState, t: Translate): readonly (readonly [string, string])[] => {
  const crowd = s.cost ?? s.today;
  const spread = (of: PanelState["cpu"], digits: number, most: number) => ({ mean: of.mean.toFixed(digits), median: of.percentile(0.5).toFixed(digits), p95: of.percentile(0.95).toFixed(digits), max: of.percentile(1).toFixed(most) });
  return [
    [t("crowdTrial.variant"), s.variant],
    [t("crowdTrial.image"), `${s.quality} ${t("crowdTrial.screen", { render: s.render, screen: s.screen })}`],
    [t("crowdTrial.frame"), t("crowdTrial.frameValue", { ...spread(s.times, 1, 0), count: s.times.count, longest: s.times.longest.toFixed(0) })],
    [t("crowdTrial.cpu"), s.cost ? t("crowdTrial.cpuValue", spread(s.cpu, 2, 2)) : t("crowdTrial.notMeasured")],
    [t("crowdTrial.calls"), t("crowdTrial.split", { crowd: crowd.drawCalls, rest: s.scene.drawCalls - crowd.drawCalls })],
    [t("crowdTrial.triangles"), t("crowdTrial.split", { crowd: thousands(crowd.triangles), rest: thousands(s.scene.triangles - crowd.triangles) })],
    [t("crowdTrial.people"), s.cost ? t("crowdTrial.peopleValue", { levels: s.cost.levels.join("/"), people: s.cost.people }) : t("crowdTrial.today")],
    [t("crowdTrial.memory"), s.cost ? t("crowdTrial.memoryValue", { buffers: mib(s.cost.bufferBytes), textures: mib(s.cost.textureBytes) }) : t("crowdTrial.notMeasured")],
    [t("crowdTrial.cast"), t("crowdTrial.castValue", { cast: mib(s.castBytes), limit: s.limitMiB, all: mib(s.allTextureBytes) })],
  ];
};

export const panelLine = (s: PanelState, t: Translate): string => panelRows(s, t).map(([name, value]) => `${name}: ${value}`).join(" | ");

/** The trial's measurement over the game (`?tlum=…,panel`), with a button that copies it as one line. */
export class CrowdTrialPanel extends MeasurePanel {
  constructor(parent: HTMLElement, state: () => PanelState, t: Translate) {
    super(parent, "crowd-trial", () => {
      const s = state();
      return { text: panelRows(s, t).map(([name, value]) => `${name}: ${value}`).join("\n"), line: panelLine(s, t) };
    }, t);
  }
}
