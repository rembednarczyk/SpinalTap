import { CRASH_NOTICE_MS } from "./crash-watch";

/*
 * The page's frames past an error (G-2180). Babylon asks for the next frame only after the last one returned, so one
 * that threw was the last: the picture froze for good while the notice said the game goes on. A frame that throws is
 * lost here and the next one comes; when none gets through any more, the game stops and says so (`game-stop.ts`).
 */

/**
 * With no whole frame for this long (ms) the game is stopped. By time, not by frames alone: 30 frames are an eighth of
 * a second at 240 Hz, over before a file on its way or a context on its way back comes in. Two seconds of a still
 * picture are about as long as a player waits before trying the keys.
 */
export const STOP_AFTER_MS = 2000;
/**
 * And after at least this many frames that threw in a row: the page draws none in the background, so two errors a
 * minute apart round a switch of tabs may stand next to each other.
 */
export const STOP_AFTER_FRAMES = 5;

export interface FrameGuardDeps {
  /** The page's clock (ms). */
  readonly now: () => number;
  /** Puts back what the frame that threw left half done, before the next one. */
  readonly mend: () => void;
  /** An error for the console and the notice, each kind once per `CRASH_NOTICE_MS`. */
  readonly report: (error: unknown) => void;
  /** No frame gets through: called once, and `frame` no more. */
  readonly stop: (error: unknown) => void;
}

/** The error without its numbers: one that names a coordinate or an id is the same error in every frame. */
const kindOf = (error: unknown): string => String(error).replace(/\d+/g, "#");

/** `frame` for the engine's loop: it never throws. */
export const guardFrames = (frame: () => void, { now, mend, report, stop }: FrameGuardDeps): (() => void) => {
  let failed = 0;
  let since = 0;
  let stopped = false;
  let told = new Set<string>();
  let toldSince = Number.NEGATIVE_INFINITY;
  const tell = (error: unknown, at: number): void => {
    if (at - toldSince >= CRASH_NOTICE_MS) {
      told = new Set();
      toldSince = at;
    }
    const kind = kindOf(error);
    if (told.has(kind)) return;
    told.add(kind);
    report(error);
  };
  return () => {
    if (stopped) return;
    try {
      frame();
      failed = 0;
    } catch (error) {
      const at = now();
      if (failed++ === 0) since = at;
      tell(error, at);
      try {
        mend();
      } catch (e) {
        tell(e, at);
      }
      if (failed < STOP_AFTER_FRAMES || at - since < STOP_AFTER_MS) return;
      stopped = true;
      stop(error);
    }
  };
};

/**
 * Hands an error to the page as one nobody caught: the browser writes it to the console with its stack, and the crash
 * watch and the browser tests hear of it the way they hear of every other.
 */
export const throwLater = (error: unknown): void =>
  queueMicrotask(() => {
    throw error;
  });
