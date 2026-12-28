/*
 * What scrolls in a window the arrows walk, marked `data-pad-scroll` (the journal, the sheet, the perks, a thread of the
 * phone; G-2170): most of it is text with no button to stop at, and the pad's arrows have no scrolling of the browser's.
 */

export const SCROLLER = "[data-pad-scroll]";

/** The part of what is in view that one arrow of the pad scrolls by: the rest stays as the place to read on from. */
const STEP = 1 / 2;

/** Rounding of a scroll position (px): this near its end it is at it. */
const ROUNDING = 1;

/** Is there more of `el` that way? */
export const scrollsOn = (el: Element, dir: "up" | "down"): boolean =>
  dir === "up" ? el.scrollTop > ROUNDING : el.scrollHeight - el.clientHeight - el.scrollTop > ROUNDING;

export const scrollStep = (el: Element, dir: "up" | "down"): void => {
  el.scrollTop += (dir === "down" ? 1 : -1) * el.clientHeight * STEP;
};

/** Is `el`'s middle in what `scroller` shows? */
export const inSight = (el: Element, scroller: Element): boolean => {
  const { top, bottom } = scroller.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const y = r.top + r.height / 2;
  return y >= top && y <= bottom;
};

/** Would `el` still stick out of what `scroller` shows after a step that way? The text on the way to it is read first. */
export const pastStep = (el: Element, scroller: Element, dir: "up" | "down"): boolean => {
  const [r, s] = [el.getBoundingClientRect(), scroller.getBoundingClientRect()];
  return (dir === "down" ? r.bottom - s.bottom : s.top - r.top) > s.height * STEP;
};
