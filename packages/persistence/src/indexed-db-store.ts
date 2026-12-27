import { type IDBPDatabase, type IDBPObjectStore, openDB } from "idb";
import type { SaveStore } from "./storage";

const DB_NAME = "seki-senshi";
const STORE = "saves";

/** The page may store nothing (no IndexedDB, site data blocked), so it has no saves either. Any other error may pass. */
const storageOff = (e: unknown): boolean =>
  (e instanceof DOMException && e.name === "SecurityError") || (globalThis as { indexedDB?: IDBFactory | null }).indexedDB == null;

/**
 * A read in a transaction of its own. `idb`'s shortcut leaves the `done` of a read nobody listens to, so a connection
 * lost inside one would also reach the console as an unhandled rejection; the request itself carries the error.
 */
const read = <T>(db: IDBPDatabase, ask: (saves: IDBPObjectStore<unknown, [typeof STORE], typeof STORE>) => Promise<T>): Promise<T> => {
  const tx = db.transaction(STORE);
  tx.done.catch(() => {});
  return ask(tx.store);
};

/** IndexedDB-backed SaveStore. One record per slot, value is the encoded save string. */
export class IndexedDbSaveStore implements SaveStore {
  private db: Promise<IDBPDatabase> | null = null;
  /** How many writes each slot was asked for: a failed one is not tried again over a newer one. */
  private readonly puts = new Map<string, number>();

  constructor(private readonly dbName = DB_NAME) {}

  private open(): Promise<IDBPDatabase> {
    if (this.db) return this.db;
    const opened: Promise<IDBPDatabase> = openDB(this.dbName, 1, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
      // The browser dropped the connection, or another page deletes or upgrades the database and waits for this one.
      terminated: () => this.forget(opened),
      blocking: () => this.forget(opened),
    });
    this.db = opened;
    return opened;
  }

  /** The next call opens the database anew; a connection opened since then stays. */
  private forget(opened: Promise<IDBPDatabase>): void {
    if (this.db === opened) this.db = null;
    void opened.then((db) => db.close()).catch(() => {});
  }

  private async attempt<T>(work: (db: IDBPDatabase) => Promise<T>): Promise<T> {
    const opened = this.open();
    try {
      return await work(await opened);
    } catch (e) {
      this.forget(opened);
      throw e;
    }
  }

  /**
   * Browsers name a lost connection differently and Safari may not announce it (G-1878), so any failure drops the
   * connection and is tried once more on a new one. The second failure is the caller's.
   */
  private async run<T>(work: (db: IDBPDatabase) => Promise<T>, again: () => boolean = () => true): Promise<T> {
    try {
      return await this.attempt(work);
    } catch (e) {
      if (!again()) throw e;
      return this.attempt(work);
    }
  }

  async get(slot: string): Promise<string | undefined> {
    const v: unknown = await this.run((db) => read(db, (saves) => saves.get(slot)));
    return typeof v === "string" ? v : undefined;
  }

  async put(slot: string, value: string): Promise<void> {
    const turn = (this.puts.get(slot) ?? 0) + 1;
    this.puts.set(slot, turn);
    await this.run(
      (db) => db.put(STORE, value, slot),
      () => this.puts.get(slot) === turn,
    );
  }

  async keys(): Promise<string[]> {
    try {
      return (await this.run((db) => read(db, (saves) => saves.getAllKeys()))).map(String);
    } catch (e) {
      if (storageOff(e)) return [];
      throw e;
    }
  }
}
