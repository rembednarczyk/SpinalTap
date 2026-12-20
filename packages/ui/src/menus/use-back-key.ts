import { useEffect, useRef } from "react";

/**
 * Escape (the pad's B, ADR-0107) closes this sheet, not the screen under it: heard in the capture
 * phase, before the screen's own keys, and marked handled so the screen leaves it.
 */
export const useBackKey = (onBack: () => void): void => {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
};
