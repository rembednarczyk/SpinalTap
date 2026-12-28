import { type Screen, type UiStore, patchUi } from "@seki/ui";
import type { Controllers } from "./controllers/compose";

export interface SessionScreenDeps {
  readonly ui: UiStore;
  /** The session's controllers; created after this part, so read when needed. */
  readonly controllers: () => Controllers;
}

/**
 * The screen of the session and the panels over it (ADR-0031, a part of `GameSession`): who
 * has the controls, whether the clock runs, the screen change and closing every panel at once.
 */
export class SessionScreen {
  constructor(private readonly deps: SessionScreenDeps) {}

  get screen(): Screen {
    return this.deps.ui.getState().screen;
  }

  /** True while the player is in control (playing, no dialogue, no menu). */
  get inControl(): boolean {
    return this.screen === "playing" && !this.deps.controllers().panels.anyOpen("blocksControl");
  }

  /** The simulation only advances while playing, with no panel up that stands the clock. */
  get running(): boolean {
    return this.screen === "playing" && !this.deps.controllers().panels.anyOpen("stopsTime");
  }

  /** The character menu is open; the app draws the preview instead of the game. */
  get characterScreenOpen(): boolean {
    return this.deps.controllers().character.isOpen;
  }

  set(screen: Screen): void {
    const c = this.deps.controllers();
    if (screen !== "playing") c.panels.close("closesOnScreenChange");
    patchUi(this.deps.ui, { screen });
    c.focus.settle();
  }

  /**
   * The sim ended the conversation or the shop because the player came under fire (ADR-0016):
   * close the panel, give the controls back, and let ink drop the half-finished talk so it
   * can start over. No end-dialogue command: the sim has already cleared the flag.
   */
  interruptDialogue(): void {
    const c = this.deps.controllers();
    if (!c.panels.anyOpen("closesUnderFire")) return;
    c.dialogue.interrupt();
    this.closePanels();
    c.focus.settle();
  }

  /** Every panel that ends with its game closes without telling the simulation: under fire, with the game going on. */
  closePanels(): void {
    this.deps.controllers().panels.close("closesOnLoad");
  }
}
