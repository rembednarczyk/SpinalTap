import { translator } from "@seki/ui";
import { describe, expect, it } from "vitest";
import { bootParams } from "../src/boot-params";
import { CITY_WORK } from "./fixtures/frame-work";
import { powerRows, slowdown } from "../src/city-cost-power";
import { type CostWindow, costLine } from "../src/city-cost-report";
import { CARD_TIMES, type CostVariant, LOOK_RUN, POWER_RUN, againstBase, drawsPage, loadingsAfter, lookPage, pageEnd } from "../src/city-cost-run";

/** `?koszt=moc` (ADR-0079): what each part of the full look costs, on one start of the Rynek. */

const t = translator("pl");
const HREF = "https://x.test/?quality=high&koszt=moc";

describe("the run of the full look's parts", () => {
  it("has each part once between two windows of the look with it, within five minutes with 10 s for each loading", () => {
    const like = (v: CostVariant) => (v === "no-dusk-look" || v === "no-neons-look" ? "dry-look" : "base");
    expect(POWER_RUN.filter((v) => v !== "base" && v !== "dry-look")).toEqual(["ink", "mist", "no-rooms-look", "no-dusk-look", "no-neons-look"]);
    for (const [i, v] of POWER_RUN.entries()) if (v !== "base" && v !== "dry-look") expect([POWER_RUN[i - 1], POWER_RUN[i + 1]]).toEqual([like(v), like(v)]);
    let loadings = 0;
    for (let i = pageEnd("power", 0); i < POWER_RUN.length; i = pageEnd("power", i)) loadings++;
    expect([loadings, POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure)]).toEqual([8, 214_500]);
    expect(214_500 + loadings * 10_000).toBeLessThan(300_000);
  });

  it("measures the ink and the mist on one page with the look round it, and every other look on its own", () => {
    expect(POWER_RUN.map((_, i) => pageEnd("power", i))).toEqual([5, 5, 5, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect([0, 5, 12, 13].map((end) => loadingsAfter("power", end))).toEqual([9, 8, 1, 0]);
    expect(LOOK_RUN.map((_, i) => pageEnd("look", i))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("draws the full look less one part, and the dusk and the neons less the wet street that needs them", () => {
    const parts = (step: number) => Object.entries(bootParams(new URL(lookPage(HREF, step, "power")).search).look!).flatMap(([part, on]) => (on ? [part] : [])).join();
    const full = "ink,rooms,towers,dusk,neons,wet";
    expect(POWER_RUN.map((_, i) => parts(i))).toEqual([full, full, full, full, full, "ink,towers,dusk,neons,wet", full, "ink,rooms,towers,dusk,neons", "ink,rooms,towers,neons", "ink,rooms,towers,dusk,neons", "ink,rooms,towers,dusk", "ink,rooms,towers,dusk,neons", full]);
  });

  it("keeps the painted fronts of the address on all its pages, and knows a page of another look", () => {
    const look = (href: string, step: number) => new URL(lookPage(href, step, "power")).searchParams.get("look");
    expect([look(HREF, 0), look(`${HREF}&look=full,elewacje`, 0), look(`${HREF}&look=full,elewacje`, 8)]).toEqual(["full", "full,elewacje", "kreska,okna,wieze,neony,elewacje"]);
    expect([`&look=full`, `&look=full,elewacje`, ``, `&look=kreska`].map((rest) => drawsPage(HREF + rest, 0, "power"))).toEqual([true, true, false, false]);
    expect(new URL(lookPage(`${HREF}&look=okna,elewacje`, 1)).searchParams.get("look")).toBe("full");
  });

  it("is read from the address with its page", () => {
    expect(bootParams("?koszt=moc&krok=5").cost).toEqual({ run: "power", off: [], step: 5 });
    expect(bootParams("?koszt=moc,ulica").cost).toBeNull();
  });
});

describe("what the parts cost", () => {
  /** A run: 46 ms the whole look, 43 without the wet street; each part takes off its own. */
  const MEANS = [46, 34, 46, 42.5, 46, 45, 46, 43, 41, 43, 40, 43, 46];
  const run = (more: (i: number) => Partial<CostWindow> = () => ({}), means = MEANS): CostWindow[] =>
    POWER_RUN.map((variant, i) => ({
      variant, mean: means[i]!, cpu: 20, step: 2, draw: 9, work: CITY_WORK, idle: 0, refused: 0, period: 10, floor: 20, limit: null, beats: null, p95: 60, count: 200, gpu: null,
      calls: 377, triangles: 5_240_000, pace: 1.6, image: "1833x616", ...more(i),
    }) as unknown as CostWindow);

  it("holds the dusk and the neons against the look without the wet street, the rest against the whole", () => {
    expect(againstBase(run())).toEqual([null, -12, null, -3.5, null, -1, null, -3, -2, -3, -3, -3, null]);
    // The furthest that a like window may be off: a tenth of a refresh here.
    expect(powerRows(run(), t)).toEqual([
      "W pełnej mocy kosztują: kreska 12.0 ms, mokra ulica 3.0 (3.0 / 3.0 / 3.0), światło neonów 3.0 (sama mgła 3.5), mrok 2.0, okna 1.0 (szum 1.0); neony i mrok liczone bez mokrej ulicy.",
      `tempo pętli przy oknach: ${Array(13).fill("1.60").join(" / ")}`,
    ]);
  });

  it("tells the noise of its like windows, the whole look's and the one's without the wet street", () => {
    const noise = (at: number, by: number) => powerRows(run(undefined, MEANS.map((m, i) => (i === at ? m + by : m))), t)[0]!.match(/szum ([\d.]+)/)![1];
    expect([noise(2, 4), noise(9, 4), noise(9, 0.5)]).toEqual(["4.0", "4.0", "1.0"]);
  });

  it("marks a window the screen or the processor held, and one on another refresh rate", () => {
    expect(powerRows(run((i) => (i === 5 ? { limit: 45 } : {})), t)[0]).toContain("okna ≥1.0 (szum");
    const other = powerRows(run((i) => (i === 9 ? { period: 16 } : {})), t)[0]!;
    expect(other).toContain("mokra ulica 3.0 (3.0 / ? / 3.0), światło neonów ? (sama mgła 3.5), mrok ?, okna 1.0");
    expect(powerRows(run((i) => (POWER_RUN[i] === "dry-look" ? { period: 16 } : {})), t)[0]).toContain("mokra ulica ? (? / ? / ?)");
  });

  it("warns where the phone slows down by more than a tenth", () => {
    const paced = (...paces: (number | null)[]) => paces.map((pace) => ({ pace }));
    expect([slowdown([]), slowdown(paced(null, 2, 1.8)), slowdown(paced(2, 1.6, null, 2)), slowdown(paced(1.6, 1.7, 1.6))].map((v) => v.toFixed(3))).toEqual(["1.000", "1.000", "1.250", "1.063"]);
    const rows = (last: number) => powerRows(run((i) => ({ pace: i === 12 ? last : 1 })), t).slice(2);
    expect([rows(1.09), rows(1.11)]).toEqual([[], ["Uwaga: telefon zwolnił w trakcie o 11%, różnice mogą być jego; powtórz pomiar, gdy ostygnie."]]);
    expect(powerRows(run((i) => ({ pace: i === 1 ? null : 1 })), t)[1]).toContain("1.00 / ? / 1.00");
  });

  it("is in the line to copy, and in no other run's", () => {
    const machine = { run: "power", street: false, quality: "high", screen: "", browser: "", card: "", gpuTime: false } as const;
    const line = costLine(machine, run(), { count: 0, long: [] }, t).split(" | ");
    expect(line[0]).toMatch(/^koszt miasta pełna moc:/);
    expect(line.slice(-2)).toEqual(powerRows(run(), t));
    for (const missing of ["ink", "mist", "no-rooms-look", "dry-look", "no-dusk-look", "no-neons-look"]) expect(powerRows(run().filter((w) => w.variant !== missing), t), missing).toEqual([]);
  });
});
