// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ContractDebriefVm, GameUi, type UiIntents, type UiState, createUiStore, patchUi } from "../src";

/** G-2019: the job's card closes itself after 15 s in sight. Its time stands while something hides it and goes on from there. */

const SHOWN = 15_000;
const card: ContractDebriefVm = { contractId: "c2", title: "Eliminacja", fixer: "Kaito", badges: [], rank: "B", reward: 600, bonus: 0, styleBonus: 0, seconds: 95 };

let store: ReturnType<typeof createUiStore>;
beforeEach(() => {
  vi.useFakeTimers();
  store = createUiStore({ screen: "playing", debrief: card });
  const intents = new Proxy({} as UiIntents, { get: (_t, k) => (k === "dismissDebrief" ? () => patchUi(store, { debrief: null }) : vi.fn()) });
  render(<GameUi store={store} intents={intents} />);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const set = (patch: Partial<UiState>) => act(() => patchUi(store, patch));
const up = () => store.getState().debrief !== null;

const HIDDEN: readonly [string, Partial<UiState>, Partial<UiState>][] = [
  ["a window (the wait, the phone, a shop)", { controlBlocked: true }, { controlBlocked: false }],
  ["the pause", { screen: "paused" }, { screen: "playing" }],
  ["the character menu", { controlBlocked: true, characterTab: "inventory" }, { controlBlocked: false, characterTab: null }],
  ["a conversation", { controlBlocked: true, dialogue: { lines: [], choices: [], ended: false } }, { controlBlocked: false, dialogue: null }],
];

describe("the time of the job's card (G-2019)", () => {
  it("in sight all along it closes after 15 s, not before", () => {
    pass(SHOWN - 1);
    expect(up()).toBe(true);
    pass(1);
    expect(up()).toBe(false);
  });

  it.each(HIDDEN)("%s stops it, and it goes on from there", (_, hide, back) => {
    pass(10_000);
    set(hide);
    pass(60_000);
    expect(up()).toBe(true);
    set(back);
    expect(screen.getByTestId("debrief")).toBeTruthy();
    pass(SHOWN - 10_000 - 1);
    expect(up()).toBe(true);
    pass(1);
    expect(up()).toBe(false);
  });

  it("hidden twice it still has 15 s in sight altogether", () => {
    for (let i = 0; i < 2; i++) {
      pass(5_000);
      set({ controlBlocked: true });
      pass(20_000);
      set({ controlBlocked: false });
    }
    pass(4_999);
    expect(up()).toBe(true);
    pass(1);
    expect(up()).toBe(false);
  });

  it("a page in the background (a phone that switched apps) stops it, and it goes on from there", () => {
    const seen = vi.spyOn(document, "visibilityState", "get");
    const page = (state: DocumentVisibilityState) => {
      seen.mockReturnValue(state);
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    };
    try {
      pass(10_000);
      page("hidden");
      pass(60_000);
      expect(up()).toBe(true);
      page("visible");
      pass(SHOWN - 10_000 - 1);
      expect(up()).toBe(true);
      pass(1);
      expect(up()).toBe(false);
    } finally {
      seen.mockRestore();
    }
  });

  it("the metro ride leaves the card in sight, and its time runs", () => {
    set({ controlBlocked: true, metroRide: { line: "M1", fromName: "Brama Krakowska", toName: "Doki", progress: 0.5, caption: null } });
    pass(SHOWN);
    expect(up()).toBe(false);
  });

  it("another job's card has its own 15 s", () => {
    pass(10_000);
    set({ debrief: { ...card, contractId: "c3" } });
    pass(SHOWN - 1);
    expect(up()).toBe(true);
    pass(1);
    expect(up()).toBe(false);
  });
});
