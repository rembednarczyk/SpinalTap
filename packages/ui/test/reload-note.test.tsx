// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, GameUi, type SettingsVm, type UiIntents, createUiStore } from "../src";

/** G-2047: the note of a setting that waits for a reload stands under it, in sight at once on a phone too. */

const scrolled = vi.fn();
beforeEach(() => {
  scrolled.mockClear();
  Element.prototype.scrollIntoView = function (this: Element, how) {
    scrolled((this as HTMLElement).dataset.testid, how);
  };
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

const openSettings = (reloadNeeded = false) => {
  const store = createUiStore({ screen: "paused", settings: DEFAULT_SETTINGS, reloadNeeded });
  const intents = new Proxy({}, { get: () => vi.fn() }) as UiIntents;
  render(<GameUi store={store} intents={intents} />);
  fireEvent.click(screen.getByText("Settings"));
  /** The app's answer to a change: the setting, and whether it waits for a reload. */
  const change = (patch: Partial<SettingsVm>, needed = true) => act(() => store.setState((s) => ({ settings: { ...s.settings, ...patch }, reloadNeeded: needed })));
  return { change };
};
const note = () => screen.queryByTestId("settings-reload");
const IN_SIGHT = ["settings-reload", { block: "nearest" }];

describe("the note of a setting that waits for a reload (G-2047)", () => {
  it.each([
    ["the graphics quality", { quality: "low" }],
    ["the character textures", { characterTextures: "light" }],
  ] as const)("%s: right under both rows, scrolled in at the change", (_, patch) => {
    const { change } = openSettings();
    expect(note()).toBeNull();
    change(patch);
    const before = note()!.previousElementSibling!;
    expect(before.textContent).toBe("Lighter textures look the same and take less memory.");
    expect(before.previousElementSibling!.querySelector("[role=radiogroup]")!.getAttribute("aria-label")).toBe("Character textures");
    expect(note()!.querySelector("button")!.disabled).toBe(false);
    expect(scrolled.mock.calls).toEqual([IN_SIGHT]);
  });

  it("a second change brings it back in sight; any other setting leaves the list where it is", () => {
    const { change } = openSettings();
    change({ quality: "low" });
    change({ volume: 0.3 });
    expect(scrolled).toHaveBeenCalledTimes(1);
    change({ quality: "medium" });
    expect(scrolled.mock.calls).toEqual([IN_SIGHT, IN_SIGHT]);
  });

  it("back at what the page started with, the note goes", () => {
    const { change } = openSettings();
    change({ quality: "low" });
    change({ quality: DEFAULT_SETTINGS.quality }, false);
    expect(note()).toBeNull();
    expect(scrolled).toHaveBeenCalledTimes(1);
  });

  it("opened with a change still waiting, the list starts at its top; the other tabs have the note too, once", () => {
    openSettings(true);
    expect(note()).not.toBeNull();
    for (const tab of screen.getAllByRole("tab")) {
      fireEvent.click(tab);
      expect(screen.getAllByTestId("settings-reload")).toHaveLength(1);
    }
    expect(scrolled).not.toHaveBeenCalled();
  });
});
