import type { CrowdTrialCost } from "@seki/engine";
import type { FrameTimes } from "./frame-times";

/** What the panel shows in one line: the variant, the machine's screen, the frames, the crowd's cost, the memory. */
export interface PanelState {
  readonly variant: string;
  readonly quality: string;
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
export const panelRows = (s: PanelState): readonly (readonly [string, string])[] => {
  const crowd = s.cost ?? s.today;
  return [
    ["wariant", s.variant],
    ["obraz", `${s.quality} ${s.screen}`],
    ["klatka ms", `mediana ${s.times.percentile(0.5).toFixed(1)}, p95 ${s.times.percentile(0.95).toFixed(1)}, max ${s.times.percentile(1).toFixed(0)}, klatek ${s.times.count}, najdłuższa od startu ${s.times.longest.toFixed(0)}`],
    ["procesor tłumu ms", s.cost ? s.cost.cpuMs.toFixed(2) : "bez pomiaru"],
    ["wywołania", `tłum ${crowd.drawCalls}, reszta ${s.scene.drawCalls - crowd.drawCalls}`],
    ["trójkąty", `tłum ${thousands(crowd.triangles)}, reszta ${thousands(s.scene.triangles - crowd.triangles)}`],
    ["osoby L0/L1/L2/L3", s.cost ? `${s.cost.levels.join("/")} z ${s.cost.people}` : "dzisiejszy tłum"],
    ["tłum MiB", s.cost ? `bufory ${mib(s.cost.bufferBytes)}, tekstury ${mib(s.cost.textureBytes)}` : "bez pomiaru"],
    ["obsada MiB", `${mib(s.castBytes)} z limitu ${s.limitMiB}, wszystkie tekstury ${mib(s.allTextureBytes)}`],
  ];
};

export const panelLine = (s: PanelState): string => panelRows(s).map(([name, value]) => `${name}: ${value}`).join(" | ");

/** The trial's measurement over the game (`?tlum=…,panel`), with a button that copies it as one line. */
export class CrowdTrialPanel {
  private readonly root = document.createElement("div");
  private readonly text = document.createElement("pre");
  private readonly button = document.createElement("button");

  constructor(
    parent: HTMLElement,
    private readonly state: () => PanelState,
  ) {
    this.root.dataset.testid = "crowd-trial";
    this.root.style.cssText = "position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:1000;padding:8px 10px;background:rgba(6,10,14,.82);color:#dff;font:12px/1.35 monospace;border:1px solid #5ff2ff;max-width:min(92vw,560px);pointer-events:none";
    this.text.style.cssText = "margin:0;white-space:pre-wrap;user-select:text";
    this.button.textContent = "kopiuj wynik";
    this.button.style.cssText = "margin-top:6px;min-height:44px;width:100%;pointer-events:auto;touch-action:manipulation;background:#123;color:#dff;border:1px solid #5ff2ff;font:inherit";
    this.button.addEventListener("click", () => void this.copy());
    this.root.append(this.text, this.button);
    parent.append(this.root);
  }

  show(): void {
    const s = this.state();
    this.text.textContent = panelRows(s).map(([name, value]) => `${name}: ${value}`).join("\n");
    this.root.dataset.line = panelLine(s);
  }

  /** The line to the clipboard; where the page may not write there, it is selected on the panel to copy by hand. */
  private async copy(): Promise<void> {
    const line = panelLine(this.state());
    try {
      await navigator.clipboard.writeText(line);
      this.button.textContent = "skopiowano";
    } catch {
      this.text.textContent = line;
      this.text.style.pointerEvents = "auto";
      window.getSelection()?.selectAllChildren(this.text);
      this.button.textContent = "zaznaczone, skopiuj ręcznie";
      return;
    }
    setTimeout(() => (this.button.textContent = "kopiuj wynik"), 2000);
  }
}
