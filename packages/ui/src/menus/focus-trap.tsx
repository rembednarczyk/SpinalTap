import { type ComponentProps, type RefObject, useEffect, useRef, useState } from "react";

/**
 * The one focus trap of the windows over the running game (G-2064): the wait, the end screen, the pause, death, a
 * counter, a bag, a terminal, the kiosk, the phone. Tab and Shift+Tab go round what stands in the window on top and
 * never on to the HUD under it; closed, it hands the focus back to what had it. The character screen needs none: Tab is its key.
 * Opening moves no focus: Enter in the wait window waits while nothing in it has the focus (G-1956).
 */

const TABBABLE = 'button:not([disabled]), select, input:not([type="hidden"]):not([disabled]), a[href]';

/** The windows up now, the last opened on top. */
const open: HTMLElement[] = [];

/** What Tab stops at in `root`, in its order; not what the styles hide. */
const stops = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => el.checkVisibility?.() ?? true);

/**
 * Tab in the window on top. Between two of its own stops the browser goes by itself; from the last, from outside or
 * from a notice drawn over every window (`data-over-windows`: the city's new map asks for a reload) it is led here.
 */
const onTab = (e: KeyboardEvent, top: HTMLElement): void => {
  const own = stops(top);
  const all = [...own, ...[...document.querySelectorAll("[data-over-windows]")].flatMap(stops)];
  const at = all.findIndex((el) => el === document.activeElement);
  const next = at < 0 ? (e.shiftKey ? all.length - 1 : 0) : at + (e.shiftKey ? -1 : 1);
  if (at >= 0 && at < own.length && next >= 0 && next < own.length) return;
  e.preventDefault();
  all[(next + all.length) % all.length]?.focus();
};

/**
 * Gives a focus lost with a closed window back to `opener`, what had it before; false when that is gone or was
 * nothing. Focus the player already put elsewhere stays.
 */
export const giveBack = (opener: Element | null): boolean => {
  const at = document.activeElement;
  if (at && at !== document.body && at.isConnected) return true;
  if (!(opener instanceof HTMLElement) || opener === document.body || !opener.isConnected) return false;
  opener.focus();
  return true;
};

/** Keeps Tab in the window drawn with this ref while `on` (a talk over a breach has the keys), and gives the focus back once it goes. */
export const useFocusTrap = (on = true): RefObject<HTMLDivElement | null> => {
  const ref = useRef<HTMLDivElement>(null);
  // Read while rendering: a field focused on mount takes it before any effect runs.
  const [opener] = useState(() => document.activeElement);
  useEffect(() => () => void giveBack(opener), [opener]);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    open.push(el);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey && open.at(-1) === el) onTab(e, el);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(el), 1);
    };
  }, [on]);
  return ref;
};

/** A window with the trap on for as long as it is drawn. */
export const TrapWindow = (props: Omit<ComponentProps<"div">, "ref">) => <div ref={useFocusTrap()} {...props} />;
