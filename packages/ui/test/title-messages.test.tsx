// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type Screen, type UiIntents, createUiStore, patchUi, pushToast } from "../src";

/** The messages without the HUD (G-1989): the title and the loading screen show them, one column for every screen. */

const intents = (): UiIntents => new Proxy({}, { get: () => vi.fn() }) as UiIntents;
const FAILED = { kind: "system", title: "Couldn't load the game", text: "" } as const;

const mount = (at: Screen) => {
  const store = createUiStore({ screen: at });
  const { container } = render(<GameUi store={store} intents={intents()} />);
  const region = () => container.querySelector(".toasts")!;
  return { store, container, region };
};

afterEach(cleanup);

describe("messages on the title and the loading screen (G-1989)", () => {
  it.each(["title", "loading"] as const)("%s: in a region a screen reader follows, there before the message, over the screen", (at) => {
    const { store, container, region } = mount(at);
    const before = region();
    expect(before.getAttribute("aria-live")).toBe("polite");
    act(() => void pushToast(store, FAILED));
    expect(region()).toBe(before);
    expect(before.textContent).toContain(FAILED.title);
    expect(container.querySelectorAll(".toasts")).toHaveLength(1);
    expect(before.closest(".toast-layer--bare")).not.toBeNull();
    expect(before.classList).toContain("toasts--bare");
  });

  it("from the title into the game the message is the same one, not a second", () => {
    const { store, region } = mount("title");
    act(() => void pushToast(store, FAILED));
    const toast = screen.getByText(FAILED.title);
    for (const at of ["loading", "playing", "paused", "dead", "title"] as const) {
      act(() => patchUi(store, { screen: at }));
      expect(screen.getByText(FAILED.title)).toBe(toast);
    }
    act(() => patchUi(store, { screen: "playing" }));
    expect(region().classList).not.toContain("toasts--bare");
    expect(region().closest(".toast-layer--bare")).toBeNull();
  });

  it("a job's card left up in the game gone to the title does not cut the message there to its newest line", () => {
    const { store, region } = mount("title");
    act(() => patchUi(store, { debrief: { contractId: "c1", title: "", fixer: "", badges: [], rank: null, reward: 0, bonus: 0, styleBonus: 0, seconds: null } }));
    expect(region().classList).not.toContain("toasts--brief");
  });
});
