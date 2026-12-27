import { useEffect, useRef, useState } from "react";
import { focusPanelStart } from "./use-screen-nav";

/**
 * Hands the focus back when a sheet closes (G-1834): a focus left on the body leaves the pad's A
 * pressing nothing until an arrow moves it. To the opener while it is still there, else to the
 * first button of the panel under the sheet. Focus the player already put elsewhere stays.
 */
const returnFocus = (opener: Element | null): void => {
  const at = document.activeElement;
  if (at && at !== document.body && at.isConnected) return;
  if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus();
  else focusPanelStart();
};

/**
 * Escape (the pad's B, ADR-0107) closes this sheet, not the screen under it: heard in the capture
 * phase, before the screen's own keys, and marked handled so the screen leaves it. Only while the
 * sheet is `drawn`: one that renders nothing leaves B to the screen (G-1835). On closing, the focus
 * goes back to what had it when the sheet first rendered (its opener). An Escape held since before
 * the sheet came up closes nothing: a press closes once.
 */
export const useBackKey = (onBack: () => void, drawn = true): void => {
  const latest = useRef(onBack);
  latest.current = onBack;
  // Read while rendering: a field the sheet focuses on mount (autoFocus) takes it before any effect runs.
  const [opener] = useState(() => document.activeElement);
  useEffect(() => {
    if (!drawn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      if (!e.repeat) latest.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      returnFocus(opener);
    };
  }, [drawn, opener]);
};
