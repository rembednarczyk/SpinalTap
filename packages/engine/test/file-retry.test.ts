import { describe, expect, it } from "vitest";
import { FILE_RETRY_MAX_S, FILE_RETRY_S, FileRetries } from "../src/file-retry";

const A = "a.vrm";
const B = "b.vrm";

/** Whether a wait for `urls` is over. */
const over = async (retries: FileRetries, urls: readonly string[]): Promise<boolean> => {
  let done = false;
  void retries.due(urls).then(() => (done = true));
  await new Promise((ok) => setTimeout(ok, 0));
  return done;
};

describe("the clock of the files that failed (G-1940)", () => {
  it("waits 5 s after a failure, twice as long after each next one, a minute at most", () => {
    const retries = new FileRetries();
    for (const wait of [5, 10, 20, 40, 60, 60]) {
      expect(retries.failed(A)).toBe(wait);
      retries.update(wait - 0.01);
      expect(retries.waits(A), `${wait - 0.01} s`).toBe(true);
      retries.update(0.01 + 1e-9);
      expect(retries.waits(A), `${wait} s`).toBe(false);
    }
  });

  it("does not lengthen a wait under way: a loading screen's ask that fails meanwhile", () => {
    const retries = new FileRetries();
    retries.failed(A);
    retries.update(3);
    expect(retries.failed(A)).toBe(FILE_RETRY_S);
    retries.update(2);
    expect(retries.waits(A)).toBe(false);
  });

  it("starts from the short wait after the file has come", () => {
    const retries = new FileRetries();
    retries.failed(A);
    retries.update(5);
    retries.failed(A);
    retries.loaded(A);
    expect(retries.waits(A)).toBe(false);
    expect(retries.failed(A)).toBe(FILE_RETRY_S);
  });

  it("forgets a failure nobody asked about for a minute after its wait, not sooner", () => {
    for (const [quiet, wait] of [[FILE_RETRY_MAX_S - 1, 2 * FILE_RETRY_S], [FILE_RETRY_MAX_S, FILE_RETRY_S]] as const) {
      const retries = new FileRetries();
      retries.failed(A);
      retries.update(FILE_RETRY_S);
      retries.update(quiet);
      expect(retries.failed(A), `${quiet} s later`).toBe(wait);
    }
  });

  it("lets go of whoever waits once every file may be asked for, and at once when it comes", async () => {
    const retries = new FileRetries();
    expect(await over(retries, [A, B])).toBe(true);
    retries.failed(A);
    retries.update(2);
    retries.failed(B);
    let done = false;
    void retries.due([A, B]).then(() => (done = true));
    const settle = () => new Promise((ok) => setTimeout(ok, 0));
    retries.update(3);
    await settle();
    expect(done, "B still waits").toBe(false);
    retries.update(2);
    await settle();
    expect(done).toBe(true);
    retries.failed(A);
    let come = false;
    void retries.due([A]).then(() => (come = true));
    await settle();
    expect(come).toBe(false);
    retries.loaded(A);
    await settle();
    expect(come).toBe(true);
  });
});
