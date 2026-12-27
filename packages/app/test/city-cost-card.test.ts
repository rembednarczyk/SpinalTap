import { translator } from "@seki/ui";
import { describe, expect, it } from "vitest";
import { type CostWindow, costLine } from "../src/city-cost-report";
import { CARD_RUN, CARD_TIMES, CITY_RUN, type CostVariant } from "../src/city-cost-run";
import { type CardEvidence, LATE_SHARE, PACER_SHARE, cardEvidence, holderOf, savingRows, verdictRows } from "../src/city-cost-verdict";
import { CITY_WORK, NO_WORK } from "./fixtures/frame-work";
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
      "Ogranicznik nie blokuje klatki: wstrzymał rysunek 0 razy na 100 klatek (2 klatki w locie 0.0 ms, pytanie na początku 0.0 ms, szum 1.7); odświeżenia bez rysunku biorą 0.0 ms procesora na klatkę, z pytaniem na początku 0.0 ms",
      "Klatkę trzyma ekran: procesor zajmuje średnio 22.0 ms, klatka czeka na pełne odświeżenie (co 16.7 ms) i trwa 33.3 ms; skrócą się tylko te klatki, w których procesor zmieści się w 16.7 ms, ale nie poniżej czasu karty, która zajmuje od 12.0 do 24.0 ms.",
    ]);
    expect(windows.map((w) => w.variant)).toEqual(CARD_RUN);
    // Every phase ends at the first look at the clock past its end, half a second later at most.
    expect(took).toBeLessThan(17 * (CARD_TIMES.settle + CARD_TIMES.measure + 2 * 520));
    expect(took).toBeLessThan(300_000);
  });

  it("held by the card, its pixels or its triangles", () => {
    const pixels = tell({ ...heavy, pixels: 40 });
    expect(holderOf(pixels.evidence)).toBe("card");
    expect(pixels.rows[1]).toBe("Klatkę trzyma karta: trwa 40.0 ms, procesorowi i ekranowi wystarczy 33.3, połowa pikseli zmienia ją o -6.8 ms, a karta zajmuje od 40.2 do 52.1 ms.");
    const triangles = tell({ ...heavy, pixels: 1, vertices: 39 });
    expect([holderOf(triangles.evidence), Math.abs(triangles.evidence.half) < triangles.evidence.noise]).toEqual(["card", true]);
    // Two refreshes of three empty: the game prepares the frame in each before it asks the card.
    expect([pixels.evidence.idle.toFixed(1), pixels.evidence.idleFirst.toFixed(1)]).toEqual(["4.0", "1.6"]);
    expect(pixels.windows[0]!.refused / (CARD_TIMES.measure / 1000), "a second").toBeGreaterThan(100 / 11);
  });

  it("not held by our pacer any more: the card is done in 8 ms, the browser says so 30 ms later, and the third frame fills the wait", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 3, draw: 7, pixels: 8, late: 30 });
    expect(holderOf(evidence)).toBe("nothing");
    expect(rows).toEqual([
      "Ogranicznik nie blokuje klatki: wstrzymał rysunek 0 razy na 100 klatek (2 klatki w locie +8.4 ms, pytanie na początku 0.0 ms, szum 1.7); odświeżenia bez rysunku biorą 0.0 ms procesora na klatkę, z pytaniem na początku 0.0 ms",
      "Klatki nic nie trzyma: trwa 16.7 ms, czyli jedno odświeżenie ekranu (16.7 ms).",
    ]);
  });

  it("not said to be held by the card where the browser tells even later: three frames wait, and no window eases the pacer", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 3, draw: 9, pixels: 13, late: 40 });
    expect([holderOf(evidence), evidence.held > evidence.noise, evidence.card[1] > evidence.mean - evidence.noise]).toEqual(["unknown", true, true]);
    expect(rows[0]).toMatch(/^Ogranicznik czeka na zgłoszenie gotowej klatki: wstrzymał rysunek \d+ razy na 100 klatek, a czy luźniejszy skróciłby klatkę, ten pomiar nie sprawdza \(2 klatki w locie \+/);
  });

  it("held by nothing: one refresh a frame", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 2, draw: 5, pixels: 6 });
    expect([holderOf(evidence), rows[1]]).toEqual(["nothing", "Klatki nic nie trzyma: trwa 16.7 ms, czyli jedno odświeżenie ekranu (16.7 ms)."]);
  });

  it("held by what it cannot see: it says that it does not tell", () => {
    const { evidence, rows } = tell({ hz: 60, step: 2, prepare: 2, draw: 5, pixels: 6, every: 2 });
    expect(holderOf(evidence)).toBe("unknown");
    expect(rows[1]).toBe("Pomiar nie rozstrzyga, co trzyma klatkę: trwa 33.3 ms, procesorowi i ekranowi wystarczy 16.7, karta zajmuje od 6.0 do 11.0 ms, a różnice poniżej 1.7 ms to szum.");
  });

  it("on a screen that changed its rate on the way: it asks for another run", () => {
    const { windows } = runOnPhone({ ...heavy, pixels: 12, change: [60_000, 120] });
    expect(verdictRows(windows, t)).toEqual(["Pomiar nie rozstrzyga, co trzyma klatkę: ekran zmienił w trakcie częstotliwość odświeżania, powtórz go."]);
  });

  /** The user's screen, and a processor of so many ms on it. */
  const phone = (cpu: number, pixels: number, more: Partial<PhoneTimes> = {}): PhoneTimes => ({ hz: 61.7, step: 1.5, prepare: (cpu - 3) * 0.3, draw: (cpu - 3) * 0.7, pixels, ...more });
  const SEEDS = [1, 2, 3, 4, 5, 6].map((n) => n * 7919);
  const heldBy = (times: PhoneTimes) => [...new Set(SEEDS.map((seed) => holderOf(tell({ ...times, seed }).evidence)))].sort();

  it("held by both where the card needs hardly more than the two refreshes of the processor", () => {
    // At 32.5 ms and ±0.3 it is not sure: the third frame in flight takes up the late ones, and half of the seeds say the screen alone.
    const times = phone(20, 33.5);
    expect([heldBy(times), heldBy({ ...times, spread: 0.3, pixels: 33 })]).toEqual([["both"], ["both"]]);
    const { rows, evidence } = tell(times);
    expect(rows[1]).toBe("Klatkę trzymają razem ekran i karta: trwa 33.4 ms, procesorowi i ekranowi wystarczy 32.4, a karta zajmuje od 33.4 do 45.2 ms; połowa pikseli zmienia średnią o -1.0 ms, a co dwudziestą klatkę z 46.0 na 34.2 ms. Sam szybszy procesor nie zejdzie poniżej czasu karty.");
    // What the sentence tells is so: a processor of a third of the time changes nothing.
    expect(evidence.mean - runOnPhone(phone(8, 33.5), ["base"]).windows[0]!.mean).toBeLessThan(0.5);
  });

  it("held by the screen with a card that would hold it next: the sentence says how far a faster processor gets", () => {
    const { rows } = tell(phone(20, 32));
    expect(heldBy(phone(20, 32))).toEqual(["screen"]);
    expect(rows[1]).toMatch(/zmieści się w 16\.2 ms, ale nie poniżej czasu karty, która zajmuje od 3[12]\.\d do 4[34]\.\d ms\.$/);
    expect(rows[1]).toMatch(/^Klatkę trzyma ekran: /);
  });

  it.each([[17, 0.1], [17.5, 0.1], [17, 0.3], [18, 0.3]])("not held by a pacer that held nothing back, nor by a card of 10 ms: a processor of %d ms, ±%d", (cpu, spread) => {
    for (const unpaced of [true, false]) expect(heldBy(phone(cpu, 10, { spread, unpaced }))).toEqual(["screen"]);
    for (const seed of SEEDS) expect(tell(phone(cpu, 10, { spread, unpaced: true, seed })).rows[0]).toMatch(/^Ogranicznik nie blokuje klatki: wstrzymał rysunek 0 razy na 100 klatek/);
  });

  it("not held by the card alone where a faster processor helps more", () => {
    for (const seed of SEEDS) expect(["screen", "both"]).toContain(holderOf(tell(phone(18, 24, { spread: 0.3, seed })).evidence));
  });

  it("never needs more for the processor and the screen than the frame lasts", () => {
    for (const cpu of [16, 17, 18, 20]) for (const { mean, floor } of tell(phone(cpu, 10, { spread: 0.3 })).windows) expect(floor).toBeLessThan(mean + 0.1);
  });

  it("not held by a card shorter than the frame, where the browser gives every third refresh", () => {
    for (const pixels of [10, 28, 40]) expect(heldBy(phone(20, pixels, { every: 3 }))).toEqual(["unknown"]);
  });

  it("counts the refreshes of every frame", () => {
    const { windows } = runOnPhone({ ...heavy, pixels: 40 }, ["base", "even", "base"]);
    const [one, two, more] = windows[0]!.beats!;
    expect([one, two > 0.5, more > 0.3, (one + two + more).toFixed(6)]).toEqual([0, true, true, "1.000000"]);
  });
});

describe("the evidence", () => {
  const window = (variant: CostVariant, mean: number, more: Partial<CostWindow> = {}): CostWindow => ({ variant, mean, cpu: 20, step: 2, draw: 12, work: CITY_WORK, p95: 40, count: 500, gpu: null, period: 10, limit: null, floor: 20, beats: null, refused: 0, idle: 3, calls: 364, triangles: 5_190_000, image: "", pace: null, ...more });
  const MEANS: Readonly<Record<string, number>> = { base: 30, resolution: 27, still: 29, tiles: 29.5, read: 45, two: 33, first: 31, ink: 25, even: 33 };
  const run = (bases: readonly number[] = []) => {
    let base = 0;
    return CARD_RUN.map((v) => window(v, v === "base" ? (bases[base++] ?? 30) : MEANS[v]!, { ...(v === "first" ? { idle: 1 } : {}), ...(v === "resolution" ? { p95: 35 } : {}), ...(v === "base" ? { p95: 41, refused: 250 } : {}) }));
  };

  it("is each window against the bases round it, and of the read one the wait with the drawing beside it", () => {
    expect(cardEvidence(run())).toEqual({ mean: 30, cpu: 20, period: 10, floor: 20, noise: 1, half: -3, two: 3, first: 1, late: 3, lateNoise: 0.5, p95: 41, halfP95: 35, card: [CITY_WORK.ask, expect.closeTo(12.3)], held: 5, idle: 3, idleFirst: 1 });
  });

  it("takes for noise how far a base stands from the two round it, a tenth of a period at least: a phone slowing down is none", () => {
    const noise = (bases: readonly number[]) => (cardEvidence(run(bases)) as CardEvidence).noise;
    // The places of the bases in the run, 2 ms slower at each.
    expect(noise(CARD_RUN.flatMap((v, i) => (v === "base" ? [30 + 2 * i] : [])))).toBe(1);
    expect([noise([30, 30, 30.9]), noise([30, 30, 31.1]), noise([30, 30, 26])]).toEqual([1, expect.closeTo(1.1), 4]);
  });

  it("tells the time past the processor's and the screen's apart from theirs, which may wander", () => {
    const of = (floors: readonly number[], half: number) => {
      let base = 0;
      const windows = run(floors.map((f) => f + 10)).map((w) => (w.variant === "base" ? { ...w, floor: floors[base++] ?? 20 } : w.variant === "resolution" ? { ...w, floor: half } : w));
      return cardEvidence(windows) as CardEvidence;
    };
    expect(LATE_SHARE).toBe(0.05);
    expect(of([20, 24, 20], 18)).toMatchObject({ noise: 4, late: 1, lateNoise: 0.5 });
    expect((cardEvidence(run([30, 32, 30])) as CardEvidence).lateNoise).toBe(2);
  });

  it("is none of a run without its windows, nor of one not done yet", () => {
    for (const missing of ["resolution", "read", "two", "first"]) expect(cardEvidence(run().filter((w) => w.variant !== missing)), missing).toBeNull();
    expect(verdictRows(CITY_RUN.map((v) => window(v, 30)), t)).toEqual([]);
    expect(verdictRows(run(), t)).toHaveLength(2);
  });

  it("is not to be had where the screen changed its rate or was not measured", () => {
    const last = (period: number) => cardEvidence(run().map((w, i) => (i > 12 ? { ...w, period } : w)));
    expect([last(9), last(9.1)].map((e) => e === "refresh")).toEqual([true, false]);
    expect(cardEvidence(run().map((w, i) => (i > 6 ? { ...w, period: 5 } : w)))).toBe("refresh");
    expect(cardEvidence(run().map((w) => ({ ...w, period: null, floor: null })))).toBe("refresh");
  });

  it("ends the line to copy with the sentence for the player and what could be saved, and starts it with the place", () => {
    const line = costLine({ run: "card", street: false, quality: "high", screen: "", browser: "", card: "", gpuTime: false }, run(), { count: 0, long: [] }, t).split(" | ");
    expect(line[0]).toMatch(/^koszt miasta karta: /);
    const street = costLine({ run: "card", street: true, quality: "high", screen: "", browser: "", card: "", gpuTime: false }, run(), { count: 0, long: [] }, t);
    expect(street).toMatch(/^koszt miasta karta, Krakowskie Przedmieście: /);
    expect(line.slice(-2)).toEqual(savingRows(run(), t));
    expect(line.at(-3)).toMatch(/^Pomiar nie rozstrzyga, co trzyma klatkę: /);
    expect(line.at(-4)).toMatch(/^Ogranicznik czeka na zgłoszenie .* rysunek 50 razy na 100 klatek, .* \(2 klatki w locie \+3\.0 ms, /);
  });

  it("blames the pacer only where it holds the frame: past the noise, half of the unexplained and what half of the pixels take off", () => {
    const row = (mean: number, first: number, half = 0, refused = 250) =>
      verdictRows(run([mean]).map((w) => (w.variant === "read" ? w : { ...w, refused: w.variant === "base" ? refused : 0, mean: mean + (w.variant === "first" ? first : w.variant === "resolution" ? half : 0) })), t)[0]!.split(":")[0];
    const [blocks, waits] = [(ms: string) => `Ogranicznik blokuje klatkę o ${ms} ms`, "Ogranicznik czeka na zgłoszenie gotowej klatki"];
    expect([row(21.5, -0.9), row(21.5, -1.1)]).toEqual([waits, blocks("1.1")]);
    expect([row(28, -3.9), row(28, -4.1)]).toEqual([waits, blocks("4.1")]);
    expect([row(28, -4.5, -4.6), row(28, -4.5, -4.4)]).toEqual([waits, blocks("4.5")]);
    // Held back for no longer than the noise (1 ms, a tenth of a refresh a frame): it cannot block the frame by more.
    expect([row(28, 0, 0, 49), row(28, 0, 0, 51)]).toEqual(["Ogranicznik nie blokuje klatki", waits]);
  });
});

describe("what could be saved", () => {
  const tell = (times: Partial<PhoneTimes>) => savingRows(runOnPhone({ hz: 60, step: 2, prepare: 6, draw: 12, pixels: 45, ...times }).windows, t);
  const numbers = (row: string | undefined) => [...(row ?? "").matchAll(/-?\d+\.\d/g)].map(([n]) => Number(n));

  it("is told apart on a phone held by the card: the city drawn again for the ink from the passes that read it, the furniture out of view", () => {
    const [ink, tiles] = tell({ pixels: 40, buffer: 6, passes: 3, unseen: 2 });
    const [all, buffer, passes, noise] = numbers(ink);
    expect(ink).toMatch(/^Kreska kosztuje .* ms: drugie rysowanie miasta do bufora geometrii .*, przebiegi na cały obraz .* \(szum .*\)\.$/);
    for (const [told, is] of [[all, 9], [buffer, 6], [passes, 3]] as const) expect(Math.abs(told! - is)).toBeLessThan(0.4);
    expect(noise).toBeCloseTo(1.7);
    const [mean, error, ...each] = numbers(tiles);
    expect(Math.abs(mean! - 2)).toBeLessThan(0.3);
    expect(error).toBeLessThan(0.3);
    expect(each).toHaveLength(3);
  });

  it("names no saving where there is none", () => {
    const [ink, tiles] = tell({}).map(numbers);
    for (const v of [...ink!.slice(0, 3), ...tiles!]) expect(Math.abs(v)).toBeLessThan(0.5);
  });

  const window = (variant: CostVariant, mean: number, triangles = 5_190_000, period = 10) => ({ variant, mean, cpu: 20, work: CITY_WORK, idle: 0, period, floor: 20, refused: 0, count: 100, p95: 40, limit: null as number | null, triangles });
  /** A run whose windows of the furniture take these off the bases round them, 30 ms each. */
  const run = (off: readonly number[], still = 26, ink = 24) => {
    let k = 0;
    return CARD_RUN.map((v) => (v === "tiles" ? window(v, 30 - off[k++]!, 3_440_000) : window(v, v === "still" ? still : v === "ink" ? ink : 30)));
  };

  it("is the windows against their own bases: the mean of the furniture's three, how far it may be off, each of them and the triangles", () => {
    expect(savingRows(run([1, 2, 0.6]), t)).toEqual([
      "Kreska kosztuje 6.0 ms: drugie rysowanie miasta do bufora geometrii 4.0, przebiegi na cały obraz 2.0 (szum 1.0).",
      "Meble spoza kadru kosztują 1.2 ±0.4 ms (1.0 / 2.0 / 0.6), 1750 tys. trójkątów na klatkę: kafle 64 m nie oszczędzą więcej.",
    ]);
    expect(savingRows(run([-0.3, 0.3, 0]), t)[1]).toMatch(/ kosztują 0\.0 ±0\.2 ms \(-0\.3 \/ 0\.3 \/ 0\.0\)/);
  });

  it("is no less than told where the screen or the processor held a window, and the passes unknown where it held the still buffer's", () => {
    const held = (...variants: CostVariant[]) => savingRows(run([1, 2, 0.6]).map((w) => (variants.includes(w.variant) ? { ...w, limit: 25 } : w)), t);
    expect(held("ink")[0]).toBe("Kreska kosztuje ≥6.0 ms: drugie rysowanie miasta do bufora geometrii 4.0, przebiegi na cały obraz ≥2.0 (szum 1.0).");
    expect(held("ink", "still")[0]).toBe("Kreska kosztuje ≥6.0 ms: drugie rysowanie miasta do bufora geometrii ≥4.0, przebiegi na cały obraz ? (szum 1.0).");
    // What a held window says is no upper bound.
    expect(held("tiles")[1]).toMatch(/^Meble spoza kadru kosztują ≥1\.2 ±0\.4 ms \(1\.0 .*mogą kosztować więcej\.$/);
  });

  it("is no row of a run without those windows, nor where the screen changed its rate", () => {
    expect(savingRows(CITY_RUN.map((v) => window(v, 30)), t)).toEqual([]);
    expect(savingRows(run([1, 1, 1]).filter((w) => w.variant !== "still" && w.variant !== "tiles"), t)).toEqual([]);
    expect(savingRows(run([1, 1, 1]).map((w, i) => (i > 6 ? { ...w, period: 5 } : w)), t)).toEqual([]);
  });
});

describe("the rule", () => {
  /** 30 ms a frame on a 10 ms screen, 20 of them explained; a card of 5 ms at most, a pacer that held nothing back. */
  const of = (more: Partial<CardEvidence>): CardEvidence => ({ mean: 30, cpu: 15, period: 10, floor: 20, noise: 1, half: 0, two: 0, first: 0, late: 0, lateNoise: 0.5, p95: 40, halfP95: 30, card: [0, 5], held: 0, idle: 0, idleFirst: 0, ...more });
  const holders = (...all: Partial<CardEvidence>[]) => all.map((e) => holderOf(of(e)));
  /** A card that may take as long as the frame. */
  const slow = { card: [10, 40] } as const;

  it("nothing: up to a tenth over one refresh", () => {
    expect(holders({ mean: 10.9, floor: 9.5, half: -5, ...slow }, { mean: 11.1, floor: 9.5, half: -5, ...slow })).toEqual(["nothing", "card"]);
  });

  it("the pacer: asking it first takes off half of the unexplained, and more than the noise", () => {
    expect(PACER_SHARE).toBe(0.5);
    const held = 10;
    expect(holders({ held, first: -5.1 }, { held, first: -4.9 }, { held, first: 5.1 }, { held, two: -8 }, { held, two: 8 })).toEqual(["pacer", "unknown", "unknown", "unknown", "unknown"]);
    expect(holders({ held, mean: 21.5, first: -1.1 }, { held, mean: 21.5, first: -0.9 })).toEqual(["pacer", "unknown"]);
  });

  it("the pacer: only by the refreshes it refused, and of what the processor and the screen do not explain", () => {
    expect(holders({ first: -8, held: 5.1 }, { first: -8, held: 4.9 }, { first: -8, held: 0 })).toEqual(["pacer", "unknown", "unknown"]);
    expect(holders({ first: -8, held: 10, mean: 21.1 }, { first: -8, held: 10, mean: 20.9 })).toEqual(["pacer", "screen"]);
  });

  it("the card before the pacer where fewer pixels take off more than asking it first", () => {
    expect(holders({ ...slow, held: 10, first: -6, half: -5.9 }, { ...slow, held: 10, first: -6, half: -6.1 })).toEqual(["pacer", "card"]);
  });

  it("the card: half of the pixels shorten the frame past the noise, or the pacer waits for one that surely takes as long", () => {
    expect(holders({ ...slow, half: -1.1 }, { ...slow, half: -0.9 }, { ...slow, half: 1.1 })).toEqual(["card", "unknown", "unknown"]);
    const sure = { card: [29.1, 40] } as const;
    expect(holders({ ...sure, held: 1.1 }, { ...sure, held: 0.9 }, { card: [28.9, 40], held: 1.1 })).toEqual(["card", "unknown", "unknown"]);
  });

  it("the card: only one that may take as long as the frame lasts", () => {
    expect(holders({ card: [0, 29.1], half: -5 }, { card: [0, 28.9], half: -5 }, { card: [28.9, 28.9], held: 10 })).toEqual(["card", "unknown", "unknown"]);
  });

  it("the screen: the frame is explained, and the processor misses a refresh", () => {
    expect(holders({ mean: 20.9 }, { mean: 21.1 })).toEqual(["screen", "unknown"]);
    expect(holders({ mean: 11.5, floor: 11.1 }, { mean: 11.5, floor: 10.9 })).toEqual(["screen", "unknown"]);
  });

  it("the screen and the card: the frame is explained, and fewer pixels still shorten it or its late frames", () => {
    const mean = 20.9;
    expect(holders({ ...slow, mean, late: 0.6 }, { ...slow, mean, late: 0.4 })).toEqual(["both", "screen"]);
    expect(holders({ ...slow, mean, half: -1.1 }, { ...slow, mean, half: -0.9 })).toEqual(["both", "screen"]);
    expect(holders({ mean, late: 5, card: [0, 20] }, { mean, late: 5, card: [0, 19.8] })).toEqual(["both", "screen"]);
    expect(holders({ ...slow, mean: 21.1, half: -1.1, late: 0.6 })).toEqual(["card"]);
  });

  /** The last sentence of a run whose every window stands `floor` ms, the card taking `ask` and up to `draw` more. */
  const sentence = (floor: number, ask = 0) => {
    const work = { ...NO_WORK, ask };
    return verdictRows(CARD_RUN.map((variant) => ({ variant, mean: floor, cpu: 15, work, idle: 0, period: 10, floor, refused: 0, count: 100, p95: floor })), t)[1]!;
  };

  it("names the refresh the processor has to make next", () => {
    const next = (floor: number) => /zmieści się w (.*) ms\.$/.exec(sentence(floor))?.[1];
    expect([next(19), next(20), next(20.9), next(21.1), next(30)]).toEqual(["10.0", "10.0", "10.0", "20.0", "20.0"]);
  });

  it("and the card, where that may miss it too", () => {
    expect([sentence(20, 9.9), sentence(20, 10.1), sentence(30, 19.9), sentence(30, 20.1)].map((s) => /od (.*) do (.*) ms\.$/.exec(s)?.[1])).toEqual([undefined, "10.1", undefined, "20.1"]);
  });
});
