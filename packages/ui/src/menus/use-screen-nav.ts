import { useEffect } from "react";
import { useUi } from "../use-ui";
import { SCROLLER, inSight, pastStep, scrollStep, scrollsOn } from "./pad-scroll";

/**
 * Arrow keys move the focus over the buttons of the screen on top (title, pause, settings, saves,
 * death) to the nearest one in that direction, as console UIs move it with the D-pad (spatial
 * navigation, W3C CSS Spatial Navigation Level 1 draft). Enter sent by the pad (ADR-0107: a
 * synthetic, untrusted key, which the browser gives no default action) clicks the focused one.
 * A screen that reads the arrows itself (the wait window, the end screen) is marked
 * `data-own-keys` and left alone. With no screen up, a panel marked `data-pad-nav` (the shop, the
 * loot, the phone, the character screen's tabs and the sheets over them, ADR-0107 stage 3) takes the arrows the same way; the
 * last one in the document wins, so a sheet over its tab takes them first. A button alone in a row
 * as wide as the list, marked `data-pad-row`, stands in every column of it: up and down stop there
 * whatever side it is on (G-2047). A list that scrolls inside the screen, marked `data-pad-list`, is
 * entered at what it shows: its other items have places too, over whatever stands around it. Text that scrolls
 * (`data-pad-scroll`, `pad-scroll.ts`) is read by up and down on the way to the next button (G-2170).
 * Up and down miss no row (`nextRow`, G-2048, G-2165). A notice drawn over every window (`data-over-windows`, the city's
 * new map) stands over the top of the one the arrows walk, wherever it is drawn: up from its first row comes to the notice,
 * down goes back in. With no window up the arrows are the game's (G-2182). A window with arrows of its own hands over the
 * one that has nothing to do there (`toNotice`, G-2191).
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

/** Is `el` scrolled out of a list or a text (`data-pad-list`, `data-pad-scroll`) that `focused` is outside of? Inside it the focus brings it in. */
const scrolledAway = (el: Element, focused: Element): boolean => {
  const list = el.parentElement?.closest(`[data-pad-list], ${SCROLLER}`);
  if (!list || (list !== focused && list.contains(focused))) return false;
  return !inSight(el, list);
};

/** Text that scrolls is a stop of its own while it shows no button to stop at. */
const isStop = (el: HTMLElement): boolean =>
  !el.matches(SCROLLER) || ((scrollsOn(el, "down") || scrollsOn(el, "up")) && ![...el.querySelectorAll(FOCUSABLE)].some((b) => inSight(b, el)));

/** The region's buttons, fields and texts the arrows go over. */
const focusables = (region: HTMLElement): HTMLElement[] => [...region.querySelectorAll<HTMLElement>(`${FOCUSABLE}, ${SCROLLER}`)].filter(isStop);

/** The buttons of the notices over every window. */
const overWindows = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-over-windows]")].flatMap(focusables);

/** Where `toNotice` came from. */
let cameFrom: Element | null = null;

/**
 * From a window with arrows of its own to the notice over it: by the one with nothing (more) to do there (G-2191).
 * False with no notice up: the arrow is the window's.
 */
export const toNotice = (): boolean => {
  const notice = overWindows()[0];
  if (!notice) return false;
  if (document.activeElement !== notice) cameFrom = document.activeElement;
  notice.focus();
  return true;
};

/** Back into that window, to what had the focus there; with nothing focused its keys are its own again. */
const fromNotice = (notice: HTMLElement): void => {
  notice.blur();
  if (cameFrom instanceof HTMLElement && cameFrom.isConnected && cameFrom !== document.body) cameFrom.focus();
  cameFrom = null;
};

const PRESS = new Set(["Enter", "NumpadEnter", "Space"]);

/**
 * The keys of a focused notice, before any window hears them: it is pressed, not the answer or the wait under it.
 * With the controls `taken` the arrows are its too, else the next press would be for a button the player has left.
 */
const onNoticeKey = (e: KeyboardEvent, taken: boolean): void => {
  const notice = overWindows().find((el) => el === document.activeElement);
  if (!notice) return;
  if (PRESS.has(e.code)) {
    e.stopImmediatePropagation();
    if (e.isTrusted) return;
    e.preventDefault();
    notice.click();
  } else if (taken && DIRECTIONS[e.code] && !activeRegion()) {
    e.stopImmediatePropagation();
    e.preventDefault();
    if (DIRECTIONS[e.code] === "down") fromNotice(notice);
  }
};

/** Is `el` in the region, or in a notice over it? */
const inReach = (region: HTMLElement, el: HTMLElement): boolean => region.contains(el) || overWindows().includes(el);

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
 * row over or under what is in the other, however their lines lie.
 */
const sideBySide = (a: HTMLElement, b: HTMLElement): boolean => {
  const [p, q] = [partOf(a, b).getBoundingClientRect(), partOf(b, a).getBoundingClientRect()];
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

/** The first arrow of a window: to the one marked `data-pad-first` or the first; a text it comes to moves on at once. */
const enter = (region: HTMLElement, first: HTMLElement | undefined, dir: Direction): void => {
  const to = region.querySelector<HTMLElement>("[data-pad-first]") ?? first;
  to?.focus();
  if (to?.matches(SCROLLER) && (dir === "up" || dir === "down")) scrollStep(to, dir);
};

/**
 * Moves the focus from `focused` to the region's nearest focusable in direction `dir`; with
 * nothing focused in it, to where it starts (`enter`). A part of the region
 * that walks its own items (the inventory grid) hands the move here at its edge. In a text that scrolls up and down
 * read on while the next button is farther than a step: `native`, that is left to the browser. False when it is, and
 * with nothing to go over.
 */
export const moveFocus = (region: HTMLElement, focused: HTMLElement | null, dir: Direction, native = false): boolean => {
  const items = focusables(region);
  const notice = overWindows()[0];
  if (focused && focused === notice) {
    if (dir === "down" && items[0]) enter(region, items[0], dir);
    else if (dir === "down") notice.blur();
    return true;
  }
  if (!focused || !region.contains(focused) || focused === region) {
    const first = items[0] ?? notice;
    enter(region, first, dir);
    return first !== undefined;
  }
  const text = focused.closest<HTMLElement>(SCROLLER);
  const to = target(items, focused, dir, text);
  if (text && (dir === "up" || dir === "down") && (!to || !text.contains(to) || pastStep(to, text, dir)) && scrollsOn(text, dir)) {
    if (!native) scrollStep(text, dir);
    return !native;
  }
  (to ?? (dir === "up" ? notice : undefined))?.focus();
  return items.length > 0;
};

/** Where the arrow goes from `focused` among the region's `items`, `text` the one it stands in; undefined when nothing is that way. */
const target = (items: readonly HTMLElement[], focused: HTMLElement, dir: Direction, text: HTMLElement | null): HTMLElement | undefined => {
  const at = centre(focused);
  // A page laid out without boxes (every centre the same): the next or previous in order.
  if (items.every((el) => centre(el).x === at.x && centre(el).y === at.y)) {
    const i = items.indexOf(focused);
    return i < 0 ? undefined : items[i + (dir === "down" || dir === "right" ? 1 : -1)];
  }
  const nearest = (from: HTMLElement, among: readonly HTMLElement[]): HTMLElement | undefined => {
    const others = among.filter((el) => !el.contains(from) && !from.contains(el) && !scrolledAway(el, from));
    return nextOne(from, others, others[nearestInDirection(centre(from), others.map(centre), dir)], dir);
  };
  if (!text) return nearest(focused, items);
  const inside = items.filter((el) => el !== text && text.contains(el));
  if (dir === "up" || dir === "down") {
    // From the text itself to what it shows by now.
    const shown = inside.filter((el) => inSight(el, text));
    const next = focused === text ? (dir === "down" ? shown[0] : shown.at(-1)) : nearest(focused, inside);
    if (next) return next;
  }
  // Out of the text: from the button while it is in view, else from the text, as the button's place is under or over what stands round it.
  return focused !== text && inSight(focused, text) ? nearest(focused, items) : nearest(text, items);
};

/** Focuses the region's stop whose middle is the nearest to `box`'s. */
export const focusNearest = (region: HTMLElement, box: DOMRect): void => {
  const far = (el: HTMLElement) => {
    const at = centre(el);
    return Math.hypot(at.x - box.left - box.width / 2, at.y - box.top - box.height / 2);
  };
  focusables(region)
    .map((el) => ({ el, d: far(el) }))
    .sort((a, b) => a.d - b.d)[0]
    ?.el.focus();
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
  const taken = useUi((s) => s.controlBlocked || s.screen !== "playing");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onNoticeKey(e, taken);
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [taken]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const region = activeRegion();
      if (!region) return;
      const focused = document.activeElement;
      const inside = focused instanceof HTMLElement && inReach(region, focused) && focused !== region;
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
      if (moveFocus(region, inside ? focused : null, dir, e.isTrusted)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
};
