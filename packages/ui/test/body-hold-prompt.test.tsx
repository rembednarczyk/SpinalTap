// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, type UiState, createUiStore, patchUi } from "../src";

/**
 * A body with loot in it (ADR-0119 E3): a press of the interact key searches it, a hold picks it up.
 * The hold has its own part of the prompt, and its own line on the touch "Use" button, whose prompt
 * line is cut at the pill's width.
 */

const intents = (): UiIntents => new Proxy({}, { get: () => vi.fn() }) as UiIntents;

const mount = (state: Partial<UiState> = {}, touch = false) => {
  const store = createUiStore({ screen: "playing", ...state });
  const pad = { setStick: vi.fn(), look: vi.fn(), press: vi.fn(), release: vi.fn(), reset: vi.fn(), selectWeaponSlot: vi.fn() };
  render(<GameUi store={store} intents={intents()} touch={touch ? pad : undefined} />);
  return { store };
};

afterEach(() => cleanup());

describe("the hold on a body's prompt (ADR-0119 E3)", () => {
  it("says what the hold does next to the search, with the same key, on a computer", () => {
    const { store } = mount();
    act(() => patchUi(store, { prompt: "Search the body", promptLong: "Hold: pick up" }));
    expect(screen.getByTestId("prompt").textContent).toBe("E Search the body · E Hold: pick up");
    act(() => patchUi(store, { prompt: null }));
    expect(screen.queryByTestId("prompt-long")).toBeNull();
  });

  it("says it on its own line of the touch Use button, under the prompt", () => {
    const { store } = mount({}, true);
    act(() => patchUi(store, { prompt: "Przeszukaj ciało", promptLong: "Przytrzymaj: podnieś" }));
    const long = screen.getByTestId("touch-use-long");
    expect(long.textContent).toBe("Przytrzymaj: podnieś");
    expect(long.previousElementSibling?.textContent).toBe("Przeszukaj ciało");
    act(() => patchUi(store, { prompt: "Pick up", promptLong: null }));
    expect(screen.queryByTestId("touch-use-long")).toBeNull();
  });
});
