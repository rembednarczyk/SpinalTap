import { type MouseEvent, type PointerEvent, type RefObject, useCallback, useEffect, useRef } from "react";
import { glitchBurst } from "../glitch/ui-glitch";
import type { DialogueIntents } from "../intents";
import { useUi } from "../use-ui";

/** Held this long, a key, a finger or a mouse button skips to the end of the step (ADR-0124 §4). */
export const HOLD_MS = 500;

/** The keys that skip a line being said; at the wheel the same keys pick the highlighted option. */
const SKIP_KEYS = new Set(["Enter", " ", "e", "E"]);

/** Handlers for the subtitles box: a click or a tap skips the line, holding skips to the end. */
export interface LineSkip {
  readonly onClick: (e: MouseEvent<HTMLElement>) => void;
  readonly onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onPointerLeave: () => void;
}

/** Controls in the box that are not the way on (the earlier lines' button). */
const otherControl = (target: EventTarget | null): boolean => {
  const control = target instanceof Element ? target.closest("button, a[href]") : null;
  return control !== null && !control.classList.contains("subs__next");
};

/**
 * Skipping the lines of a step while they are said (ADR-0124 §4). E, Enter, Space, a click or a tap on the
 * subtitles go on to the next line; held for HOLD_MS they skip to the end of the step. Each skip glitches
 * the conversation's layer (`glitchBurst`) under the interface glitch setting, never under "Reduce flashes".
 * While `held` (the job's card lies over the talk, G-1116) nothing skips. The click that ends a hold is
 * swallowed, so it cannot land on the options that just came up.
 */
export const useLineSkip = (speaking: boolean, intents: DialogueIntents, held: boolean, layer: RefObject<HTMLElement | null>): LineSkip => {
  const glitchOn = useUi((s) => s.settings.uiGlitch && !s.settings.reduceFlashes);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The running hold: when it began (the event's time) and what it does when it is long enough. */
  const pending = useRef<{ readonly at: number; readonly fire: () => void } | null>(null);
  const swallow = useRef(false);
  const active = speaking && !held;

  const burst = useCallback(
    (all: boolean) => {
      if (glitchOn && layer.current) glitchBurst(document, layer.current, all);
    },
    [glitchOn, layer],
  );
  const skip = useCallback(() => {
    intents.skipLine();
    burst(false);
  }, [intents, burst]);
  const skipAll = useCallback(() => {
    intents.skipLines();
    burst(true);
  }, [intents, burst]);
  const release = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    pending.current = null;
  }, []);
  const hold = useCallback(
    (at: number, onFire?: () => void) => {
      release();
      const fire = () => {
        release();
        onFire?.();
        skipAll();
      };
      pending.current = { at, fire };
      timer.current = setTimeout(fire, HOLD_MS);
    },
    [release, skipAll],
  );
  /**
   * The key or the finger let go at `at`: a hold that lasted HOLD_MS skips to the end even when its timer
   * has not run yet (a long frame keeps timers back, and the browser hands input events out first).
   */
  const letGo = useCallback(
    (at: number) => {
      const held = pending.current;
      if (held && at - held.at >= HOLD_MS) held.fire();
      else release();
    },
    [release],
  );

  useEffect(() => {
    if (!active) return;
    const onDown = (e: KeyboardEvent) => {
      if (!SKIP_KEYS.has(e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      skip();
      hold(e.timeStamp);
    };
    const onUp = (e: KeyboardEvent) => {
      if (SKIP_KEYS.has(e.key)) letGo(e.timeStamp);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      // The step is done (or held): a hold still running has nothing left to skip.
      release();
    };
  }, [active, skip, hold, letGo, release]);

  const onClick = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if (swallow.current) {
        swallow.current = false;
        return;
      }
      if (active && !otherControl(e.target)) skip();
    },
    [active, skip],
  );
  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      swallow.current = false;
      if (active && !otherControl(e.target)) hold(e.timeStamp, () => (swallow.current = true));
    },
    [active, hold],
  );
  const onPointerUp = useCallback((e: PointerEvent<HTMLElement>) => letGo(e.timeStamp), [letGo]);
  return { onClick, onPointerDown, onPointerUp, onPointerCancel: release, onPointerLeave: release };
};
