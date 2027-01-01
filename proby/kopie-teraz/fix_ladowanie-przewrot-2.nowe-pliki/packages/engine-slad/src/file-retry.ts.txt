import { fetchBytes } from "./renderer/model-fetch";

/**
 * Seconds of frames before a file that failed to load is asked for again, doubled after each
 * failure up to the longest wait (G-807): a download cut off once must not leave Seki, who is
 * never spawned again, a procedural rig for the rest of the game, nor a missing file be asked
 * for every frame.
 */
export const FILE_RETRY_S = 5;
export const FILE_RETRY_MAX_S = 60;

/** Asking again would bring the same: the server has no such file, or what came cannot be read. */
export class FileGone extends Error {}

/** Whether a server that answered with this error may have the file later (it is down, or too busy), unlike a 404. */
export const comesBack = (status: number): boolean => status >= 500 || status === 408 || status === 429;

/**
 * A file's bytes; throws `FileGone` when asking again is no use, another error when the connection or
 * the server failed, one that never answers or stops halfway too (G-2138, the models' limits).
 */
export const fetchFile = (url: string): Promise<ArrayBuffer> =>
  fetchBytes(url, ({ status }) => {
    const why = `${url}: ${status}`;
    return comesBack(status) ? new Error(why) : new FileGone(why);
  });

/** What `parse` makes of a file that came; a file it cannot read would come the same again (`FileGone`). */
export const readable = <T>(parse: () => T): T => {
  try {
    return parse();
  } catch (err: unknown) {
    throw new FileGone(err instanceof Error ? err.message : String(err));
  }
};

interface Failure {
  /** Seconds between the last failure and the next ask. */
  wait: number;
  /** Seconds left of it; below zero the file may be asked for. */
  left: number;
  waiting: (() => void)[];
}

/**
 * When to ask again for the files that failed, one clock per file for everyone who needs it
 * (G-1940): characters, the donors of their clothes, weapons, and every other file of the game
 * (G-2129, G-2130). However many wait for a file, its clock lets them all go in one frame; those
 * that read it each on their own (two scenes, the city and a car) share the download then
 * (`ModelBytes`), so it is asked for as often as for one. The clocks run on the frames' time (`update`).
 */
export class FileRetries {
  private readonly failures = new Map<string, Failure>();

  /** The file failed; returns the seconds until the next ask. A second failure during a wait does not lengthen it. */
  failed(url: string): number {
    const last = this.failures.get(url);
    if (last && last.left > 0) return last.wait;
    const wait = last ? Math.min(FILE_RETRY_MAX_S, last.wait * 2) : FILE_RETRY_S;
    this.failures.set(url, { wait, left: wait, waiting: [] });
    return wait;
  }

  /** The file came: whoever waited for it goes on at once. */
  loaded(url: string): void {
    const last = this.failures.get(url);
    this.failures.delete(url);
    for (const go of last?.waiting ?? []) go();
  }

  /** The file failed and its next ask is still to come. */
  waits(url: string): boolean {
    return (this.failures.get(url)?.left ?? 0) > 0;
  }

  /** The file failed and has not come since: an ask for it now is another try. */
  lost(url: string): boolean {
    return this.failures.has(url);
  }

  /** Resolves once none of the files waits; at once when none does. */
  async due(urls: readonly string[]): Promise<void> {
    for (;;) {
      const failure = urls.map((url) => this.failures.get(url)).find((f) => f !== undefined && f.left > 0);
      if (!failure) return;
      await new Promise<void>((go) => failure.waiting.push(go));
    }
  }

  /**
   * Asks for a file until it comes, each time once its clock lets it: what `ask` brought, or null
   * when it is no use (`FileGone`) or nobody needs it any more (`live`).
   */
  async again<T>(url: string, ask: () => Promise<T>, live: () => boolean = () => true): Promise<T | null> {
    for (;;) {
      await this.due([url]);
      if (!live()) return null;
      try {
        const file = await ask();
        this.loaded(url);
        return file;
      } catch (err: unknown) {
        if (err instanceof FileGone) return null;
        this.failed(url);
      }
    }
  }

  update(dt: number): void {
    for (const [url, f] of this.failures) {
      f.left -= dt;
      if (f.left <= 0) for (const go of f.waiting.splice(0)) go();
      // Nobody has asked since: a failure long after starts from the short wait again.
      if (f.left <= -FILE_RETRY_MAX_S) this.failures.delete(url);
    }
  }
}

const perEngine = new WeakMap<object, FileRetries>();

/** The clocks of the engine's files, shared by the game's scene and the menu's preview (ADR-0015): whichever is drawn moves them. */
export const fileRetriesOf = (engine: object): FileRetries => {
  let retries = perEngine.get(engine);
  if (!retries) perEngine.set(engine, (retries = new FileRetries()));
  return retries;
};
