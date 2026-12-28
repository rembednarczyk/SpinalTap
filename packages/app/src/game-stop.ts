import type { BrowserInput, MenuKey, Stage, SynthAudio } from "@seki/engine";
import { type UiStore, patchUi } from "@seki/ui";
import { throwLater } from "./crash-watch";
import { guardFrames } from "./frame-guard";
import { pictureKeeper } from "./frame-mend";
import { type PadMenuTarget, feedPadMenu } from "./pad-menu-feed";
import { errorWords } from "./presenters/save-error";

/** What the page's frames run on, and what stops with them; tests pass fakes. */
export interface FrameParts {
  readonly engine: Pick<Stage["engine"], "runRenderLoop" | "stopRenderLoop"> & Parameters<typeof pictureKeeper>[0];
  readonly ui: UiStore;
  readonly input: Pick<BrowserInput, "enabled" | "releasePointerLock" | "poll" | "stickAsMenuKeys"> & { takeMenuKeys(): MenuKey[] };
  readonly audio: Pick<SynthAudio, "stopAll">;
  /** The game in the frames: told whether the last one got through, as its autosave waits for one that did. */
  readonly session: { pictureLost: boolean };
  readonly press: PadMenuTarget["press"];
  readonly now: () => number;
  /** The page's next turn (`requestAnimationFrame`). */
  readonly next: (turn: () => void) => void;
  readonly report?: (error: unknown) => void;
}

/**
 * The pad on the stopped game's window: the frames that read it are gone, so it is read here, a few microseconds a
 * turn. An error in it ends it (the next turn is asked for last); the keyboard, the mouse and touch need none of it.
 */
const padOnWindow = ({ input, press, next }: FrameParts): void => {
  const target: PadMenuTarget = { inControl: () => false, paused: () => false, pause: () => {}, resume: () => {}, press };
  const turn = (): void => {
    input.poll();
    feedPadMenu(input.takeMenuKeys(), target);
    next(turn);
  };
  next(turn);
};

/**
 * Runs the page's frames past an error, and where none gets through any more stops the game (G-2180): no more tries,
 * the sound off, the pointer free and the window that tells the player and offers to load the page anew.
 */
export const runFrames = (frame: () => void, parts: FrameParts): void => {
  const { engine, ui, input, audio, session, now, report = throwLater } = parts;
  const picture = pictureKeeper(engine);
  const whole = (): void => {
    picture.keep();
    frame();
    session.pictureLost = false;
  };
  const mend = (): void => {
    session.pictureLost = true;
    picture.mend();
  };
  const guarded = guardFrames(whole, {
    now,
    mend,
    report,
    stop: (error) => {
      engine.stopRenderLoop(guarded);
      // The window first: whatever else is broken too, the player is told.
      patchUi(ui, { stopped: errorWords(error) });
      input.enabled = false;
      input.stickAsMenuKeys(true);
      input.releasePointerLock();
      // Pressed in play: not for the window.
      input.takeMenuKeys();
      padOnWindow(parts);
      audio.stopAll();
    },
  });
  engine.runRenderLoop(guarded);
};
