import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Page, planPages } from "../src/blind/plan.ts";
import { type Answer, type Answers, answerProblems, eyesPass, scoreJudge } from "../src/blind/score.ts";
import { type Key, makeSet } from "../src/blind/zestaw.ts";
import { type Rgb, decodeRgb, differentPixels, encodeRgb } from "../src/image.ts";

const PAIRS = ["miny.png", "obrot.png", "pozy.png"];

describe("the pages of a blind set", () => {
  it("show each pair in both orders, apart, with the control pages among them", () => {
    const orders = new Set<string>();
    const faultSides = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const pages = planPages(PAIRS, ["w1.png", "w2.png"], ["c1.png", "w1.png"], seed);
      expect(pages).toHaveLength(10);
      for (const name of PAIRS) {
        const mine = pages.filter((p) => p.kind === "para" && p.name === name);
        expect(mine.map((p) => p.left + p.right).sort()).toEqual(["ab", "ba"]);
        expect(Math.abs(pages.indexOf(mine[0]!) - pages.indexOf(mine[1]!))).toBeGreaterThan(1);
      }
      for (const p of pages.filter((q) => q.kind === "wada")) {
        expect([p.left, p.right].sort()).toEqual(["czysty", "wada"]);
        faultSides.add(p.left);
      }
      expect(pages.filter((p) => p.kind === "czysta").every((p) => p.left === "czysty" && p.right === "czysty")).toBe(true);
      orders.add(pages.map((p) => p.kind + p.name + p.left).join());
    }
    expect(orders.size).toBeGreaterThan(35);
    expect(faultSides.size).toBe(2);
    expect(planPages(PAIRS, ["w"], ["c"], 7)).toEqual(planPages(PAIRS, ["w"], ["c"], 7));
  });
});

describe("the set on the disk", () => {
  let dir = "";
  const plain = (v: number): Rgb => ({ width: 3, height: 2, rgb: new Uint8Array(18).fill(v) });
  const put = (folder: string, name: string, v: number) => {
    mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, folder, name), encodeRgb(plain(v)));
  };
  const spec = (over: Partial<Parameters<typeof makeSet>[0]> = {}) => ({ a: join(dir, "a"), b: join(dir, "b"), clean: join(dir, "czyste"), faulty: join(dir, "wady"), out: join(dir, "zestaw"), key: join(dir, "klucz.json"), seed: 3, ...over });

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "0132-e2b-"));
    for (const [i, name] of PAIRS.entries()) {
      put("a", name, 10 + i);
      put("b", name, 20 + i);
    }
    put("czyste", "k.png", 30);
    put("wady", "k.png", 40);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("holds the pictures the key says and says nothing itself", () => {
    const pages = makeSet(spec());
    expect(pages).toHaveLength(8);
    const { pages: key, seed } = JSON.parse(readFileSync(join(dir, "klucz.json"), "utf8")) as Key;
    expect(seed).toBe(3);
    const shade = { a: 10, b: 20, czysty: 30, wada: 40 };
    for (const p of key) {
      const img = decodeRgb(readFileSync(join(dir, "zestaw", p.page)));
      const own = p.kind === "para" ? PAIRS.indexOf(p.name) : 0;
      expect([img.width, img.rgb[0], img.rgb.at(-1)]).toEqual([22, shade[p.left] + own, shade[p.right] + own]);
    }
    expect(readdirSync(join(dir, "zestaw")).sort()).toEqual([...(pages as string[]), "instrukcja.md", "odpowiedzi.json"].sort());
    const told = readFileSync(join(dir, "zestaw", "odpowiedzi.json"), "utf8") + readFileSync(join(dir, "zestaw", "instrukcja.md"), "utf8");
    for (const secret of [...PAIRS, "k.png", "czyst", "klucz", "ziarno", "seed"]) expect(told).not.toContain(secret);
    // Nothing but the pixels in the files: three chunks and no text.
    for (const p of pages as string[]) {
      const raw = readFileSync(join(dir, "zestaw", p)).toString("latin1");
      expect(/tEXt|iTXt|zTXt|tIME|eXIf/.test(raw)).toBe(false);
    }
  });

  it("refuses a key within the judges' reach, a used folder and missing controls", () => {
    expect(makeSet(spec({ key: join(dir, "zestaw", "klucz.json") }))).toMatch(/leży w katalogu zestawu/);
    expect(makeSet(spec({ key: join(dir, "zestaw", "x", "..", "klucz.json") }))).toMatch(/leży w katalogu zestawu/);
    expect(makeSet(spec({ out: join(dir, "a") }))).toMatch(/nie jest pusty/);
    expect(makeSet(spec({ faulty: join(dir, "nie-ma") }))).toMatch(/brak arkuszy kontrolnych/);
    expect(makeSet(spec({ b: join(dir, "czyste") }))).toMatch(/nie mają PNG/);
    expect(readdirSync(dir).sort()).toEqual(["a", "b", "czyste", "wady"]);
  });
});

describe("the score", () => {
  const page = (n: number, kind: Page["kind"], name: string, left: Page["left"], right: Page["right"]) => ({ page: `${n}`, kind, name, left, right });
  const pages = [
    page(1, "para", "x", "a", "b"),
    page(2, "wada", "w", "wada", "czysty"),
    page(3, "para", "y", "b", "a"),
    page(4, "para", "x", "b", "a"),
    page(5, "czysta", "c", "czysty", "czysty"),
    page(6, "para", "y", "a", "b"),
  ];
  const right: Record<string, Answer> = {
    1: { lepszy: "P", wada: "brak" },
    2: { lepszy: "P", wada: "L" },
    3: { lepszy: "L", wada: "brak" },
    4: { lepszy: "L", wada: "brak" },
    5: { lepszy: "remis", wada: "brak" },
    6: { lepszy: "L", wada: "brak" },
  };

  it("counts a win only in both orders, and a judge only with clean controls", () => {
    expect(scoreJudge(pages, right)).toEqual({ hits: 1, faults: 1, alarms: 0, clean: 1, credible: true, a: 0, b: 1, draws: 1, leftPct: 60 });
    expect(scoreJudge(pages, { ...right, 2: { lepszy: "P", wada: "P" } })).toMatchObject({ hits: 0, credible: false });
    expect(scoreJudge(pages, { ...right, 5: { lepszy: "remis", wada: "L" } })).toMatchObject({ hits: 1, alarms: 1, credible: false });
    expect(scoreJudge(pages, { ...right, 3: { lepszy: "P", wada: "brak" } })).toMatchObject({ a: 1, b: 1, draws: 0 });
  });

  it("asks for every page in the words of the set", () => {
    expect(answerProblems(pages, right)).toEqual([]);
    const { 6: _, ...missing } = right;
    expect(answerProblems(pages, { ...missing, 1: { lepszy: "", wada: "nie" } } as unknown as Answers)).toEqual(["1: lepszy ma być L, P albo remis", "1: wada ma być L, P albo brak", "6: brak odpowiedzi"]);
  });

  it("passes 27 hits of 30 and one alarm on 12, not one worse", () => {
    const judges = (hits: number, alarms: number) => {
      const base = scoreJudge(pages, right);
      return [{ ...base, hits, faults: 30, alarms, clean: 12 }];
    };
    expect(eyesPass(judges(27, 1))).toBe(true);
    expect(eyesPass(judges(26, 1))).toBe(false);
    expect(eyesPass(judges(27, 2))).toBe(false);
    expect(eyesPass([])).toBe(false);
  });
});

describe("two pictures", () => {
  it("differ by the pixels that differ", () => {
    const a: Rgb = { width: 2, height: 2, rgb: new Uint8Array(12) };
    const b: Rgb = { ...a, rgb: a.rgb.map((_, i) => (i === 5 || i === 9 ? 1 : 0)) };
    expect(differentPixels(a, a)).toBe(0);
    expect(differentPixels(a, b)).toBe(2);
    expect(differentPixels(a, { width: 1, height: 1, rgb: new Uint8Array(3) })).toBe(4);
    expect(decodeRgb(encodeRgb(b)).rgb).toEqual(b.rgb);
  });
});
