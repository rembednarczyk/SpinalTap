import { readFileSync } from "node:fs";
import { type FrameRecord, FrameCost } from "@seki/engine";
import { translator } from "@seki/ui";
import { afterEach, describe, expect, it } from "vitest";
import { countSessionWork } from "../src/city-cost";
import { CostMeter } from "../src/city-cost-meter";
import { type CostWindow, costLine, spreadRow, workRows } from "../src/city-cost-report";
import { CITY_RUN, cpuAtUsualPace } from "../src/city-cost-run";
import { HudSync } from "../src/controllers/hud-sync";
import { CALL_ROUNDS, PACE_ROUNDS, PACE_RUNS, PACE_SLOW, paceNow } from "../src/pace";
import type { SessionTiles } from "../src/session-deps";
import { startTrial } from "../src/trials";
import { CITY_WORK, NO_WORK } from "./fixtures/frame-work";

/** `?koszt=`: what the processor's time is made of and how fast the phone lets it run, before each window. */

const t = translator("pl");
const { frame: hudFrame } = HudSync.prototype;
afterEach(() => void (HudSync.prototype.frame = hudFrame));

const window = (variant: CostWindow["variant"], mean: number, more: Partial<CostWindow> = {}): CostWindow => ({ variant, mean, cpu: 23.9, step: 2, draw: 12, work: CITY_WORK, p95: 40, count: 500, gpu: null, period: 8.33, limit: null, floor: null, beats: null, refused: 0, idle: 0, calls: 479, triangles: 5_343_000, image: "1833x616", pace: 2, ...more });

/** The game's loop as `FrameCost` sees it, on a clock of the test's own. */
const loop = () => {
  let now = 0;
  const observable = () => {
    const runs: (() => void)[] = [];
    return { add: (run: () => void) => runs.push(run), run: () => runs.forEach((r) => r()) };
  };
  const [begin, end, before, after] = [observable(), observable(), observable(), observable()];
  const frames: FrameRecord[] = [];
  type Deps = ConstructorParameters<typeof FrameCost>[0];
  const cost = new FrameCost({
    engine: { onBeginFrameObservable: begin, onEndFrameObservable: end } as unknown as Deps["engine"],
    scene: { onBeforeRenderObservable: before, onAfterRenderObservable: after } as unknown as Deps["scene"],
    gl: null, clock: () => now, beat: () => now, after: (run) => run(), onFrame: (f) => frames.push(f), onGpu: () => {},
  });
  const turn = (run: () => void) => [begin.run, run, before.run, after.run, end.run].forEach((f) => f());
  turn(() => {});
  return { cost, frames, turn, spend: (ms: number) => void (now += ms) };
};

describe("the page's own parts", () => {
  it("are the tiles' stream and the HUD", () => {
    const { cost, frames, turn, spend } = loop();
    const tiles = { ready: () => (spend(1), true), pump: () => spend(2), stuck: () => (spend(4), []), holds: () => (spend(8), true) } as unknown as SessionTiles;
    HudSync.prototype.frame = () => spend(16);
    countSessionWork(cost.split, tiles);
    const at = { x: 0, z: 0 };
    turn(() => (expect(tiles.ready(at)).toBe(true), tiles.pump(at), expect(tiles.stuck(at)).toEqual([]), tiles.holds(at), HudSync.prototype.frame()));
    expect([frames[0]!.cpu, frames[0]!.work]).toEqual([31, { ...NO_WORK, tiles: 7, hud: 16, other: 8 }]);
    // A game with the whole city in has no stream.
    expect(() => countSessionWork(cost.split, null)).not.toThrow();
  });

  it("are not counted in the player's game: nothing of the trial is loaded or touched", async () => {
    const untouched = new Proxy({}, { get: (_, name) => { throw new Error(`the player's game asked for ${String(name)}`); }, ownKeys: () => [] });
    await startTrial({ crowdTrial: null, cost: null }, untouched as Parameters<typeof startTrial>[1]);
    expect(HudSync.prototype.frame).toBe(hudFrame);
    const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
    expect(main.match(/.*\.\/trials.*/g)).toEqual([expect.stringMatching(/^if \(boot\.crowdTrial \|\| boot\.cost\) void import\("\.\/trials"\)/)]);
    expect(main.match(/city-cost|FrameCost|countCityWork|\.\/pace/g)).toBeNull();
  });
});

describe("a window's parts", () => {
  const frame = (ms: number, work: Partial<FrameRecord["work"]>): FrameRecord => ({ at: ms, ms, cpu: 10, turn: 10, step: 2, draw: 5, work: { ...NO_WORK, ...work }, idle: 0, refused: 0, gap: ms, programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 });

  it("are means over the frames without the hitches", () => {
    const m = new CostMeter(0, Infinity);
    m.add(frame(20, { springs: 1, other: 4 }), null);
    m.add(frame(30, { springs: 3 }), null);
    m.add(frame(400, { springs: 300 }), null);
    expect(m.sample().work).toEqual({ ...NO_WORK, springs: 2, other: 2 });
  });

  it("are told once, of the bases, the drawing's and the rest's", () => {
    const warm = Object.fromEntries(Object.entries(CITY_WORK).map(([part, ms]) => [part, ms * 1.2])) as unknown as typeof CITY_WORK;
    expect(workRows([window("base", 30), window("shadow", 26, { work: NO_WORK }), window("base", 33, { work: warm })], t)).toEqual([
      "rysowanie 13.2: cień 3.85, bufor 2.31, obraz 5.50, efekty 1.54",
      "reszta 10.9: pozy 2.31, sprężyny 2.75, drony 0.88, auta 0.99, kafle 0.99, HUD 0.66, pytanie do karty 0.33, inne 1.98",
    ]);
  });

  it("are its own where it stands alone, and none without a frame", () => {
    expect(workRows([window("shadow", 26)], t)[0]).toBe("rysowanie 12.0: cień 3.50, bufor 2.10, obraz 5.00, efekty 1.40");
    expect(workRows([window("base", 0, { work: null })], t)).toEqual([]);
  });
});

describe("the phone's pace", () => {
  it("is the fixed loop's mean time without its slowest runs", () => {
    let [now, run] = [0, 0];
    // The first run is not compiled yet, four more are broken into; the rest take 2.0 and 2.1 ms by turns.
    const times = [6, 2, 2.1, 9, 2, 2.1, 7, 2, 2.1, 2, 2.1, 5, 2, 8, 2.1];
    const pace = paceNow(() => now, () => void (now += times[run++]!));
    expect([run, pace.toFixed(3)]).toEqual([15, "2.050"]);
    expect([PACE_RUNS, PACE_SLOW, PACE_ROUNDS, CALL_ROUNDS]).toEqual([15, 5, 1_200_000, 1_000]);
  });

  it("is of work that is done", () => {
    let now = 0;
    expect(paceNow(() => now++)).toBe(1);
    expect(paceNow(() => performance.now())).toBeGreaterThan(0.2);
  });

  it("takes the phone's slowing down out of the bases", () => {
    const windows = [window("base", 30, { cpu: 20, pace: 2 }), window("shadow", 28, { cpu: 19.8, pace: 2.2 }), window("base", 34.5, { cpu: 23, pace: 2.3 })];
    // The middle pace of the run is 2.2.
    expect(cpuAtUsualPace(windows).map((w) => w.mean.toFixed(2))).toEqual(["22.00", "19.80", "22.00"]);
    expect(spreadRow(windows, t)).toBe("rozrzut baz 4.5, procesora po korekcie na tempo 0.0");
    expect(cpuAtUsualPace([window("base", 30, { cpu: 20, pace: null }), window("base", 33, { cpu: 23 })]).map((w) => w.mean)).toEqual([20, 23]);
    expect(cpuAtUsualPace([window("base", 30, { cpu: 20 }), window("base", 33, { cpu: 23, pace: null })]).map((w) => w.mean)).toEqual([20, 23]);
    // A first window that had the page's own start in it, as on the phone of 1.01: the others are left as they are.
    const paces = [6.68, 1.6, 1.58, 1.64, 1.6];
    expect(cpuAtUsualPace(paces.map((pace) => ({ variant: "base" as const, cpu: 32, pace }))).slice(1).map((w) => w.mean.toFixed(1))).toEqual(["32.0", "32.4", "31.2", "32.0"]);
  });

  it("is no worse where the screen holds the frame: its wait is not the processor's", () => {
    const held = [window("base", 33.3, { cpu: 23.9, pace: 2 }), window("base", 33.3, { cpu: 28.2, pace: 2.36 })];
    expect(spreadRow(held, t)).toBe("rozrzut baz 0.0, procesora po korekcie na tempo 0.0");
  });
});

describe("the line to copy of a whole run", () => {
  it("stays short enough to paste on a phone: the seven bases are told together", () => {
    const windows = CITY_RUN.map((variant, i) => window(variant, 30 + i / 10, { limit: 33.1, beats: [0.2, 0.6, 0.2], refused: 100 + i, idle: 2 }));
    const line = costLine({ run: "city", street: false, quality: "high", screen: "806x271 @3.25", browser: "", card: "ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2)", gpuTime: false }, windows, { count: 0, long: [] }, t);
    expect(line.split(" | ")).toHaveLength(1 + 1 + 6 + 2 + 1 + 1);
    expect(line.split(" | ")[1]).toBe("baza ×7 30.0 / 30.2 / 30.4 / 30.6 / 30.8 / 31.0 / 31.2, przy granicy 33.1, p95 40.0, procesor 23.9 (krok 2.0, rysowanie 12.0), odświeżenia 20/60/20%, opuszczone 100–112 (2.0), wywołania 479, trójkąty 5343k, klatek 500, pętla 2.00");
    // The same windows took 2221 characters with a row a base (25.12), without the refreshes and the pacer.
    expect(line.length).toBeLessThan(1950);
  });

  it("tells of a base drawn in another size: a phone's address bar came back on the way", () => {
    const line = costLine({ run: "city", street: false, quality: "high", screen: "", browser: "", card: "", gpuTime: false }, [window("base", 30), window("base", 33, { image: "1833x896" })], { count: 0, long: [] }, t);
    expect(line.split(" | ")[1]).toMatch(/^baza ×2 30\.0 \/ 33\.0, .*, obraz 1833x896$/);
  });

  it("names what a part draws only where the bases drew something else", () => {
    const calls = [364, 360, 362, 359, 364, 365, 368];
    const windows = calls.map((n, i) => window((["base", "shadow", "ink", "post", "far", "wet", "base"] as const)[i]!, 30, { calls: n, triangles: 5_000_000 + (i === 4 ? 9_000 : i * 1000) }));
    const line = costLine({ run: "city", street: false, quality: "high", screen: "", browser: "", card: "", gpuTime: false }, windows, { count: 0, long: [] }, t).split(" | ");
    expect(line.slice(1, 7).map((e) => /wywołania [^,]*/.exec(e)?.[0] ?? null)).toEqual(["wywołania 364–368", "wywołania 360", "wywołania 362", "wywołania 359", "wywołania 364", null]);
  });
});
