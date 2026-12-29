import { CorruptSaveError } from "@seki/core";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { AUTOSAVE_SLOT } from "@seki/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AutosaveController } from "../src/controllers/autosave-controller";
import { StartSaveController } from "../src/controllers/start-save-controller";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * A save the persistence refuses (G-1874: it would not load) leaves the slot as it was and tells the player, by every way
 * a game is saved: by hand (the menu, F5), the autosave, and the page hiding, which tells her once she is back.
 */

/** The game's autosave, which its session keeps to itself. */
const autosaveOf = ({ session }: Game): AutosaveController => (session as unknown as { c: { autosave: AutosaveController } }).c.autosave;
/** The autosave's part in a frame of play: after its step, and once the picture of it is drawn. */
const frameOf = (game: Game): void => {
  autosaveOf(game).step();
  autosaveOf(game).drawn(true);
};
const flush = () => new Promise((r) => setTimeout(r, 0));
const REFUSED = "The game could not be written correctly. Your earlier save is unchanged; try again in a moment.";

type Game = ReturnType<typeof setup>;
/** The game's state into one no load reads (half an eddie), and back. */
const breakState = ({ session }: Game): (() => void) => {
  const h = (session.sim as unknown as { holder: { domain: { wallet: object } } }).holder;
  const was = h.domain;
  h.domain = { ...was, wallet: { eddies: 0.5 } };
  return () => void (h.domain = was);
};
const toasts = ({ ui }: Game, title: string): (string | object)[] => ui.getState().toasts.flatMap((t) => (t.title === title ? [t.text] : []));

beforeAll(buildCity, CITY_BUILD_MS);

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => void (errors = vi.spyOn(console, "error").mockImplementation(() => {})));
afterEach(() => vi.restoreAllMocks());

const playing = (): Game => {
  const game = setup();
  game.session.newGame();
  steps(game.session, 2);
  return game;
};

describe("a save that would not load (G-1874)", () => {
  it("by hand (F5): refused, the slot as it was, a toast says so and none that it was saved; the next one saves", async () => {
    const game = playing();
    expect(await game.session.saves.saveAsync("quick")).toBe(true);
    const before = game.store.data.get("quick");
    const mend = breakState(game);
    expect(await game.session.saves.saveAsync("quick")).toBe(false);
    expect(game.store.data.get("quick")).toBe(before);
    expect(toasts(game, "Save failed")).toEqual([REFUSED]);
    expect(toasts(game, "Game saved")).toHaveLength(1);
    expect(errors).toHaveBeenCalledWith(expect.any(CorruptSaveError));
    expect(game.ui.getState().busy).toBe(false);
    mend();
    expect(await game.session.saves.saveAsync("quick")).toBe(true);
  });

  it("in Polish the toast speaks Polish", async () => {
    const game = playing();
    game.session.intents.changeSettings({ locale: "pl" });
    breakState(game);
    await game.session.saves.saveAsync("quick");
    expect(toasts(game, "Zapis nieudany")).toEqual(["Nie udało się poprawnie zapisać stanu gry. Poprzedni zapis został bez zmian, spróbuj za chwilę."]);
  });

  it("the autosave: refused with the same toast, the slot as it was", async () => {
    const game = playing();
    game.session.pageHidden();
    await flush();
    const before = game.store.data.get(AUTOSAVE_SLOT);
    expect(before).toBeDefined();
    const mend = breakState(game);
    autosaveOf(game).request("quest");
    frameOf(game);
    await flush();
    mend();
    expect(game.store.data.get(AUTOSAVE_SLOT)).toBe(before);
    expect(toasts(game, "Save failed")).toEqual([REFUSED]);
    expect(toasts(game, "Autosaved")).toHaveLength(0);
  });

  it("the page hiding: refused in silence, tried again and told of once she is back", async () => {
    const game = playing();
    const mend = breakState(game);
    game.session.pageHidden();
    await flush();
    expect(game.store.data.has(AUTOSAVE_SLOT)).toBe(false);
    expect(toasts(game, "Save failed")).toHaveLength(0);
    frameOf(game);
    await flush();
    expect(toasts(game, "Save failed")).toEqual([REFUSED]);
    // Told once: not at each step.
    frameOf(game);
    await flush();
    expect(toasts(game, "Save failed")).toHaveLength(1);
    // Hidden again, still refused; mended by the time she is back: saved, and told so.
    steps(game.session, 1);
    game.session.pageHidden();
    await flush();
    mend();
    frameOf(game);
    await flush();
    expect(game.store.data.has(AUTOSAVE_SLOT)).toBe(true);
    expect(toasts(game, "Autosaved")).toHaveLength(1);
  });

  it("a start save: refused with the same toast, not loaded", async () => {
    const game = playing();
    const starts = new StartSaveController({ write: () => Promise.reject(new CorruptSaveError("w3", "x")), ui: game.ui, seed: () => 1, now: () => new Date(2026, 9, 27), askStart: () => () => true, load: () => Promise.reject(new Error("loaded")) });
    expect(await starts.startW3SliceAsync()).toBe(false);
    expect(toasts(game, "Save failed")).toEqual([REFUSED]);
  });

  it("any other error keeps its own words (a full storage)", async () => {
    class Full extends MemorySaveStore {
      override put(): Promise<void> {
        return Promise.reject(new Error("quota exceeded"));
      }
    }
    const game = setup(new Full());
    game.session.newGame();
    steps(game.session, 2);
    expect(await game.session.saves.saveAsync("quick")).toBe(false);
    expect(toasts(game, "Save failed")).toEqual(["Error: quota exceeded"]);
    await expect(new SavePersistence(new Full()).save("a", game.session.saves.snapshot())).rejects.toThrow("quota exceeded");
  });
});

describe("a database that does not answer (G-2003)", () => {
  const SILENT = new DOMException("the database did not open in time", "TimeoutError");

  it.each([
    ["a save by hand", "Save failed", (g: Game) => (vi.spyOn(g.store, "put").mockRejectedValue(SILENT), g.session.saves.saveAsync("quick"))],
    ["a load", "Couldn't load the game", (g: Game) => (vi.spyOn(g.store, "get").mockRejectedValue(SILENT), g.session.saves.loadAsync("quick"))],
  ])("%s: the plain message, the browser's words only in the console, the menu free again", async (_, title, ask) => {
    const game = playing();
    expect(await ask(game)).toBe(false);
    expect(toasts(game, title)).toEqual([""]);
    expect(errors).toHaveBeenCalledWith(SILENT);
    expect(game.ui.getState().busy).toBe(false);
  });

  it("any other error keeps its own words", async () => {
    const game = playing();
    vi.spyOn(game.store, "put").mockRejectedValue(new DOMException("full", "QuotaExceededError"));
    expect(await game.session.saves.saveAsync("quick")).toBe(false);
    expect(toasts(game, "Save failed")).toEqual(["QuotaExceededError: full"]);
  });
});

describe("a save read whole that no game comes of (G-2008)", () => {
  /** The ways it breaks past the file's own checks: the ink, and the simulation (`replace-failed-session`). */
  const BROKEN = { "ink of no known version": { narrative: "{}" }, "ink cut short": { narrative: '{"inkSaveVersion":10' }, "a simulation that cannot be built": { cars: [null] } };

  it.each(Object.entries(BROKEN))("%s: told in the player's language, the reason only in the console, the game on", async (_, broken) => {
    const game = playing();
    const sim = game.session.sim;
    const snapshot = { ...game.session.saves.snapshot(), ...broken } as never;
    vi.spyOn(SavePersistence.prototype, "load").mockResolvedValue(snapshot);
    for (const [locale, title, text] of [["en", "Couldn't load the game", "The game can't restore this save."], ["pl", "Nie udało się wczytać", "Gra nie umie odtworzyć tego zapisu."]] as const) {
      game.session.intents.changeSettings({ locale });
      errors.mockClear();
      expect(await game.session.saves.loadAsync("quick")).toBe(false);
      expect(toasts(game, title), locale).toEqual([text]);
      expect(errors.mock.calls, locale).toEqual([[expect.any(Error)]]);
      expect(game.ui.getState().busy).toBe(false);
    }
    expect(game.session.sim).toBe(sim);
    expect(game.session.screen).toBe("playing");
  });

  it("a file damaged itself says so, and a storage that cannot be read keeps its own words", async () => {
    const game = playing();
    for (const [error, text] of [[new CorruptSaveError("quick", "x"), "The save file is corrupted."], [new DOMException("gone", "UnknownError"), "UnknownError: gone"]] as const) {
      vi.spyOn(SavePersistence.prototype, "load").mockRejectedValue(error);
      expect(await game.session.saves.loadAsync("quick")).toBe(false);
      expect(toasts(game, "Couldn't load the game").at(-1)).toBe(text);
    }
  });
});
