// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Locale } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type MapVm, type UiIntents, type UiState, type UiStore, createUiStore, formatNumber, patchUi } from "../src";
import { BreachPanel } from "../src/breach/breach-panel";
import { AbilityWidget } from "../src/hud/ability-widget";
import { DashIcon } from "../src/hud/body-hud";
import { Minimap } from "../src/hud/minimap";
import { UiContext } from "../src/use-ui";

/** Decimals on the HUD and in the breach with the language's own separator (G-1962): "1,2" in Polish, "1.2" in English. */

const mount = (node: React.ReactNode, state: Partial<UiState>): UiStore => {
  const store = createUiStore({ screen: "playing", ...state });
  const intents = new Proxy({}, { get: () => vi.fn() }) as UiIntents;
  render(<UiContext.Provider value={{ store, intents }}>{node}</UiContext.Provider>);
  return store;
};

const speak = (store: UiStore, locale: Locale) => act(() => patchUi(store, { settings: { ...store.getState().settings, locale } }));

/** What `read` gives in English, then in Polish. */
const both = (store: UiStore, read: () => string | null | undefined): (string | null | undefined)[] =>
  (["en", "pl"] as const).map((locale) => {
    speak(store, locale);
    return read();
  });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MAP: MapVm = { bounds: { x: 0, z: 0, w: 400, d: 400 }, blocks: [], streets: [] };

describe("decimals in the player's language (G-1962)", () => {
  it("writes the kilometres of the route, and whole metres under one", () => {
    const store = mount(<Minimap />, { map: MAP, mapPlayer: { x: 0, z: 0, yaw: 0 } });
    const length = (metres: number) => {
      act(() => patchUi(store, { mapRoute: { points: [0, 0, metres, 0], length: metres, to: "quest" } }));
      return both(store, () => screen.getByTestId("minimap-route-length").textContent);
    };
    expect(length(1240)).toEqual(["1.2 km", "1,2 km"]);
    expect(length(1000)).toEqual(["1.0 km", "1,0 km"]);
    expect(length(999)).toEqual(["999 m", "999 m"]);
  });

  it("writes the dash's cooldown, on the icon and for the screen reader", () => {
    const store = mount(<DashIcon />, { dash: { cooldown: 1.3, total: 2 } });
    const dash = () => screen.getByTestId("dash");
    expect(both(store, () => dash().textContent)).toEqual(["1.3 s", "1,3 s"]);
    expect(both(store, () => dash().getAttribute("aria-label"))).toEqual(["Dash in 1.3 s", "Zryw za 1,3 s"]);
    act(() => patchUi(store, { dash: { cooldown: 1, total: 2 } }));
    expect(both(store, () => dash().textContent)).toEqual(["1.0 s", "1,0 s"]);
  });

  it("writes the seconds an implant still works", () => {
    const store = mount(<AbilityWidget />, { ability: { name: "Sandevistan", activeTime: 2.5, cooldown: 0, cooldownTotal: 20 } });
    expect(both(store, () => document.querySelector(".gear__state")?.textContent)).toEqual(["2.5 s", "2,5 s"]);
  });

  it("writes the breach's clock", () => {
    vi.useFakeTimers();
    const store = mount(<BreachPanel rng={() => 0.4} />, { breach: { terminalKey: "crane", daemons: ["icepick", "datamine"] } });
    fireEvent.click(screen.getByTestId("breach-cell-0-0"));
    act(() => vi.advanceTimersByTime(300));
    expect(both(store, () => screen.getByTestId("breach-timer").textContent)).toEqual(["29.7 s", "29,7 s"]);
  });
});

describe("formatNumber", () => {
  it("builds one format per language and options, however often a clock on the HUD asks", () => {
    const built = vi.spyOn(Intl, "NumberFormat");
    // Options no panel uses, so the formats are not there from an earlier test.
    const text = (locale: Locale, n: number) => formatNumber(locale, n, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    for (let n = 0; n < 50; n++) {
      text("pl", n);
      text("en", n);
    }
    expect(built).toHaveBeenCalledTimes(2);
    expect([text("pl", 1.5), text("en", 1.5)]).toEqual(["1,500", "1.500"]);
    expect([formatNumber("pl", 12345.5), formatNumber("en", 12345.5)]).toEqual(["12\u00a0345,5", "12,345.5"]);
    expect([formatNumber("pl", 1234), formatNumber("pl", 1234, { useGrouping: true })]).toEqual(["1234", "1\u00a0234"]);
  });
});
