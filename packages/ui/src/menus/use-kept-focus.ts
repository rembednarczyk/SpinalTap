import { type RefObject, useEffect, useRef } from "react";
import { focusNearest } from "./use-screen-nav";

/**
 * Keeps the focus in a panel whose buttons go as they are pressed (the last point spent takes every "+" with it, the
 * waypoint cleared its own button; G-2170): lost with its button, it goes to the nearest one left. Focus the player
 * took elsewhere stays there. An Enter still held from the button that went presses nothing: it would run on
 * through the next ones.
 */
export const useKeptFocus = (): RefObject<HTMLDivElement | null> => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    let last: { readonly el: Element; readonly box: DOMRect } | null = null;
    let held = false;
    const note = (e: Event) => {
      const el = e.target instanceof Element ? e.target.closest("button, input, select, a") : null;
      if (el && el === document.activeElement) last = { el, box: el.getBoundingClientRect() };
    };
    const gone = (el: Element) => !el.isConnected || el.matches(":disabled");
    // Left on purpose (a click beside the buttons), the focus is not brought back when that button goes later.
    const left = () => queueMicrotask(() => {
      if (last && !gone(last.el) && document.activeElement !== last.el) last = null;
    });
    const seen = new MutationObserver(() => {
      if (!last || !gone(last.el)) return;
      const at = document.activeElement;
      if (at && at !== document.body && at !== last.el) return;
      const { box } = last;
      last = null;
      held = true;
      focusNearest(panel, box);
    });
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat) held = false;
      else if (held && e.key === "Enter") e.preventDefault();
    };
    seen.observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
    panel.addEventListener("focusin", note);
    // Scrolled since it got the focus, it stands elsewhere by the time it is pressed.
    panel.addEventListener("click", note, true);
    panel.addEventListener("focusout", left);
    panel.addEventListener("keydown", onKey, true);
    return () => {
      seen.disconnect();
      panel.removeEventListener("focusin", note);
      panel.removeEventListener("click", note, true);
      panel.removeEventListener("focusout", left);
      panel.removeEventListener("keydown", onKey, true);
    };
  }, []);
  return ref;
};
