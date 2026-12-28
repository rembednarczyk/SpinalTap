import type { MenuKey } from "@seki/engine";

/**
 * The pad in menus and conversations (ADR-0107): its menu keys reach the UI as the keyboard
 * keys every panel already answers to (an adapter, GoF: arrows, Enter, Escape, and the brackets
 * that turn the character screen's tabs). Start pauses and resumes the game on its own, past the
 * pointer lock that keeps a plain Escape from pausing.
 */

/** The key each menu key stands for: `key` and `code` as a keyboard would send them. */
export const MENU_KEY_EVENTS: Readonly<Record<Exclude<MenuKey, "start">, { readonly key: string; readonly code: string }>> = {
  up: { key: "ArrowUp", code: "ArrowUp" },
  down: { key: "ArrowDown", code: "ArrowDown" },
  left: { key: "ArrowLeft", code: "ArrowLeft" },
  right: { key: "ArrowRight", code: "ArrowRight" },
  confirm: { key: "Enter", code: "Enter" },
  back: { key: "Escape", code: "Escape" },
  prevTab: { key: "[", code: "BracketLeft" },
  nextTab: { key: "]", code: "BracketRight" },
};

export interface PadMenuTarget {
  /** The player plays: the pad steers Seki, not a menu. */
  inControl(): boolean;
  paused(): boolean;
  pause(): void;
  resume(): void;
  /** Sends one key press to the page (`pressPadKey`). */
  press(key: string, code: string): void;
}

/**
 * One press as a `keydown` on its way down through the window. Sent to the window itself, Chromium runs its listeners
 * in the order they were added, not the capturing ones first: A on a notice over the wait window waited an hour as
 * well (G-2191), for that window hears its keys before the notice can keep them.
 */
export const pressPadKey = (key: string, code: string): void => void document.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));

/** A turn of the stick smaller than this (degrees) is no new aim: the wheel hears steady pushes once. */
const AIM_STEP = 3;

/**
 * Hands the stick's angle to the dialogue wheel while a conversation is up, once per change of
 * at least `AIM_STEP` and once when the stick comes back to rest.
 */
export const createPadAimFeed = (send: (angle: number | null) => void) => {
  let last: number | null = null;
  return (talking: boolean, angle: number | null): void => {
    const now = talking ? angle : null;
    if (now === last || (now !== null && last !== null && Math.abs(now - last) < AIM_STEP)) return;
    last = now;
    send(now);
  };
};

/** Hands one poll's menu keys on: to the UI while a menu or a conversation has the screen, Start always. */
export const feedPadMenu = (keys: readonly MenuKey[], target: PadMenuTarget): void => {
  for (const k of keys) {
    if (k === "start") {
      if (target.paused()) target.resume();
      else if (target.inControl()) target.pause();
      continue;
    }
    if (target.inControl()) continue;
    const e = MENU_KEY_EVENTS[k];
    target.press(e.key, e.code);
  }
};
