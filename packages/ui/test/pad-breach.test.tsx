// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { mulberry32 } from "@seki/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { BREACH_SECONDS, type BreachCell, generateBreach, isFinished, legalCells, solvedDaemons } from "../src/breach/breach-logic";

/**
 * Breach Protocol on the pad alone and on the keyboard alone (G-1953, ADR-0107 stage E4d): the
 * whole run through `GameUi`, whose arrows and Enter are the ones the pad sends to the window.
 */

const ALL = ["icepick", "datamine", "mass_vulnerability"] as const;

const intents = (): UiIntents & Record<string, ReturnType<typeof vi.fn>> => {
  const spies: Record<string | symbol, ReturnType<typeof vi.fn>> = {};
  return new Proxy(spies, { get: (t, k) => (t[k] ??= vi.fn()) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

/** What `submitBreach` was called with, call by call. */
const sent = (i: UiIntents) => vi.mocked(i.submitBreach).mock.calls;

/** The panel draws its matrix from `Math.random`; the test's twin of the puzzle takes the same seed. */
const mount = (seed = 5, state: Partial<UiState> = {}) => {
  vi.spyOn(Math, "random").mockImplementation(mulberry32(seed));
  const store = createUiStore({ screen: "playing", controlBlocked: true, breach: { terminalKey: "crane", daemons: ALL }, ...state });
  const i = intents();
  render(<GameUi store={store} intents={i} />);
  return { store, i, puzzle: generateBreach(mulberry32(seed), ALL) };
};

/** A key as the app sends the pad's: on the window, untrusted. */
const press = (code: string, repeat = false) => {
  const e = new KeyboardEvent("keydown", { key: code, code, repeat, bubbles: true, cancelable: true });
  act(() => void window.dispatchEvent(e));
  return e;
};

const cell = (c: BreachCell) => screen.getByTestId(`breach-cell-${c.row}-${c.col}`) as HTMLButtonElement;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const focused = () => document.activeElement as HTMLElement;

/**
 * Boxes as `styles.css` lays the panel out (jsdom has none): cells 52×46 px with a 4 px gap and the
 * buttons at the right of the row under a 604 px wide body.
 */
const BUTTONS: Readonly<Record<string, readonly [x: number, w: number]>> = { "Auto-solve (1 daemon)": [296, 190], Disconnect: [496, 108], Finish: [520, 84] };
const box = function (this: HTMLElement): DOMRect {
  const at = /^breach-cell-(\d)-(\d)$/.exec(this.dataset.testid ?? "");
  if (at) return new DOMRect(Number(at[2]) * 56, Number(at[1]) * 50, 52, 46);
  const b = BUTTONS[this.textContent ?? ""];
  return b ? new DOMRect(b[0], 258, b[1], 44) : new DOMRect();
};

beforeEach(() => {
  globalThis.DOMRect ??= class {
    constructor(
      readonly left = 0,
      readonly top = 0,
      readonly width = 0,
      readonly height = 0,
    ) {}
  } as unknown as typeof DOMRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(box);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const;

/** Everything the arrows reach from the focused button, by walking all four of them from each. */
const reachable = (): Set<HTMLElement> => {
  const start = focused();
  const seen = new Set([start]);
  for (const from of seen) {
    for (const arrow of ARROWS) {
      act(() => from.focus());
      press(arrow);
      seen.add(focused());
    }
  }
  act(() => start.focus());
  return seen;
};

/** Walks the focus to `target` with the arrows: the shortest way, found over the buttons the arrows join. */
const walkTo = (target: HTMLElement): void => {
  const start = focused();
  const ways = new Map<HTMLElement, readonly string[]>([[start, []]]);
  for (const [from, way] of ways) {
    for (const arrow of ARROWS) {
      act(() => from.focus());
      press(arrow);
      if (!ways.has(focused())) ways.set(focused(), [...way, arrow]);
    }
  }
  act(() => start.focus());
  const way = ways.get(target);
  expect(way, "a way with the arrows").toBeDefined();
  for (const arrow of way!) press(arrow);
  expect(focused()).toBe(target);
};

describe("Breach Protocol on the pad (G-1953)", () => {
  it("opens with the focus on the first cell allowed, so a stray A neither ends the run nor takes the Auto", () => {
    const { i } = mount();
    expect(focused()).toBe(cell({ row: 0, col: 0 }));
    press("Enter");
    expect(i.submitBreach).not.toHaveBeenCalled();
    expect(cell({ row: 0, col: 0 }).textContent).toBe("[ ]");
  });

  it("plays the winning path to the end with the arrows and A, and sends it with the last A", () => {
    const { i, puzzle } = mount();
    const picks: BreachCell[] = [];
    for (const c of puzzle.solution) {
      if (isFinished(puzzle, picks)) break;
      walkTo(cell(c));
      press("Enter");
      picks.push(c);
      expect(cell(c).disabled).toBe(true);
      expect(i.submitBreach).not.toHaveBeenCalled();
    }
    expect(screen.getByTestId("breach-result").textContent).toContain("ICEpick");
    expect(focused()).toBe(button("Finish"));
    press("Enter");
    expect(sent(i)).toEqual([[["icepick", "datamine", "mass_vulnerability"]]]);
  });

  it("reaches every allowed cell and both buttons, and no other cell, at every pick of every layout", () => {
    for (const seed of [1, 2, 3, 4]) {
      const { puzzle } = mount(seed);
      const picks: BreachCell[] = [];
      while (!isFinished(puzzle, picks)) {
        const want = [...legalCells(puzzle, picks).map(cell), button("Auto-solve (1 daemon)"), button("Disconnect")];
        expect(reachable(), `seed ${seed}, pick ${picks.length}`).toEqual(new Set(want));
        const next = puzzle.solution[picks.length]!;
        fireEvent.click(cell(next));
        picks.push(next);
      }
      cleanup();
      vi.mocked(Math.random).mockRestore();
    }
  });

  it("moves the focus from the cell picked to the nearest allowed one of the new line", () => {
    mount();
    walkTo(cell({ row: 0, col: 2 }));
    press("Enter");
    expect(focused()).toBe(cell({ row: 1, col: 2 }));
    walkTo(cell({ row: 4, col: 2 }));
    press("Enter");
    // Columns 1 and 3 are as near: the first of them.
    expect(focused()).toBe(cell({ row: 4, col: 1 }));
    walkTo(cell({ row: 4, col: 4 }));
    press("Enter");
    // Up the last column: row 3 is beside the pick, row 0 at the far end.
    expect(focused()).toBe(cell({ row: 3, col: 4 }));
  });

  it("puts the focus on Finish when the time runs out, wherever it was", () => {
    vi.useFakeTimers();
    for (const from of ["cell", "Auto-solve (1 daemon)", "Disconnect"]) {
      const { i } = mount();
      press("Enter");
      if (from !== "cell") act(() => button(from).focus());
      act(() => vi.advanceTimersByTime(BREACH_SECONDS * 1000 + 200));
      expect(screen.getByTestId("breach-result").textContent).toContain("Time's up");
      expect(focused(), from).toBe(button("Finish"));
      press("Enter");
      expect(sent(i)).toEqual([[[]]]);
      cleanup();
      vi.mocked(Math.random).mockRestore();
    }
  });

  it("leaves a focus the player put on a button there while the clock runs and a pick is made by touch", () => {
    vi.useFakeTimers();
    mount();
    press("Enter");
    act(() => button("Disconnect").focus());
    act(() => vi.advanceTimersByTime(3000));
    expect(focused()).toBe(button("Disconnect"));
    fireEvent.click(cell({ row: 2, col: 0 }));
    expect(cell({ row: 2, col: 0 }).disabled).toBe(true);
    expect(focused()).toBe(button("Disconnect"));
  });
});

describe("B and Escape in Breach Protocol (G-1953)", () => {
  /** Picks the solution until some daemons are in and some are not; returns those won. */
  const playHalf = (seed: number) => {
    const { i, puzzle } = mount(seed);
    const picks: BreachCell[] = [];
    while (solvedDaemons(puzzle, picks).length === 0) {
      const next = puzzle.solution[picks.length]!;
      fireEvent.click(cell(next));
      picks.push(next);
    }
    expect(isFinished(puzzle, picks)).toBe(false);
    return { i, won: solvedDaemons(puzzle, picks) };
  };

  it("disconnects with what was won so far, as the Disconnect button does", () => {
    const seed = [1, 2, 3, 4, 5, 6, 7, 8].find((s) => {
      const p = generateBreach(mulberry32(s), ALL);
      const at = p.solution.findIndex((_, n) => solvedDaemons(p, p.solution.slice(0, n + 1)).length > 0);
      return !isFinished(p, p.solution.slice(0, at + 1));
    })!;
    const byKey = playHalf(seed);
    expect(press("Escape").defaultPrevented).toBe(true);
    cleanup();
    vi.mocked(Math.random).mockRestore();
    const byButton = playHalf(seed);
    fireEvent.click(button("Disconnect"));
    expect(sent(byKey.i)).toEqual([[byKey.won]]);
    expect(sent(byButton.i)).toEqual(sent(byKey.i));
  });

  it("after the run does what Finish does", () => {
    const { i, puzzle } = mount();
    for (const c of puzzle.solution) if (!screen.queryByTestId("breach-result")) fireEvent.click(cell(c));
    press("Escape");
    expect(sent(i)).toEqual([[["icepick", "datamine", "mass_vulnerability"]]]);
  });

  it("does not close for an Escape held since before it opened, and keeps the held key from what is under it", () => {
    const { i } = mount();
    expect(press("Escape", true).defaultPrevented).toBe(true);
    expect(i.submitBreach).not.toHaveBeenCalled();
    press("Escape");
    expect(i.submitBreach).toHaveBeenCalledTimes(1);
  });

  it("does not take a run of picks from an Enter or a space held down, only from a fresh press", () => {
    mount();
    for (const key of ["Enter", " "]) {
      // The browser presses the focused button unless the key's default action is stopped.
      expect(fireEvent.keyDown(focused(), { key, repeat: true }), `held "${key}"`).toBe(false);
      expect(fireEvent.keyDown(focused(), { key }), `fresh "${key}"`).toBe(true);
    }
    expect(fireEvent.keyDown(focused(), { key: "w", repeat: true })).toBe(true);
  });

  it("leaves its keys to a conversation that came over it, and takes them and the focus back after", () => {
    const { i, store } = mount();
    act(() => patchUi(store, { dialogue: { lines: [], choices: [], ended: false } }));
    const before = focused();
    press("Escape");
    press("ArrowRight");
    press("Enter");
    expect(i.submitBreach).not.toHaveBeenCalled();
    expect(focused()).toBe(before);
    expect(cell({ row: 0, col: 0 }).textContent).not.toBe("[ ]");
    act(() => {
      before.blur();
      patchUi(store, { dialogue: null });
    });
    expect(focused()).toBe(cell({ row: 0, col: 0 }));
    press("Escape");
    expect(i.submitBreach).toHaveBeenCalledTimes(1);
  });
});

describe("Breach Protocol for the mouse and the screen reader", () => {
  it("keeps the dialog, the grid and the names of the cells and buttons", () => {
    mount();
    expect(screen.getByRole("dialog", { name: "Terminal breach" })).toBe(screen.getByTestId("breach"));
    expect(screen.getAllByRole("gridcell")).toHaveLength(25);
    expect(cell({ row: 0, col: 1 }).getAttribute("aria-label")).toMatch(/row 1, column 2/i);
  });
});
