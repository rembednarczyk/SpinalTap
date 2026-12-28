import "fake-indexeddb/auto";
import { forceCloseDatabase } from "fake-indexeddb";
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IndexedDbSaveStore, OPEN_LIMIT_MS, SavePersistence } from "../src";
import { snapshot } from "./fixtures";

/*
 * The store after a failure of the browser's database (G-1878): one error, on opening or of a connection the browser
 * dropped (Safari in the background), is not kept until the page reloads. The next try opens the database anew.
 */

/** The test runner's Node, which this browser package has no types of. */
declare const process: Record<"on" | "off", (event: "unhandledRejection", listener: () => void) => void>;
/** Node's own turn of the loop, the one `fake-indexeddb` runs in: the fake timers leave it be. */
declare const setImmediate: (turn: () => void) => void;

let dbCounter = 0;
/** Every connection the store opened, in order. */
let opened: IDBDatabase[] = [];
let opens: MockInstance<IDBFactory["open"]>;
const realOpen = indexedDB.open.bind(indexedDB);
const openAsUsual = (name: string, version?: number): IDBOpenDBRequest => {
  const request = realOpen(name, version);
  request.addEventListener("success", () => opened.push(request.result));
  return request;
};

beforeEach(() => {
  opened = [];
  opens = vi.spyOn(indexedDB, "open").mockImplementation(openAsUsual);
});
afterEach(() => vi.restoreAllMocks());

const store = () => new IndexedDbSaveStore(`recovery-${dbCounter++}`);

/** An open that fails the way the browser's does, an error event on its request, once `fail` is called. */
const openToFail = (name: string) => {
  const events = new EventTarget();
  const request = Object.create(IDBOpenDBRequest.prototype, {
    error: { value: new DOMException("Internal error opening backing store", name) },
    addEventListener: { value: events.addEventListener.bind(events) },
    removeEventListener: { value: events.removeEventListener.bind(events) },
  }) as IDBOpenDBRequest;
  return { request, fail: () => void events.dispatchEvent(new Event("error")) };
};
const failingOpen = (name = "UnknownError") => (): IDBOpenDBRequest => {
  const { request, fail } = openToFail(name);
  queueMicrotask(fail);
  return request;
};

/** An open the browser refuses on the spot, with no request at all. */
const throwingOpen = (name: string) => (): IDBOpenDBRequest => {
  throw new DOMException("refused", name);
};

/** The browser drops the connection inside the next transaction, once its request is in. */
const dropInNextTransaction = (db: IDBDatabase): void => {
  const transaction = db.transaction.bind(db);
  vi.spyOn(db, "transaction").mockImplementationOnce((...args) => {
    const tx = transaction(...args);
    queueMicrotask(() => {
      tx.abort();
      forceCloseDatabase(db as never);
    });
    return tx;
  });
};

const aTask = () => new Promise((r) => setTimeout(r, 5));

describe("IndexedDbSaveStore after a failure of the database (G-1878)", () => {
  it.each([
    ["an error event", failingOpen()],
    ["a throw", throwingOpen("UnknownError")],
  ])("one failed open (%s) does not fail the save: it opens again", async (_name, fail) => {
    const s = store();
    opens.mockImplementationOnce(fail);
    await s.put("quick", "a");
    expect(await s.get("quick")).toBe("a");
    expect(opens).toHaveBeenCalledTimes(2);
  });

  it("a database that will not open fails with its own error after two tries, and the next call finds it back", async () => {
    const s = store();
    opens.mockImplementation(failingOpen());
    await expect(s.put("quick", "a")).rejects.toThrow("Internal error opening backing store");
    expect(opens).toHaveBeenCalledTimes(2);
    await expect(s.get("quick")).rejects.toThrow("Internal error opening backing store");
    await expect(s.keys()).rejects.toThrow("Internal error opening backing store");
    expect(opens).toHaveBeenCalledTimes(6);
    opens.mockImplementation(openAsUsual);
    await s.put("quick", "a");
    expect(await s.keys()).toEqual(["quick"]);
  });

  it("a connection dropped inside a write: the slot holds the new save", async () => {
    const s = store();
    await s.put("quick", "old");
    dropInNextTransaction(opened[0]!);
    await s.put("quick", "new");
    expect(await s.get("quick")).toBe("new");
    expect(opened).toHaveLength(2);
  });

  it("a write that fails for good leaves the save the slot had", async () => {
    const s = store();
    await s.put("quick", "old");
    dropInNextTransaction(opened[0]!);
    opens.mockImplementationOnce(failingOpen());
    await expect(s.put("quick", "new")).rejects.toThrow("Internal error opening backing store");
    expect(await s.get("quick")).toBe("old");
  });

  it("a connection dropped inside a read: the read comes back with the save", async () => {
    const s = store();
    await s.put("quick", "a");
    dropInNextTransaction(opened[0]!);
    expect(await s.get("quick")).toBe("a");
    dropInNextTransaction(opened[1]!);
    expect(await s.keys()).toEqual(["quick"]);
    expect(opened).toHaveLength(3);
  });

  it("a connection dropped between calls is not used again", async () => {
    const s = store();
    await s.put("quick", "a");
    forceCloseDatabase(opened[0] as never);
    await aTask();
    const dead = vi.spyOn(opened[0]!, "transaction");
    expect(await s.get("quick")).toBe("a");
    expect(dead).not.toHaveBeenCalled();
    expect(opened).toHaveLength(2);
  });

  it("the old connection's late notice does not drop the new one", async () => {
    const s = store();
    await s.put("quick", "a");
    opened[0]!.close();
    expect(await s.get("quick")).toBe("a");
    forceCloseDatabase(opened[0] as never);
    await aTask();
    expect(await s.get("quick")).toBe("a");
    expect(opened).toHaveLength(2);
  });

  it("a connection dropped inside a read leaves no rejection unhandled: the crash watch would tell of a broken game", async () => {
    const s = store();
    await s.put("quick", "a");
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      dropInNextTransaction(opened[0]!);
      expect(await s.get("quick")).toBe("a");
      await aTask();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("lets go of the database when another page deletes it, and starts it over", async () => {
    const s = store();
    await s.put("quick", "a");
    const name = opened[0]!.name;
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name);
      request.onblocked = () => {
        opened[0]!.close();
        reject(new Error("the store kept the database"));
      };
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error("not deleted"));
    });
    expect(await s.keys()).toEqual([]);
    await s.put("quick", "b");
    expect(await s.get("quick")).toBe("b");
  });

  it("two saves at once on a dropped connection both land, on one new connection", async () => {
    const s = store();
    await s.put("quick", "old");
    opened[0]!.close();
    await Promise.all([s.put("quick", "mine"), s.put("auto", "its own")]);
    expect(await s.get("quick")).toBe("mine");
    expect(await s.get("auto")).toBe("its own");
    expect(opened).toHaveLength(2);
  });

  it("does not write an older save again over a newer one in the same slot", async () => {
    const s = store();
    await s.put("quick", "0");
    // The first of the two fails alone (a full disk), the second goes through.
    const db = opened[0]!;
    vi.spyOn(db, "transaction").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const [first, second] = await Promise.allSettled([s.put("quick", "1"), s.put("quick", "2")]);
    expect(first).toMatchObject({ status: "rejected", reason: { name: "QuotaExceededError" } });
    expect(second.status).toBe("fulfilled");
    expect(await s.get("quick")).toBe("2");
  });

  it("the saves over it: a load and the list after one failure are whole", async () => {
    const saves = new SavePersistence(store());
    await saves.save("quick", snapshot());
    opened[0]!.close();
    expect((await saves.list()).map((i) => i.slot)).toEqual(["quick"]);
    opened[1]!.close();
    expect((await saves.load("quick"))?.tick).toBe(snapshot().tick);
  });
});

describe("IndexedDbSaveStore when the database does not answer (G-2003)", () => {
  /** Fake timers, but the task `fake-indexeddb` runs its own steps in. */
  beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
  afterEach(() => vi.useRealTimers());

  /** The next open answers only once `release` is called; the one after it as usual. */
  const hold = () => {
    const gate: { release: () => void } = { release: () => {} };
    opens.mockImplementationOnce((name, version) => {
      const request = openAsUsual(name, version);
      const waiting = new Promise<void>((r) => void (gate.release = r));
      const listen = request.addEventListener.bind(request);
      request.addEventListener = ((type: string, heard: (e: Event) => void) => listen(type, type === "success" ? (e) => void waiting.then(() => heard(e)) : heard)) as typeof request.addEventListener;
      return request;
    });
    return gate;
  };
  const settled = async (work: Promise<unknown>) => {
    const seen = vi.fn();
    void work.then(seen, seen);
    await vi.advanceTimersByTimeAsync(0);
    return () => seen.mock.calls.length > 0;
  };
  /** The turns a request of the fake database takes. */
  const turns = async () => {
    for (let i = 0; i < 20; i++) await new Promise<void>((r) => setImmediate(r));
  };

  it.each([
    ["a save", (s: IndexedDbSaveStore) => s.put("quick", "a")],
    ["a load", (s: IndexedDbSaveStore) => s.get("quick")],
    ["the list", (s: IndexedDbSaveStore) => s.keys()],
  ])("%s fails at the limit, not before, and does not wait a second time", async (_, ask) => {
    hold();
    const asked = ask(store());
    const done = await settled(asked);
    await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS - 1);
    expect(done()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done()).toBe(true);
    await expect(asked).rejects.toMatchObject({ name: "TimeoutError" });
    expect(opens).toHaveBeenCalledTimes(1);
  });

  it("an answer just inside the limit is good", async () => {
    const s = store();
    const gate = hold();
    const saved = s.put("quick", "a");
    await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS - 1);
    gate.release();
    await saved;
    await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS);
    expect(await s.get("quick")).toBe("a");
    expect(opens).toHaveBeenCalledTimes(1);
  });

  it("a page held longer than the whole limit still takes the answer that waited behind it", async () => {
    const s = store();
    const gate = hold();
    const saved = s.put("quick", "a");
    // The page is free again: the timer whose time went by meanwhile comes first, the database's answer right after.
    await vi.advanceTimersToNextTimerAsync();
    gate.release();
    await saved;
    expect(await s.get("quick")).toBe("a");
    expect(opens).toHaveBeenCalledTimes(1);
  });

  it("the open that comes late writes nothing over the newer save, and is closed", async () => {
    const s = store();
    const gate = hold();
    const old = expect(s.put("auto", "older")).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS);
    await old;
    await s.put("auto", "newer");
    const closed = vi.spyOn(opened[0]!, "close");
    gate.release();
    await turns();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(await s.get("auto")).toBe("newer");
    expect(opens).toHaveBeenCalledTimes(2);
  });

  it("the open that fails after the limit leaves no rejection unhandled", async () => {
    const { request, fail } = openToFail("UnknownError");
    opens.mockImplementationOnce(() => request);
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const asked = expect(store().get("quick")).rejects.toMatchObject({ name: "TimeoutError" });
      await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS);
      await asked;
      fail();
      await turns();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("the limit is ten seconds", () => {
    expect(OPEN_LIMIT_MS).toBe(10_000);
  });
});

describe("IndexedDbSaveStore where the page may not store anything", () => {
  it.each([
    ["an error event", failingOpen("SecurityError")],
    ["a throw", throwingOpen("SecurityError")],
  ])("storage refused (%s): no saves in the list, a save says why", async (_name, fail) => {
    const s = store();
    opens.mockImplementation(fail);
    expect(await s.keys()).toEqual([]);
    await expect(s.put("quick", "a")).rejects.toMatchObject({ name: "SecurityError" });
  });

  it.each([undefined, null])("no IndexedDB in the browser (%s): no saves in the list, a save fails", async (none) => {
    vi.stubGlobal("indexedDB", none);
    try {
      const s = store();
      expect(await s.keys()).toEqual([]);
      await expect(s.put("quick", "a")).rejects.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
