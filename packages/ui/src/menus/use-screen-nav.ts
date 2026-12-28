import { useEffect } from "react";

/**
 * Arrow keys move the focus over the buttons of the screen on top (title, pause, settings, saves,
 * death) to the nearest one in that direction, as console UIs move it with the D-pad (spatial
 * navigation, W3C CSS Spatial Navigation Level 1 draft). Enter sent by the pad (ADR-0107: a
 * synthetic, untrusted key, which the browser gives no default action) clicks the focused one.
 * A screen that reads the arrows itself (the wait window, the end screen) is marked
 * `data-own-keys` and left alone. With no screen up, a panel marked `data-pad-nav` (the shop, the
 * loot, the inventory tab and its sheets, ADR-0107 stage 3) takes the arrows the same way; the
 * last one in the document wins, so a sheet over its tab takes them first. A button alone in a row
 * as wide as the list, marked `data-pad-row`, stands in every column of it: up and down stop there
 * whatever side it is on (G-2047). A list that scrolls inside the screen, marked `data-pad-list`, is
 * entered at what it shows: its other items have places too, over whatever stands around it.
 * Up and down miss no row (`nextRow`, G-2048, G-2165).
 */

const FOCUSABLE = 'button:not([disabled]), [role="tab"], select, input:not([type="hidden"]):not([disabled]), a[href]';

export type Direction = "up" | "down" | "left" | "right";
const DIRECTIONS: Readonly<Record<string, Direction>> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

interface Box {
  readonly x: number;
  readonly y: number;
  /** Left and right end of the row it has to itself (`data-pad-row`): up and down, it is anywhere on it. */
  readonly row?: readonly [number, number];
}

const centre = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  const row = el.closest("[data-pad-row]")?.getBoundingClientRect();
  return row ? { ...at, row: [row.left, row.right] } : at;
};

/** How far apart two boxes stand sideways: their centres, a row of its own counted from its nearest end. */
const sideways = (a: Box, b: Box): number => {
  const [aLeft, aRight] = a.row ?? [a.x, a.x];
  const [bLeft, bRight] = b.row ?? [b.x, b.x];
  return Math.max(0, bLeft - aRight, aLeft - bRight);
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
    const across = dir === "left" || dir === "right" ? Math.abs(dy) : sideways(from, c);
    if (along <= 0.5 || across > along) return;
    const score = along + 2 * across;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
};

/**
 * The screen on top that takes the arrows, else the panel on top marked `data-pad-nav`; null when
 * a screen with keys of its own is up, or nothing takes them.
 */
const activeRegion = (): HTMLElement | null => {
  const screens = document.querySelectorAll<HTMLElement>(".screen");
  const top = screens[screens.length - 1];
  if (top) return top.closest("[data-own-keys]") ? null : top;
  const panels = document.querySelectorAll<HTMLElement>("[data-pad-nav]");
  return panels[panels.length - 1] ?? null;
};

/** Is `el` scrolled out of a list (`data-pad-list`) that `focused` is outside of? Inside it the focus brings it in. */
const scrolledAway = (el: Element, focused: Element): boolean => {
  const list = el.closest("[data-pad-list]");
  if (!list || list.contains(focused)) return false;
  const { top, bottom } = list.getBoundingClientRect();
  const { y } = centre(el);
  return y < top || y > bottom;
};

/** The region's buttons and fields the arrows go over. */
const focusables = (region: HTMLElement): HTMLElement[] => [...region.querySelectorAll<HTMLElement>(FOCUSABLE)];

const isSlider = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "range";

/** Elements with their boxes; one the styles hide has none (a zero box in the page's corner) and is in no row. */
const boxed = (els: readonly HTMLElement[]) => els.map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.width > 0);

/** Is `b` in a row of its own under `a`: neither's middle beside the other? */
const under = (a: DOMRect, b: DOMRect): boolean => b.top + b.height / 2 > a.bottom && a.top + a.height / 2 < b.top;

/** How far apart two boxes stand sideways, and their middles where that is the same. */
const aside = (a: DOMRect, b: DOMRect): readonly [number, number] => [Math.max(0, b.left - a.right, a.left - b.right), Math.abs(a.left + a.width / 2 - b.left - b.width / 2)];

/** The part of the smallest one holding both `a` and `b` that `a` stands in: `a` itself, or what is round it. */
const partOf = (a: HTMLElement, b: HTMLElement): HTMLElement => {
  let part = a;
  while (part.parentElement && !part.parentElement.contains(b)) part = part.parentElement;
  return part;
};

/**
 * Do `a` and `b` stand in parts side by side (two cards of a shop, the slots and the bag)? What is in one is then no
 * row over or under what is in the other, however their lines lie. A part without a box of its own is its element.
 */
const sideBySide = (a: HTMLElement, b: HTMLElement): boolean => {
  const [p, q] = [[a, b], [b, a]].map(([el, other]) => {
    const box = partOf(el!, other!).getBoundingClientRect();
    return box.width > 0 ? box : el!.getBoundingClientRect();
  }) as [DOMRect, DOMRect];
  return !under(p, q) && !under(q, p);
};

/**
 * Up and down stop at every row: of the elements that way with no row before them, the one that stands least aside.
 * What stands beside has rows of its own (a card's quantity may lie a line lower than the next card's), so the way
 * goes down its own column first and over to another only where that has no more. Where the cone found one (`pick`),
 * what the smallest part with both of them does not hold is passed by: a scrolled list's rows run on behind a button
 * under it.
 */
const nextRow = (focused: HTMLElement, pick: HTMLElement | undefined, others: readonly HTMLElement[], dir: "up" | "down"): HTMLElement | undefined => {
  const part = pick && partOf(focused, pick).parentElement;
  const from = focused.getBoundingClientRect();
  const ahead = (a: DOMRect, b: DOMRect) => (dir === "down" ? under(a, b) : under(b, a));
  const all = boxed(others.filter((el) => !part || part.contains(el))).filter(({ box }) => ahead(from, box));
  const own = all.filter(({ el, box }) => aside(from, box)[0] === 0 || !sideBySide(focused, el));
  const rows = own.length > 0 ? own : all;
  const least = (a: DOMRect, b: DOMRect) => {
    const [[gapA, midA], [gapB, midB]] = [aside(from, a), aside(from, b)];
    return gapA - gapB || midA - midB;
  };
  return rows.filter((b) => rows.every((a) => !ahead(a.box, b.box) || sideBySide(a.el, b.el))).sort((a, b) => least(a.box, b.box))[0]?.el;
};

/** Neighbours in a row may overlap by a pixel's rounding (px). */
const TOUCHING = 1;

/** The nearest of `others` beside `focused` in its own row, to its left or its right. */
const besideInRow = (focused: HTMLElement, others: readonly HTMLElement[], dir: "left" | "right"): HTMLElement | undefined => {
  const from = focused.getBoundingClientRect();
  const gap = (b: DOMRect) => (dir === "right" ? b.left - from.right : from.left - b.right);
  return boxed(others)
    .filter(({ box }) => gap(box) > -TOUCHING && !under(from, box) && !under(box, from))
    .sort((a, b) => gap(a.box) - gap(b.box))[0]?.el;
};

/**
 * Left and right step a slider, so up and down reach what stands beside it in its line too: down its button on the
 * right (a quantity, then "Sell"), up one on the left.
 */
const besideSlider = (focused: HTMLElement, others: readonly HTMLElement[], dir: "up" | "down"): HTMLElement | undefined => {
  if (!isSlider(focused)) return undefined;
  let line = focused.parentElement;
  while (line && !others.some((el) => line!.contains(el))) line = line.parentElement;
  return besideInRow(focused, others.filter((el) => line?.contains(el)), dir === "down" ? "right" : "left");
};

/** Where `dir` goes from `focused` among `others`: along its row, to the next row, else the nearest that way. */
const nextOne = (focused: HTMLElement, others: readonly HTMLElement[], pick: HTMLElement | undefined, dir: Direction): HTMLElement | undefined =>
  (dir === "left" || dir === "right" ? besideInRow(focused, others, dir) : (besideSlider(focused, others, dir) ?? nextRow(focused, pick, others, dir))) ?? pick;

/**
 * Moves the focus from `focused` to the region's nearest focusable in direction `dir`; with
 * nothing focused in it, to the one marked `data-pad-first` or the first. A part of the region
 * that walks its own items (the inventory grid) hands the move here at its edge.
 */
export const moveFocus = (region: HTMLElement, focused: HTMLElement | null, dir: Direction): void => {
  const items = focusables(region);
  if (items.length === 0) return;
  if (!focused || !region.contains(focused) || focused === region) {
    (region.querySelector<HTMLElement>("[data-pad-first]") ?? items[0])?.focus();
    return;
  }
  const from = centre(focused);
  const others = items.filter((el) => el !== focused && !focused.contains(el) && !scrolledAway(el, focused));
  const boxes = others.map(centre);
  // A page laid out without boxes (every centre the same): the next or previous in order.
  if (boxes.every((b) => b.x === from.x && b.y === from.y)) {
    const step = dir === "down" || dir === "right" ? 1 : -1;
    const at = items.indexOf(focused);
    (at < 0 ? undefined : items[at + step])?.focus();
    return;
  }
  nextOne(focused, others, others[nearestInDirection(from, boxes, dir)], dir)?.focus();
};

/** Focuses where the first arrow would: the region on top's `data-pad-first`, else its first button. */
export const focusPanelStart = (): void => {
  const region = activeRegion();
  if (region) moveFocus(region, null, "down");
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

/** Is a text field being typed in? Its arrows move the caret. */
const typing = (el: Element | null): boolean => el instanceof HTMLInputElement && (el.type === "text" || el.type === "search" || el.type === "number");

export const useScreenNav = (): void => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const region = activeRegion();
      if (!region) return;
      const focused = document.activeElement;
      const inside = focused instanceof HTMLElement && region.contains(focused) && focused !== region;
      // A part with keys of its own (the inventory grid) has the focus: the keys are its.
      const own = inside ? focused.closest("[data-own-keys]") : null;
      if (own && region.contains(own)) return;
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
      if (focusables(region).length === 0) return;
      e.preventDefault();
      moveFocus(region, inside ? focused : null, dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
};
