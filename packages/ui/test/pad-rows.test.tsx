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

/** A window of `html`, each named element (its text, else its id) at its place, what holds them round them; where an arrow goes, and all they reach from `start`. */
const layOut = (html: string, places: Readonly<Record<string, Place>>) => {
  const region = document.createElement("div");
  region.innerHTML = html;
  document.body.append(region);
  const name = (el: Element | null) => el?.textContent || el?.id || "";
  const all = new Map([...region.querySelectorAll<HTMLElement>("button, input")].map((el) => [name(el), el]));
  for (const [n, el] of all) put(el, places[n]!);
  for (const part of [region, ...region.querySelectorAll("div, ul, li, p")]) {
    const held = [...all].filter(([, el]) => part.contains(el)).map(([n]) => places[n]!);
    const ends = (side: number) => held.map((p) => p[side]!);
    if (held.length > 0) put(part, [Math.min(...ends(0)), Math.min(...ends(1)), Math.max(...ends(2)), Math.max(...ends(3))]);
  }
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
  it("goes on in its own, however far aside, and over to the other only from its end", () => {
    const { go } = inventory();
    expect(go("cell", "down")).toBe("sort");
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

describe("cards side by side, their quantities on uneven lines (G-2048)", () => {
  /** Each card a list item of what it holds, down it; `$` marks a quantity. */
  const cards = (held: readonly (readonly string[])[], places: Readonly<Record<string, Place>>, tabs: readonly string[] = [], foot: readonly string[] = []) =>
    layOut(
      `<div>${buttons(...tabs)}</div><ul>${held.map((c) => `<li>${c.map((n) => (n.startsWith("$") ? `<input id="${n}" type="range"/>` : buttons(n))).join("")}</li>`).join("")}</ul><div>${buttons(...foot)}</div>`,
      places,
    );

  // The Mori clinic at 1920 × 1080 in English: a description a line longer puts the quantity some 10 px lower.
  const clinic = () =>
    cards(
      [["650"], ["900"], ["1100"], ["500"], ["950"], ["1150"], ["800"], ["$90", "90"], ["$30", "30"], ["$70", "70"], ["$450", "450"]],
      {
        buy: [496, 34, 556, 74], implants: [566, 34, 670, 74], sell: [676, 34, 743, 74],
        650: [515, 294, 706, 331], 900: [748, 294, 939, 331], 1100: [981, 294, 1172, 331], 500: [1214, 294, 1405, 331],
        950: [515, 614, 706, 651], 1150: [748, 614, 939, 651], 800: [981, 614, 1172, 651], $90: [1216, 530, 1363, 546], 90: [1214, 614, 1405, 651],
        $30: [517, 860, 664, 876], 30: [515, 954, 706, 991], $70: [750, 870, 897, 886], 70: [748, 954, 939, 991], $450: [983, 880, 1130, 896], 450: [981, 954, 1172, 991],
        talk: [500, 1020, 611, 1057], leave: [621, 1020, 773, 1057],
      },
      ["buy", "implants", "sell"],
      ["talk", "leave"],
    );

  it("down stays in its column, and with none under it goes to the nearest one", () => {
    const { go } = clinic();
    expect(["950", "1150", "800", "500", "90"].map((n) => go(n, "down"))).toEqual(["$30", "$70", "$450", "$90", "$450"]);
  });
  it("up stays in it too, from a quantity lower than the one beside it", () => {
    const { go } = clinic();
    expect(["$30", "$70", "$450", "$90", "90"].map((n) => go(n, "up"))).toEqual(["950", "1150", "800", "500", "$90"]);
  });
  it("everything is reached", () => {
    const window = clinic();
    expect(window.reached("buy")).toEqual(window.names);
  });

  it("down from a tab goes to the card under it (the yatai, 854 × 480)", () => {
    const { go } = cards(
      [["$35", "35"], ["$10", "10"], ["$40", "40"]],
      { buy: [12, 37, 72, 77], $35: [33, 280, 225, 296], 35: [31, 354, 267, 391], $10: [311, 270, 503, 286], 10: [309, 354, 545, 391], $40: [589, 280, 781, 296], 40: [587, 354, 823, 391] },
      ["buy"],
    );
    expect([go("buy", "down"), go("$35", "up"), go("$40", "up"), go("$35", "down")]).toEqual(["$35", "buy", "buy", "35"]);
  });

  it("holds for a quantity whole lines lower or higher than its neighbour's, one over the other in each card", () => {
    const { go } = cards(
      [["a", "$a", "a2"], ["b", "$b", "b2"]],
      { a: [0, 0, 100, 40], $a: [0, 60, 100, 76], a2: [0, 100, 100, 140], b: [120, 0, 220, 40], $b: [120, 160, 220, 176], b2: [120, 200, 220, 240], end: [120, 260, 220, 300] },
      [],
      ["end"],
    );
    expect(["b", "$b", "b2"].map((n) => go(n, "down"))).toEqual(["$b", "b2", "end"]);
    expect(["end", "b2", "$b"].map((n) => go(n, "up"))).toEqual(["b2", "$b", "b"]);
    expect(["a", "$a", "a2"].map((n) => go(n, "down"))).toEqual(["$a", "a2", "end"]);
  });
});

describe("a list scrolled behind the button under it (the credits)", () => {
  it("goes on down the list, not to the button that lies over its next line", () => {
    const { region, go } = layOut(`<div><div id="list">${buttons("line", "next")}</div>${buttons("back")}</div>`, { line: [124, 271, 189, 287], next: [124, 319, 260, 335], back: [160, 296, 480, 312] });
    put(region.querySelector("#list")!, [124, 40, 544, 292]);
    expect(go("line", "down")).toBe("next");
  });
});

describe("a sheet over the end of a list (the inventory, 667 × 375)", () => {
  it("its button over the list's column is reached from the list, though the two stand side by side", () => {
    const { go } = layOut(`<div>${buttons("filter", "cell", "sort")}</div><div>${buttons("close", "drop")}</div>`, {
      filter: [604, 10, 659, 50], cell: [491, 107, 543, 159], sort: [569, 337, 659, 369], close: [611, 61, 655, 105], drop: [326, 314, 606, 362],
    });
    expect([go("sort", "up"), go("close", "down")]).toEqual(["close", "sort"]);
  });
});

describe("left and right", () => {
  it("take the nearest in the row, whatever comes first in the window", () => {
    const { go } = layOut(buttons("a", "b", "c", "d"), { a: [0, 0, 40, 40], b: [50, 0, 90, 40], c: [100, 0, 140, 40], d: [150, 0, 190, 40] });
    expect([go("c", "left"), go("d", "left"), go("a", "right"), go("b", "right")]).toEqual(["b", "c", "b", "c"]);
    const back = layOut(buttons("d", "c", "b", "a"), { a: [0, 0, 40, 40], b: [50, 0, 90, 40], c: [100, 0, 140, 40], d: [150, 0, 190, 40] });
    expect([back.go("a", "right"), back.go("d", "left")]).toEqual(["b", "c"]);
  });
  it("with none in the row, go to the nearest that way", () => {
    const { go } = layOut(buttons("a", "b"), { a: [0, 0, 100, 40], b: [300, 60, 400, 100] });
    expect([go("a", "right"), go("b", "left")]).toEqual(["b", "a"]);
  });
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

describe("a wide button over a row", () => {
  it("goes to the one under its middle, not the first one under it", () => {
    const { go } = layOut(buttons("wide", "left", "mid", "right"), { wide: [0, 0, 300, 40], left: [0, 60, 90, 100], mid: [100, 60, 190, 100], right: [200, 60, 300, 100] });
    expect(go("wide", "down")).toBe("mid");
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
