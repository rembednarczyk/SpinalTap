import { beforeAll, describe, expect, it } from "vitest";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { SIM_HZ } from "@seki/sim";
import { createUiStore, translate } from "@seki/ui";
import { AUTOSAVE_SLOT } from "../src/controllers/autosave-controller";
import { GameSession } from "../src/game-session";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, FakeRender, buildCity, steps } from "./story-helpers";

/*
 * G-2190: a command of the UI runs outside the step (the bag's and the wait's at once, the clock standing; the talk's in
 * ink), so one an error cuts short left the game half way with nobody knowing, and the next autosave wrote it.
 */

const INTERVAL = 5 * SIM_HZ;
const flush = () => new Promise((r) => setTimeout(r, 0));

const playing = async () => {
  const store = new MemorySaveStore();
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(store), ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), autosaveIntervalTicks: INTERVAL });
  session.newGame();
  steps(session, 2);
  session.pageHidden();
  await flush();
  const good = await store.get(AUTOSAVE_SLOT);
  expect(good).not.toBeNull();
  /** Plays past the interval, and as the page hides: was the slot left alone? */
  const kept = async () => {
    steps(session, INTERVAL + 1);
    await flush();
    session.pageHidden();
    await flush();
    return (await store.get(AUTOSAVE_SLOT)) === good;
  };
  const boom = (): never => {
    throw new Error("boom");
  };
  return { store, ui, session, c: session["c"], kept, boom, held: () => ui.getState().toasts.filter((t) => t.title === translate("en", "save.autosaveHeld")) };
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the autosave after a command of the UI cut short", () => {
  it("the bag: the jacket is off, what follows from it is not, and the slot keeps the game from before", async () => {
    const g = await playing();
    g.session.intents.openCharacterScreen("inventory");
    expect(g.session.sim.domain.equipment.torso).not.toBeNull();
    const off = g.session.bus.on("ItemUnequipped", g.boom);
    expect(() => g.session.intents.unequip("torso")).toThrow("boom");
    off();
    expect(g.session.sim.domain.equipment.torso).toBeNull();
    g.session.intents.closeCharacterScreen();
    expect(await g.kept()).toBe(true);
    expect(g.held()).toHaveLength(1);
  });

  it("the talk: its pick went through in ink, the panel's step did not", async () => {
    const g = await playing();
    openPanel(g.session, "dialogue");
    const { choose } = g.session.narrative;
    g.session.narrative.choose = (i) => (choose.call(g.session.narrative, i), g.boom());
    expect(() => g.session.intents.choose(0)).toThrow("boom");
    g.session.narrative.choose = choose;
    g.session.intents.closeDialogue();
    expect(await g.kept()).toBe(true);
  });

  it("the counter: closed without the end of its talk told", async () => {
    const g = await playing();
    openPanel(g.session, "shop");
    const enqueue = g.session.sim.enqueue.bind(g.session.sim);
    g.session.sim.enqueue = g.boom;
    expect(() => g.session.intents.closeShop()).toThrow("boom");
    g.session.sim.enqueue = enqueue;
    expect(await g.kept()).toBe(true);
  });

  it("another game after it saves as ever", async () => {
    const g = await playing();
    openPanel(g.session, "dialogue");
    g.session.narrative.choose = g.boom;
    expect(() => g.session.intents.choose(0)).toThrow("boom");
    g.session.newGame();
    expect(await g.kept()).toBe(false);
    expect(g.held()).toHaveLength(0);
  });

  it("what does not touch the game (the preview) leaves its autosave alone, and so does a command that went well", async () => {
    const g = await playing();
    g.session.intents.openCharacterScreen("inventory");
    g.session.intents.unequip("torso");
    g.session.intents.closeCharacterScreen();
    Object.defineProperty(g.c.character, "previewRect", { set: g.boom });
    expect(() => g.session.intents.setPreviewViewport(null)).toThrow("boom");
    expect(await g.kept()).toBe(false);
  });
});
