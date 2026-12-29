import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CRASH_NOTICE_MS, throwLater } from "../src/crash-watch";
import { STOP_AFTER_FRAMES, STOP_AFTER_MS, guardFrames } from "../src/frame-guard";

/** The page's frames past an error (G-2180): the clock and what each frame does by hand. */
const guarded = () => {
  const page = { at: 1_000_000, error: null as unknown, drawn: 0, reports: [] as unknown[], stops: [] as unknown[], mended: 0, mend: null as unknown };
  const frame = guardFrames(
    () => {
      if (page.error !== null) throw page.error;
      page.drawn++;
    },
    {
      now: () => page.at,
      mend: () => {
        page.mended++;
        if (page.mend !== null) throw page.mend;
      },
      report: (e) => void page.reports.push(e), stop: (e) => void page.stops.push(e),
    },
  );
  /** `n` frames `ms` apart, each with `error` or whole. */
  const run = (n: number, ms: number, error: unknown = null) => {
    for (let i = 0; i < n; i++) {
      page.at += ms;
      page.error = error;
      frame();
    }
  };
  return { page, run };
};

const boom = new Error("boom");

describe("guardFrames", () => {
  it("loses the frame that threw and draws the next one", () => {
    const { page, run } = guarded();
    run(3, 16);
    run(1, 16, boom);
    run(3, 16);
    expect(page).toMatchObject({ drawn: 6, reports: [boom], stops: [] });
  });

  it("mends the picture after a frame that threw, and after no other; one that will not be mended is told of too", () => {
    const { page, run } = guarded();
    run(3, 16);
    expect(page.mended).toBe(0);
    run(1, 16, boom);
    expect(page.mended).toBe(1);
    page.mend = new Error("no mending");
    run(1, 16, boom);
    run(2, 16);
    expect(page).toMatchObject({ mended: 2, drawn: 5, reports: [boom, page.mend] });
  });

  it("stops once no frame got through for two seconds, says so once and tries no more", () => {
    const { page, run } = guarded();
    // The first of them starts the clock; the last comes a millisecond before the time is up.
    run(20, 100, boom);
    run(1, STOP_AFTER_MS - 1901, boom);
    expect(page.stops).toEqual([]);
    run(1, 1, boom);
    expect(page.stops).toEqual([boom]);
    run(5, 1000);
    expect(page.stops).toEqual([boom]);
    expect(page.drawn).toBe(0);
  });

  it("goes on when a frame gets through just before the time is up, and counts anew after it", () => {
    const { page, run } = guarded();
    for (let i = 0; i < 3; i++) {
      run(1, 16, boom);
      run(19, 100, boom);
      run(1, 16);
    }
    expect(page).toMatchObject({ drawn: 3, stops: [] });
  });

  it("does not take a few errors far apart, a hidden tab between them, for a stopped game", () => {
    const { page, run } = guarded();
    run(STOP_AFTER_FRAMES - 1, 60_000, boom);
    expect(page.stops).toEqual([]);
    run(1, 16, boom);
    expect(page.stops).toEqual([boom]);
  });

  it("bounds what a player waits by: over a second at any screen, a few seconds at most even at 5 frames a second", () => {
    for (const [hz, least, most] of [[240, 1.5, 2.5], [60, 1.5, 2.5], [5, 1.5, 2.5]] as const) {
      const { page, run } = guarded();
      let frames = 0;
      while (page.stops.length === 0 && frames < 10_000) {
        run(1, 1000 / hz, boom);
        frames++;
      }
      expect(frames / hz, `${hz} Hz`).toBeGreaterThan(least);
      expect(frames / hz, `${hz} Hz`).toBeLessThan(most);
    }
    // One error alone never stops it, nor two.
    expect(STOP_AFTER_FRAMES).toBeGreaterThan(2);
    expect(STOP_AFTER_FRAMES).toBeLessThanOrEqual(10);
  });

  it("tells each kind of error once per notice window, whatever its numbers, and another one at once", () => {
    const { page, run } = guarded();
    /** Every other frame throws, so the game goes on with it. */
    const flicker = (n: number, ms: number, error: (i: number) => Error) => {
      for (let i = 0; i < n; i++) {
        run(1, ms / 2, error(i));
        run(1, ms / 2);
      }
    };
    flicker(100, 32, (i) => new Error(`no chunk ${i}_0`));
    expect(page.reports).toHaveLength(1);
    run(1, 1, boom);
    run(1, 1);
    expect(page.reports).toHaveLength(2);
    expect(page.reports[1]).toBe(boom);
    expect(page.stops).toEqual([]);

    const other = guarded();
    other.run(1, 0, boom);
    other.run(1, 0);
    other.run(1, CRASH_NOTICE_MS - 1, boom);
    other.run(1, 0);
    expect(other.page.reports).toHaveLength(1);
    other.run(1, 1, boom);
    expect(other.page.reports).toHaveLength(2);
  });
});

describe("throwLater", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("throws the error itself, with its stack, out of the frame", () => {
    const later: (() => void)[] = [];
    vi.stubGlobal("queueMicrotask", (f: () => void) => void later.push(f));
    throwLater(boom);
    expect(later).toHaveLength(1);
    expect(later[0]).toThrow(boom);
  });
});

describe("the page", () => {
  it("runs its frames through the guard, the reference still's alone without it, and stops the hotkeys with the game", () => {
    const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
    expect(main).toContain("if (reference) stage.engine.runRenderLoop(pageFrame);\nelse runFrames(pageFrame, {");
    expect(main.match(/runRenderLoop\(/g)).toHaveLength(1);
    expect(main).toMatch(/const pageFrame = \(\) => \{[^}]*loop\.frame\(\);/);
    expect(main).toContain("stopped: () => ui.getState().stopped !== null");
    expect(main).toContain("bindCrashWatch(window, canvas, () => performance.now(), crashNotice(ui, __APP_VERSION__));");
  });
});
