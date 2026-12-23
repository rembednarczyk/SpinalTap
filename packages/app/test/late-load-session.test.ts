import { MemorySaveStore } from "@seki/persistence";
import { W3_SLICE_SLOT } from "@seki/ui";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1990: the slot is read while the player goes on. The start asked for last wins and the way to the title voids
 * every one before it, so a slot read late no longer replaces the game she chose since. The store answers when the
 * test says so.
 */

/** A store whose reads and writes wait, once `slow`, for `answer`. */
class SlowStore extends MemorySaveStore {
  slow = false;
  private waiting: { readonly slot: string; readonly go: (broken: boolean) => void }[] = [];

  private async wait(slot: string): Promise<void> {
    if (!this.slow) return;
    await new Promise<void>((resolve, reject) => this.waiting.push({ slot, go: (broken) => (broken ? reject(new Error("no disk")) : resolve()) }));
  }
  override async get(slot: string) {
    await this.wait(slot);
    return super.get(slot);
  }
  override async put(slot: string, value: string) {
    await this.wait(slot);
    return super.put(slot, value);
  }
  /** What was asked of `slot` so far is answered, or fails; true when something was. */
  async answer(slot: string, broken = false): Promise<boolean> {
    const due = this.waiting.filter((w) => w.slot === slot);
    this.waiting = this.waiting.filter((w) => w.slot !== slot);
    for (const w of due) w.go(broken);
    await flush();
    return due.length > 0;
  }
}
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A game played on since "slot-1" (at tick 10) and "slot-2" (at tick 20) were saved, on a store that is slow from now on. */
const playing = async () => {
  const store = new SlowStore();
  const t = setup(store);
  const { session, ui, render } = t;
  session.newGame();
  steps(session, 10);
  await session.saves.saveAsync("slot-1");
  steps(session, 10);
  await session.saves.saveAsync("slot-2");
  steps(session, 10);
  store.slow = true;
  const counts = { games: 0 };
  render.clear = () => void counts.games++;
  const titles = () => ui.getState().toasts.map((x) => (typeof x.title === "string" ? x.title : x.title.key));
  return { ...t, store, counts, titles };
};
type Playing = Awaited<ReturnType<typeof playing>>;
let g: Playing;

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(async () => void (g = await playing()));

describe("a slot read late (G-1990)", () => {
  it("in time it loads: the slot's game is on, the menu free again", async () => {
    const loaded = g.session.saves.loadAsync("slot-1");
    expect(g.ui.getState().busy).toBe(true);
    await g.store.answer("slot-1");
    expect(await loaded).toBe(true);
    expect(g.session.sim.tick).toBe(10);
    expect(g.counts.games).toBe(1);
    expect(g.titles()).toEqual(["Game loaded"]);
    expect(g.ui.getState().busy).toBe(false);
  });

  it.each([
    ["read", false],
    ["failed", true],
  ])("after the way to the title the screen stays there, the slot %s", async (_, broken) => {
    const before = g.session.sim;
    const loaded = g.session.saves.loadAsync("slot-1");
    g.session.intents.quitToTitle();
    const shown = g.titles();
    expect(await g.store.answer("slot-1", broken)).toBe(true);
    expect(await loaded).toBe(false);
    expect(g.session.screen).toBe("title");
    expect(g.session.sim).toBe(before);
    expect(g.counts.games).toBe(0);
    expect(g.titles()).toEqual(shown);
    expect(g.ui.getState().busy).toBe(false);
  });

  it.each(["slot-1", "an empty slot"])("a new game started meanwhile goes on (%s)", async (slot) => {
    const loaded = g.session.saves.loadAsync(slot);
    g.session.intents.newGame();
    const { sim } = g.session;
    const shown = g.titles();
    steps(g.session, 3);
    await g.store.answer(slot);
    expect(await loaded).toBe(false);
    expect(g.session.sim).toBe(sim);
    expect(g.counts.games).toBe(1);
    expect(g.titles()).toEqual(shown);
  });

  it("a jump to a snapshot meanwhile (the debug's) goes on", async () => {
    const snapshot = g.session.saves.snapshot();
    const loaded = g.session.saves.loadAsync("slot-1");
    g.session.restore(snapshot, false);
    await g.store.answer("slot-1");
    expect(await loaded).toBe(false);
    expect(g.session.sim.tick).toBe(30);
    expect(g.counts.games).toBe(1);
  });

  it.each([
    ["first", ["slot-1", "slot-2"]],
    ["last", ["slot-2", "slot-1"]],
  ])("of two quick loads only the later replaces the game, the earlier read %s", async (_, order) => {
    const first = g.session.saves.loadAsync("slot-1");
    const second = g.session.saves.loadAsync("slot-2");
    for (const slot of order) await g.store.answer(slot);
    expect([await first, await second]).toEqual([false, true]);
    expect(g.session.sim.tick).toBe(20);
    expect(g.counts.games).toBe(1);
    expect(g.titles()).toEqual(["Game loaded"]);
    expect(g.ui.getState().busy).toBe(false);
  });

  it("a load that does not come through leaves the game running, and the next one loads", async () => {
    const failed = g.session.saves.loadAsync("slot-1");
    await g.store.answer("slot-1", true);
    expect(await failed).toBe(false);
    expect(g.counts.games).toBe(0);
    expect(g.titles()).toContain("Couldn't load the game");
    expect(g.ui.getState().busy).toBe(false);
    const next = g.session.saves.loadAsync("slot-1");
    await g.store.answer("slot-1");
    expect(await next).toBe(true);
    expect(g.session.sim.tick).toBe(10);
  });
});

describe("a start save written late (G-1990)", () => {
  const slice = async (): Promise<void> => {
    await g.store.answer(W3_SLICE_SLOT);
    await g.store.answer(W3_SLICE_SLOT);
  };
  const AT_W3 = "newGame.w3Place";

  it("in time it starts, with its card", async () => {
    const started = g.session.starts.startW3SliceAsync();
    await slice();
    expect(await started).toBe(true);
    expect(g.counts.games).toBe(1);
    expect(g.titles()).toContain(AT_W3);
  });

  it.each([
    ["while it is written", 0],
    ["while it is read back", 1],
  ])("a new game started %s goes on, with no card of the slice", async (_, answers) => {
    const started = g.session.starts.startW3SliceAsync();
    for (let i = 0; i < answers; i++) expect(await g.store.answer(W3_SLICE_SLOT)).toBe(true);
    g.session.intents.newGame();
    const { sim } = g.session;
    await slice();
    expect(await started).toBe(false);
    expect(g.session.sim).toBe(sim);
    expect(g.counts.games).toBe(1);
    expect(g.titles()).not.toContain(AT_W3);
  });

  it("the way to the title while it is written stays on the title", async () => {
    const started = g.session.starts.startW3SliceAsync();
    g.session.intents.quitToTitle();
    await slice();
    expect(await started).toBe(false);
    expect(g.session.screen).toBe("title");
    expect(g.counts.games).toBe(0);
  });

  it("a load asked for before it loses to it", async () => {
    const loaded = g.session.saves.loadAsync("slot-1");
    const started = g.session.starts.startW3SliceAsync();
    await g.store.answer("slot-1");
    expect(await loaded).toBe(false);
    expect(g.counts.games).toBe(0);
    await slice();
    expect(await started).toBe(true);
    expect(g.counts.games).toBe(1);
  });

  it("a storage that will not take it says so, also after the way to the title", async () => {
    const started = g.session.starts.startW3SliceAsync();
    g.session.intents.quitToTitle();
    await g.store.answer(W3_SLICE_SLOT, true);
    expect(await started).toBe(false);
    expect(g.titles()).toContain("Save failed");
  });
});
