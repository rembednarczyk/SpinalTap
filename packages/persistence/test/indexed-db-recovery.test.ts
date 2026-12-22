import "fake-indexeddb/auto";
import { forceCloseDatabase } from "fake-indexeddb";
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IndexedDbSaveStore, SavePersistence } from "../src";
import { snapshot } from "./fixtures";

/*
 * The store after a failure of the browser's database (G-1878): one error, on opening or of a connection the browser
 * dropped (Safari in the background), is not kept until the page reloads. The next try opens the database anew.
 */

/** The test runner's Node, which this browser package has no types of. */
declare const process: Record<"on" | "off", (event: "unhandledRejection", listener: () => void) => void>;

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

/** An open that fails the way the browser's does: an error event on its request. */
const failingOpen = (name = "UnknownError") => (): IDBOpenDBRequest => {
  const events = new EventTarget();
  const request = Object.create(IDBOpenDBRequest.prototype, {
    error: { value: new DOMException("Internal error opening backing store", name) },
    addEventListener: { value: events.addEventListener.bind(events) },
    removeEventListener: { value: events.removeEventListener.bind(events) },
  }) as IDBOpenDBRequest;
  queueMicrotask(() => events.dispatchEvent(new Event("error")));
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
