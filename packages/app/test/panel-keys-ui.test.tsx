// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { patchUi } from "@seki/ui";
import { pressPadKey } from "../src/pad-menu-feed";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import { type Game, mountGame, run, unmountGame } from "./game-ui";
import { JOB_CARD, fillBag, openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity } from "./story-helpers";

/*
 * The UI's keys under every panel of the registry, on the real UI and a real session: the UI keeps no
 * list of panels of its own (G-1977), it asks the store, and the app writes there what `panels.ts` says.
 */

const PANELS = Object.keys(PANEL_TRAITS) as PanelId[];

const key = (code: string) => fireEvent.keyDown(document.activeElement ?? window, { code });

const start = (touch = false): Game => {
  const game = mountGame({ seed: 7, touch });
  run(() => game.session.newGame());
  game.step(1);
  fillBag(game.session);
  return game;
};

/** Each panel up alone in one game, and `ask` asked over it; a frame in between, as in the browser. */
const overEach = <T,>(game: Game, ask: (panel: PanelId) => T, panels = PANELS): Partial<Record<PanelId, T>> => {
  const { session } = game;
  const out: Partial<Record<PanelId, T>> = {};
  for (const panel of panels) {
    run(() => openPanel(session, panel));
    run(() => session.render(0));
    expect(session.inControl, `${panel} is up`).toBe(false);
    out[panel] = ask(panel);
    run(() => {
      session["view"].closePanels();
      session["c"].metro.reset();
      session["view"].set("playing");
      session.render(0);
    });
    expect(session.inControl, `${panel} is gone`).toBe(true);
  }
  return out;
};

const answers = (of: (panel: PanelId) => boolean, panels = PANELS): Partial<Record<PanelId, boolean>> => Object.fromEntries(panels.map((p) => [p, of(p)]));

beforeAll(buildCity, CITY_BUILD_MS);
afterEach(unmountGame);

describe("the keys that open something, under every panel (G-1977)", () => {
  it("T opens the phone only where the registry lets it, and closes it", () => {
    const game = start();
    const opened = overEach(game, (panel) => {
      key("KeyT");
      return panel !== "phone" && game.ui.getState().phoneOpen;
    });
    expect(opened).toEqual(answers((p) => p !== "phone" && !PANEL_TRAITS[p].blocksPhone));
    expect(opened.wait).toBe(false);
    key("KeyT");
    expect(game.ui.getState().phoneOpen).toBe(true);
  });

  it.each(["KeyI", "Tab", "KeyK", "KeyJ", "KeyM"])("%s opens the character menu only where the registry lets it", (code) => {
    const game = start();
    const opened = overEach(game, (panel) => {
      key(code);
      return panel !== "character" && game.session.characterScreenOpen;
    });
    expect(opened).toEqual(answers((p) => p !== "character" && !PANEL_TRAITS[p].blocksMenus));
    expect(opened.wait).toBe(false);
    key(code);
    expect(game.session.characterScreenOpen).toBe(true);
  });

  it("over the wait window nothing opens, and Enter waits once, for the window alone", () => {
    const game = start();
    const { session, ui } = game;
    const clock = () => session.sim.clock.seconds;
    const before = clock();
    run(() => session.intents.openWait());
    const closed = { phoneOpen: false, characterTab: null, wait: { clockSeconds: before } };
    // Tab opens nothing either and stops at the window's first button (G-2064), which is what Enter then presses (G-1956).
    key("Tab");
    expect(ui.getState()).toMatchObject(closed);
    const window = screen.getByTestId("wait-window");
    const stop = document.activeElement as HTMLElement;
    expect(stop).toBe(window.querySelector("button:not([disabled])"));
    const hours = screen.getByTestId("wait-hours").textContent;
    key("Enter");
    expect(ui.getState()).toMatchObject(closed);
    expect(screen.getByTestId("wait-hours").textContent).not.toBe(hours);
    key("ArrowLeft");
    expect(screen.getByTestId("wait-hours").textContent).toBe(hours);
    // With nothing of it focused Enter waits.
    stop.blur();
    for (const code of ["KeyT", "KeyI", "KeyK", "KeyJ", "KeyM"]) {
      key(code);
      expect(ui.getState()).toMatchObject(closed);
    }
    key("Enter");
    expect(clock() - before).toBe(3600);
    expect(ui.getState().wait).toBeNull();
    // Gone, it keeps nothing shut and takes no Enter.
    key("KeyT");
    expect(ui.getState().phoneOpen).toBe(true);
    key("Enter");
    expect(clock() - before).toBe(3600);
  });
});

describe("one window at a time (G-1983)", () => {
  it("no key that opens a window opens a second one over any panel", () => {
    const game = start();
    const { session } = game;
    const up = (): PanelId[] => PANELS.filter((p) => session["c"].panels["handles"][p].isOpen());
    const wait = game.ui.getState().controls.find((c) => c.action === "wait")!.codes[0]!;
    const over = overEach(game, (panel) => {
      const second: Record<string, PanelId[]> = {};
      for (const code of ["KeyI", "Tab", "KeyK", "KeyJ", "KeyM", "KeyT", wait]) {
        key(code);
        const others = up().filter((p) => p !== panel);
        if (others.length > 0) second[code] = others;
        // The panel's own key closed it, or the other window stays: from the start for the next key.
        if (others.length > 0 || !up().includes(panel)) {
          run(() => {
            session["view"].closePanels();
            session["c"].metro.reset();
          });
          run(() => openPanel(session, panel));
        }
      }
      return second;
    });
    expect(over).toEqual(Object.fromEntries(PANELS.map((p) => [p, {}])));
  });
});

describe("Enter with a paid job's card on screen (G-1984)", () => {
  it.each(["Enter", "NumpadEnter"])("%s is the panel's over the card, not the card's; over a talk, on the metro and with none up it closes the card", (code) => {
    const game = start();
    const { ui } = game;
    const put = () => run(() => patchUi(ui, { debrief: JOB_CARD }));
    const stays = overEach(game, () => {
      put();
      key(code);
      return ui.getState().debrief !== null;
    });
    // In a conversation the card lies over the panel and takes its keys first (G-1116); the ride is no window.
    expect(stays).toEqual(answers((p) => p !== "dialogue" && p !== "ride"));
    put();
    key(code);
    expect(ui.getState().debrief).toBeNull();
  });

  it("waits the hours in the wait window and leaves the card for the next press", () => {
    const game = start();
    const { session, ui } = game;
    const before = session.sim.clock.seconds;
    run(() => patchUi(ui, { debrief: JOB_CARD }));
    run(() => session.intents.openWait());
    key("Enter");
    expect(session.sim.clock.seconds - before).toBe(3600);
    expect(ui.getState()).toMatchObject({ wait: null, debrief: JOB_CARD });
    key("Enter");
    expect(ui.getState().debrief).toBeNull();
    expect(session.sim.clock.seconds - before).toBe(3600);
  });
});

describe("N under every panel (G-1978)", () => {
  it("leaves the station alone while a panel is up, and tunes the radio with none", () => {
    const game = start();
    const station = () => game.ui.getState().settings.radioStation;
    const was = station();
    const tuned = overEach(game, () => {
      key("KeyN");
      const changed = station() !== was;
      if (changed) run(() => game.session.intents.setRadioStation(was));
      return changed;
    });
    expect(Object.entries(tuned).filter(([, changed]) => changed).map(([panel]) => panel)).toEqual([]);
    key("KeyN");
    expect(station()).not.toBe(was);
  });
});

describe("the touch pad under every panel (G-1978)", () => {
  it("is off the screen while a panel is up, and back after it", () => {
    const game = start(true);
    const pad = () => screen.queryByTestId("touch-controls") !== null;
    expect(pad()).toBe(true);
    expect(overEach(game, pad)).toEqual(answers(() => false));
    expect(pad()).toBe(true);
  });
});

describe("the arrows and the pad come to what stands beside the windows (G-2182)", () => {
  /** A key as the app sends the pad's. */
  const pad = (code: string) => run(() => pressPadKey(code, code));
  /** Presses `code` till the focus is on `to`, over every button there may be. */
  const comes = (code: string, to: () => Element | null): boolean => {
    (document.activeElement as HTMLElement | null)?.blur();
    for (let i = 0; i < 80 && document.activeElement !== to(); i++) pad(code);
    return to() !== null && document.activeElement === to();
  };
  const reload = () => screen.getByTestId("map-updated").querySelector("button");
  const next = () => screen.queryByTestId("debrief")?.querySelector("button") ?? null;

  it("the pad's press goes down through the window, so what keeps a key for itself hears it first (G-2191)", () => {
    // Asked by the phase: jsdom runs the capturing listeners first on the window as the target too, Chromium does not.
    const phases: number[] = [];
    const hear = (e: KeyboardEvent) => void phases.push(e.eventPhase);
    for (const capture of [false, true]) window.addEventListener("keydown", hear, capture);
    pad("Enter");
    for (const capture of [false, true]) window.removeEventListener("keydown", hear, capture);
    expect(phases).toEqual([Event.CAPTURING_PHASE, Event.BUBBLING_PHASE]);
  });

  it("the notice of a new map: from every window the arrows walk, back into it, and A reloads", () => {
    const game = start();
    run(() => patchUi(game.ui, { mapUpdated: true }));
    // In a talk up and down are the answers' (G-2191).
    const reached = overEach(game, (panel) => comes(panel === "dialogue" ? "ArrowLeft" : "ArrowUp", reload));
    expect(reached).toEqual(answers(() => true));
    run(() => game.session.intents.openPhone());
    // Down ends at the window's last button.
    expect(comes("ArrowDown", reload)).toBe(false);
    expect(comes("ArrowUp", reload)).toBe(true);
    for (const code of ["ArrowUp", "ArrowLeft", "ArrowRight"]) pad(code);
    expect(document.activeElement).toBe(reload());
    pad("ArrowDown");
    expect(screen.getByTestId("phone").contains(document.activeElement)).toBe(true);
  });

  it("over a window with keys of its own the notice takes the press, and down gives the window its keys back (G-2191)", () => {
    const game = start();
    run(() => patchUi(game.ui, { mapUpdated: true }));
    const reloads: PanelId[] = [];
    let at: PanelId = "ride";
    game.session.intents.reload = () => void reloads.push(at);
    const own = ["dialogue", "metro", "wait", "endScreen", "ride"] as const;
    overEach(game, (panel) => {
      if (!own.includes(panel as never)) return;
      at = panel;
      const out = panel === "dialogue" ? "ArrowRight" : "ArrowUp";
      const before = game.ui.getState();
      expect(comes(out, reload), panel).toBe(true);
      const state = game.ui.getState();
      // Not a step of the answers, the hours nor the stations while it has the focus.
      for (const code of ["ArrowUp", "ArrowLeft", "ArrowRight", "Enter"]) pad(code);
      expect(document.activeElement, panel).toBe(reload());
      expect(game.ui.getState()).toBe(state);
      pad("ArrowDown");
      expect(document.activeElement, panel).toBe(document.body);
      expect(game.ui.getState().dialogue).toBe(before.dialogue);
    });
    expect(reloads.sort()).toEqual([...own].sort());
  });

  it("down from the notice comes back to the button the focus left the window by (G-2191)", () => {
    const game = start();
    run(() => game.session.intents.openWait());
    run(() => patchUi(game.ui, { mapUpdated: true }));
    const stop = screen.getByTestId("wait-window").querySelector<HTMLElement>("button:not([disabled])")!;
    stop.focus();
    pad("ArrowUp");
    expect(document.activeElement).toBe(reload());
    pad("ArrowDown");
    expect(document.activeElement).toBe(stop);
  });

  it("the answers keep up and down, round both ends, with the notice up (G-2191)", () => {
    const game = start();
    run(() => patchUi(game.ui, { mapUpdated: true }));
    run(() => patchUi(game.ui, { dialogue: { lines: [], choices: [0, 1, 2].map((index) => ({ index, text: `a${index}`, tone: "main" as const })), ended: false } }));
    const hot = () => document.querySelector(".wheel__opt--hot")?.textContent;
    const first = hot();
    expect(first).toContain("a0");
    pad("ArrowUp");
    expect(hot()).toContain("a2");
    pad("ArrowDown");
    expect(hot()).toBe(first);
    expect(document.activeElement).toBe(document.body);
  });

  it("the kiosk scrolled down is read back up first, then comes the notice (G-2191)", () => {
    const game = start();
    run(() => patchUi(game.ui, { mapUpdated: true }));
    run(() => game.session["c"].metro.open("doki", false));
    const first = game.ui.getState().metroMap!.stops.find((stop) => !stop.here)!.id;
    run(() => game.session.intents.selectMetroStop(first));
    const scroll = screen.getByTestId("metro-scroll");
    Object.defineProperties(scroll, { scrollHeight: { value: 300 }, clientHeight: { value: 100 } });
    scroll.scrollTop = 40;
    pad("ArrowUp");
    expect(scroll.scrollTop).toBeLessThan(40);
    expect(document.activeElement).not.toBe(reload());
    scroll.scrollTop = 0;
    pad("ArrowUp");
    expect(document.activeElement).toBe(reload());
  });

  it("the hours: up goes to the notice, the others pick them; without one up does too (G-2191)", () => {
    const game = start();
    run(() => game.session.intents.openWait());
    const hours = () => screen.getByTestId("wait-hours").textContent;
    const at = hours();
    pad("ArrowUp");
    expect(hours()).not.toBe(at);
    pad("ArrowDown");
    expect(hours()).toBe(at);
    run(() => patchUi(game.ui, { mapUpdated: true }));
    pad("ArrowUp");
    expect(hours()).toBe(at);
    pad("ArrowDown");
    pad("ArrowRight");
    expect(hours()).not.toBe(at);
  });

  it("the notice on every screen, the one with nothing else to press too", () => {
    const game = start();
    run(() => patchUi(game.ui, { mapUpdated: true }));
    const reloads: string[] = [];
    game.session.intents.reload = () => void reloads.push(game.session.screen);
    const screens = ["title", "paused", "dead", "loading"] as const;
    for (const at of screens) {
      run(() => patchUi(game.ui, { screen: at }));
      expect(comes("ArrowUp", reload), at).toBe(true);
      pad("Enter");
    }
    expect(reloads).toEqual(screens);
  });

  // A third of the panels a case: over a window the arrows go through every one of its buttons, 80 presses each.
  it.each([0, 1, 2])("the card of a paid job: over a talk and on the metro, where A closes it; under a window the arrows are the window's (panels %i of 3)", (part) => {
    const panels = PANELS.filter((_, i) => i % 3 === part);
    const game = start();
    const put = () => run(() => patchUi(game.ui, { debrief: JOB_CARD }));
    const reached = overEach(game, () => {
      put();
      const there = comes("ArrowDown", next);
      if (there) pad("Enter");
      return there && game.ui.getState().debrief === null;
    }, panels);
    expect(reached).toEqual(answers((p) => p === "dialogue" || p === "ride", panels));
  });

  it("with the controls hers the arrows walk her: neither the card nor the notice takes the focus", () => {
    const game = start();
    run(() => patchUi(game.ui, { debrief: JOB_CARD, mapUpdated: true }));
    for (const code of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) pad(code);
    expect(document.activeElement).toBe(document.body);
    // On the notice by Tab, too: the arrows still walk her.
    reload()!.focus();
    const heard: string[] = [];
    const hear = (e: KeyboardEvent) => void (e.defaultPrevented || heard.push(e.code));
    window.addEventListener("keydown", hear);
    for (const code of ["ArrowUp", "ArrowDown"]) pad(code);
    window.removeEventListener("keydown", hear);
    expect(heard).toEqual(["ArrowUp", "ArrowDown"]);
  });
});
