// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type DialogueVm, GameUi, type UiIntents, createUiStore, patchUi } from "../src";
import { HOLD_MS } from "../src/dialogue/use-line-skip";
import { HIT_MS, OPEN_MS } from "../src/glitch/ui-glitch";

const step = (spoken: number, speaking: boolean): DialogueVm => ({
  lines: [
    { speaker: "Kaito", text: "No proszę." },
    { speaker: null, text: "Neon brzęczy." },
    { speaker: "Kaito", text: "Robota czeka." },
  ],
  history: [],
  choices: [
    { index: 0, text: "Biorę robotę.", tone: "main" },
    { index: 1, text: "Nie dziś.", tone: "leave" },
  ],
  ended: false,
  spoken,
  speaking,
});

/** jsdom has no Web Animations: a spy stands in for `Element.animate`. */
let animate: ReturnType<typeof vi.fn>;

beforeEach(() => {
  animate = vi.fn();
  (HTMLElement.prototype as unknown as { animate: unknown }).animate = animate;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (HTMLElement.prototype as unknown as { animate?: unknown }).animate;
});

const mount = (d: DialogueVm, settings: Partial<typeof DEFAULT_SETTINGS> = {}) => {
  const store = createUiStore({ screen: "playing", dialogue: d, settings: { ...DEFAULT_SETTINGS, ...settings } });
  const spies = { choose: vi.fn(), closeDialogue: vi.fn(), skipLine: vi.fn(), skipLines: vi.fn() };
  const intents = new Proxy({} as UiIntents, { get: (_t, k) => (k in spies ? spies[k as keyof typeof spies] : vi.fn()) });
  render(<GameUi store={store} intents={intents} />);
  const layer = () => screen.getByTestId("dialogue");
  /** Bursts on the conversation's layer (the window's own burst as it came up excluded by the caller). */
  const bursts = () => animate.mock.contexts.flatMap((el, i) => (el === layer() ? [(animate.mock.calls[i]?.[1] as KeyframeAnimationOptions).duration] : []));
  return { store, ...spies, layer, bursts };
};

const shown = () => [...document.querySelectorAll(".subs__line")].map((p) => [p.textContent, p.className.includes("--before") ? "before" : p.className.includes("--said") ? "said" : "done"]);

describe("the lines of a step one at a time (ADR-0124 §3)", () => {
  it("shows the lines out so far, the earlier ones dimmed, and no options while one is said", () => {
    mount(step(2, true));
    expect(shown()).toEqual([
      ["KaitoNo proszę.", "before"],
      ["Neon brzęczy.", "said"],
    ]);
    expect(screen.queryByRole("group", { name: "Reply" })).toBeNull();
    expect(screen.getByTestId("dialogue-next").getAttribute("aria-label")).toBe("Next line (hold to skip to the end)");
  });

  it("shows the whole step and the options once it is done, without the way on", () => {
    const { store } = mount(step(2, true));
    act(() => patchUi(store, { dialogue: step(3, false) }));
    expect(shown().map(([, s]) => s)).toEqual(["done", "done", "done"]);
    expect(screen.getByRole("group", { name: "Reply" })).toBeTruthy();
    expect(screen.queryByTestId("dialogue-next")).toBeNull();
  });

  it("names the way on in Polish too", () => {
    mount(step(1, true), { locale: "pl" });
    expect(screen.getByTestId("dialogue-next").textContent).toContain("Dalej");
  });
});

describe("skipping a line (ADR-0124 §4)", () => {
  it("skips one line on E, Enter or Space and picks nothing; digits do nothing while a line is said", () => {
    const { skipLine, skipLines, choose } = mount(step(1, true));
    for (const key of ["e", "Enter", " "]) {
      fireEvent.keyDown(window, { key });
      fireEvent.keyUp(window, { key });
    }
    fireEvent.keyDown(window, { key: "1" });
    expect(skipLine).toHaveBeenCalledTimes(3);
    expect(skipLines).not.toHaveBeenCalled();
    expect(choose).not.toHaveBeenCalled();
  });

  it("skips to the end of the step while the key is held, not when it is let go before", () => {
    vi.useFakeTimers();
    const { skipLine, skipLines } = mount(step(1, true));
    fireEvent.keyDown(window, { key: "e" });
    act(() => vi.advanceTimersByTime(HOLD_MS - 50));
    fireEvent.keyUp(window, { key: "e" });
    act(() => vi.advanceTimersByTime(HOLD_MS));
    expect(skipLines).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "e" });
    // The key's own repeats skip nothing more.
    fireEvent.keyDown(window, { key: "e", repeat: true });
    act(() => vi.advanceTimersByTime(HOLD_MS));
    expect(skipLine).toHaveBeenCalledTimes(2);
    expect(skipLines).toHaveBeenCalledTimes(1);
  });

  it("judges a hold by the events' times when a long frame keeps its timer back", () => {
    vi.useFakeTimers();
    const { skipLine, skipLines } = mount(step(1, true));
    const key = (type: string, at: number) => {
      const e = new KeyboardEvent(type, { key: "e", bubbles: true });
      Object.defineProperty(e, "timeStamp", { value: at });
      act(() => void window.dispatchEvent(e));
    };
    key("keydown", 1000);
    key("keyup", 1000 + HOLD_MS - 1);
    expect(skipLines).not.toHaveBeenCalled();
    key("keydown", 3000);
    key("keyup", 3000 + HOLD_MS);
    act(() => vi.advanceTimersByTime(HOLD_MS * 2));
    expect(skipLine).toHaveBeenCalledTimes(2);
    expect(skipLines).toHaveBeenCalledTimes(1);
  });

  it("skips on a click on the subtitles or the way on, not on the earlier lines' button", () => {
    const { skipLine } = mount({ ...step(1, true), history: [{ speaker: "Kaito", text: "Wcześniej." }] });
    fireEvent.click(screen.getByText("No proszę."));
    fireEvent.click(screen.getByTestId("dialogue-next"));
    fireEvent.click(screen.getByRole("button", { name: "Earlier lines" }));
    expect(skipLine).toHaveBeenCalledTimes(2);
  });

  it("skips to the end on a held finger, and the click that ends the hold skips nothing", () => {
    vi.useFakeTimers();
    const { skipLine, skipLines } = mount(step(1, true));
    const next = screen.getByTestId("dialogue-next");
    fireEvent.pointerDown(next);
    act(() => vi.advanceTimersByTime(HOLD_MS + 10));
    fireEvent.pointerUp(next);
    fireEvent.click(next);
    expect(skipLines).toHaveBeenCalledTimes(1);
    expect(skipLine).not.toHaveBeenCalled();
  });

  it("glitches the conversation's layer on each skip, longer on a skip to the end", async () => {
    vi.useFakeTimers();
    const { bursts } = mount(step(1, true));
    // The window's own burst as it came up arrives with the observer's records first.
    await act(async () => await Promise.resolve());
    const before = bursts().length;
    fireEvent.keyDown(window, { key: "e" });
    fireEvent.keyUp(window, { key: "e" });
    fireEvent.click(screen.getByTestId("dialogue-next"));
    fireEvent.keyDown(window, { key: "e" });
    act(() => vi.advanceTimersByTime(HOLD_MS + 10));
    expect(bursts().slice(before)).toEqual([HIT_MS, HIT_MS, HIT_MS, OPEN_MS]);
  });

  it("does not glitch under Reduce flashes or with the interface glitches off, and still skips", () => {
    for (const settings of [{ reduceFlashes: true }, { uiGlitch: false }]) {
      const { skipLine, bursts } = mount(step(1, true), settings);
      fireEvent.keyDown(window, { key: "e" });
      fireEvent.keyUp(window, { key: "e" });
      expect(skipLine).toHaveBeenCalledTimes(1);
      expect(bursts()).toEqual([]);
      cleanup();
    }
  });

  it("gives the keys back to the wheel once the step is done: E picks the highlighted option", () => {
    const { store, skipLine, choose } = mount(step(3, true));
    act(() => patchUi(store, { dialogue: step(3, false) }));
    fireEvent.keyDown(window, { key: "e" });
    expect(skipLine).not.toHaveBeenCalled();
    expect(choose).toHaveBeenCalledWith(0);
  });
});
