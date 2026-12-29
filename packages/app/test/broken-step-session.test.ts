import { beforeAll, describe, expect, it } from "vitest";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { INTERIORS, SIM_HZ } from "@seki/sim";
import { createUiStore, patchUi, translate } from "@seki/ui";
import { AUTOSAVE_SLOT } from "../src/controllers/autosave-controller";
import { GameSession } from "../src/game-session";
import type { SessionTiles } from "../src/session-deps";
import { CITY_BUILD_MS, FakeRender, buildCity, frame, steps } from "./story-helpers";

/*
 * G-2180: a step cut short by an error leaves the game half way through it, and the frames after it now go on. The
 * autosave then keeps the last whole game in its slot till another game takes this one's place.
 */

const INTERVAL = 5 * SIM_HZ;

class CountingStore extends MemorySaveStore {
  autos = 0;
  override async put(slot: string, value: string) {
    if (slot === AUTOSAVE_SLOT) this.autos++;
    await super.put(slot, value);
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0));

const playing = async (tiles?: SessionTiles) => {
  const store = new CountingStore();
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(store), ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), autosaveIntervalTicks: INTERVAL, ...(tiles ? { tiles } : {}) });
  session.newGame();
  steps(session, 2);
  session.pageHidden();
  await flush();
  expect(store.autos).toBe(1);
  /** Seconds of play with the browser's turns in between, as the writes need. */
  const play = async (ticks: number) => {
    steps(session, ticks);
    await flush();
  };
  /** One step whose event reaches a handler that throws: the systems after it do not run. */
  const cutShort = (): void => {
    const off = session.bus.on("InteractionFocusChanged", () => {
      throw new Error("boom");
    });
    const real = session.sim.step.bind(session.sim);
    session.sim.step = (input) => {
      real(input);
      session.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
    };
    expect(() => session.step(frame())).toThrow("boom");
    session.sim.step = real;
    off();
  };
  const held = () => ui.getState().toasts.filter((t) => t.title === translate("en", "save.autosaveHeld"));
  return { store, ui, session, play, cutShort, held };
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the autosave after a step cut short", () => {
  it("writes nothing over the last whole game, by the interval nor as the page hides, and says so once per interval", async () => {
    const g = await playing();
    const good = await g.store.get(AUTOSAVE_SLOT);
    g.cutShort();
    await g.play(1);
    g.session.pageHidden();
    await flush();
    expect(g.held()).toHaveLength(0);
    await g.play(INTERVAL);
    expect(g.held()).toHaveLength(1);
    expect(g.held()[0]!.text).toBe(translate("en", "save.autosaveHeldText"));
    await g.play(INTERVAL - 10);
    expect(g.held()[0]!.count ?? 1).toBe(1);
    await g.play(20);
    expect(g.held().reduce((n, t) => n + (t.count ?? 1), 0)).toBe(2);
    expect(g.store.autos).toBe(1);
    expect(await g.store.get(AUTOSAVE_SLOT)).toBe(good);
  });

  it("goes on in a new game and in a loaded one", async () => {
    const g = await playing();
    g.cutShort();
    g.session.newGame();
    await g.play(INTERVAL + 1);
    expect(g.store.autos).toBe(2);
    g.cutShort();
    expect(await g.session.saves.loadAsync(AUTOSAVE_SLOT)).toBe(true);
    expect(g.session.screen).toBe("playing");
    await g.play(INTERVAL + 1);
    expect(g.store.autos).toBe(3);
    expect(g.held()).toHaveLength(0);
  });

  it("goes on in a game that took the place of the broken one before the error came out", async () => {
    const g = await playing();
    const cut = () => g.session["loop"].command(() => {
      g.session.newGame();
      throw new Error("boom");
    });
    expect(cut).toThrow("boom");
    await g.play(INTERVAL + 1);
    expect(g.store.autos).toBe(2);
    expect(g.held()).toHaveLength(0);
  });

  it("is written as ever after an error in the picture, the step before it whole", async () => {
    const g = await playing();
    await g.play(1);
    g.session["loop"]["deps"].controllers().hud.frame = () => {
      throw new Error("boom");
    };
    expect(() => g.session.render(0)).toThrow("boom");
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(2);
  });
});

describe("with autosave off (G-2190)", () => {
  it.each(["en", "pl"] as const)("the player is told once that the game may be damaged: %s", async (locale) => {
    const g = await playing();
    patchUi(g.ui, { settings: { ...g.ui.getState().settings, autosave: false, locale } });
    const told = () => g.ui.getState().toasts.filter((t) => t.title === translate(locale, "save.damaged"));
    await g.play(1);
    expect(told()).toHaveLength(0);
    g.cutShort();
    await g.play(1);
    expect(told()).toMatchObject([{ text: translate(locale, "save.damagedText"), keep: true }]);
    await g.play(INTERVAL * 2);
    expect(told()[0]!.count ?? 1).toBe(1);
    expect(g.store.autos).toBe(1);
  });
});

describe("the autosave once no picture gets through (G-2190)", () => {
  /** A step whose event asks for an autosave, the frame it falls in not drawn yet. */
  const ask = (g: Awaited<ReturnType<typeof playing>>, event: "InteriorEntered" | "InteriorLeft", interiorId = "clinic") => {
    g.session.step(frame());
    g.session.bus.emit(event, { interiorId });
    g.session.step(frame());
    g.session.render(0);
  };

  it("what a step asked for is written once the picture after it is whole, as that picture shows the game", async () => {
    const g = await playing();
    // The interval over and a place entered in the frame that is the first to fail.
    for (let i = 0; i < INTERVAL + 1; i++) g.session.step(frame());
    ask(g, "InteriorEntered");
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.pictureLost();
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.step(frame());
    g.session.render(0);
    const { tick } = g.session.sim;
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(2);
    const { payload } = JSON.parse((await g.store.get(AUTOSAVE_SLOT))!) as { payload: string };
    expect(JSON.parse(payload)).toMatchObject({ tick });
  });

  const SAVELESS = INTERIORS.find((i) => i.autosave === false)!.id;
  it.each([["InteriorEntered", "clinic"], ["InteriorEntered", SAVELESS], ["InteriorLeft", "clinic"]] as const)("the page hidden between %s (%s) and its first picture: written at that picture, also within the cooldown of places", async (event, interior) => {
    const g = await playing();
    ask(g, event, interior);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(2);
  });

  it("the page hidden before a new game's first picture leaves the last game's save", async () => {
    const g = await playing();
    g.session.newGame();
    g.session.step(frame());
    g.session.render(0);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
  });

  it("a step the card had no room to draw is no reason to lose the save as the page hides", async () => {
    const g = await playing();
    g.session.step(frame());
    g.session.render(0);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(2);
  });

  it("the picture held for tiles on their way shows the place before: the save waits for the new one", async () => {
    const round = { in: true };
    const g = await playing({ ready: () => round.in, pump: () => {}, stuck: () => [], holds: () => true } as unknown as SessionTiles);
    g.session.step(frame());
    g.session.bus.emit("InteriorLeft", { interiorId: "clinic" });
    round.in = false;
    g.session.render(0);
    g.session.pictureDrawn();
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    round.in = true;
    await g.play(1);
    expect(g.store.autos).toBe(2);
  });

  it("paused, the pictures go on and nothing is written till the game does", async () => {
    const g = await playing();
    ask(g, "InteriorLeft");
    g.session["c"].autosave.request("quest");
    g.session.pause();
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.resume();
    await g.play(1);
    expect(g.store.autos).toBe(2);
  });

  it("the stopped game leaves the last good save as it is, as the page hides or is loaded anew", async () => {
    const g = await playing();
    const good = await g.store.get(AUTOSAVE_SLOT);
    await g.play(1);
    patchUi(g.ui, { stopped: "no picture" });
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    expect(await g.store.get(AUTOSAVE_SLOT)).toBe(good);
  });

  it("before it stops too: while the frames throw nothing is written, and what was due goes out after the first whole one", async () => {
    const g = await playing();
    for (let i = 0; i < INTERVAL + 1; i++) {
      g.session.step(frame());
      g.session.render(0);
      g.session.pictureLost();
    }
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    expect(g.held()).toHaveLength(0);
    await g.play(1);
    expect(g.store.autos).toBe(2);
  });
});
