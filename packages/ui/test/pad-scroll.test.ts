// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { moveFocus } from "../src/menus/use-screen-nav";

/**
 * Text that scrolls in a window (`data-pad-scroll`, G-2170) is read by up and down on the way to the next button. jsdom
 * lays nothing out: a text shows `VIEW` px from `TOP` down, and what is in it stands where the scroll leaves it.
 */

const [TOP, VIEW] = [100, 200];
type Box = readonly [left: number, top: number, width: number, height: number];

const rect = ([x, y, width, height]: Box) => ({ left: x, top: y, width, height, right: x + width, bottom: y + height }) as DOMRect;
const put = (el: Element, box: () => Box) => void (el.getBoundingClientRect = () => rect(box()));

/** A text `long` px, buttons in it at their tops from its start; one button beside it to the left, one over it, one under it. */
const win = (long: number, inside: Readonly<Record<string, number>>) => {
  const region = document.createElement("div");
  region.innerHTML = `<button>over</button><button>left</button><div data-pad-scroll tabindex="0" id="text">${Object.keys(inside).map((n) => `<button>${n}</button>`).join("")}</div><button>under</button>`;
  document.body.append(region);
  const text = region.querySelector<HTMLElement>("#text")!;
  let top = 0;
  Object.defineProperties(text, {
    clientHeight: { value: VIEW },
    scrollHeight: { value: long },
    scrollTop: { get: () => top, set: (v: number) => void (top = Math.max(0, Math.min(long - VIEW, v))) },
  });
  put(region, () => [0, 0, 400, 400]);
  put(text, () => [100, TOP, 200, VIEW]);
  const at: Record<string, Box> = { over: [100, 50, 200, 20], left: [0, 110, 80, 180], under: [100, 350, 200, 20] };
  for (const b of region.querySelectorAll("button")) {
    const own = at[b.textContent!];
    put(b, () => own ?? [100, TOP + inside[b.textContent!]! - top, 200, 20]);
  }
  const el = (n: string) => (n === "text" ? text : [...region.querySelectorAll("button")].find((b) => b.textContent === n)!);
  const name = () => document.activeElement?.id || document.activeElement?.textContent;
  return {
    scrolled: () => top,
    scrollTo: (v: number) => void (top = v),
    /** Where the arrow goes from `from` (null: nothing has the focus) and whether it took the key. */
    go: (from: string | null, dir: "up" | "down" | "left" | "right", native = false) => {
      if (from) el(from).focus();
      else (document.activeElement as HTMLElement | null)?.blur();
      const took = moveFocus(region, from ? el(from) : null, dir, native);
      return [name(), took] as const;
    },
  };
};

afterEach(() => document.body.replaceChildren());

describe("text that scrolls, on the way of the arrows (G-2170)", () => {
  it("with no button in it is a stop of its own: down reads it half a view at a time, then goes on under it, and back", () => {
    const w = win(500, {});
    expect(w.go("over", "down")).toEqual(["text", true]);
    expect(w.go("left", "right")).toEqual(["text", true]);
    const down = [w.go("text", "down")[0], w.scrolled(), w.go("text", "down")[0], w.scrolled(), w.go("text", "down")[0], w.scrolled()];
    expect(down).toEqual(["text", 100, "text", 200, "text", 300]);
    expect(w.go("text", "down")).toEqual(["under", true]);
    expect(w.go("under", "up")).toEqual(["text", true]);
    expect(w.go("text", "left")).toEqual(["left", true]);
    w.go("text", "up");
    expect(w.scrolled()).toBe(200);
  });

  it("that fits is no stop: there is nothing to read on", () => {
    expect(win(VIEW, {}).go("left", "right")).toEqual(["over", true]);
    // A pixel of rounding is no more of it either; two are.
    expect(win(VIEW + 1, {}).go("left", "right")).toEqual(["over", true]);
    expect(win(VIEW + 2, {}).go("left", "right")).toEqual(["text", true]);
  });

  it("a button in it is gone to when it is no farther out of view than a step; before it the text is read", () => {
    // The second one's bottom is 100 px under the view, then 101.
    expect(win(900, { a: 20, b: 280 }).go("a", "down")).toEqual(["b", true]);
    const far = win(900, { a: 20, b: 281 });
    expect(far.go("a", "down")).toEqual(["a", true]);
    expect(far.scrolled()).toBe(100);
    expect(far.go("a", "down")).toEqual(["b", true]);
    // The same up, from b with a over the view.
    const up = win(900, { a: 20, b: 200 });
    up.scrollTo(120);
    expect(up.go("b", "up")).toEqual(["a", true]);
    up.scrollTo(121);
    expect(up.go("b", "up")).toEqual(["b", true]);
    expect(up.scrolled()).toBe(21);
  });

  it("past its last button is read to the end before the way goes on out of it", () => {
    const w = win(420, { a: 20 });
    expect([w.go("a", "down")[0], w.scrolled(), w.go("a", "down")[0], w.scrolled(), w.go("a", "down")[0], w.scrolled()]).toEqual(["a", 100, "a", 200, "a", 220]);
    expect(w.go("a", "down")).toEqual(["under", true]);
    // Sideways nothing scrolls.
    w.scrollTo(0);
    w.go("a", "right");
    expect(w.scrolled()).toBe(0);
  });

  it("the keyboard's own arrows scroll as the browser does: the key is left to it", () => {
    const w = win(500, { a: 20 });
    expect(w.go("a", "down", true)).toEqual(["a", false]);
    expect(w.scrolled()).toBe(0);
    w.scrollTo(300);
    expect(w.go("a", "down", true)).toEqual(["under", true]);
  });

  it("entered from beside it at what it shows: a button in view, else the text, whose first arrow comes to one in view", () => {
    const w = win(900, { a: 20, b: 85, c: 400 });
    expect(w.go("left", "right")).toEqual(["a", true]);
    w.scrollTo(180);
    expect(w.go("left", "right")).toEqual(["text", true]);
    w.scrollTo(250);
    expect(w.go("text", "down")).toEqual(["c", true]);
    w.scrollTo(0);
    expect(w.go("text", "up")).toEqual(["b", true]);
  });

  it("is where a window of text alone starts, and the first arrow reads on at once", () => {
    const region = document.createElement("div");
    region.innerHTML = '<div data-pad-scroll tabindex="0" id="text">a long one</div>';
    document.body.append(region);
    const text = region.firstElementChild as HTMLElement;
    Object.defineProperties(text, { clientHeight: { value: VIEW }, scrollHeight: { value: 500 } });
    expect(moveFocus(region, null, "down")).toBe(true);
    expect(document.activeElement).toBe(text);
    expect(text.scrollTop).toBe(100);
    region.replaceChildren();
    expect(moveFocus(region, null, "down")).toBe(false);
  });
});
