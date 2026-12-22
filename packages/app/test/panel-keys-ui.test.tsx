// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import { type Game, mountGame, run, unmountGame } from "./game-ui";
import { openPanel } from "./open-panel";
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
  // The bag `openPanel` searches has something in it: an emptied one closes with the next frame.
  const { sim } = game.session;
  const { loot } = sim.domain;
  const bag = { key: "bag", position: sim.player()!.position, chunk: "", expiresAtTick: 1e9, lines: [{ kind: "stack", item: "medkit", qty: 1 }] } as const;
  sim["holder"].domain = { ...sim.domain, loot: { ...loot, containers: [...loot.containers, bag] } };
  return game;
};

/** Each panel up alone in one game, and `ask` asked over it; a frame in between, as in the browser. */
const overEach = <T,>(game: Game, ask: (panel: PanelId) => T): Partial<Record<PanelId, T>> => {
  const { session } = game;
  const out: Partial<Record<PanelId, T>> = {};
  for (const panel of PANELS) {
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

const answers = (of: (panel: PanelId) => boolean): Partial<Record<PanelId, boolean>> => Object.fromEntries(PANELS.map((p) => [p, of(p)]));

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
    for (const code of ["KeyT", "KeyI", "Tab", "KeyK", "KeyJ", "KeyM"]) {
      key(code);
      expect(ui.getState()).toMatchObject({ phoneOpen: false, characterTab: null, wait: { clockSeconds: before } });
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

describe("B under every panel (G-1978)", () => {
  it("leaves the station alone while a panel is up, and tunes the radio with none", () => {
    const game = start();
    const station = () => game.ui.getState().settings.radioStation;
    const was = station();
    const tuned = overEach(game, () => {
      key("KeyB");
      const changed = station() !== was;
      if (changed) run(() => game.session.intents.setRadioStation(was));
      return changed;
    });
    expect(Object.entries(tuned).filter(([, changed]) => changed).map(([panel]) => panel)).toEqual([]);
    key("KeyB");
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
