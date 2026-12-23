import type { Translate } from "@seki/ui";

/** Between two readings of a measurement (ms). */
export const PANEL_MS = 500;
/** What the panel leaves of the page's height above and below it (px). */
const MARGIN = 16;

/** A developer's measurement over the game (`?tlum=…,panel`, `?koszt=`): what stands on the screen and the one line its button copies. */
export class MeasurePanel {
  private readonly root = document.createElement("div");
  private readonly text = document.createElement("pre");
  private readonly button = document.createElement("button");
  /** The line stands selected to copy by hand: new text would drop the selection. The measurement goes on. */
  private held = false;

  constructor(
    parent: HTMLElement,
    /** The panel's test id. */
    name: string,
    private readonly shown: () => { readonly text: string; readonly line: string },
    private readonly t: Translate,
    /** A text longer than the page scrolls under a finger; else touches go through it to the game. */
    private readonly scrolls = false,
  ) {
    this.root.dataset.testid = name;
    this.root.style.cssText = "position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:1000;padding:8px 10px;background:rgba(6,10,14,.82);color:#dff;font:12px/1.35 monospace;border:1px solid #5ff2ff;width:max-content;max-width:min(92vw,560px);box-sizing:border-box;display:flex;flex-direction:column;pointer-events:none";
    this.text.style.cssText = "margin:0;white-space:pre-wrap;user-select:text;flex:1 1 auto;min-height:0;overflow:auto;touch-action:pan-y";
    this.text.style.pointerEvents = this.atRest;
    this.button.textContent = this.t("crowdTrial.copy");
    this.button.style.cssText = "flex:none;margin-top:6px;min-height:44px;width:100%;pointer-events:auto;touch-action:manipulation;background:#123;color:#dff;border:1px solid #5ff2ff;font:inherit";
    this.button.addEventListener("click", () => (this.held ? this.release() : void this.copy()));
    this.root.append(this.text, this.button);
    parent.append(this.root);
    this.fit();
    window.addEventListener("resize", () => this.fit());
  }

  /** The text's touches while no line is held. */
  private get atRest(): string {
    return this.scrolls ? "auto" : "none";
  }

  /** The button stays on the page: 100vh would not do, on a phone it is the height without the address bar, also while the bar is there. */
  private fit(): void {
    this.root.style.maxHeight = `${window.innerHeight - MARGIN}px`;
  }

  /** Writes the measurement anew twice a second, after `run`, until that says it is over. */
  follow(run: () => boolean = () => false): void {
    const timer = setInterval(() => {
      if (run()) clearInterval(timer);
      this.show();
    }, PANEL_MS);
  }

  show(): void {
    if (this.held) return;
    const { text, line } = this.shown();
    this.text.textContent = text;
    this.root.dataset.line = line;
  }

  /** The line to the clipboard; where the page may not write there, it stays selected on the panel until the next tap. */
  private async copy(): Promise<void> {
    const { line } = this.shown();
    try {
      await navigator.clipboard.writeText(line);
      this.button.textContent = this.t("crowdTrial.copied");
    } catch {
      this.held = true;
      this.text.textContent = line;
      this.text.style.pointerEvents = "auto";
      window.getSelection()?.selectAllChildren(this.text);
      this.button.textContent = this.t("crowdTrial.selected");
      return;
    }
    setTimeout(() => {
      if (!this.held) this.button.textContent = this.t("crowdTrial.copy");
    }, 2000);
  }

  /** Back to the measurement after a copy by hand. */
  private release(): void {
    this.held = false;
    this.text.style.pointerEvents = this.atRest;
    window.getSelection()?.removeAllRanges();
    this.button.textContent = this.t("crowdTrial.copy");
    this.show();
  }
}
