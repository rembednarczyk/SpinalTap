import { type PartIntents, type Screen, type UiPartId, type UiStore, characterTabState, patchUi } from "@seki/ui";
import type { Controllers } from "./controllers/compose";

/** What the player had up in a part that an error took off the page (G-2190); null: nothing that holds the game. */
type Shown = ((c: Controllers, ui: UiStore, resume: () => void) => void) | null;

/** How each part's window closes: by its own way out, the controls, the clock and the pointer given back with it. */
const CLOSE: Readonly<Record<UiPartId, Shown>> = {
  dialogue: (c) => c.dialogue.closeFailed(),
  shop: (c) => c.shop.closeShop(),
  loot: (c) => c.loot.closeLoot(),
  character: (c, ui) => {
    c.character.closeCharacterScreen();
    // The UI turns to the tab first and tells the controller once it is drawn: it may never have been.
    patchUi(ui, characterTabState(null));
  },
  debrief: (c) => c.hud.dismissDebrief(),
  phone: (c) => c.phone.closePhone(),
  // Nothing won and nothing sent: an answer with no daemons would use up the terminal's one try.
  breach: (c) => {
    c.hack.closeSilently();
    c.focus.settle();
  },
  metro: (c) => c.metro.closeMetro(),
  wait: (c) => c.wait.closeWait(),
  endScreen: (c) => c.endScreen.closeEndScreen(),
  // The one that broke the column goes, so the notice of the error is seen in it.
  toasts: (_c, ui) => patchUi(ui, { toasts: [] }),
  // Back to the game, from where the next press opens it anew.
  pause: (_c, _ui, resume) => resume(),
  hud: null,
  touch: null,
  notice: null,
  ride: null,
  radio: null,
  loading: null,
  look: null,
  keys: null,
  title: null,
  dead: null,
};

export interface SessionScreenDeps {
  readonly ui: UiStore;
  /** The session's controllers; created after this part, so read when needed. */
  readonly controllers: () => Controllers;
}

/**
 * The screen of the session and the panels over it (ADR-0031, a part of `GameSession`): who
 * has the controls, whether the clock runs, the screen change and closing every panel at once.
 */
export class SessionScreen implements PartIntents {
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

  /** An error took a part of the UI off the page: what was up in it closes as usual, and the game goes on (G-2190). */
  partFailed(part: UiPartId): void {
    CLOSE[part]?.(this.deps.controllers(), this.deps.ui, () => this.set("playing"));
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
