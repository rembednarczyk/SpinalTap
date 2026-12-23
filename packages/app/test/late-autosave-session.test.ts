import type { AudioCue } from "@seki/core";
import { AUTOSAVE_SLOT } from "@seki/ui";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SlowStore } from "./slow-store";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1994: an autosave is written while the player goes on. Its word ("Autosaved", with the save's click) belongs to the
 * game it was made in, so another game and the title do not hear it. A failure always says why, and never keeps the
 * next autosave from being written.
 */

const SAVED = "Autosaved";
const FAILED = "Save failed";

/** A game whose autosave is being written, on a store that is slow from now on. */
const saving = () => {
  const store = new SlowStore();
  const cues: AudioCue[] = [];
  const t = setup(store, { play: (cue) => void cues.push(cue), stopAll() {} });
  const { session, ui } = t;
  session.newGame();
  steps(session, 2);
  const save = session.saves.snapshot();
  const { autosave } = session["c"];
  store.slow = true;
  const ask = (): void => {
    autosave.request("quest");
    steps(session, 1);
  };
  ask();
  expect(autosave.waiting).toBeNull();
  cues.length = 0;
  const told = () => ui.getState().toasts.flatMap((x) => (x.title === SAVED || x.title === FAILED ? [x.title] : []));
  return { ...t, store, cues, save, autosave, ask, told };
};
let g: ReturnType<typeof saving>;
/** The store writes the autosave, then reads it back for the list of slots; whether there was one to write. */
const written = async (): Promise<boolean> => {
  const due = await g.store.answer(AUTOSAVE_SLOT);
  await g.store.answer(AUTOSAVE_SLOT);
  return due;
};

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void (g = saving()));

const CHANGES: [string, () => void][] = [
  ["a load", () => g.session.restore(g.save, false)],
  ["a new game", () => g.session.newGame()],
  ["the way to the title", () => g.session.quitToTitle()],
];

describe("an autosave written late (G-1994)", () => {
  it("in the same game says so, once", async () => {
    expect(await written()).toBe(true);
    expect(g.told()).toEqual([SAVED]);
    expect(g.cues).toEqual(["save"]);
  });

  it.each(CHANGES)("after %s it is written without a word", async (_, change) => {
    change();
    g.cues.length = 0;
    expect(await written()).toBe(true);
    expect(g.store.data.has(AUTOSAVE_SLOT)).toBe(true);
    expect(g.told()).toEqual([]);
    expect(g.cues).toEqual([]);
  });

  it.each(CHANGES)("failed after %s it says why, and is not asked for again", async (_, change) => {
    change();
    await g.store.answer(AUTOSAVE_SLOT, true);
    expect(g.told()).toEqual([FAILED]);
    expect(g.autosave.waiting).toBeNull();
  });

  it.each([
    ["is written", false],
    ["has failed", true],
  ])("the next game's own autosave is written once the old one %s, and says so", async (_, broken) => {
    g.session.newGame();
    g.ask();
    expect(g.autosave.waiting).toBe("quest");
    await (broken ? g.store.answer(AUTOSAVE_SLOT, true) : written());
    const before = g.told();
    steps(g.session, 1);
    expect(g.autosave.waiting).toBeNull();
    expect(await written()).toBe(true);
    expect(g.told()).toEqual([...before, SAVED]);
  });
});
