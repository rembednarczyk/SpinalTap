// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GameUi, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { METRO_LAYER, kioskVm } from "./metro-fixture";

/**
 * Tab stays in the window on top (G-2064): from its last stop to its first, never on to the HUD under it (the clock
 * that opens the wait, the journal's line), and closed the window gives the focus back to what had it.
 */

const intents = new Proxy({}, { get: () => () => undefined }) as UiIntents;
/** A game with the clock and a goal on the HUD: two buttons under every window. The app keeps the character menu, Tab's own, shut under one. */
const HUD: Partial<UiState> = { screen: "playing", menusBlocked: true, clock: "14:05", objective: "Porozmawiaj z Kaito", questTitle: "Zlecenie" };
const mount = (state: Partial<UiState>) => {
  const store = createUiStore({ ...HUD, ...state });
  render(<GameUi store={store} intents={intents} />);
  return store;
};

/** Tab as a keyboard sends it, to what has the focus; true when the page took it from the browser. */
const tab = (shiftKey = false, over: KeyboardEventInit = {}): boolean => {
  const e = new KeyboardEvent("keydown", { key: "Tab", code: "Tab", shiftKey, bubbles: true, cancelable: true, ...over });
  act(() => void (document.activeElement ?? document.body).dispatchEvent(e));
  return e.defaultPrevented;
};
const stopsOf = (el: Element) => [...el.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]")].filter((b) => b.tabIndex >= 0);
const clock = () => screen.getByTestId("clock");
const focused = () => document.activeElement;

afterEach(cleanup);

/** 14:05, a clear day ahead. */
const NOW = 14 * 3600 + 300;
const CLEAR = { weather: "clear", until: NOW + 86_400, open: true, sight: 100, hearing: 100 } as const;
const WAIT: Partial<UiState> = { wait: { clockSeconds: NOW, forecast: { spells: [{ weather: "clear", from: NOW, to: NOW + 86_400 }], cover: [], hours: Array.from({ length: 24 }, () => CLEAR) } } };
const WINDOWS: readonly (readonly [string, string, Partial<UiState>, Partial<UiState>])[] = [
  ["the wait", "wait-window", WAIT, { wait: null }],
  ["the end screen", "end-screen", { endScreen: { acts: [], choices: [], level: 5, contracts: 1, memories: 0 } }, { endScreen: null }],
  ["the pause", "pause-menu", { screen: "paused" }, { screen: "playing" }],
  ["death", "death-screen", { screen: "dead" }, { screen: "playing" }],
  ["a shop", "shop", { shopOpen: true, shopId: "oyaji", eddies: 1000 }, { shopOpen: false }],
  ["a bag", "loot", { loot: { key: "loot:1", owner: "ganger", lines: [{ index: 0, kind: "eddies", label: "zł", qty: 17, rarity: null }] } }, { loot: null }],
  ["a terminal", "breach", { breach: { terminalKey: "crane", daemons: ["icepick"] } }, { breach: null }],
  ["the kiosk", "metro-map", { map: { bounds: { x: 1200, z: 150, w: 3000, d: 800 }, blocks: [], streets: [], metro: METRO_LAYER }, metroMap: kioskVm("shinsekai") }, { metroMap: null }],
  ["the phone", "phone", { phoneOpen: true }, { phoneOpen: false }],
];

describe.each(WINDOWS)("Tab in %s (G-2064)", (_, id, up, down) => {
  it("goes round its own stops and back to the clock once it is gone", () => {
    const store = mount({});
    clock().focus();
    act(() => patchUi(store, up));
    const win = screen.getByTestId(id);
    const stops = stopsOf(win);
    expect(stops.length).toBeGreaterThan(0);
    expect(clock().isConnected).toBe(true);
    // From the clock under it, wherever the window itself put no focus.
    if (!win.contains(focused())) {
      expect(tab()).toBe(true);
      expect(focused()).toBe(stops[0]);
    }
    stops[0]!.focus();
    expect(tab(true)).toBe(true);
    expect(focused()).toBe(stops.at(-1));
    expect(tab()).toBe(true);
    expect(focused()).toBe(stops[0]);
    // Between two of its own the browser goes, as it did.
    if (stops.length > 1) {
      expect(tab()).toBe(false);
      stops[1]!.focus();
      expect(tab(true)).toBe(false);
    }
    act(() => patchUi(store, down));
    expect(focused()).toBe(clock());
    expect(tab()).toBe(false);
  });
});

describe("the trap", () => {
  it("gives nothing the focus that nothing had, and leaves one put elsewhere", () => {
    const store = mount(WAIT);
    tab();
    act(() => patchUi(store, { wait: null }));
    expect(focused()).toBe(document.body);
    act(() => patchUi(store, WAIT));
    const journal = document.querySelector<HTMLElement>(".hud__objective-open")!;
    journal.focus();
    act(() => patchUi(store, { wait: null }));
    expect(focused()).toBe(journal);
  });

  it("enters from the end with Shift, and leaves the browser's own shortcuts alone", () => {
    mount(WAIT);
    const stops = stopsOf(screen.getByTestId("wait-window"));
    for (const key of ["ctrlKey", "altKey", "metaKey"]) expect(tab(false, { [key]: true }), key).toBe(false);
    expect(focused()).toBe(document.body);
    expect(tab(true)).toBe(true);
    expect(focused()).toBe(stops.at(-1));
  });

  it("stops at the notice over every window too: the city's new map asks for a reload", () => {
    mount({ ...WAIT, mapUpdated: true });
    const stops = stopsOf(screen.getByTestId("wait-window"));
    const reload = stopsOf(screen.getByTestId("map-updated"))[0];
    stops.at(-1)!.focus();
    for (const [shift, to] of [[false, reload], [false, stops[0]], [true, reload], [true, stops.at(-1)]] as const) {
      expect(tab(shift)).toBe(true);
      expect(focused()).toBe(to);
    }
  });

  it("is the top window's: the kiosk over the phone, then the phone again", () => {
    const kiosk = WINDOWS.find(([, id]) => id === "metro-map")!;
    const store = mount({ phoneOpen: true });
    act(() => patchUi(store, kiosk[2]));
    const inside = (id: string) => screen.getByTestId(id).contains(focused());
    tab();
    expect([inside("metro-map"), inside("phone")]).toEqual([true, false]);
    // On to its next stop the browser goes, with the phone under it silent.
    expect(tab()).toBe(false);
    act(() => patchUi(store, kiosk[3]));
    tab();
    expect(inside("phone")).toBe(true);
  });

  it("passes by what the styles hide", () => {
    mount(WAIT);
    const stops = stopsOf(screen.getByTestId("wait-window"));
    stops.at(-1)!.checkVisibility = () => false;
    stops.at(-2)!.focus();
    expect(tab()).toBe(true);
    expect(focused()).toBe(stops[0]);
  });

  it("leaves Tab to a talk over a breach, and to the character screen, whose key it is", () => {
    const store = mount({ breach: { terminalKey: "crane", daemons: ["icepick"] }, dialogue: { lines: [], choices: [], ended: false } });
    expect(tab()).toBe(false);
    act(() => patchUi(store, { breach: null, dialogue: null, menusBlocked: false }));
    act(() => store.getState().showCharacterTab("inventory"));
    expect(tab()).toBe(true);
    expect(screen.getByTestId("character-screen").className).toContain("cscreen--sheet");
  });
});
