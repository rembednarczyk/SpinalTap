import type { DomainText } from "@seki/core";
import type { Simulation } from "@seki/sim";
import { type Toast, type UiStore, expireToast, pushToast } from "@seki/ui";

/** How long a system toast stays on screen, ms. */
export const TOAST_MS = 4500;

/** The running simulation; a function, since a new game or a load replaces it. */
export type SimRef = () => Simulation;

/**
 * Where the pointer goes after a panel opens or closes (ADR-0031). The app grabs it while the
 * player is in control and frees it for menus and panels.
 */
export interface Focus {
  /** A panel or a menu took over: the pointer is free. */
  panel(): void;
  /** Something closed: the pointer follows whether the player is in control again, and so does the prompt. */
  settle(): void;
}

/**
 * `showPrompt`: puts the simulation's prompt of the moment back on the HUD. A panel hides the
 * prompt while it is up, and the simulation names it only when its focus changes, so a focus
 * that held under the panel ("Get out" at the wheel, the phone's only way out) would stay hidden.
 */
export const focusOf = (onFocusChange: ((wantsPointer: boolean) => void) | undefined, inControl: () => boolean, showPrompt: () => void = () => {}): Focus => ({
  panel: () => onFocusChange?.(false),
  settle: () => {
    const back = inControl();
    onFocusChange?.(back);
    if (back) showPrompt();
  },
});

/** A system toast that goes away on its own; a key with its parameters follows the language while up. */
export const pushToastTimed = (ui: UiStore, kind: Toast["kind"], title: DomainText, text: DomainText = "", keep = false): void => {
  const id = pushToast(ui, { kind, title, text, ...(keep ? { keep } : {}) });
  setTimeout(() => expireToast(ui, id), TOAST_MS);
};
