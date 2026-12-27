import type { FrameRecord } from "@seki/engine";
import { translator } from "@seki/ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { restForWindow } from "../src/city-cost";
import { CostMeter, LONG_MS, NEAR } from "../src/city-cost-meter";
import { type CostWindow, costLine, costRows } from "../src/city-cost-report";
import { CostRun, type CostVariant } from "../src/city-cost-run";
import { NO_WORK } from "./fixtures/frame-work";
import { REST_GAPS, SAME, periodOf, restPeriod, sameRefresh } from "../src/screen-period";

/** `?koszt=` on a phone: a window at the screen's or the processor's limit no longer shows the graphics card's cost, and says so. */

const HZ60 = 1000 / 60;
/** `turn`: the longest since the drawn frame before began; `gap`: from its beat to this one's. */
const frame = (at: number, ms: number, turn = 9, gap = ms): FrameRecord => ({ at, ms, cpu: turn, turn, step: 2, draw: 5, work: NO_WORK, idle: 0, refused: 0, gap, programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 });

/** 15 s of a phone: the page turns with the screen, the processor takes `cpu` and the card `gpu` a frame (each ±20%), two frames in flight, the least of `GpuPacer`. `rests`: the browser itself gives no turn while the card is behind, and the period is known from the rest. */
const phone = (hz: number, cpu: number, gpu: number, rests = false) => {
  const m = new CostMeter(0, Infinity, rests ? 1000 / hz : null);
  let seed = 1;
  const about = (ms: number) => ms * (0.8 + 0.4 * ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const inFlight: number[] = [];
  let [busy, card, last] = [0, 0, 0];
  let before = { at: 0, turn: 0 };
  for (let at = 0; at < 15_000; at += 1000 / hz) {
    if (at < busy) continue;
    while (inFlight.length > 0 && inFlight[0]! <= at) inFlight.shift();
    const behind = inFlight.length >= 2;
    if (!behind || !rests) m.addTurn(at);
    if (behind) continue;
    const turn = about(cpu);
    busy = at + turn;
    card = Math.max(card, busy) + about(gpu);
    inFlight.push(card);
    m.add(frame(busy, busy - last, before.turn, at - before.at), null);
    before = { at, turn };
    last = busy;
  }
  return m.sample();
};

describe("a window at the limit", () => {
  it.each([false, true])("is one where the card's cost does not move the mean (the browser holds the turns back: %s)", (rests) => {
    const held = (hz: number, cpu: number, gpus: readonly number[]) => gpus.map((gpu) => phone(hz, cpu, gpu, rests).limit !== null);
    expect(held(60, 9, [8, 12, 15])).toEqual([true, true, true]);
    expect(held(60, 9, [20, 25, 28, 33, 40])).toEqual([false, false, false, false, false]);
    expect(held(60, 20, [8, 15, 22, 28])).toEqual([true, true, true, true]);
    expect(held(60, 20, [38, 45])).toEqual([false, false]);
    expect(held(120, 9, [8, 12])).toEqual([true, true]);
    expect(held(120, 9, [20, 25, 26, 28, 33])).toEqual([false, false, false, false, false]);
  });

  it("tells the screen's period and what the limit is", () => {
    const [screen, processor] = [phone(60, 9, 12), phone(60, 20, 12)];
    expect([screen.period, screen.limit, processor.limit].map((v) => v!.toFixed(1))).toEqual(["16.7", "16.7", "32.0"]);
    expect(phone(120, 9, 28).period!.toFixed(1)).toBe("8.3");
  });

  /** A window on a screen of 10 ms a period: `turns` gaps of it, then one frame. */
  const window = (ms: number, turn: number) => {
    const m = new CostMeter(0, Infinity);
    for (let i = 0; i < 100; i++) m.addTurn(i * 10);
    m.add(frame(1000, ms, turn), null);
    return m.sample().limit;
  };

  it("is one within a tenth of a period above it", () => {
    expect(NEAR).toBe(0.1);
    expect([window(10.9, 5), window(11.1, 5), window(20.9, 15), window(21.1, 15)]).toEqual([10, null, 20, null]);
  });

  it("takes a turn that ends a tenth before the beat for one that misses it", () => {
    expect([window(20, 8.9), window(20, 9.1)]).toEqual([null, 20]);
  });

  it("but not where the frame made that beat: the limit is never longer than the frame", () => {
    expect([window(10, 9.9), window(10.9, 19), window(20, 19)]).toEqual([10, 10, 20]);
  });

  it("counts neither hitches nor a window without a frame", () => {
    const m = new CostMeter(0, Infinity);
    for (let i = 0; i < 100; i++) m.addTurn(i * HZ60);
    expect(m.sample()).toMatchObject({ limit: null });
    m.add(frame(1000, HZ60), null);
    m.add(frame(1200, LONG_MS + 100, 190), null);
    expect(m.sample().limit!.toFixed(1)).toBe("16.7");
  });
});

describe("the screen's period", () => {
  /** 100 gaps between turns, the first `short` of them 5 ms, the rest 20 ms. */
  const period = (short: number) => periodOf(Array.from({ length: 101 }, (_, i) => Math.min(i, short) * 5 + Math.max(0, i - short) * 20));

  it("is the shortest gap but for a stray one in twenty", () => {
    expect([period(0), period(5), period(6), periodOf([7])]).toEqual([20, 20, 5, null]);
  });

  it("is measured with the drawing held, and the game's loop comes back", async () => {
    const loop = () => {};
    const loops = [loop];
    const drawing: boolean[] = [];
    let at = 0;
    const engine = { activeRenderLoops: loops, stopRenderLoop: () => void loops.splice(0), runRenderLoop: (run: () => void) => void loops.push(run) };
    // The card first finishes the frames it has; then the turns come with the screen.
    const next = (run: (at: number) => void) => {
      drawing.push(loops.length > 0);
      at += drawing.length < 10 ? 300 : 8;
      queueMicrotask(() => run(at));
    };
    expect(await restPeriod(engine, next)).toBe(8);
    expect([REST_GAPS, drawing.length, drawing.some(Boolean), loops]).toEqual([60, 61, false, [loop]]);
  });

  it("is the one at rest, or a shorter one of the window's own turns", () => {
    const m = new CostMeter(0, Infinity, 10);
    expect(m.sample().period).toBe(10);
    for (const at of [0, 25, 50]) m.addTurn(at);
    expect(m.sample().period).toBe(10);
    m.reset();
    for (const at of [100, 108]) m.addTurn(at);
    expect(m.sample().period).toBe(8);
  });

  it("is of another refresh rate from a tenth apart", () => {
    expect(SAME).toBe(0.1);
    expect([sameRefresh(10, 10.9), sameRefresh(10.9, 10), sameRefresh(10, 11.1), sameRefresh(11.1, 10), sameRefresh(null, 10), sameRefresh(10, null)]).toEqual([true, true, false, false, true, true]);
  });

  it("is not known without either, nor right after a new window", () => {
    const m = new CostMeter(0);
    m.addTurn(0);
    expect(m.sample().period).toBeNull();
    m.addTurn(10);
    expect(m.sample().period).toBe(10);
    m.reset();
    m.addTurn(20);
    expect(m.sample().period).toBeNull();
  });

  it("forgets in the panel the turns older than 30 s", () => {
    const m = new CostMeter(0);
    for (const at of [0, 8, 30_000]) m.addTurn(at);
    expect(m.sample().period).toBe(8);
    m.addTurn(30_020);
    expect(m.sample().period).toBe(20);
  });
});

describe("a screen that changes its refresh rate", () => {
  afterEach(() => void vi.restoreAllMocks());
  const t = translator("pl");
  const CARD: Partial<Record<CostVariant, number>> = { base: 26, ink: 14, shadow: 10 };

  /** A whole run on a phone whose screen beats `hz(at)` times a second, the card taking `CARD` of a frame and the processor `cpu`; the browser gives no turn while the card is behind. */
  const trial = async (variants: readonly CostVariant[], hz: (at: number) => number, cpu: number) => {
    let [at, seed, busy, card, last, ticked] = [0, 7, 0, 0, 0, -Infinity];
    vi.spyOn(performance, "now").mockImplementation(() => at);
    const about = (ms: number) => ms * (0.8 + 0.4 * ((seed = (seed * 16807) % 2147483647) / 2147483647));
    let before = { at: 0, turn: 0 };
    const loops = [() => {}];
    const engine = { activeRenderLoops: loops, stopRenderLoop: () => void loops.splice(0), runRenderLoop: (run: () => void) => void loops.push(run) };
    const next: ((at: number) => void)[] = [];
    const inFlight: number[] = [];
    const meter = new CostMeter(0, Infinity);
    const windows: CostWindow[] = [];
    const run: CostRun = new CostRun(variants, {
      apply: () => {},
      rest: () => void restForWindow(engine, meter, run, (turn) => next.push(turn)),
      open: () => meter.reset(),
      close: (variant) => void windows.push({ ...meter.sample(), variant, pace: null, calls: 479, triangles: 5_343_000, image: "1833x616" }),
      stop: () => {},
    });
    for (; run.phase !== "done"; at += 1000 / hz(at)) {
      if (at >= ticked + 500) run.tick((ticked = at), true);
      if (at < busy) continue;
      while (inFlight.length > 0 && inFlight[0]! <= at) inFlight.shift();
      if (inFlight.length >= 2) continue;
      meter.addTurn(at);
      const turn = next.pop();
      turn?.(at);
      if (turn) await new Promise<void>((done) => queueMicrotask(() => queueMicrotask(() => queueMicrotask(done))));
      if (loops.length === 0) continue;
      const took = about(cpu);
      busy = at + took;
      card = Math.max(card, busy) + about(CARD[run.variant]!);
      inFlight.push(card);
      meter.add(frame(busy, busy - last, before.turn, at - before.at), null);
      before = { at, turn: took };
      last = busy;
    }
    return { windows, rows: costRows(windows, t), took: at };
  };
  const PARTS = ["base", "ink", "shadow", "base"] as const;
  /** Between the first window's end and the next one's measurement at rest. */
  const FIRST = 28_000;

  const down = (at: number) => (at < FIRST ? 120 : 60);
  const up = (at: number) => (at < FIRST ? 60 : 120);
  const APART = "(bez porównania: baza z innym odświeżaniem)";

  it("falls to 60 Hz: each window after it has its own limit and says so", async () => {
    const light = await trial(PARTS, down, 6);
    expect(light.rows).toEqual([
      "baza: 26.1",
      `bez kreski i bufora geometrii: 16.7 ${APART}, odświeżanie 60 Hz, przy granicy 16.7`,
      `bez cienia: 16.7 ${APART}, odświeżanie 60 Hz, przy granicy 16.7`,
      "baza: 26.1, odświeżanie 60 Hz",
    ]);
    const heavy = await trial(PARTS, down, 18);
    expect(heavy.rows).toEqual([
      "baza: 26.6",
      `bez kreski i bufora geometrii: 28.2 ${APART}, odświeżanie 60 Hz, przy granicy 28.2`,
      `bez cienia: 28.3 ${APART}, odświeżanie 60 Hz, przy granicy 28.3`,
      "baza: 30.0, odświeżanie 60 Hz, przy granicy 29.3",
    ]);
    const line = costLine({ run: "city", street: false, quality: "high", screen: "806x271 @3.25", browser: "", card: "Adreno", gpuTime: false }, light.windows, { count: 0, long: [] }, t).split(" | ");
    expect(line[0]).toContain("odświeżanie 8.3 ms (120 Hz)");
    expect(line[2]).toBe(`bez kreski i bufora geometrii 16.7 ${APART}, odświeżanie 60 Hz, przy granicy 16.7, p95 18.2, procesor 6.0 (krok 2.0, rysowanie 5.0), odświeżenia 100/0/0%, klatek 930`);
  });

  it("rises to 120 Hz: the first base says it was measured on another", async () => {
    expect((await trial(PARTS, up, 6)).rows).toEqual(["baza: 26.2, odświeżanie 60 Hz", `bez kreski i bufora geometrii: 14.1 ${APART}`, `bez cienia: 11.0 ${APART}`, "baza: 26.0"]);
    expect((await trial(PARTS, up, 18)).rows).toEqual([
      "baza: 30.1, odświeżanie 60 Hz, przy granicy 29.4",
      `bez kreski i bufora geometrii: 22.3 ${APART}, przy granicy 22.3`,
      `bez cienia: 22.4 ${APART}, przy granicy 22.4`,
      "baza: 26.4",
    ]);
  });

  it("is compared again once the bases round a window have its refresh rate", async () => {
    expect((await trial(["base", "ink", "base", "shadow", "base"], down, 6)).rows).toEqual([
      "baza: 26.1",
      `bez kreski i bufora geometrii: 16.7 ${APART}, odświeżanie 60 Hz, przy granicy 16.7`,
      "baza: 26.1, odświeżanie 60 Hz",
      "bez cienia: 16.7 (-9.4), odświeżanie 60 Hz, przy granicy 16.7",
      "baza: 26.0, odświeżanie 60 Hz",
    ]);
  });

  it.each([[60, 6], [60, 18], [90, 6], [90, 18], [120, 6], [120, 18]])("steady at %i Hz with %i ms of the processor needs no such note, and the run no more time", async (hz, cpu) => {
    const { windows, rows, took } = await trial(PARTS, () => hz, cpu);
    expect(windows.map((w) => Math.round(1000 / w.period!))).toEqual([hz, hz, hz, hz]);
    expect(rows.join()).not.toMatch(/odświeżani/);
    expect(rows.filter((r) => /\([-+]\d/.test(r))).toHaveLength(2);
    // 12 s and 15 s a window, each found over at most a tick (0.5 s) and a frame late.
    expect(took).toBeLessThan(PARTS.length * 28_100);
  });
});
