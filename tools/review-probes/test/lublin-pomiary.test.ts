import { describe, expect, it } from "vitest";
import type { HeapRun } from "../src/heap-probe.ts";
import { type Pomiary, errorsOf, flagsOf, heapSideOf, median, pomiaryTable, reachOf, ringOf, scanOf, tilesOf } from "../src/pomiary-report.ts";
import type { PointRun, TilesRun } from "../src/tiles-probe.ts";

/**
 * `pnpm lublin:pomiary` (ADR-0122 P1): each measure's output read into numbers, the medians of the heap, the flags
 * (exit 1) and the one table HEAD against the ref. A broken reading gives a wrong number or a wrong verdict here.
 */

const RING = `ring:edge: czytelnicy zabytki 70 m, pamięć 94 m; 255732 punktów siatki w 456 grupach (to samo trzymane i rysowane)
HEAD: 2 braków (START 0, QUAY 1; siatka 10 m: 2); zapas: pierwszy brak przy 150 m
  - zabytki: rysowany a czyta b (kafel 1_0 poza pierścieniem), pierwszy punkt (1; 2), punktów siatki 3
origin/main (wiersze CONTENT_REACH refu, chunki i zasięgi drzewa): 0 braków (START 0, QUAY 0; siatka 10 m: 0); zapas: pierwszy brak przy 200 m
pierścień wobec origin/main: 53308 punktów siatki z innym zestawem kafli
  - odchodzą [1_-1] przychodzą []: punktów 10682, np. (840; 2140)
czas 5,1 s`;

const SCAN = `stairs: sum 10 -> 11, +1 new key(s), 0 grown, -0 gone or fewer
  + stairs 1_0 3,4
origin/main -> report: sum 4809 -> 4810, 1 new or grown key(s), 0 gone or fewer`;

const point = (name: string, o: { content?: number; ghosts?: number; error?: string | null; ms?: number } = {}): PointRun => ({
  name,
  x: 0,
  z: 0,
  mode: "kafle",
  start: "nowa gra",
  boot: { content: Array.from({ length: o.content ?? 12 }, (_, i) => `t${i}`), traffic: ["a", "b"], contentBytes: 2574000, trafficBytes: 421000, ms: 100 },
  session: { ms: o.ms ?? 1600, stepsMs: 500, ticks: 60, error: o.error ?? null },
  ghosts: { count: o.ghosts ?? 0, first: [] },
  fetched: { content: [], traffic: [] },
  after: { content: ["t0"], traffic: ["a"] },
});
const tilesRun = (points: PointRun[]): TilesRun => ({ meta: { steps: 60, tiles: 16, mapBytes: 1607000 }, points });
const heapRun = (release: boolean, heapMb: number, tilesAfter = 16): HeapRun => ({ release, heapMb, tilesBoot: 12, tilesAfter, noRelease: false, ms: 7000 });

const base = (over: Partial<Pomiary> = {}): Pomiary => ({ head: "abcd1234", ref: "origin/main 1234abcd", load: { start: 3.1, end: 4.25 }, seconds: 400, ...over });

describe("lublin:pomiary", () => {
  it("takes the median of the heap's runs, the middle two's mean for an even count", () => {
    expect(median([244.3, 231.6])).toBe(237.95);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([5])).toBe(5);
    expect(() => median([])).toThrow();
  });

  it("reads the misses of the tree's and the ref's rows and the grid's points whose ring changes from ring:edge", () => {
    expect(ringOf(RING, 5)).toEqual({ headMisses: 2, refMisses: 0, ringChanged: 53308, seconds: 5 });
    const same = RING.replace(/pierścień wobec origin\/main: .*/, "pierścień wobec origin/main: ten sam w każdym punkcie");
    expect(ringOf(same, 5).ringChanged).toBe(0);
    expect(() => ringOf(RING.replace(/^pierścień.*$/m, ""), 5)).toThrow(/pierścień wobec/);
  });

  it("reads the scan's sums, new and gone keys from the summary line of scan:diff", () => {
    expect(scanOf(SCAN, 76)).toEqual({ before: 4809, after: 4810, added: 1, gone: 0, seconds: 76 });
    expect(() => scanOf("counts only (origin/main has no keys)", 1)).toThrow(/no summary line/);
  });

  it("keeps reach:equal's count and first differences", () => {
    const d = { key: "krakowskie-2-0|meble", what: "HEAD/ref", first: "#0: a | b" };
    expect(reachOf({ differences: [d, d] }, 45)).toEqual({ differences: 2, first: ["HEAD/ref: krakowskie-2-0|meble: #0: a | b", "HEAD/ref: krakowskie-2-0|meble: #0: a | b"], seconds: 45 });
  });

  it("pairs each point of tiles:measure with the ref's, held tiles exact and times apart", () => {
    const json = { head: "HEAD x", ref: "origin/main y", runs: { "HEAD x": tilesRun([point("START", { content: 9, ms: 1500 })]), "origin/main y": tilesRun([point("START")]) } };
    const t = tilesOf(json, 100);
    expect(t.points[0]!.head.held).toMatch(/^treść 9 /);
    expect(t.points[0]!.ref.held).toMatch(/^treść 12 /);
    expect([t.points[0]!.ref.sessionMs, t.points[0]!.head.sessionMs]).toEqual([1600, 1500]);
    expect(() => tilesOf({ ...json, runs: { "HEAD x": tilesRun([point("QUAY")]), "origin/main y": tilesRun([point("START")]) } }, 1)).toThrow(/QUAY/);
  });

  it("splits the heap's runs by release and needs both", () => {
    const side = heapSideOf([heapRun(false, 244.3), heapRun(true, 227.8, 4), heapRun(false, 244.1), heapRun(true, 227.7, 4)]);
    expect(side).toEqual({ plain: [244.3, 244.1], release: [227.8, 227.7], tilesAfter: { plain: 16, release: 4 }, noRelease: false });
    expect(() => heapSideOf([heapRun(false, 1)])).toThrow(/release/);
  });

  it("flags a game not equal, misses, ghosts, a failed session and new keys, and nothing on a clean run", () => {
    const ok = base({
      reach: { differences: 0, first: [], seconds: 45 },
      ring: { headMisses: 0, refMisses: 0, ringChanged: 0, seconds: 5 },
      tiles: { points: [{ name: "START", head: { held: "h", ghosts: 0, error: null, sessionMs: 1, stepsMs: 1 }, ref: { held: "h", ghosts: 0, error: null, sessionMs: 1, stepsMs: 1 } }], seconds: 100 },
      scan: { before: 1, after: 1, added: 0, gone: 3, seconds: 76 },
    });
    expect(flagsOf(ok)).toEqual([]);
    const bad = base({
      reach: { differences: 3, first: ["x"], seconds: 45 },
      ring: { headMisses: 2, refMisses: 0, ringChanged: 0, seconds: 5 },
      tiles: { points: [{ name: "QUAY", head: { held: "h", ghosts: 4, error: "chunk x: its tile is not loaded", sessionMs: 1, stepsMs: 1 }, ref: { held: "h", ghosts: 0, error: null, sessionMs: 1, stepsMs: 1 } }], seconds: 100 },
      scan: { before: 1, after: 2, added: 1, gone: 0, seconds: 76 },
    });
    expect(flagsOf(bad)).toHaveLength(5);
    expect(errorsOf(bad)).toEqual([]);
    expect(errorsOf(base({ heap: { error: "the heap probe of HEAD exited 1" } }))).toEqual(["heap: the heap probe of HEAD exited 1"]);
  });

  it("prints one table HEAD against the ref: verdicts, the heap's medians and difference, times under their warning", () => {
    const p = base({
      reach: { differences: 0, first: [], seconds: 45 },
      ring: ringOf(RING, 5),
      tiles: tilesOf({ head: "H", ref: "R", runs: { H: tilesRun([point("START", { content: 9, ms: 1500 })]), R: tilesRun([point("START")]) } }, 100),
      heap: { head: heapSideOf([heapRun(false, 244.3), heapRun(true, 227.8, 4), heapRun(false, 244.1), heapRun(true, 227.6, 4)]), ref: heapSideOf([heapRun(false, 244), heapRun(true, 231.6, 5), heapRun(false, 244), heapRun(true, 231.8, 5)]), seconds: 60 },
      scan: scanOf(SCAN, 76),
    });
    const lines = pomiaryTable(p).split("\n");
    expect(lines[0]).toBe("lublin:pomiary: HEAD abcd1234 wobec origin/main 1234abcd; load 3,10 → 4,25; 400 s");
    const row = (label: string) => lines.find((l) => l.startsWith(label))!.split(/\s{2,}/);
    expect(row("reach:equal").at(-1)).toBe("równe co do bitu");
    expect(row("ring:edge braki")).toEqual(["ring:edge braki", "0", "2", "BRAKI; pierścień inny w 53308 punktach siatki"]);
    expect(row("kafle START")).toEqual(["kafle START", expect.stringMatching(/^treść 12 /), expect.stringMatching(/^treść 9 /), "różne"]);
    const equal = tilesOf({ head: "H", ref: "R", runs: { H: tilesRun([point("START", { ms: 1 })]), R: tilesRun([point("START")]) } }, 1);
    expect(pomiaryTable(base({ tiles: equal })).split("\n").find((l) => l.startsWith("kafle START"))!.split(/\s{2,}/).slice(2)).toEqual(["=", "równe"]);
    expect(row("duchy START").at(-1)).toBe("równe");
    expect(row("sterta bez release MB")).toEqual(["sterta bez release MB", "244,0 (244,0/244,0)", "244,2 (244,3/244,1)", "+0,2 MB, kafle po drodze 16→16"]);
    expect(row("sterta z release MB")).toEqual(["sterta z release MB", "231,7 (231,6/231,8)", "227,7 (227,8/227,6)", "−4,0 MB, kafle po drodze 5→4"]);
    expect(row("skan (suma kluczy)")).toEqual(["skan (suma kluczy)", "4809", "4810", "1 nowych, 0 ubyłych"]);
    const warn = lines.findIndex((l) => l.startsWith("czasy"));
    expect(lines[warn]).toMatch(/szum, nie wynik/);
    expect(lines.slice(warn).some((l) => /sesja\/kroki START ms\s+1600\/500\s+1500\/500/.test(l))).toBe(true);
    expect(lines.findIndex((l) => l.startsWith("sesja/kroki"))).toBe(-1);
    expect(lines.slice(lines.indexOf("flagi:"))).toEqual(["flagi:", "- ring:edge: 2 braków pierścienia w HEAD", "- skan: 1 nowych albo większych kluczy"]);
  });

  it("puts a measure that failed in its row and leaves out the measures not run", () => {
    const text = pomiaryTable(base({ scan: { error: "the scan wrote no reports/glitch-scan.json" } }));
    expect(text).toMatch(/^skan\s+BŁĄD: the scan wrote no reports\/glitch-scan.json$/m);
    expect(text).not.toMatch(/reach:equal|sterta/);
    expect(text.split("\n").at(-1)).toBe("flagi: brak");
  });
});
