import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

/*
 * The characters' cards of ADR-0132 E3 (`tools/blender/characters/chars/<id>/karta.json`): the quotes stand word for
 * word on their lines of the ink files, the numbers fit together, and `views.svg` is what `sketch.py` draws from the
 * card, byte for byte. Plain Python without numpy or Blender, so unlike characters.test.ts all of it runs in CI.
 */
const DIR = fileURLToPath(new URL("../characters/", import.meta.url));
const PYTHON = process.env.SEKI_PYTHON || "python3";
const ready = spawnSync(PYTHON, ["-I", "--version"]).status === 0;
const ids = readdirSync(join(DIR, "chars")).filter((id) => readdirSync(join(DIR, "chars", id)).includes("karta.json"));
/** The cards with a head have their six views drawn; a body's card alone (E3c) has none. */
const drawn = ids.filter((id) => "glowa" in JSON.parse(readFileSync(join(DIR, "chars", id, "karta.json"), "utf8")));
const work = mkdtempSync(join(tmpdir(), "card-test-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

const python = (args: string[]) => spawnSync(PYTHON, ["-I", ...args], { encoding: "utf8" });
const VIEWS = ["front", "back", "left", "right", "top", "bottom"];
const ROLES = new Set(["skin", "hair", "top", "bottom", "shoes", "accessory", "eye", "brow"]);

it("finds Mori's card, and Python to check it in CI", () => {
  expect(drawn).toContain("mori");
  if (process.env.CI) expect(ready).toBe(true);
});

describe.skipIf(!ready)("a character's card (ADR-0132 E3)", () => {
  it("the checks and the drawing pass their unit tests", () => {
    const run = python([join(DIR, "test", "test_card.py")]);
    expect(run.status, run.stderr).toBe(0);
  });

  it("the garments' cards: every element, layer and join of the library holds, a spoilt one is refused (E3e)", () => {
    const run = python([join(DIR, "..", "garments", "test", "test_gcard.py")]);
    expect(run.status, run.stderr).toBe(0);
  });

  it("the bodies' cards: ranges, adults only, no two alike, no name in the code (E3c)", () => {
    const run = python([join(DIR, "test", "test_karta.py")]);
    expect(run.status, run.stderr).toBe(0);
  });

  it("the soft tissue: what each card gives, how far it goes in a run, and none for a child (E3d)", () => {
    const run = python([join(DIR, "test", "test_tkanka.py")]);
    expect(run.status, run.stderr).toBe(0);
  });

  it.each(ids)("%s: quotes on their lines, numbers that fit together", (id) => {
    const run = python([join(DIR, "card.py"), join(DIR, "chars", id, "karta.json")]);
    expect(run.status, run.stdout + run.stderr).toBe(0);
  });

  it.each(drawn)("%s: views.svg is well-formed XML", (id) => {
    // The format below is read with regular expressions, which pass a file cut short.
    const run = python(["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", join(DIR, "chars", id, "views.svg")]);
    expect(run.status, run.stderr).toBe(0);
  });

  it.each(drawn)("%s: two runs of sketch.py give the bytes of views.svg in the repository", (id) => {
    const kept = readFileSync(join(DIR, "chars", id, "views.svg"));
    for (const out of ["a.svg", "b.svg"]) {
      const run = python([join(DIR, "sketch.py"), "--card", join(DIR, "chars", id, "karta.json"), "--out", join(work, out)]);
      expect(run.status, run.stderr).toBe(0);
      expect(readFileSync(join(work, out)).equals(kept), "uruchom tools/blender/characters/sketch.py i zapisz views.svg").toBe(true);
    }
  });
});

describe.each(drawn)("views.svg of %s follows the contract of svgviews.py", (id) => {
  const svg = readFileSync(join(DIR, "chars", id, "views.svg"), "utf8");
  const groups = [...svg.matchAll(/<g id="([a-z]+)"([^>]*)>([\s\S]*?)<\/g>/g)];

  it("has the six views once each, moved by translate alone", () => {
    expect(groups.map((g) => g[1]).sort()).toEqual([...VIEWS].sort());
    for (const g of groups) expect(g[2], g[1]).toMatch(/^( transform="translate\(\d+,\d+\)")?$/);
    expect(new Set(groups.map((g) => g[2])).size).toBe(6);
  });

  it("draws filled polygons of the palette's roles inside the 2000 mm frame, the feet on the floor", () => {
    const seen = new Set<string>();
    for (const [, view, , inside] of groups) {
      const shapes = [...inside!.matchAll(/<polygon id="([^"]+)" fill="#[0-9a-f]{6}" points="([^"]+)"\/>/g)];
      expect(shapes.length, view).toBe(inside!.trim().split("\n").length);
      const points = shapes.flatMap(([, name, pts]) => {
        expect(ROLES.has(name!.split("-")[0]!), name).toBe(true);
        expect(seen.has(name!), name).toBe(false);
        seen.add(name!);
        return pts!.split(" ").map((p) => p.split(",").map(Number));
      });
      expect(points.every((p) => p.length === 2 && p.every((v) => v >= 0 && v <= 2000)), view).toBe(true);
      if (view !== "top" && view !== "bottom") expect(Math.abs(Math.max(...points.map((p) => p[1]!)) - 1950), view).toBeLessThan(2);
    }
  });
});
