import type { SynthAudio, BrowserInput } from "@seki/engine";
import type { GameSession } from "./game-session";

/** The part of the session the system keys drive; tests pass a fake. */
export type HotkeySession = Pick<GameSession, "screen" | "inControl" | "pause" | "resume"> & {
  readonly saves: Pick<GameSession["saves"], "saveAsync" | "loadAsync">;
};

/** The pointer lock, as the input adapter holds it. */
export type HotkeyInput = Pick<BrowserInput, "locked" | "requestPointerLock" | "releasePointerLock">;

/** The sound, which a browser keeps silent until the player's first key or click. */
export type HotkeyAudio = Pick<SynthAudio, "unlock" | "startAmbience">;

/** The parts of `window` and `document` the keys are heard on. */
export interface HotkeyTargets {
  readonly window: Pick<Window, "addEventListener">;
  readonly document: Pick<Document, "addEventListener">;
}

export interface HotkeyOptions {
  /** On a phone the on-screen pad aims, so a tap never locks the pointer. */
  readonly touch: boolean;
  /** The reference frame has no pointer to lose. */
  readonly reference: boolean;
  /** The game has stopped for good (G-2180): the keys, F5 with them, are the browser's and its window's. */
  readonly stopped?: () => boolean;
}

/**
 * System keys (quick save and load, pause) and the pointer lock that drives the pause. The keys of play are the input
 * adapter's, bound in the settings.
 */
export const bindHotkeys = (on: HotkeyTargets, session: HotkeySession, input: HotkeyInput, audio: HotkeyAudio, { touch, reference, stopped = () => false }: HotkeyOptions): void => {
  on.window.addEventListener("keydown", (e) => {
    if (stopped()) return;
    audio.unlock();
    if (e.code === "F5") {
      e.preventDefault();
      void session.saves.saveAsync("quick");
    } else if (e.code === "F9") {
      e.preventDefault();
      void session.saves.loadAsync("quick");
    } else if (e.code === "Escape") {
      // A panel that closed on this press took it (`useBackKey`), and the controls are hers again already:
      // neither that press nor the key still held after it is one for the pause (G-1953).
      if (e.defaultPrevented || e.repeat) return;
      // With pointer lock the browser consumes Esc and pointerlockchange pauses instead.
      if (session.screen === "paused") session.resume();
      else if (!input.locked) session.pause();
    } else if (e.code === "KeyP" && !e.repeat) {
      // P pauses too, as in most PC games (Esc is taken by the browser while the mouse is locked).
      if (session.screen === "paused") session.resume();
      else if (session.inControl) {
        input.releasePointerLock();
        session.pause();
      }
    }
  });
  on.window.addEventListener("pointerdown", () => {
    if (stopped()) return;
    audio.unlock();
    audio.startAmbience();
    if (session.inControl && !touch) input.requestPointerLock();
  });
  on.document.addEventListener("pointerlockchange", () => {
    if (!input.locked && session.inControl && !reference && !stopped()) session.pause();
  });
};
