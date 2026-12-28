// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, createUiStore } from "../src";
import { moveFocus } from "../src/menus/use-screen-nav";

/**
 * Up and down stop at every row and the arrows reach everything (G-2048, G-2165): jsdom lays nothing out, so the
 * places are those Chromium gave the same windows (left, top, right, bottom in px).
 */

type Place = readonly [left: number, top: number, right: number, bottom: number];
type Dir = "up" | "down" | "left" | "right";

const put = (el: Element, [left, top, right, bottom]: Place) => {
  el.getBoundingClientRect = () => ({ left, top, right, bottom, width: right - left, height: bottom - top }) as DOMRect;
};

/** A window of `html`, each named element (its text, else its id) at its place; where an arrow goes, and all they reach from `start`. */
const layOut = (html: string, places: Readonly<Record<string, Place>>) => {
  const region = document.createElement("div");
  region.innerHTML = html;
  document.body.append(region);
  const name = (el: Element | null) => el?.textContent || el?.id || "";
  const all = new Map([...region.querySelectorAll<HTMLElement>("button, input")].map((el) => [name(el), el]));
  for (const [n, el] of all) put(el, places[n]!);
  const go = (from: string, dir: Dir): string => {
    const el = all.get(from)!;
    el.focus();
    moveFocus(region, el, dir);
    return name(document.activeElement);
  };
  const reached = (start: string): string[] => {
    const seen = new Set([start]);
    // A slider takes left and right for itself.
    for (const at of seen) for (const dir of ["up", "down", ...(all.get(at)!.matches("input") ? [] : ["left", "right"])] as Dir[]) seen.add(go(at, dir));
    return [...seen].sort();
  };
  return { region, go, reached, names: [...all.keys()].sort() };
};

const buttons = (...names: string[]) => names.map((n) => `<button>${n}</button>`).join("");

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("the settings on a phone, 667 × 375, a change waiting for a reload (G-2048)", () => {
  const settings = () =>
    layOut(
      `<div class="settings"><div>${buttons("general", "mouse", "touch", "keys", "access")}</div><div>
        <div>${buttons("en", "pl")}</div><div>${buttons("high", "medium", "low")}</div><div>${buttons("usual", "lighter")}</div>
        <div data-pad-row id="note">${buttons("reload")}</div><input id="resolution" type="range"/></div></div>`,
      {
        general: [131, 0, 198, 29], mouse: [208, 0, 321, 29], touch: [327, 0, 422, 29], keys: [428, 0, 507, 29], access: [135, 35, 231, 64],
        en: [259, 83, 328, 112], pl: [334, 83, 395, 112], high: [259, 130, 332, 159], medium: [338, 130, 410, 159], low: [416, 130, 475, 159],
        usual: [259, 171, 328, 200], lighter: [334, 171, 404, 200], reload: [135, 280, 327, 319], resolution: [261, 344, 462, 360],
      },
    );

  it("goes down from a tab at the left to the first row, not past it", () => {
    const { region, go } = settings();
    put(region.querySelector("#note")!, [124, 260, 544, 330]);
    expect(go("access", "down")).toBe("en");
    expect([go("general", "down"), go("mouse", "down"), go("keys", "down")]).toEqual(["access", "access", "access"]);
  });

  it("goes row by row both ways, to what stands least aside in each", () => {
    const { region, go } = settings();
    put(region.querySelector("#note")!, [124, 260, 544, 330]);
    const walk = (from: string, dir: Dir, n: number) => Array.from({ length: n }, () => (from = go(from, dir)));
    expect(walk("low", "down", 4)).toEqual(["lighter", "reload", "resolution", "resolution"]);
    expect(walk("resolution", "up", 5)).toEqual(["reload", "usual", "high", "en", "access"]);
  });
});

describe("two columns of a window", () => {
  // The inventory at 854 × 480: the slots, one over the other with a gap, and the bag beside them with its sorting between.
  const inventory = () =>
    layOut(`<div>${buttons("legs", "side")}</div><div><div>${buttons("cell")}</div>${buttons("sort")}</div>`, {
      legs: [8, 181, 158, 237], side: [100, 658, 265, 714], cell: [404, 111, 476, 183], sort: [772, 429, 876, 461],
    });
  it("goes down a column past what stands between in the other", () => {
    expect(inventory().go("legs", "down")).toBe("side");
    expect(inventory().go("side", "up")).toBe("legs");
  });
  it("goes over to the other where its own has nothing within reach", () => {
    const { go } = inventory();
    expect(go("cell", "down")).toBe("legs");
    expect(go("sort", "down")).toBe("side");
    expect(go("side", "down")).toBe("side");
  });
});

describe("a shop's lines, a quantity beside its button (854 × 480)", () => {
  it("everything is reached: a slider takes left and right, so down goes on to the button on its right", () => {
    const shop = layOut(
      `<div>${buttons("buy tab", "sell tab")}</div><ul><li>${buttons("smg")}</li><li><input id="qty" type="range"/>${buttons("sell", "all")}</li><li><input id="qty2" type="range"/>${buttons("sell2", "all2")}</li></ul><div>${buttons("talk", "leave")}</div>`,
      {
        "buy tab": [16, 0, 77, 40], "sell tab": [86, 0, 192, 40], smg: [681, 135, 825, 175], qty: [490, 211, 619, 227], sell: [673, 199, 825, 239], all: [29, 245, 177, 285],
        qty2: [490, 321, 619, 337], sell2: [673, 309, 825, 349], all2: [29, 355, 183, 395], talk: [16, 420, 199, 457], leave: [209, 420, 388, 457],
      },
    );
    expect(shop.reached("buy tab")).toEqual(shop.names);
    expect([shop.go("qty2", "down"), shop.go("sell2", "down"), shop.go("qty2", "up")]).toEqual(["sell2", "all2", "all"]);
  });
  it("up reaches a button on its left, and another line's are none of its own", () => {
    const { go } = layOut(`<div>${buttons("above")}</div><div><p>${buttons("less")}<input id="qty" type="range"/></p><p>${buttons("other")}</p></div>${buttons("below")}`, {
      above: [100, 0, 200, 40], less: [0, 60, 40, 100], qty: [100, 72, 200, 88], other: [300, 60, 400, 100], below: [100, 120, 200, 160],
    });
    expect([go("qty", "up"), go("qty", "down")]).toEqual(["less", "below"]);
  });
});

describe("left and right", () => {
  it("go along the row, not to a nearer middle in the next one (the credits, 667 × 375)", () => {
    const { go } = layOut(buttons("sirens", "cc0", "car sounds", "cc0 b"), { sirens: [124, 24, 246, 40], cc0: [329, 24, 367, 40], "car sounds": [124, 48, 318, 64], "cc0 b": [415, 48, 453, 64] });
    expect([go("sirens", "right"), go("cc0", "left"), go("car sounds", "right"), go("cc0 b", "left")]).toEqual(["cc0", "sirens", "cc0 b", "car sounds"]);
  });
  it("take neighbours that overlap by half a pixel, not by two", () => {
    for (const [over, to] of [[0.5, "b"], [2, "c"]] as const) {
      const { region, go } = layOut(buttons("a", "b", "c"), { a: [0, 0, 100, 40], b: [100 - over, 0, 160, 40], c: [170, 0, 230, 40] });
      expect(go("a", "right"), `${over} px`).toBe(to);
      region.remove();
    }
  });
  it("a box is in the row while the middle of either is beside the other", () => {
    for (const [top, to] of [[18, "low"], [22, "far"]] as const) {
      const { region, go } = layOut(buttons("a", "low", "far"), { a: [0, 0, 100, 40], low: [110, top + 2, 150, top + 42], far: [300, 0, 340, 40] });
      expect(go("a", "right"), `${top} px lower`).toBe(to);
      expect(go("a", "down"), `${top} px lower`).toBe(top === 22 ? "low" : "a");
      region.remove();
    }
  });
});

describe("a tall box beside a low one", () => {
  it("is in its row from either, though the middle of one is past the other", () => {
    const { go } = layOut(buttons("tall", "low", "next"), { tall: [0, 0, 60, 200], low: [80, 150, 120, 190], next: [0, 220, 60, 260] });
    expect([go("tall", "right"), go("low", "left"), go("tall", "down")]).toEqual(["low", "tall", "next"]);
    const high = layOut(buttons("small", "long"), { small: [0, 0, 60, 40], long: [70, 10, 100, 210] });
    expect([high.go("small", "right"), high.go("long", "left")]).toEqual(["long", "small"]);
  });
});

describe("an element the styles hide", () => {
  it("is in no row: its empty box stands in the page's corner, over the list scrolled past it", () => {
    const { go } = layOut(buttons("up", "hidden", "from", "right"), { up: [40, -60, 100, -20], hidden: [0, 0, 0, 0], from: [40, 10, 100, 50], right: [200, -8, 260, 32] });
    expect([go("from", "up"), go("right", "left")]).toEqual(["up", "from"]);
  });
});

describe("Breach on a desktop, 1280 × 720 (G-2165)", () => {
  it("down from any cell of the top row goes to the buttons under the matrix, and up comes back", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const cell = /^breach-cell-(\d)-(\d)$/.exec(this.dataset.testid ?? "");
      const [left, top, width, height] = cell
        ? [320 + Number(cell[2]) * 56, 244 + Number(cell[1]) * 50, 52, 46]
        : this.classList.contains("breach__btn--ghost") ? [890, 502, 70, 44] : this.classList.contains("breach__btn") ? [686, 502, 194, 44] : [0, 0, 0, 0];
      return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
    });
    const intents = new Proxy({}, { get: () => () => undefined }) as UiIntents;
    render(<GameUi store={createUiStore({ screen: "playing", controlBlocked: true, breach: { terminalKey: "crane", daemons: ["icepick"] } })} intents={intents} />);
    const press = (code: string) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: code, code, bubbles: true, cancelable: true })));
    const cells = [...document.querySelectorAll<HTMLButtonElement>(".breach__cell--legal")];
    expect(cells.length).toBeGreaterThan(3);
    const auto = document.querySelector(".breach__btn");
    for (const c of cells) {
      c.focus();
      press("ArrowDown");
      expect(document.activeElement, c.dataset.testid).toBe(auto);
    }
    press("ArrowUp");
    expect(document.activeElement).toBe(cells.at(-1));
  });
});
