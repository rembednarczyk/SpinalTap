import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Args, MAX_BODIES, parseArgs } from "../src/args.ts";
import { SHADINGS } from "../src/shading.ts";
import { BODIES, SHEETS, SHEET_NAMES, actorsOf, bodiesSheet, sheetsOf } from "../src/sheets.ts";

const args = (line: string) => parseArgs(line.split(" "));

describe("the preview's arguments", () => {
  it("draw the quick sheet by default, both files with --dzis, the row with --ciala", () => {
    expect(args("a.vrm --out k")).toMatchObject({ model: "a.vrm", out: "k", sheets: ["szybki"], report: true, captions: true, shadings: ["gra"], scale: null, twice: false });
    expect(args("a.vrm --out k --dzis mori")).toMatchObject({ sheets: ["porownanie"], today: "mori" });
    expect(args("a.vrm --out k --ciala a.vrm,b.vrm")).toMatchObject({ sheets: ["ciala"], bodies: ["a.vrm", "b.vrm"] });
    expect(args("a.vrm --out k --skala 1.06 --bez-raportu --bez-podpisow --powtorka")).toMatchObject({ scale: 1.06, report: false, captions: false, twice: true });
  });

  it.each([
    ["--out k", /podaj jeden plik/],
    ["a.vrm", /podaj --out/],
    ["a.vrm --out", /bez wartości/],
    ["a.vrm --out k --arkusze obrot,nic", /nieznany arkusz nic/],
    ["a.vrm --out k --arkusze porownanie", /wymaga --dzis/],
    ["a.vrm --out k --ciala a.vrm", /2–8 plikami/],
    [`a.vrm --out k --ciala ${"x,".repeat(MAX_BODIES + 1)}`, /2–8 plikami/],
    ["a.vrm --out k --skala 0", /zła skala/],
    ["a.vrm --out k --jakosc ultra", /nieznana jakość/],
    ["a.vrm --out k --ktx2 png", /nieznany format png; są: astc, bc7/],
    ["a.vrm --out k --nic", /nieznana opcja/],
  ])("refuse %s", (line, why) => {
    expect(args(line)).toMatch(why);
  });

  it("take the compressed files only when asked, in one of the two formats (ADR-0076)", () => {
    expect(args("a.vrm --out k")).toMatchObject({ ktx2: null });
    expect(args("a.vrm --out k --ktx2 bc7")).toMatchObject({ ktx2: "bc7" });
    expect(args("a.vrm --out k --ktx2 astc")).toMatchObject({ ktx2: "astc" });
  });

  it("take as many bodies as fit", () => {
    const row = Array.from({ length: MAX_BODIES }, (_, i) => `${i}.vrm`);
    expect((args(`a.vrm --out k --ciala ${row.join(",")}`) as Args).bodies).toEqual(row);
    expect(BODIES).toHaveLength(MAX_BODIES);
  });

  it("know the shadings the engine has: the game's, asked for or not, and the one from before it", () => {
    expect(args("a.vrm --out k")).toMatchObject({ shadings: ["gra"] });
    expect(args("a.vrm --out k --cieniowanie gra,dawne")).toMatchObject({ shadings: ["gra", "dawne"] });
    expect(args("a.vrm --out k --cieniowanie komiks")).toMatch(/nieznane cieniowanie/);
    expect(Object.keys(SHADINGS)).toEqual(["gra", "dawne"]);
  });
});

describe("the fixed sheets", () => {
  it("stand every figure they frame", () => {
    for (const name of SHEET_NAMES)
      for (const sheet of sheetsOf(name, 3))
        for (const cell of sheet.cells) {
          expect(Object.keys(cell.who).length, cell.label).toBeGreaterThan(0);
          if ("headOf" in cell.camera) expect(Object.keys(cell.who)).toContain(cell.camera.headOf);
        }
    expect(SHEETS.szybki[0].cells).toHaveLength(6);
    expect(SHEETS.glowa[0].cells).toHaveLength(8); // the head all round
    expect(actorsOf(SHEETS.szereg)).toEqual(["badany", "genzo", "kaito", "kurosawa", "seki", "ume"]);
  });

  it("draw a row of bodies at one scale, whole, however many", () => {
    for (const n of [2, MAX_BODIES]) {
      const sheet = bodiesSheet(n);
      const [front] = sheet.cells;
      const camera = front!.camera as { from: readonly number[]; to: readonly number[]; fov: number };
      const high = 2 * camera.from[2]! * Math.tan(camera.fov / 2);
      expect(sheet.height / high).toBeCloseTo(300, 6); // pixels a metre
      const half = ((high * sheet.width) / sheet.height) / 2;
      const xs = Object.values(front!.who).map((s) => s.at![0]);
      expect(xs).toHaveLength(n);
      for (const x of xs) expect(Math.abs(x - camera.from[0]!) + 0.5).toBeLessThan(half + 0.1);
      // Elbow room between two bodies, and a chest 20 cm nearer the camera drawn under 1% bigger.
      expect(xs[0]! - xs[1]!).toBeGreaterThan(0.7);
      expect(xs[0]! - xs[1]!).toBeLessThan(1.2);
      expect(0.2 / camera.from[2]!).toBeLessThan(0.01);
      expect(sheet.cells).toHaveLength(3);
    }
  });
});

describe("the game's package", () => {
  it("does not know the preview", () => {
    const root = new URL("../../../", import.meta.url);
    for (const pkg of readdirSync(new URL("packages", root))) {
      expect(readFileSync(new URL(`packages/${pkg}/package.json`, root), "utf8")).not.toContain("@seki/character-preview");
      for (const f of readdirSync(new URL(`packages/${pkg}/src`, root), { recursive: true, encoding: "utf8" }))
        if (/\.tsx?$/.test(f)) expect(/tools\/character-preview\/src|@seki\/character-preview/.test(readFileSync(new URL(`packages/${pkg}/src/${f}`, root), "utf8")), f).toBe(false);
    }
  });
});
