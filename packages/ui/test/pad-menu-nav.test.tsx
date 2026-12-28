// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, type UiState, createUiStore } from "../src";
import { nearestInDirection } from "../src/menus/use-screen-nav";

/** The pad in the menus (ADR-0107): arrows move the focus over a screen's buttons, the pad's Enter clicks, the brackets turn tabs. */

afterEach(cleanup);

const mount = (state: Partial<UiState>) => {
  const fns: Record<string, ReturnType<typeof vi.fn>> = {};
  const intents = new Proxy({}, { get: (_, k: string) => (fns[k] ??= vi.fn()) }) as UiIntents;
  const store = createUiStore(state);
  render(<GameUi store={store} intents={intents} />);
  return { store, fns };
};

/** A key as the app sends the pad's (untrusted, like every event a script dispatches). */
const press = (code: string, key = code) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })));

describe("the pad over the menus (ADR-0107)", () => {
  it("picks the nearest button ahead, down a column before one beside it", () => {
    const from = { x: 100, y: 100 };
    const below = { x: 100, y: 160 };
    const besideLower = { x: 150, y: 130 };
    const above = { x: 100, y: 40 };
    expect(nearestInDirection(from, [besideLower, below, above], "down")).toBe(1);
    expect(nearestInDirection(from, [besideLower, below, above], "up")).toBe(2);
    expect(nearestInDirection(from, [below, above], "right")).toBe(-1);
  });

  it("walks the pause menu with the arrows and confirms with the pad's Enter", () => {
    const { fns } = mount({ screen: "paused" });
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Resume");
    press("ArrowDown");
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Save Game");
    press("ArrowUp");
    press("ArrowUp");
    press("Enter");
    expect(fns.resume).toHaveBeenCalledTimes(1);
  });

  it("steps a focused slider with the pad's left and right", () => {
    const { fns } = mount({ screen: "paused" });
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const slider = document.querySelector<HTMLInputElement>('.screen input[type="range"]');
    expect(slider).not.toBeNull();
    slider?.focus();
    const before = Number(slider?.value);
    press("ArrowLeft");
    // The setting goes to the app; the slider shows what the store gives back.
    // The first slider is the render resolution's: its intent hears the step; the slider shows what the store gives back.
    expect(fns.setRenderResolution).toHaveBeenCalledWith(before - 0.05);
    expect(document.activeElement).toBe(slider);
  });

  it("leaves a screen with keys of its own alone, and turns the character screen's tabs with the brackets", () => {
    mount({ screen: "playing", characterTab: "inventory" });
    press("BracketRight", "]");
    expect(screen.getByTestId("character-screen").className).toContain("cscreen--sheet");
    press("BracketLeft", "[");
    press("BracketLeft", "[");
    expect(screen.getByTestId("character-screen").className).toContain("cscreen--map");
  });
});
