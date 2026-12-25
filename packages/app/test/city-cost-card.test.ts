import { translator } from "@seki/ui";
import { describe, expect, it } from "vitest";
import { type CostWindow, costLine } from "../src/city-cost-report";
import { CARD_RUN, CARD_TIMES, CITY_RUN, type CostVariant } from "../src/city-cost-run";
import { type CardEvidence, PACER_SHARE, cardEvidence, holderOf, verdictRows } from "../src/city-cost-verdict";
import { CITY_WORK } from "./fixtures/frame-work";
import { type PhoneTimes, runOnPhone } from "./fixtures/phone";

/** `?koszt=karta` (ADR-0079 stage 0b): what holds the frame, on a phone of the test's own and at every border of the rule. */

const t = translator("pl");

describe("the run on a phone", () => {
  const tell = (times: PhoneTimes) => {
    const { windows, took } = runOnPhone(times);
    return { windows, took, evidence: cardEvidence(windows) as CardEvidence, rows: verdictRows(windows, t) };
  };
  const heavy = { hz: 60, step: 2, prepare: 6, draw: 12 } as const;

  it("held by the screen: 20 ms of the processor do not fit a refresh", () => {
    const { evidence, rows, took, windows } = tell({ ...heavy, pixels: 12 });
    expect(holderOf(evidence)).toBe("screen");
    expect(rows).toEqual([
      "Ogranicznik nie blokuje klatki (3 klatki w locie 0.0 ms, pytanie na początku 0.0 ms, szum 1.7); odświeżenia bez rysunku biorą 0.0 ms procesora na klatkę, z pytaniem na początku 0.0 ms",
      "Klatkę trzyma ekran: procesor zajmuje 22.0 ms, a klatka czeka na pełne odświeżenie (co 16.7 ms) i trwa 33.3 ms; skróci się dopiero z procesorem poniżej 16.7 ms.",
    ]);
    expect(windows.map((w) => w.variant)).toEqual(CARD_RUN);
    // Every phase ends at the first look at the clock past its end, half a second later at most.
    expect(took).toBeLessThan(15 * (CARD_TIMES.settle + CARD_TIMES.measure + 2 * 520));
    expect(took).toBeLessThan(300_000);
  });

  it("held by the card, its pixels or its triangles", () => {
    const pixels = tell({ ...heavy, pixels: 40 });
    expect(holderOf(pixels.evidence)).toBe("card");
    expect(pixels.rows[1]).toBe("Klatkę trzyma karta: trwa 40.0 ms, procesorowi i ekranowi wystarczy 33.3, połowa pikseli zmienia ją o -6.7 ms, a karta zajmuje najwyżej 52.1 ms.");
    const triangles = tell({ ...heavy, pixels: 1, vertices: 39 });
    expect([holderOf(triangles.evidence), Math.abs(triangles.evidence.half) < triangles.evidence.noise]).toEqual(["card", true]);
    // Two refreshes of three empty: the game prepares the frame in each before it asks the card.
    expect([pixels.evidence.idle.toFixed(1), pixels.evidence.idleFirst.toFixed(1)]).toEqual(["4.0", "1.6"]);
    expect(pixels.windows[0]!.refused).toBeGreaterThan(100);
  });

  it("held by our pacer: the card is done in 8 ms, and the browser says so 30 ms later", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 3, draw: 7, pixels: 8, late: 30 });
    expect(holderOf(evidence)).toBe("pacer");
    expect(rows).toEqual([
      "Ogranicznik blokuje klatkę o 8.3 ms (3 klatki w locie -8.3, pytanie na początku 0.0, szum 1.7); odświeżenia bez rysunku biorą 2.5 ms procesora na klatkę, z pytaniem na początku 1.0 ms",
      "Klatkę trzyma nasz ogranicznik: trwa 25.0 ms, a zmiana „3 klatki w locie” skraca ją o 8.3 ms.",
    ]);
  });

  it("held by nothing: one refresh a frame", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 2, draw: 5, pixels: 6 });
    expect([holderOf(evidence), rows[1]]).toEqual(["nothing", "Klatki nic nie trzyma: trwa 16.7 ms, czyli jedno odświeżenie ekranu (16.7 ms)."]);
  });

  it("held by what it cannot see: it says that it does not tell", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 2, draw: 5, pixels: 6, every: 2 });
    expect(holderOf(evidence)).toBe("unknown");
    expect(rows[1]).toBe("Pomiar nie rozstrzyga, co trzyma klatkę: trwa 33.3 ms, procesorowi i ekranowi wystarczy 16.7, karta zajmuje najwyżej 11.0 ms, a różnice poniżej 1.7 ms to szum.");
  });

  it("on a screen that changed its rate on the way: it asks for another run", () => {
    const { windows } = runOnPhone({ ...heavy, pixels: 12, change: [60_000, 120] });
    expect(verdictRows(windows, t)).toEqual(["Pomiar nie rozstrzyga, co trzyma klatkę: ekran zmienił w trakcie częstotliwość odświeżania, powtórz go."]);
  });

  it("counts the refreshes of every frame", () => {
    const { windows } = runOnPhone({ ...heavy, pixels: 40 }, ["base", "even", "base"]);
    const [one, two, more] = windows[0]!.beats!;
    expect([one, two > 0.5, more > 0.3, (one + two + more).toFixed(6)]).toEqual([0, true, true, "1.000000"]);
  });
});

describe("the evidence", () => {
  const window = (variant: CostVariant, mean: number, more: Partial<CostWindow> = {}): CostWindow => ({ variant, mean, cpu: 20, step: 2, draw: 12, work: CITY_WORK, p95: 40, count: 500, gpu: null, period: 10, limit: null, floor: 20, beats: null, refused: 0, idle: 3, calls: 364, triangles: 5_190_000, image: "", pace: null, ...more });
  const MEANS: Readonly<Record<string, number>> = { base: 30, resolution: 27, double: 40, read: 45, three: 28, first: 31, ink: 25, even: 33 };
  const run = (bases: readonly number[] = []) => {
    let base = 0;
    return CARD_RUN.map((v) => window(v, v === "base" ? (bases[base++] ?? 30) : MEANS[v]!, v === "first" ? { idle: 1 } : {}));
  };

  it("is each window against the bases round it, and of the read one the wait with the drawing beside it", () => {
    expect(cardEvidence(run())).toEqual({ mean: 30, cpu: 20, period: 10, floor: 20, noise: 1, half: -3, three: -2, first: 1, card: expect.closeTo(12.3), idle: 3, idleFirst: 1 });
  });

  it("takes for noise how far a base stands from the two round it, a tenth of a period at least: a phone slowing down is none", () => {
    const noise = (bases: readonly number[]) => (cardEvidence(run(bases)) as CardEvidence).noise;
    expect(noise([30, 32, 34, 36, 38, 40, 42, 44])).toBe(1);
    expect([noise([30, 30, 30.9]), noise([30, 30, 31.1]), noise([30, 30, 26])]).toEqual([1, expect.closeTo(1.1), 4]);
  });

  it("is none of a run without its windows, nor of one not done yet", () => {
    for (const missing of ["resolution", "read", "three", "first"]) expect(cardEvidence(run().filter((w) => w.variant !== missing)), missing).toBeNull();
    expect(verdictRows(CITY_RUN.map((v) => window(v, 30)), t)).toEqual([]);
    expect(verdictRows(run(), t)).toHaveLength(2);
  });

  it("is not to be had where the screen changed its rate or was not measured", () => {
    const last = (period: number) => cardEvidence(run().map((w, i) => (i > 12 ? { ...w, period } : w)));
    expect([last(9), last(9.1)].map((e) => e === "refresh")).toEqual([true, false]);
    expect(cardEvidence(run().map((w, i) => (i > 6 ? { ...w, period: 5 } : w)))).toBe("refresh");
    expect(cardEvidence(run().map((w) => ({ ...w, period: null, floor: null })))).toBe("refresh");
  });

  it("ends the line to copy with the sentence for the player", () => {
    const line = costLine({ run: "card", quality: "high", screen: "", card: "", gpuTime: false }, run(), { count: 0, long: [] }, t).split(" | ");
    expect(line[0]).toMatch(/^koszt miasta karta: /);
    expect(line.at(-1)).toMatch(/^Klatkę trzyma karta: /);
    expect(line.at(-2)).toMatch(/^Ogranicznik blokuje klatkę o 2\.0 ms /);
  });
});

describe("the rule", () => {
  /** 30 ms a frame on a 10 ms screen, 20 of them explained; nothing else in it. */
  const of = (more: Partial<CardEvidence>): CardEvidence => ({ mean: 30, cpu: 15, period: 10, floor: 20, noise: 1, half: 0, three: 0, first: 0, card: 5, idle: 0, idleFirst: 0, ...more });
  const holders = (...all: Partial<CardEvidence>[]) => all.map((e) => holderOf(of(e)));

  it("nothing: up to a tenth over one refresh", () => {
    expect(holders({ mean: 10.9, floor: 10, three: -5 }, { mean: 11.1, floor: 10, three: -5 })).toEqual(["nothing", "pacer"]);
  });

  it("the pacer: easing it either way takes off half of the unexplained, and more than the noise", () => {
    expect(PACER_SHARE).toBe(0.5);
    expect(holders({ three: -5.1 }, { three: -4.9 }, { first: -5.1 }, { first: -4.9 }, { first: 5.1 })).toEqual(["pacer", "unknown", "pacer", "unknown", "unknown"]);
    expect(holders({ mean: 21, three: -1.1 }, { mean: 21, three: -0.9 })).toEqual(["pacer", "screen"]);
  });

  it("the card: half of the pixels shorten the frame past the noise", () => {
    expect(holders({ half: -1.1 }, { half: -0.9 }, { half: 1.1 })).toEqual(["card", "unknown", "unknown"]);
  });

  it("the card: longer than the processor and the screen, where the frame is, too", () => {
    expect(holders({ card: 20.1 }, { card: 19.9 }, { card: 20.1, mean: 21.1 }, { card: 20.1, mean: 20.9 })).toEqual(["card", "unknown", "card", "screen"]);
  });

  it("the screen: the frame is explained, and the processor misses a refresh", () => {
    expect(holders({ mean: 20.9 }, { mean: 21.1 })).toEqual(["screen", "unknown"]);
    expect(holders({ mean: 11.5, floor: 11.1 }, { mean: 11.5, floor: 10.9 })).toEqual(["screen", "unknown"]);
  });

  it("names the refresh the processor has to make next", () => {
    const next = (floor: number) => {
      const windows = CARD_RUN.map((variant) => ({ variant, mean: floor, cpu: 15, work: CITY_WORK, idle: 0, period: 10, floor }));
      return /poniżej (.*) ms\.$/.exec(verdictRows(windows, t)[1]!)?.[1];
    };
    expect([next(19), next(20), next(20.9), next(21.1), next(30)]).toEqual(["10.0", "10.0", "10.0", "20.0", "20.0"]);
  });
});
