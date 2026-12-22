import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { type UiState, createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import type { SessionTiles } from "../src/session-deps";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, FakeRender, buildCity, setup, steps } from "./story-helpers";

/*
 * A save that will not load leaves the running game as it was (H1, stage P1): the same simulation, the same ink, the
 * same panels, told by the whole of the HUD's store. Whatever can throw comes before the old game is let go of: the
 * simulation is built (G-1992) and the ink read (G-1991) first. Both ways in are here, with the map's tiles round the
 * save's place in and with the tiles brought behind the loading screen (ADR-0115 B3c6d3).
 */

/** What the start of a game may change on its way to the failure: its own screen and the word of the failure. */
const OF_THE_START: ReadonlySet<keyof UiState> = new Set(["screen", "loading", "toasts", "busy"]);
const hudOf = (ui: ReturnType<typeof createUiStore>) => Object.fromEntries(Object.entries(ui.getState()).filter(([k]) => !OF_THE_START.has(k as keyof UiState)));

/** The game in progress, in the middle of a talk, on tiles that are in till `away()`. */
const playing = () => {
  let here = true;
  const asked: (() => void)[] = [];
  const tiles: SessionTiles = { ready: () => here, holds: () => here, pump() {}, bring: () => new Promise((resolve) => asked.push(resolve)), stuck: () => [], holdAt: () => () => {} };
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), tiles });
  session.newGame();
  steps(session, 5);
  openPanel(session, "dialogue");
  return {
    session,
    ui,
    away: () => {
      here = false;
    },
    /** The tiles asked for come in, and the start runs. */
    arrive: async () => {
      asked.splice(0).forEach((resolve) => resolve());
      await new Promise((resolve) => setTimeout(resolve));
    },
  };
};
type Playing = ReturnType<typeof playing>;

const stateOf = ({ session, ui }: Playing) => ({ sim: session.sim, tick: session.sim.tick, ink: session.narrative.saveState(), hud: hudOf(ui) });
const expectUntouched = (g: Playing, before: ReturnType<typeof stateOf>): void => {
  const now = stateOf(g);
  expect(now.sim).toBe(before.sim);
  expect({ tick: now.tick, ink: now.ink }).toEqual({ tick: before.tick, ink: before.ink });
  expect(now.hud).toEqual(before.hud);
};

/** Another game's save, further on; each test spoils its own copy (`BROKEN`). */
let good: SaveSnapshot;
const inkWithout = (json: string | null, field: string): string => {
  const { [field]: _, ...rest } = JSON.parse(json!) as Record<string, unknown>;
  return JSON.stringify(rest);
};

/** Each way a save breaks: before the simulation is whole, at the first look at the ink, and in the middle of reading it. */
const BROKEN: Record<string, (snap: SaveSnapshot) => SaveSnapshot> = {
  "a simulation that cannot be built (G-1992)": (s) => ({ ...s, cars: [null] as never }),
  "ink of no known version (G-1991)": (s) => ({ ...s, narrative: "{}" }),
  "ink cut short after its flows (G-1991)": (s) => ({ ...s, narrative: inkWithout(s.narrative, "variablesState") }),
};

beforeAll(() => {
  buildCity();
  const { session } = setup();
  session.newGame();
  steps(session, 30);
  good = session.saves.snapshot();
}, CITY_BUILD_MS);

afterEach(() => vi.restoreAllMocks());

describe("a save that does not load leaves the running game untouched (H1, P1)", () => {
  for (const [name, spoil] of Object.entries(BROKEN)) {
    it(`${name}: the tiles in`, () => {
      const g = playing();
      const before = stateOf(g);
      expect(() => g.session.restore(spoil(good))).toThrow();
      expectUntouched(g, before);
      expect(g.session.screen).toBe("playing");
      // The talk goes on where it was.
      g.session.intents.choose(0);
      steps(g.session, 5);
      expect(g.session.sim.tick).toBe(before.tick + 5);
      expect(g.session.narrative.saveState()).not.toBe(before.ink);
    });

    it(`${name}: the tiles brought behind the loading screen, which offers a retry and the title (G-1988)`, async () => {
      const g = playing();
      const before = stateOf(g);
      const logged = vi.spyOn(console, "error").mockImplementation(() => {});
      g.away();
      g.session.restore(spoil(good));
      expect(g.ui.getState().loading.failed).toBeUndefined();
      await g.arrive();
      expectUntouched(g, before);
      expect(g.ui.getState()).toMatchObject({ screen: "loading", loading: { failed: [] } });
      expect(logged).toHaveBeenCalledTimes(1);
      // The retry asks for the start again, and may fail again; the way to the title is open all along.
      g.session.intents.retryLoading();
      expect(g.ui.getState().loading.failed).toBeUndefined();
      await g.arrive();
      expectUntouched(g, before);
      expect(g.ui.getState().loading.failed).toEqual([]);
      g.session.intents.quitToTitle();
      expect(g.ui.getState()).toMatchObject({ screen: "title", dialogue: null });
      expect(g.session.preparing).toBe(false);
    });
  }

  it("whichever panel is up stays up", () => {
    // One session for all (a session is the test's cost); what stays up is put away before the next panel.
    const g = playing();
    const c = g.session["c"];
    const putAway = (): void => {
      g.session["view"].closePanels();
      c.metro.reset();
    };
    for (const panel of Object.keys(PANEL_TRAITS) as PanelId[]) {
      putAway();
      expect(g.session.inControl, panel).toBe(true);
      openPanel(g.session, panel);
      const before = stateOf(g);
      expect(() => g.session.restore({ ...good, narrative: "{}" }), panel).toThrow();
      expectUntouched(g, before);
      expect(g.session.inControl, panel).toBe(false);
    }
  });
});
