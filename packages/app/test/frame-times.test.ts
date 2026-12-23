import { translator } from "@seki/ui";
import { describe, expect, it } from "vitest";
import { measure, minutesTo, peopleOf } from "../src/crowd-trial";
import { type PanelState, panelLine, panelRows } from "../src/crowd-trial-panel";
import { FrameTimes } from "../src/frame-times";

/** The crowd trial's measurement (T0, `?tlum=…,panel`). */

describe("the frames' times", () => {
  it("gives the mean, the median, the 95th percentile and the longest", () => {
    const t = new FrameTimes();
    let now = 0;
    t.drawn(now);
    for (let i = 1; i <= 100; i++) t.drawn((now += i));
    expect([t.mean, t.percentile(0.5), t.percentile(0.95), t.longest, t.count]).toEqual([50.5, 50, 95, 100, 100]);
  });

  it("keeps the last 30 s for the percentiles, and the longest frame since the start", () => {
    const t = new FrameTimes();
    t.drawn(0);
    t.drawn(500);
    for (let now = 510; now <= 30_500; now += 10) t.drawn(now);
    expect([t.percentile(1), t.longest]).toEqual([500, 500]);
    t.drawn(30_510);
    expect([t.percentile(1), t.longest]).toEqual([10, 500]);
    t.reset();
    expect([t.mean, t.percentile(0.5), t.longest, t.count]).toEqual([0, 0, 0, 0]);
  });
});

describe("the measurement", () => {
  it("keeps the crowd's time on the processor of every frame, in the same window as the frames', and starts over with them", () => {
    const observable = () => {
      const runs: (() => void)[] = [];
      return { add: (run: () => void) => runs.push(run), run: () => runs.forEach((r) => r()) };
    };
    const scene = { onBeforeRenderObservable: observable(), onAfterRenderObservable: observable() };
    let now = 0;
    let frame = 0;
    const steps: number[] = [];
    // Frames 20 ms apart; the crowd takes 1 ms, on every tenth 9 ms.
    const trial = { update: (dt: number) => (steps.push(dt), ++frame % 10 === 0 ? 9 : 1) };
    const { times, cpu, reset } = measure(scene, trial, () => now);
    const draw = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        now += 20;
        scene.onBeforeRenderObservable.run();
        scene.onAfterRenderObservable.run();
      }
    };
    draw(101);
    expect([times.count, cpu.count]).toEqual([100, 101]);
    expect(steps.every((dt) => Math.abs(dt - 0.02) < 1e-9)).toBe(true);
    reset();
    expect([times.count, cpu.count]).toEqual([0, 0]);
    // More than the window holds: 30 s and the frame at its edge.
    draw(2000);
    expect([times.count, cpu.count]).toEqual([1501, 1501]);
    expect([cpu.percentile(0.5), cpu.percentile(0.95), cpu.percentile(1)]).toEqual([1, 9, 9]);
    expect(cpu.mean).toBeCloseTo(1.8, 1);
  });

  it("measures the frames alone with today's crowd", () => {
    const run = { before: () => {}, after: () => {} };
    let now = 0;
    const { times, cpu } = measure({ onBeforeRenderObservable: { add: (r) => (run.before = r) }, onAfterRenderObservable: { add: (r) => (run.after = r) } }, null, () => (now += 5));
    for (let i = 0; i < 3; i++) [run.before, run.after].forEach((r) => r());
    expect([times.count, times.mean, cpu.count]).toEqual([2, 10, 0]);
  });
});

describe("the trial's start", () => {
  it("takes the quality's number of people when the address names none", () => {
    expect([peopleOf("quality", "low"), peopleOf("quality", "medium"), peopleOf("quality", "high")]).toEqual([5, 46, 46]);
    expect([peopleOf(128, "low"), peopleOf(46, "low"), peopleOf(null, "high")]).toEqual([128, 46, null]);
  });

  it("waits to the hour, through midnight too, and not at all when it is that hour", () => {
    expect([minutesTo("20:00", 20), minutesTo("19:59", 20), minutesTo("20:01", 20)]).toEqual([0, 1, 1439]);
  });
});

describe("the panel", () => {
  const state: PanelState = {
    variant: "tlum=proba",
    quality: "high",
    render: "1280x720",
    screen: "1280x720 @1",
    times: { mean: 21.55, percentile: (share) => share * 40, longest: 61.2, count: 900 },
    cpu: { mean: 1.234, percentile: (share) => share * 4 },
    cost: { people: 46, levels: [4, 8, 14, 20], drawCalls: 10, triangles: 361_000, passTriangles: 97_000, bufferBytes: 12 * 1024 * 1024, textureBytes: 11 * 1024 * 1024 },
    today: { drawCalls: 0, triangles: 0 },
    scene: { drawCalls: 239, triangles: 5_000_000 },
    castBytes: 299 * 1024 * 1024,
    allTextureBytes: 500 * 1024 * 1024,
    limitMiB: 300,
  };

  it("sets the crowd's cost apart from the rest of the frame's", () => {
    const rows = Object.fromEntries(panelRows(state, translator("pl")));
    expect(rows["klatka ms"]).toBe("średnia 21.6, mediana 20.0, p95 38.0, max 40, klatek 900, najdłuższa od startu 61");
    expect(rows["procesor tłumu ms"]).toBe("średnia 1.23, mediana 2.00, p95 3.80, max 4.00");
    expect(rows["wywołania"]).toBe("tłum 10, reszta 229");
    expect(rows["trójkąty"]).toBe("tłum 361k, reszta 4639k");
    expect(rows["osoby L0/L1/L2/L3"]).toBe("4/8/14/20 z 46");
    expect(rows["obsada MiB"]).toBe("299.0 z limitu 300, wszystkie tekstury 500.0");
  });

  it("copies everything as one line, with today's crowd in place of the new one's cost", () => {
    const line = panelLine({ ...state, cost: null, today: { drawCalls: 3, triangles: 30_000 } }, translator("pl"));
    expect(line).not.toContain("\n");
    expect(line).toContain("wywołania: tłum 3, reszta 236");
    expect(line).toContain("procesor tłumu ms: bez pomiaru");
  });
});
