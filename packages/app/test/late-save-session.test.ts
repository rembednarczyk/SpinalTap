import type { AudioCue } from "@seki/core";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SlowStore } from "./slow-store";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-2044: a save by hand is written while the player goes on, as an autosave is (G-1994). Its word ("Game saved", with the
 * click) belongs to the game it was made in, so another game and the title do not hear it; a failure always says why.
 * Either way the slots are free again once the store has answered.
 */

const SAVED = "Game saved";
const FAILED = "Save failed";
const SLOT = "slot-1";

/** A game being saved by hand, on a store that is slow from now on. */
const saving = () => {
  const store = new SlowStore();
  const cues: AudioCue[] = [];
  const t = setup(store, { play: (cue) => void cues.push(cue), stopAll() {} });
  const { session, ui } = t;
  session.newGame();
  steps(session, 2);
  const save = session.saves.snapshot();
  store.slow = true;
  const done = session.saves.saveAsync(SLOT);
  expect(ui.getState().busy).toBe(true);
  cues.length = 0;
  const told = () => ui.getState().toasts.flatMap((x) => (x.title === SAVED || x.title === FAILED ? [x.title] : []));
  return { ...t, store, cues, save, done, told };
};
let g: ReturnType<typeof saving>;

/** The store writes the save, then reads it back for the list of slots. */
const written = async (): Promise<boolean> => {
  await g.store.answer(SLOT);
  await g.store.answer(SLOT);
  return g.done;
};

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void (g = saving()));

const CHANGES: [string, () => void][] = [
  ["a load", () => g.session.restore(g.save, false)],
  ["a new game", () => g.session.newGame()],
  ["the way to the title", () => g.session.quitToTitle()],
];

describe("a save by hand written late (G-2044)", () => {
  it("in the same game says so, once", async () => {
    expect(await written()).toBe(true);
    expect(g.told()).toEqual([SAVED]);
    expect(g.cues).toEqual(["save"]);
    expect(g.ui.getState().busy).toBe(false);
  });

  it.each(CHANGES)("after %s it is written without a word, and listed", async (_, change) => {
    change();
    g.cues.length = 0;
    expect(await written()).toBe(true);
    expect(g.store.data.has(SLOT)).toBe(true);
    expect(g.ui.getState().slots.map((s) => s.slot)).toEqual([SLOT]);
    expect(g.told()).toEqual([]);
    expect(g.cues).toEqual([]);
    expect(g.ui.getState().busy).toBe(false);
  });

  it.each(CHANGES)("failed after %s it says why", async (_, change) => {
    change();
    await g.store.answer(SLOT, true);
    expect(await g.done).toBe(false);
    expect(g.told()).toEqual([FAILED]);
    expect(g.ui.getState().busy).toBe(false);
  });
});
