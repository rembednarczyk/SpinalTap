import { useEffect } from "react";

/**
 * Arrow keys move the focus over the buttons of the screen on top (title, pause, settings, saves,
 * death) to the nearest one in that direction, as console UIs move it with the D-pad (spatial
 * navigation, W3C CSS Spatial Navigation Level 1 draft). Enter sent by the pad (ADR-0107: a
 * synthetic, untrusted key, which the browser gives no default action) clicks the focused one.
 * A screen that reads the arrows itself (the wait window, the end screen) is marked
 * `data-own-keys` and left alone.
 */

const FOCUSABLE = 'button:not([disabled]), [role="tab"], select, input:not([type="hidden"]):not([disabled]), a[href]';

type Direction = "up" | "down" | "left" | "right";
const DIRECTIONS: Readonly<Record<string, Direction>> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

interface Box {
  readonly x: number;
  readonly y: number;
}

const centre = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * The candidate nearest to `from` in direction `dir`: ahead of it (a cone of 45° each side),
 * the distance along the direction counted once and across it twice, so the next one in a column
 * wins over a nearer one beside it; null when none is ahead.
 */
export const nearestInDirection = (from: Box, candidates: readonly Box[], dir: Direction): number => {
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((c, i) => {
    const dx = c.x - from.x;
    const dy = c.y - from.y;
    const along = dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy;
    const across = Math.abs(dir === "left" || dir === "right" ? dy : dx);
    if (along <= 0.5 || across > along) return;
    const score = along + 2 * across;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
};

/** The screen on top that takes the arrows, or null when a panel with keys of its own is up. */
const activeScreen = (): HTMLElement | null => {
  const screens = document.querySelectorAll<HTMLElement>(".screen");
  const top = screens[screens.length - 1];
  return top && !top.closest("[data-own-keys]") ? top : null;
};

/**
 * A slider takes left and right: the keyboard's move it by the browser's own default; the pad's,
 * which have none, step it here, through the native setter and an `input` event so React hears.
 */
const stepSlider = (el: HTMLInputElement, dir: "left" | "right"): void => {
  const step = Number(el.step) || 1;
  const value = Math.min(Number(el.max || 100), Math.max(Number(el.min || 0), Number(el.value) + (dir === "right" ? step : -step)));
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, String(value));
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

const isSlider = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "range";

/** Is a text field being typed in? Its arrows move the caret. */
const typing = (el: Element | null): boolean => el instanceof HTMLInputElement && (el.type === "text" || el.type === "search" || el.type === "number");

export const useScreenNav = (): void => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const screen = activeScreen();
      if (!screen) return;
      const focused = document.activeElement;
      const inside = focused instanceof HTMLElement && screen.contains(focused) && focused !== screen;
      if (e.code === "Enter" && !e.isTrusted && inside) {
        e.preventDefault();
        focused.click();
        return;
      }
      const dir = DIRECTIONS[e.code];
      if (!dir || typing(focused)) return;
      if (inside && isSlider(focused) && (dir === "left" || dir === "right")) {
        if (!e.isTrusted) {
          e.preventDefault();
          stepSlider(focused, dir);
        }
        return;
      }
      const items = [...screen.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      e.preventDefault();
      if (!inside) {
        items[0]?.focus();
        return;
      }
      const from = centre(focused);
      const others = items.filter((el) => el !== focused);
      const boxes = others.map(centre);
      // A page laid out without boxes (every centre the same): the next or previous in order.
      if (boxes.every((b) => b.x === from.x && b.y === from.y)) {
        const step = dir === "down" || dir === "right" ? 1 : -1;
        items[items.indexOf(focused) + step]?.focus();
        return;
      }
      others[nearestInDirection(from, boxes, dir)]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
};
