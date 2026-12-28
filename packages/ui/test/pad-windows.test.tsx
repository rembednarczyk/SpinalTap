// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type MapVm, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { METRO_LAYER, kioskVm } from "./metro-fixture";

/**
 * The arrows and the pad in the windows that had none (G-2170): the phone and the character screen's sheet, progress,
 * journal and map, by the way the other windows go (`useScreenNav`). jsdom lays nothing out, so an arrow goes to the next
 * button in order; the ways over a real layout are the browser's to check.
 */

const mount = (state: Partial<UiState>) => {
  const fns: Record<string, ReturnType<typeof vi.fn>> = {};
  const intents = new Proxy({}, { get: (_, k: string) => (fns[k] ??= vi.fn()) }) as UiIntents;
  const store = createUiStore({ screen: "playing", ...state });
  render(<GameUi store={store} intents={intents} />);
  return { store, fns };
};
const press = (code: string) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: code, code, bubbles: true, cancelable: true })));
const focused = () => document.activeElement as HTMLElement;

const message = (from: string) => ({ id: `${from}1`, from, contact: from, kind: "sms", priority: "normal", time: "21:00", lines: [{ text: "Hej" }] });
const PHONE = { threads: ["Kaito", "Ren"].map((n) => ({ from: n, contact: n, unread: 0, messages: [message(n)] })), unread: 0 } as unknown as UiState["phone"];
const quest = (id: string, status: string) => ({ id, kind: "side", title: id, status, tracked: false, pinned: false, steps: [] });
const JOURNAL = { quests: [quest("one", "active"), quest("two", "active"), quest("old", "completed")], memories: [] } as unknown as UiState["journal"];
const MAP = { ground: [], bounds: { x: 0, z: 0, w: 100, d: 100 }, blocks: [], water: [], surfaces: [], buildings: [], labels: [], metro: METRO_LAYER, places: [{ name: "Old Town", x: 40, z: 0 }] } as unknown as MapVm;

/** Each window: how it is up, its element, and where the first arrow goes. */
const WINDOWS: readonly (readonly [string, Partial<UiState>, string, () => HTMLElement])[] = [
  ["the phone", { phoneOpen: true, phone: PHONE }, "phone", () => screen.getByRole("tab", { name: /Kaito/ })],
  ["the phone with no messages", { phoneOpen: true }, "phone", () => screen.getByTestId("radio-off")],
  ["the sheet with points to spend", { characterTab: "sheet", perkPoints: 1 }, "character-panel", () => screen.getByRole("button", { name: "Spend in Progress" })],
  ["the progress", { characterTab: "progress", attributePoints: 1 }, "progress-tab", () => screen.getByTestId("attribute-tree-might")],
  ["the journal", { characterTab: "journal", journal: JOURNAL }, "journal", () => screen.getByRole("tab", { name: /Active/ })],
  ["the map", { characterTab: "map", map: MAP, mapWaypoint: { x: 1, z: 1 } }, "city-map", () => screen.getByRole("button", { name: "Zoom in" })],
];

afterEach(cleanup);

describe.each(WINDOWS)("the arrows and the pad in %s (G-2170)", (_, state, id, start) => {
  it("start in a place that makes sense and reach every button; Escape and B close it", () => {
    const { fns, store } = mount(state);
    const all = [...screen.getByTestId(id).querySelectorAll<HTMLElement>("button")];
    expect(screen.getByTestId(id).contains(focused())).toBe(false);
    press("ArrowDown");
    expect(focused()).toBe(start());
    const seen = new Set([focused()]);
    for (const dir of ["ArrowDown", "ArrowUp"]) for (let i = 0; i < 2 * all.length; i++) {
      press(dir);
      seen.add(focused());
    }
    expect(all.filter((b) => !seen.has(b)).map((b) => b.textContent)).toEqual([]);
    press("Escape");
    if (id === "phone") expect(fns.closePhone).toHaveBeenCalledTimes(1);
    else expect(store.getState().characterTab).toBeNull();
  });
});

describe("the pad's A in them (G-2170)", () => {
  it("shows another thread, whose contact the arrows then start at", () => {
    mount({ phoneOpen: true, phone: PHONE });
    press("ArrowDown");
    press("ArrowDown");
    press("Enter");
    expect(focused()).toBe(screen.getByRole("tab", { name: /Ren/ }));
    expect(screen.getByTestId("phone-thread").textContent).toContain("Ren");
    act(() => focused().blur());
    press("ArrowDown");
    expect(focused()).toBe(screen.getByRole("tab", { name: /Ren/ }));
  });

  it("turns the journal's lists and follows a job, the focus on its button after the list changed", () => {
    const { fns, store } = mount({ characterTab: "journal", journal: JOURNAL });
    for (const code of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"]) press(code);
    expect(focused()).toBe(screen.getByTestId("journal-track-one"));
    press("Enter");
    expect(fns.trackQuest).toHaveBeenCalledWith("one");
    const pinned = { ...JOURNAL, quests: [{ ...JOURNAL.quests[1]! }, { ...JOURNAL.quests[0]!, tracked: true, pinned: true }, JOURNAL.quests[2]!] };
    act(() => patchUi(store, { journal: pinned }));
    expect(focused()).toBe(screen.getByTestId("journal-untrack-one"));
    act(() => screen.getByRole("tab", { name: /Completed/ }).focus());
    press("Enter");
    expect(screen.queryByTestId("journal-quest-old")).not.toBeNull();
  });

  it("goes on in the tab the brackets turn to", () => {
    mount({ characterTab: "journal", journal: JOURNAL, map: MAP });
    press("ArrowDown");
    press("BracketRight");
    press("ArrowDown");
    expect(focused()).toBe(screen.getByRole("button", { name: "Zoom in" }));
  });
});

/** Gives every button left its place in a column of its own order, 50 px apart. */
const inColumn = (id: string) =>
  [...screen.getByTestId(id).querySelectorAll<HTMLElement>("button")].forEach((b, i) => {
    b.getBoundingClientRect = () => ({ left: 0, right: 40, width: 40, top: i * 50, bottom: i * 50 + 20, height: 20 }) as DOMRect;
  });
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r))));

describe("the focus when its button goes (G-2170)", () => {
  it("goes to the nearest one left once the last point is spent, and an Enter still held presses nothing there", async () => {
    const { store } = mount({ characterTab: "progress", attributePoints: 1 });
    inColumn("progress-tab");
    const raise = screen.getAllByRole("button", { name: /^Raise/ })[1]!;
    act(() => raise.focus());
    act(() => patchUi(store, { attributePoints: 0 }));
    await settle();
    expect(raise.isConnected).toBe(false);
    // Second in the list: its attribute stood right over its button.
    expect(focused()).toBe(screen.getByTestId("attributes").querySelectorAll(".progress__attr-pick")[1]);
    const enter = (repeat: boolean) => {
      fireEvent.keyDown(focused(), { key: "Enter", code: "Enter", repeat });
      return focused().getAttribute("aria-pressed");
    };
    expect([enter(true), enter(false)]).toEqual(["false", "true"]);
  });

  it("stays in the map's tools when the waypoint's own goes", async () => {
    const { store } = mount({ characterTab: "map", map: MAP, mapWaypoint: { x: 1, z: 1 } });
    act(() => screen.getByTestId("citymap-clear-waypoint").focus());
    act(() => patchUi(store, { mapWaypoint: null }));
    await settle();
    expect(screen.getByTestId("city-map").contains(focused())).toBe(true);
  });

  it("is left where the player put it as her button went", async () => {
    const { store } = mount({ characterTab: "map", map: MAP, mapWaypoint: { x: 1, z: 1 } });
    act(() => screen.getByTestId("citymap-clear-waypoint").focus());
    const close = screen.getByRole("button", { name: "Close the character menu" });
    act(() => {
      close.focus();
      patchUi(store, { mapWaypoint: null });
    });
    await settle();
    expect(focused()).toBe(close);
  });

  it("is not taken from where the player put it, nor brought back once she left the button", async () => {
    for (const leave of [() => focused().blur(), () => screen.getByRole("button", { name: "Close the character menu" }).focus()]) {
      const { store } = mount({ characterTab: "map", map: MAP, mapWaypoint: { x: 1, z: 1 } });
      act(() => screen.getByTestId("citymap-clear-waypoint").focus());
      act(leave);
      await settle();
      const at = focused();
      act(() => patchUi(store, { mapWaypoint: null }));
      await settle();
      expect(focused()).toBe(at);
      cleanup();
    }
  });
});

describe("the metro kiosk's own arrows (ADR-0071)", () => {
  it("choose the destination as before, and past the list's ends scroll what is under and over it (G-2170)", () => {
    const { fns, store } = mount({ metroMap: kioskVm("shinsekai", "targ") });
    const text = screen.getByTestId("metro-scroll");
    Object.defineProperties(text, { clientHeight: { value: 100 }, scrollHeight: { value: 400 } });
    press("ArrowDown");
    expect(fns.selectMetroStop).toHaveBeenLastCalledWith("doki");
    expect(text.scrollTop).toBe(0);
    act(() => patchUi(store, { metroMap: kioskVm("shinsekai", "doki") }));
    press("ArrowDown");
    expect(fns.selectMetroStop).toHaveBeenCalledTimes(1);
    expect(text.scrollTop).toBe(50);
    act(() => patchUi(store, { metroMap: kioskVm("shinsekai", "kanal") }));
    press("ArrowUp");
    expect(text.scrollTop).toBe(0);
  });
});
