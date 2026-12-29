import "fake-indexeddb/auto";
import type { DomainEvents } from "@seki/core";
import { EventBus } from "@seki/core";
import { IndexedDbSaveStore, OPEN_LIMIT_MS, SavePersistence } from "@seki/persistence";
import type { Simulation } from "@seki/sim";
import { AUTOSAVE_SLOT } from "@seki/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTOSAVE_INTERVAL_TICKS, AUTOSAVE_PLACE_COOLDOWN_TICKS, AUTOSAVE_RETRY_TICKS, AutosaveController } from "../src/controllers/autosave-controller";

/*
 * An autosave that failed is still owed (G-1881): it keeps its trigger and is tried again after a while of play, not at
 * the next interval and not at every step. The clock and the write are the test's own.
 */

const settle = () => new Promise((r) => setTimeout(r, 0));

const make = (write: () => Promise<void>) => {
  let sim = { tick: 1000, district: "targ" } as unknown as Simulation;
  const bus = new EventBus<DomainEvents>();
  const writes = vi.fn(write);
  const view = { saved: vi.fn(), failed: vi.fn(), held: vi.fn(), damaged: vi.fn() };
  const state = { broken: false, enabled: true };
  const thisGame = () => {
    const was = sim;
    return () => sim === was;
  };
  const autosave = new AutosaveController({ bus, sim: () => sim, thisGame, enabled: () => state.enabled, safe: () => true, airborne: () => false, broken: () => state.broken, write: writes, view });
  autosave.reset();
  /** Steps the game on by `ticks` at once, as a step loop reaching that tick would. */
  const play = async (ticks: number) => {
    (sim as { tick: number }).tick += ticks;
    autosave.step();
    autosave.drawn(true);
    await settle();
  };
  /** Another game under the same controller: a load or a new game. */
  const newGame = (tick = 0) => {
    sim = { tick, district: "targ" } as unknown as Simulation;
    autosave.reset();
  };
  return { autosave, state, bus, writes, view, play, newGame, hide: async () => (autosave.hidden(), settle()) };
};

const FULL = new Error("quota exceeded");
let broken = false;
const maybe = () => (broken ? Promise.reject(FULL) : Promise.resolve());
beforeEach(() => void (broken = true));
afterEach(() => vi.restoreAllMocks());

describe("the page hidden before the picture of what asked for the save (G-2190)", () => {
  it.each(["quest-step", "quest", "contract", "district", "interior"] as const)("%s: written at that picture", async (trigger) => {
    broken = false;
    const g = make(maybe);
    g.autosave.drawn(true);
    g.autosave.request(trigger);
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(0);
    g.autosave.drawn(true);
    await settle();
    expect(g.writes).toHaveBeenCalledTimes(1);
  });

  it("the interval changes nothing in the picture: the page hiding writes at once", async () => {
    broken = false;
    const g = make(maybe);
    g.autosave.drawn(true);
    g.autosave.request("interval");
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(1);
  });
});

describe("an autosave that failed (G-1881)", () => {
  it("keeps its trigger and tries again after the retry time, not before; one that worked is not repeated", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(1);
    expect(g.view.failed).toHaveBeenCalledWith(FULL);
    expect(g.autosave.waiting).toBe("quest");
    broken = false;
    await g.play(AUTOSAVE_RETRY_TICKS - 1);
    expect(g.writes).toHaveBeenCalledTimes(1);
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(2);
    expect(g.view.saved).toHaveBeenCalledTimes(1);
    expect(g.autosave.waiting).toBeNull();
    await g.play(AUTOSAVE_RETRY_TICKS);
    expect(g.writes).toHaveBeenCalledTimes(2);
    // Saved again: the next trigger goes out at once.
    g.autosave.request("contract");
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(3);
  });

  it("the retry time is half a minute of play: soon, far under the interval", () => {
    expect(AUTOSAVE_RETRY_TICKS).toBe(30 * 60);
    expect(AUTOSAVE_RETRY_TICKS * 2).toBeLessThanOrEqual(AUTOSAVE_INTERVAL_TICKS);
  });

  it("the time of the save counts from the one that worked: the interval and the place cooldown", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    broken = false;
    await g.play(AUTOSAVE_RETRY_TICKS);
    expect(g.writes).toHaveBeenCalledTimes(2);
    await g.play(AUTOSAVE_PLACE_COOLDOWN_TICKS - 1);
    g.autosave.request("interior");
    expect(g.autosave.waiting).toBeNull();
    await g.play(AUTOSAVE_INTERVAL_TICKS - AUTOSAVE_PLACE_COOLDOWN_TICKS);
    expect(g.writes).toHaveBeenCalledTimes(2);
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(3);
  });

  it("a storage broken for good: tried once per retry time, told once per interval, and told again after one that worked", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    for (let t = 0; t < AUTOSAVE_INTERVAL_TICKS - 60; t += 60) await g.play(60);
    const tries = AUTOSAVE_INTERVAL_TICKS / AUTOSAVE_RETRY_TICKS;
    expect(g.writes).toHaveBeenCalledTimes(tries);
    expect(g.view.failed).toHaveBeenCalledTimes(1);
    await g.play(60);
    expect(g.writes).toHaveBeenCalledTimes(tries + 1);
    expect(g.view.failed).toHaveBeenCalledTimes(2);
    broken = false;
    await g.play(AUTOSAVE_RETRY_TICKS);
    expect(g.view.saved).toHaveBeenCalledTimes(1);
    broken = true;
    g.autosave.request("quest");
    await g.play(1);
    expect(g.view.failed).toHaveBeenCalledTimes(3);
  });

  it("failed as the page hid: tried again when the page closes, and at the first step back, within the retry time too", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    await g.hide();
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(3);
    expect(g.view.failed).toHaveBeenCalledTimes(1);
    expect(g.autosave.waiting).toBe("quest");
    broken = false;
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(4);
    expect(g.view.saved).toHaveBeenCalledTimes(1);
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(4);
  });

  it("the page hiding saves within the retry time as well: it is the last chance", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    broken = false;
    await g.hide();
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(2);
    expect(g.autosave.waiting).toBeNull();
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(2);
    // Nothing owed any more, so nothing to wait for either.
    g.autosave.request("contract");
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(3);
  });

  it("a write still going is not doubled; what was asked for meanwhile is saved after it", async () => {
    let done = () => {};
    const g = make(() => new Promise<void>((r) => void (done = r)));
    g.autosave.request("quest");
    await g.play(1);
    g.autosave.request("contract");
    await g.play(1);
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(1);
    done();
    await settle();
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(2);
  });

  it("a write that fails after another game began owes that game nothing: no save, no wait", async () => {
    let fail = () => {};
    const g = make(() => new Promise<void>((_r, reject) => void (fail = () => reject(FULL))));
    g.autosave.request("quest");
    await g.play(1);
    g.newGame();
    fail();
    await settle();
    expect(g.autosave.waiting).toBeNull();
    expect(g.view.failed).toHaveBeenCalledTimes(1);
    g.autosave.request("contract");
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(2);
  });

  it("another game after a failure starts clean: its first save goes out at once and tells its own failure", async () => {
    const g = make(maybe);
    g.autosave.request("quest");
    await g.play(1);
    g.newGame();
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(1);
    g.autosave.request("quest");
    await g.play(1);
    expect(g.writes).toHaveBeenCalledTimes(2);
    expect(g.view.failed).toHaveBeenCalledTimes(2);
  });
});

describe("a game an error may have damaged (G-2180, G-2190)", () => {
  it("held back: told once per interval, and at once in another game that is damaged too", async () => {
    const g = make(() => Promise.resolve());
    g.state.broken = true;
    g.autosave.request("quest");
    await g.play(1);
    expect(g.view.held).toHaveBeenCalledTimes(1);
    await g.play(AUTOSAVE_INTERVAL_TICKS - 1);
    expect(g.view.held).toHaveBeenCalledTimes(1);
    g.newGame(5000);
    g.autosave.request("quest");
    await g.play(1);
    expect(g.view.held).toHaveBeenCalledTimes(2);
    expect(g.writes).not.toHaveBeenCalled();
  });

  it("with autosave off: told once in the game, at the first step after, and never of a hold", async () => {
    const g = make(() => Promise.resolve());
    g.state.enabled = false;
    await g.play(1);
    expect(g.view.damaged).not.toHaveBeenCalled();
    g.state.broken = true;
    await g.play(1);
    expect(g.view.damaged).toHaveBeenCalledTimes(1);
    await g.play(AUTOSAVE_INTERVAL_TICKS * 2);
    expect(g.view.damaged).toHaveBeenCalledTimes(1);
    expect(g.view.held).not.toHaveBeenCalled();
    g.newGame(5000);
    await g.play(1);
    expect(g.view.damaged).toHaveBeenCalledTimes(2);
  });

  it("with autosave on: only of the hold", async () => {
    const g = make(() => Promise.resolve());
    g.state.broken = true;
    g.autosave.request("quest");
    await g.play(1);
    expect(g.view.damaged).not.toHaveBeenCalled();
    expect(g.view.held).toHaveBeenCalledTimes(1);
  });
});

describe("the autosave over the browser's database (G-1878, G-1881)", () => {
  it("the database fails for a while: the retry reaches a new connection and the save is there", async () => {
    const opens = vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("Internal error", "UnknownError");
    });
    const store = new IndexedDbSaveStore("autosave-retry");
    const g = make(() => store.put(AUTOSAVE_SLOT, "the game"));
    g.autosave.request("quest");
    await g.play(1);
    expect(g.view.failed).toHaveBeenCalledTimes(1);
    opens.mockRestore();
    await g.play(AUTOSAVE_RETRY_TICKS);
    await vi.waitFor(() => expect(g.view.saved).toHaveBeenCalledTimes(1));
    expect(await store.get(AUTOSAVE_SLOT)).toBe("the game");
    expect(await new SavePersistence(store).list()).toHaveLength(1);
  });

  it("the database does not answer at all (G-2003): told as any failure, and the next try reaches it", async () => {
    // Another tab's old connection stands in the way of a deletion, and every open waits behind it.
    const name = "autosave-no-answer";
    const inTheWay = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open(name, 1);
      request.onsuccess = () => resolve(request.result);
    });
    indexedDB.deleteDatabase(name);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const store = new IndexedDbSaveStore(name);
      let state = "older";
      const g = make(() => store.put(AUTOSAVE_SLOT, state));
      const play = (ticks: number) => Promise.all([g.play(ticks), vi.advanceTimersByTimeAsync(0)]);
      g.autosave.request("quest");
      await play(1);
      await play(AUTOSAVE_RETRY_TICKS);
      expect(g.writes).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS);
      expect(g.view.failed).toHaveBeenCalledTimes(1);
      expect(g.autosave.waiting).toBe("quest");
      inTheWay.close();
      state = "newer";
      await play(AUTOSAVE_RETRY_TICKS);
      vi.useRealTimers();
      await vi.waitFor(() => expect(g.view.saved).toHaveBeenCalledTimes(1));
      expect(await store.get(AUTOSAVE_SLOT)).toBe("newer");
    } finally {
      vi.useRealTimers();
    }
  });
});
