import type { CrowdTrialCost } from "@seki/engine";
import type { Translate } from "@seki/ui";
import type { FrameTimes } from "./frame-times";

/** What the panel shows in one line: the variant, the machine's screen, the frames, the crowd's cost, the memory. */
export interface PanelState {
  readonly variant: string;
  readonly quality: string;
  /** The drawn size, and the page's with the pixel ratio. */
  readonly render: string;
  readonly screen: string;
  readonly times: Pick<FrameTimes, "percentile" | "longest" | "count">;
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
  const ms = (share: number, digits: number): string => s.times.percentile(share).toFixed(digits);
  return [
    [t("crowdTrial.variant"), s.variant],
    [t("crowdTrial.image"), `${s.quality} ${t("crowdTrial.screen", { render: s.render, screen: s.screen })}`],
    [t("crowdTrial.frame"), t("crowdTrial.frameValue", { median: ms(0.5, 1), p95: ms(0.95, 1), max: ms(1, 0), count: s.times.count, longest: s.times.longest.toFixed(0) })],
    [t("crowdTrial.cpu"), s.cost ? s.cost.cpuMs.toFixed(2) : t("crowdTrial.notMeasured")],
    [t("crowdTrial.calls"), t("crowdTrial.split", { crowd: crowd.drawCalls, rest: s.scene.drawCalls - crowd.drawCalls })],
    [t("crowdTrial.triangles"), t("crowdTrial.split", { crowd: thousands(crowd.triangles), rest: thousands(s.scene.triangles - crowd.triangles) })],
    [t("crowdTrial.people"), s.cost ? t("crowdTrial.peopleValue", { levels: s.cost.levels.join("/"), people: s.cost.people }) : t("crowdTrial.today")],
    [t("crowdTrial.memory"), s.cost ? t("crowdTrial.memoryValue", { buffers: mib(s.cost.bufferBytes), textures: mib(s.cost.textureBytes) }) : t("crowdTrial.notMeasured")],
    [t("crowdTrial.cast"), t("crowdTrial.castValue", { cast: mib(s.castBytes), limit: s.limitMiB, all: mib(s.allTextureBytes) })],
  ];
};

export const panelLine = (s: PanelState, t: Translate): string => panelRows(s, t).map(([name, value]) => `${name}: ${value}`).join(" | ");

/** The trial's measurement over the game (`?tlum=…,panel`), with a button that copies it as one line. */
export class CrowdTrialPanel {
  private readonly root = document.createElement("div");
  private readonly text = document.createElement("pre");
  private readonly button = document.createElement("button");

  constructor(
    parent: HTMLElement,
    private readonly state: () => PanelState,
    private readonly t: Translate,
  ) {
    this.root.dataset.testid = "crowd-trial";
    this.root.style.cssText = "position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:1000;padding:8px 10px;background:rgba(6,10,14,.82);color:#dff;font:12px/1.35 monospace;border:1px solid #5ff2ff;max-width:min(92vw,560px);pointer-events:none";
    this.text.style.cssText = "margin:0;white-space:pre-wrap;user-select:text";
    this.button.textContent = this.t("crowdTrial.copy");
    this.button.style.cssText = "margin-top:6px;min-height:44px;width:100%;pointer-events:auto;touch-action:manipulation;background:#123;color:#dff;border:1px solid #5ff2ff;font:inherit";
    this.button.addEventListener("click", () => void this.copy());
    this.root.append(this.text, this.button);
    parent.append(this.root);
  }

  show(): void {
    const s = this.state();
    this.text.textContent = panelRows(s, this.t).map(([name, value]) => `${name}: ${value}`).join("\n");
    this.root.dataset.line = panelLine(s, this.t);
  }

  /** The line to the clipboard; where the page may not write there, it is selected on the panel to copy by hand. */
  private async copy(): Promise<void> {
    const line = panelLine(this.state(), this.t);
    try {
      await navigator.clipboard.writeText(line);
      this.button.textContent = this.t("crowdTrial.copied");
    } catch {
      this.text.textContent = line;
      this.text.style.pointerEvents = "auto";
      window.getSelection()?.selectAllChildren(this.text);
      this.button.textContent = this.t("crowdTrial.selected");
      return;
    }
    setTimeout(() => (this.button.textContent = this.t("crowdTrial.copy")), 2000);
  }
}
