import { MemorySaveStore } from "@seki/persistence";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/* The list of saves when the browser's database does not answer (G-1878): an error the player sees, never "no saves". */

class Flaky extends MemorySaveStore {
  down = false;
  /** Each read of the list waits for its own, when set. */
  readonly gates: Promise<void>[] = [];
  override async keys() {
    const down = this.down;
    await this.gates.shift();
    if (down) throw new Error("connection lost");
    return super.keys();
  }
}

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

const list = ({ ui }: ReturnType<typeof setup>) => {
  const { slots, hasSaves, slotsUnread } = ui.getState();
  return { slots: slots.map((s) => s.slot), hasSaves, slotsUnread };
};

describe("the list of saves that could not be read (G-1878)", () => {
  it("at the start: unread, not empty; read again it is what the store holds", async () => {
    const store = new Flaky();
    store.down = true;
    const game = setup(store);
    await game.session.saves.refreshSlots();
    expect(list(game)).toEqual({ slots: [], hasSaves: false, slotsUnread: true });
    store.down = false;
    game.session.intents.refreshSlots();
    await vi.waitFor(() => expect(list(game)).toEqual({ slots: [], hasSaves: false, slotsUnread: false }));
  });

  it("after a save: the slots known before stay in the list", async () => {
    const store = new Flaky();
    const game = setup(store);
    game.session.newGame();
    steps(game.session, 2);
    expect(await game.session.saves.saveAsync("quick")).toBe(true);
    store.down = true;
    expect(await game.session.saves.saveAsync("slot-1")).toBe(true);
    expect(list(game)).toEqual({ slots: ["quick"], hasSaves: true, slotsUnread: true });
    store.down = false;
    await game.session.saves.refreshSlots();
    expect(list(game)).toEqual({ slots: ["quick", "slot-1"], hasSaves: true, slotsUnread: false });
  });

  it("a slow reading that fails after a newer one says nothing", async () => {
    const store = new Flaky();
    const game = setup(store);
    await game.session.saves.refreshSlots();
    let open = () => {};
    store.gates.push(new Promise<void>((r) => void (open = r)));
    store.down = true;
    const slow = game.session.saves.refreshSlots();
    store.down = false;
    await game.session.saves.refreshSlots();
    open();
    await slow;
    expect(list(game).slotsUnread).toBe(false);
  });
});
