// @vitest-environment jsdom
import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import type { FrameRecord } from "@seki/engine";
import { translator } from "@seki/ui";
import { describe, expect, it, vi } from "vitest";
import { holdGame } from "../src/city-cost";
import { CostMeter, LONG_KEPT, LONG_MS } from "../src/city-cost-meter";
import { type CostWindow, costLine, costRows, hitchRows } from "../src/city-cost-report";
import { AFTER_REST_MS, CARD_RUN, CARD_TIMES, CITY_RUN, CostRun, type CostVariant, LOOK_RUN, MEASURE_MS, REST_AT_MS, SETTLE_MS, againstBase, baseSpread, drawsPage, loadedBy, lookPage, signed } from "../src/city-cost-run";
import { MeasurePanel } from "../src/measure-panel";
import { CITY_WORK, NO_WORK } from "./fixtures/frame-work";

/** The cost trial (ADR-0079 E3b, `?koszt=`): the order of the run, its windows and the line to copy. */

const frame = (at: number, ms: number, more: Partial<FrameRecord> = {}): FrameRecord => ({ at, ms, cpu: 10, turn: 10, step: 2, draw: 5, work: NO_WORK, idle: 0, refused: 0, gap: ms, programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0, ...more });

const runOf = (variants: readonly CostVariant[], from?: number, to?: number, times?: typeof CARD_TIMES) => {
  const log: string[] = [];
  const run = new CostRun(variants, { apply: (v) => log.push(`apply ${v}`), rest: () => log.push("rest"), open: () => log.push("open"), close: (v) => log.push(`close ${v}`), stop: () => log.push("stop") }, from, to, times);
  return { run, log };
};

describe("the run", () => {
  it("settles 12 s and measures 15 s of each variant, one after another", () => {
    const { run, log } = runOf(["base", "shadow"]);
    run.tick(0, true);
    expect([run.phase, run.variant, run.at, run.left(2000)]).toEqual(["settle", "base", 1, 10_000]);
    run.tick(5000, true);
    run.rested(6000);
    run.tick(11_999, true);
    expect(log).toEqual(["apply base", "rest"]);
    run.tick(12_000, true);
    expect([run.phase, log.at(-1)]).toEqual(["measure", "open"]);
    run.tick(26_999, true);
    expect(run.phase).toBe("measure");
    run.tick(27_000, true);
    expect([run.phase, run.variant, run.at, log.slice(3)]).toEqual(["settle", "shadow", 2, ["close base", "apply shadow"]]);
    run.tick(32_000, true);
    run.rested(33_000);
    run.tick(39_000, true);
    run.tick(54_000, true);
    expect([run.phase, run.variant, run.at, log.at(-1)]).toEqual(["done", "shadow", 2, "close shadow"]);
    run.tick(90_000, true);
    expect(log).toHaveLength(8);
  });

  it("starts the variant again when the game stops in the middle of its window", () => {
    const { run, log } = runOf(["base", "shadow"]);
    run.tick(0, false);
    expect(run.phase).toBe("waiting");
    run.tick(1000, true);
    run.tick(6000, true);
    run.rested(7000);
    run.tick(13_000, true);
    run.tick(20_000, false);
    expect(run.phase).toBe("waiting");
    run.tick(60_000, true);
    expect([run.phase, run.left(60_000), log]).toEqual(["settle", SETTLE_MS, ["stop", "apply base", "rest", "open", "stop", "apply base"]]);
  });

  it("measures the screen's period 5 s into every settling, within its 12 s", () => {
    const { run, log } = runOf(["base"]);
    run.tick(0, true);
    run.tick(4999, true);
    expect(log).toEqual(["apply base"]);
    run.tick(5000, true);
    run.tick(5500, true);
    expect([log, run.phase]).toEqual([["apply base", "rest"], "settle"]);
    run.rested(7000);
    expect(run.left(7000)).toBe(5000);
    run.tick(12_000, true);
    expect(run.phase).toBe("measure");
    expect([REST_AT_MS, AFTER_REST_MS]).toEqual([5000, 5000]);
  });

  it("opens no window while that lasts, nor before the picture had 5 s to settle again", () => {
    const { run } = runOf(["base"]);
    run.tick(0, true);
    run.tick(5000, true);
    run.tick(14_000, true);
    expect(run.phase).toBe("settle");
    run.rested(14_500);
    run.tick(19_499, true);
    expect(run.phase).toBe("settle");
    run.tick(19_500, true);
    expect(run.phase).toBe("measure");
    run.rested(20_000);
    expect(run.left(20_000)).toBe(14_500);
  });

  it("measures it again when the game stopped, but never twice at a time", () => {
    const { run, log } = runOf(["base"]);
    const rests = () => log.filter((l) => l === "rest").length;
    run.tick(0, true);
    run.tick(5000, true);
    run.tick(5500, false);
    run.tick(20_000, true);
    run.tick(25_000, true);
    expect(rests()).toBe(1);
    run.rested(25_500);
    run.tick(26_000, false);
    run.tick(40_000, true);
    run.tick(45_000, true);
    expect([rests(), run.phase]).toEqual([2, "settle"]);
  });

  it("tells what is left of the whole run, with the pages still to load", () => {
    const { run } = runOf(["base", "shadow", "base"], 1, 2);
    expect([run.variant, run.leftOfAll(0)]).toEqual(["shadow", 54_000]);
    run.tick(0, true);
    expect([run.leftOfAll(2000), run.leftOfAll(2000, 5000)]).toEqual([52_000, 57_000]);
    run.tick(5000, true);
    run.rested(6000);
    run.tick(12_000, true);
    expect(run.leftOfAll(13_000)).toBe(41_000);
    run.tick(27_000, true);
    expect([run.phase, run.leftOfAll(27_000), run.leftOfAll(27_000, 5000)]).toEqual(["done", 27_000, 32_000]);
    // Three windows on this page, one on the next.
    const several = runOf(["base", "ink", "base", "shadow"], 0, 3).run;
    expect(several.leftOfAll(0, 5000)).toBe(4 * 27_000 + 5000);
  });

  it("waits for the city and the cast to load, a minute at most", () => {
    expect([loadedBy(0, true, 0), loadedBy(0, false, 0), loadedBy(0, true, 1)]).toEqual([true, false, false]);
    expect([loadedBy(59_999, false, 1), loadedBy(60_000, false, 1)]).toEqual([false, true]);
  });

  it("takes six parts once within six minutes, each between two bases", () => {
    expect(CITY_RUN.filter((v) => v !== "base")).toEqual(["shadow", "ink", "post", "furniture", "far", "simulation"]);
    expect(CITY_RUN.flatMap((v, i) => (v === "base" ? [i] : []))).toEqual([0, 2, 4, 6, 8, 10, 12]);
    expect(LOOK_RUN.flatMap((v, i) => (v === "base" ? [i] : []))).toEqual([0, 3, 6]);
    expect(CITY_RUN.length * (SETTLE_MS + MEASURE_MS)).toBe(351_000);
  });

  it("asks the graphics card in eight ways within five minutes, the furniture three times, each time between two bases", () => {
    expect(CARD_RUN.filter((v) => v !== "base")).toEqual(["tiles", "resolution", "tiles", "still", "ink", "tiles", "read", "two", "first", "even"]);
    expect(CARD_RUN.flatMap((v, i) => (v === "base" ? [i] : []))).toEqual([0, 2, 4, 6, 9, 11, 16]);
    for (const [i, v] of CARD_RUN.entries()) if (v === "tiles") expect([CARD_RUN[i - 1], CARD_RUN[i + 1]]).toEqual(["base", "base"]);
    expect(CARD_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure)).toBe(280_500);
  });

  it("keeps the shorter times of that run: 3 s to the rest, 3 s after it, 7 s in all, then 9.5 s", () => {
    const { run, log } = runOf(["base", "still"], undefined, undefined, CARD_TIMES);
    run.tick(0, true);
    expect(run.leftOfAll(0)).toBe(33_000);
    run.tick(2999, true);
    expect(log).toEqual(["apply base"]);
    run.tick(3000, true);
    expect(log).toEqual(["apply base", "rest"]);
    run.rested(6000);
    run.tick(8999, true);
    expect(run.phase).toBe("settle");
    run.tick(9000, true);
    expect([run.phase, run.left(9000)]).toEqual(["measure", 9_500]);
    run.tick(18_500, true);
    expect([run.variant, run.left(18_500), run.leftOfAll(18_500)]).toEqual(["still", 7_000, 16_500]);
    run.tick(21_500, true);
    run.rested(22_000);
    run.tick(25_499, true);
    expect(run.phase).toBe("settle");
    run.tick(25_500, true);
    expect(run.phase).toBe("measure");
  });

  it("writes each look's page, and knows a page that draws another look", () => {
    const at = "https://x.test/?quality=high&koszt=wyglad";
    expect(LOOK_RUN.map((_, i) => new URL(lookPage(at, i)).searchParams.get("look"))).toEqual([null, "full", "kreska", null, "okna", "wieze", null]);
    expect(lookPage(lookPage(at, 1), 3)).toBe(`${at}&krok=3`);
    expect([drawsPage(at, 0), drawsPage(`${at}&look=full`, 0), drawsPage(`${at}&look=full&krok=1`, 1), drawsPage(at, 1)]).toEqual([true, false, true, false]);
  });
});

describe("a variant's difference", () => {
  const windows = (...of: [CostVariant, number, number?][]) => of.map(([variant, mean, period = null]) => ({ variant, mean, period }));

  it("is against the bases round it, so a phone slowing down is not a part's cost", () => {
    expect(againstBase(windows(["base", 30], ["shadow", 29], ["ink", 26], ["base", 33], ["far", 34]))).toEqual([null, -2, -6, null, 1]);
    expect(againstBase(windows(["shadow", 29], ["base", 30]))).toEqual([null, null]);
  });

  it("is none where one of the bases round it was on another refresh rate", () => {
    expect(againstBase(windows(["base", 30, 8.3], ["ink", 20, 8.3], ["shadow", 20, 16.7], ["base", 34, 16.7], ["far", 32, 16.7], ["wet", 32, 8.3]))).toEqual([null, "refresh", "refresh", null, -2, "refresh"]);
  });

  it("is written with its sign, a nought without one", () => {
    expect([-2.44, 0.06, 0.04, -0.04].map(signed)).toEqual(["-2.4", "+0.1", "0.0", "0.0"]);
  });

  it("comes with how far apart the bases are", () => {
    expect([baseSpread(windows(["base", 30], ["shadow", 10], ["base", 31.5], ["base", 29])), baseSpread([])]).toEqual([2.5, 0]);
  });
});

describe("the window", () => {
  it("keeps a frame over 100 ms out of the means and lists it with what happened in it", () => {
    const m = new CostMeter(1000, Infinity);
    m.add(frame(2000, 20), "baza");
    m.add(frame(2100, LONG_MS), "baza");
    m.add(frame(5000, 101, { cpu: 90, programs: 2 }), "baza");
    expect(m.sample()).toMatchObject({ mean: 60, cpu: 10, step: 2, draw: 5, p95: 101, count: 3, gpu: null });
    expect([m.longCount, m.long]).toEqual([1, [{ tag: "baza", second: 4, frame: expect.objectContaining({ ms: 101, programs: 2 }) }]]);
  });

  it("means all the frames where every one is long", () => {
    const m = new CostMeter(0, Infinity);
    m.add(frame(400, 400), null);
    m.add(frame(1000, 600), null);
    expect([m.sample().mean, m.longCount]).toEqual([500, 0]);
  });

  it("tells how many refreshes each frame stood, how often the pacer held one back and what the empty turns took", () => {
    const m = new CostMeter(0, Infinity, 10);
    const gaps = [0, 10, 14, 16, 24, 26, 30, 120];
    gaps.forEach((gap, i) => m.add(frame(i * 20, gap === 120 ? 120 : 20, { gap, refused: gap > 20 ? 1 : 0, idle: gap === 120 ? 90 : i }), null));
    expect(m.sample()).toMatchObject({ beats: [3 / 8, 2 / 8, 3 / 8], refused: 4, idle: 3 });
    m.rest = null;
    expect(m.sample().beats).toBeNull();
  });

  it("starts over with the hitches kept, the last of them only", () => {
    const m = new CostMeter(0, Infinity);
    for (let i = 1; i <= LONG_KEPT + 2; i++) m.add(frame(i * 1000, 200), "x");
    m.addGpu(1, 12);
    m.addGpu(2, 14);
    expect(m.sample().gpu).toBe(13);
    m.reset();
    expect(m.sample()).toEqual({ mean: 0, cpu: 0, step: 0, draw: 0, work: null, p95: 0, count: 0, gpu: null, period: null, floor: null, beats: null, refused: 0, idle: 0, limit: null });
    expect([m.longCount, m.long.length, m.long[0]!.second]).toEqual([10, 8, 3]);
  });

  it("forgets in the panel what is older than 30 s", () => {
    const m = new CostMeter(0);
    m.addGpu(1000, 50);
    m.add(frame(1000, 90), null);
    m.add(frame(2000, 20), null);
    m.addGpu(2000, 10);
    m.add(frame(31_000, 20), null);
    expect([m.sample().count, m.sample().gpu]).toEqual([3, 30]);
    m.add(frame(31_001, 20), null);
    expect([m.sample().count, m.sample().mean, m.sample().gpu]).toEqual([3, 20, 10]);
  });

  it("gives the 95th percentile of all the frames", () => {
    const m = new CostMeter(0, Infinity);
    for (let i = 1; i <= 100; i++) m.add(frame(i, i), null);
    expect(m.sample().p95).toBe(95);
  });
});

describe("the line to copy", () => {
  const t = translator("pl");
  const window = (variant: CostVariant, mean: number, more: Partial<CostWindow> = {}): CostWindow => ({ variant, mean, cpu: 9, step: 2, draw: 5, work: CITY_WORK, pace: 2, p95: 40, count: 500, gpu: null, period: 8.33, limit: null, floor: null, beats: null, refused: 0, idle: 0, calls: 479, triangles: 5_343_000, image: "1833x616", ...more });
  const windows = [window("base", 30, { beats: [0.1, 0.7, 0.2], refused: 10, idle: 1.5 }), window("resolution", 25, { image: "1296x436", gpu: 11.25, limit: 25.01 }), window("base", 32, { pace: 2.13, limit: 30, p95: 44, beats: [0.2, 0.6, 0.2], refused: 30, idle: 2.5 })];
  const machine = { run: "city", street: false, quality: "high", screen: "806x327 @3.25", browser: "Chrome 143", card: "Adreno", gpuTime: true } as const;

  it("has the machine, every window against the base, the bases' spread and the hitches", () => {
    const m = new CostMeter(0, Infinity);
    m.add(frame(45_000, 468, { cpu: 21, programs: 2, names: ["facade", "rain"], buffers: 12, bufferBytes: 3.5 * 1024 * 1024, textures: 1 }), "baza");
    const line = costLine(machine, windows, { count: 3, long: m.long }, t);
    expect(line.split(" | ")).toEqual([
      "koszt miasta części: high 1833x616, ekran 806x327 @3.25, przeglądarka Chrome 143, odświeżanie 8.3 ms (120 Hz), karta Adreno, czas GPU jest, średnie bez klatek ponad 100 ms (p95 i liczba klatek z nimi); odświeżenia: ile % klatek trwa 1/2/3+; opuszczone: przez ogranicznik (procesor odświeżeń bez rysunku na klatkę)",
      "baza ×2 30.0 / 32.0, przy granicy 30.0 (1/2), p95 40.0–44.0, procesor 9.0 (krok 2.0, rysowanie 5.0), odświeżenia 15/65/20%, opuszczone 10–30 (1.5–2.5), GPU brak, wywołania 479, trójkąty 5343k, klatek 500, pętla 2.00–2.13",
      "połowa pikseli 25.0 (-6.0), przy granicy 25.0, p95 40.0, procesor 9.0 (krok 2.0, rysowanie 5.0), GPU 11.3, klatek 500, pętla 2.00, obraz 1296x436",
      "rysowanie 12.0: cień 3.50, bufor 2.10, obraz 5.00, efekty 1.40",
      "reszta 9.9: pozy 2.10, sprężyny 2.50, drony 0.80, auta 0.90, kafle 0.90, HUD 0.60, pytanie do karty 0.30, inne 1.80",
      "rozrzut baz 2.0, procesora po korekcie na tempo 0.5",
      "klatki ponad 100 ms: 3",
      "45 s baza: 468 ms, procesor 21 (krok 2, rysowanie 5), programy 2 facade rain, bufory 12 (3.5 MiB), tekstury 1",
    ]);
  });

  it("is short on the screen, and names several parts out at once", () => {
    expect(costRows(windows, t)).toEqual(["baza: 30.0", "połowa pikseli: 25.0 (-6.0), przy granicy 25.0", "baza: 32.0, przy granicy 30.0"]);
    expect(hitchRows({ count: 0, long: [] }, t)).toEqual(["klatki ponad 100 ms: 0"]);
    const one = costLine({ ...machine, run: "panel", gpuTime: false }, [window("shadow", 20, { name: "bez cienia + bez kreski", period: null })], { count: 0, long: [] }, t);
    expect(one).toMatch(/^koszt miasta panel: .*odświeżanie brak.*czas GPU brak, .*? \| bez cienia \+ bez kreski 20\.0, p95/);
    expect(one).not.toMatch(/rozrzut|, GPU/);
  });
});

describe("the game in the measurement's hands", () => {
  const game = () => {
    const steps: InputFrame[] = [];
    const sim = { domain: { clock: { seconds: 0 } }, get clock() { return this.domain.clock; } };
    const session = {
      sim,
      step(input: InputFrame) {
        steps.push(input);
        sim.domain = { clock: { seconds: sim.domain.clock.seconds + 1 } };
      },
    };
    return { steps, session, held: (still: boolean) => holdGame(session as unknown as Parameters<typeof holdGame>[0], (run) => run(), still) };
  };
  const touch: InputFrame = { ...EMPTY_INPUT, lookYaw: 1 };

  it("stands at one hour, deaf to a touch, and stands still when told", () => {
    const { steps, session, held } = game();
    const hold = held(true);
    session.step(touch);
    session.step(touch);
    expect([steps, session.sim.clock.seconds]).toEqual([[EMPTY_INPUT, EMPTY_INPUT], 0]);
    hold.running = false;
    session.step(touch);
    expect(steps).toHaveLength(2);
  });

  it("leaves the controls to the player in the panel", () => {
    const { steps, session, held } = game();
    held(false);
    session.step(touch);
    expect(steps).toEqual([touch]);
  });
});

describe("the panel", () => {
  it("writes the measurement anew twice a second, until the run is over", () => {
    vi.useFakeTimers();
    let count = 0;
    new MeasurePanel(document.body, "city-cost", () => ({ text: `${count}`, line: `line ${count}` }), translator("pl")).follow(() => ++count === 3);
    const root = document.querySelector<HTMLElement>('[data-testid="city-cost"]')!;
    vi.advanceTimersByTime(499);
    expect(count).toBe(0);
    vi.advanceTimersByTime(501);
    expect([count, root.querySelector("pre")!.textContent, root.dataset.line]).toEqual([2, "2", "line 2"]);
    vi.advanceTimersByTime(5000);
    expect([count, root.dataset.line]).toEqual([3, "line 3"]);
    vi.useRealTimers();
    document.body.replaceChildren();
  });
});
