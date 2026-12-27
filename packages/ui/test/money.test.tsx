// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "@seki/core";
import { type UiIntents, type UiState, type UiStore, createUiStore, money, moneyDelta, patchUi } from "../src";
import { CrimeCard } from "../src/citymap/crime-layer";
import { Hud } from "../src/hud/hud";
import { Toasts } from "../src/hud/toasts";
import { LootPanel } from "../src/loot/loot-panel";
import { UiContext } from "../src/use-ui";

/**
 * The city's money is the zloty (G-2023): the number first, then "zł", in both languages. The
 * space between them is a no-break one, so a narrow panel never leaves the sign alone on a line.
 */

const mount = (node: React.ReactNode, state: Partial<UiState> = {}): UiStore => {
  const store = createUiStore({ screen: "playing", ...state });
  const intents = new Proxy({}, { get: () => vi.fn() }) as UiIntents;
  render(<UiContext.Provider value={{ store, intents }}>{node}</UiContext.Provider>);
  return store;
};

const speak = (store: UiStore, locale: Locale) => act(() => patchUi(store, { settings: { ...store.getState().settings, locale } }));

afterEach(cleanup);

describe("money (G-2023)", () => {
  it("groups thousands as the language does and keeps the sign after the number, unbroken", () => {
    expect([999, 1000, 1240, 12345].map((n) => money("pl", n))).toEqual(["999\u00a0zł", "1\u00a0000\u00a0zł", "1\u00a0240\u00a0zł", "12\u00a0345\u00a0zł"]);
    expect([999, 1000, 1240, 12345].map((n) => money("en", n))).toEqual(["999\u00a0zł", "1,000\u00a0zł", "1,240\u00a0zł", "12,345\u00a0zł"]);
  });

  it("writes what came in with a plus and what went out with a minus, nothing at zero", () => {
    expect([24, 0, -300].map((n) => moneyDelta("pl", n))).toEqual(["+24\u00a0zł", "0\u00a0zł", "−300\u00a0zł"]);
    expect(moneyDelta("en", -1500)).toBe("−1,500\u00a0zł");
  });

  it("shows the wallet on the HUD in the language of the settings, not always the Polish one (G-1884), the sign apart in its colour", () => {
    const store = mount(<Hud />, { eddies: 1240 });
    expect(screen.getByTestId("eddies").textContent).toBe("1,240\u00a0zł");
    expect(screen.getByTestId("eddies").querySelector(".hud__currency")?.textContent).toBe("zł");
    speak(store, "pl");
    expect(screen.getByTestId("eddies").textContent).toBe("1\u00a0240\u00a0zł");
  });

  it("marks a money toast with zł, for the eye only: the text already says it aloud", () => {
    mount(<Toasts />, { toasts: [{ id: 1, kind: "money", title: "Transfer", text: "+24\u00a0zł" }] });
    expect(document.querySelector(".toast__icon")?.textContent).toBe("zł");
    expect(document.querySelector(".toast__icon")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("lists money in a bag as an amount, not as a thing times a number", () => {
    mount(<LootPanel />, { loot: { key: "loot:guard", owner: "ganger", lines: [{ index: 0, kind: "eddies", label: "zł", qty: 17, rarity: null }] } });
    expect(screen.getByTestId("loot-line").querySelector(".loot__name")?.textContent).toBe("17\u00a0zł");
    expect(screen.getByTestId("loot-line").querySelector(".loot__qty")?.textContent).toBe("");
  });

  it("says what Tessen pays for a crime as an amount", () => {
    const crime = { id: "crime:1", x: 0, z: 0, kind: "mugging" as const, near: true, reward: 1180, tracked: false };
    const store = mount(<CrimeCard crime={crime} onClose={() => {}} />);
    expect(document.querySelector(".crime-card__text")?.textContent).toBe("Tessen pays 1,180\u00a0zł");
    speak(store, "pl");
    expect(document.querySelector(".crime-card__text")?.textContent).toBe("Tessen płaci 1\u00a0180\u00a0zł");
  });
});
