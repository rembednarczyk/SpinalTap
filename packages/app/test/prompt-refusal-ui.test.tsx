// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import { type DomainEvents, EventBus } from "@seki/core";
import { CARRY_PROMPT, DOOR_LOCKED_PROMPT, DROP_PROMPT, EXIT_CAR_PROMPT, EXIT_SHUT_PROMPT, GRAB_PROMPT, NO_ROOM_PROMPT, SEARCH_PROMPT } from "@seki/sim";
import { DEFAULT_SETTINGS, GameUi, type UiIntents, createUiStore } from "@seki/ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { presentPrompt } from "../src/presenters/prompt";
import { contentText } from "../src/content-text";

/**
 * A prompt that says why the key does nothing (no room to get out, to put a body down, a door on a code) names no key,
 * and a phone gets its words with no "Use" button to press for nothing (G-2171). What the key does keeps both.
 */

const REFUSED = [EXIT_SHUT_PROMPT, NO_ROOM_PROMPT, DOOR_LOCKED_PROMPT];
const ACTIONS = [EXIT_CAR_PROMPT, CARRY_PROMPT, DROP_PROMPT, SEARCH_PROMPT, GRAB_PROMPT, "prompt.door.force", "prompt.closed.oyaji"];

const mount = (locale: "en" | "pl", touch: boolean) => {
  const bus = new EventBus<DomainEvents>();
  const ui = createUiStore({ screen: "playing", settings: { ...DEFAULT_SETTINGS, locale } });
  presentPrompt({ bus, ui } as never);
  const pad = { setStick: vi.fn(), look: vi.fn(), press: vi.fn(), release: vi.fn(), reset: vi.fn(), selectWeaponSlot: vi.fn() };
  render(<GameUi store={ui} intents={new Proxy({}, { get: () => vi.fn() }) as UiIntents} touch={touch ? pad : undefined} />);
  return (prompt: string | null) => act(() => bus.emit("InteractionFocusChanged", { targetId: null, prompt }));
};
const main = () => screen.getByTestId("prompt-main");

/** The interface's own rules for a touch screen, as the page loads them. */
const TOUCH_CSS = readFileSync(join(import.meta.dirname, "../../ui/src/wave2.css"), "utf8");

afterEach(() => {
  cleanup();
  document.head.querySelector("style")?.remove();
  vi.useRealTimers();
});

describe.each(["en", "pl"] as const)("the prompt's key (G-2171, %s)", (locale) => {
  it("is not before a refusal, and is before every action, also right after one", () => {
    const focus = mount(locale, false);
    for (const key of REFUSED) {
      focus(key);
      expect(main().querySelector("kbd"), key).toBeNull();
      expect(main().textContent?.trim(), key).toBe(contentText(locale, key));
      for (const action of ACTIONS) {
        focus(action);
        expect(main().querySelector("kbd")?.textContent, action).toBe("E");
      }
    }
  });

  it("is not a phone's \"Use\" button: it goes at once, the words stay on the HUD, and nothing of them lingers", () => {
    vi.useFakeTimers();
    document.head.append(Object.assign(document.createElement("style"), { textContent: TOUCH_CSS }));
    const focus = mount(locale, true);
    const shown = () => getComputedStyle(screen.getByTestId("prompt")).display !== "none";
    for (const key of REFUSED) {
      focus(EXIT_CAR_PROMPT);
      expect(screen.getByTestId("touch-use").textContent).toContain(contentText(locale, EXIT_CAR_PROMPT));
      expect([screen.getByTestId("prompt").className, shown()]).toEqual(["hud__prompt", false]);
      focus(key);
      expect(screen.queryByTestId("touch-use"), key).toBeNull();
      expect(main().textContent?.trim()).toBe(contentText(locale, key));
      expect(screen.getByTestId("prompt").className).toContain("hud__prompt--refused");
      expect(shown(), `${key} on the screen`).toBe(true);
      focus(null);
      expect(screen.queryByTestId("touch-use"), `${key}, gone`).toBeNull();
      expect(screen.queryByTestId("prompt")).toBeNull();
    }
    // An action's button still stays 0.6 s past its target.
    focus(EXIT_CAR_PROMPT);
    focus(null);
    act(() => vi.advanceTimersByTime(599));
    expect(screen.getByTestId("touch-use").textContent).toContain(contentText(locale, EXIT_CAR_PROMPT));
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId("touch-use")).toBeNull();
  });
});
