import { describe, expect, it } from "vitest";
import { dipFamily } from "../src/families/dips.ts";
import { fieldFamily } from "../src/families/field.ts";
import { FAMILIES } from "../src/families/index.ts";
import { ledgeFamily } from "../src/families/ledge.ts";
import { mirrorFamily } from "../src/families/mirror.ts";
import { roofFamily } from "../src/families/roof.ts";
import { saveFamily } from "../src/families/save.ts";
import type { Row, Value } from "../src/family.ts";
import { flagOf, outFiles, verdict, verdictReport } from "../src/verdict.ts";

/**
 * The verdict of `pnpm car:probe all --ref` (ADR-0122 P2): each family's headline numbers on rows of a fixture (so a
 * broken count turns a test red), the flag REGRESJA past a number's margin and not at it, and the one table.
 */

const r = (key: string, v: Record<string, Value>): Row => ({ key, v, hash: key });
const values = (rows: readonly Row[], f: { headline(rows: readonly Row[]): { value: number }[] }): number[] => f.headline(rows).map((h) => h.value);

describe("car:probe verdict", () => {
  it("flags a number worse past its margin, not at it, and better below it", () => {
    expect([flagOf(10, 11), flagOf(10, 10), flagOf(10, 9)]).toEqual(["REGRESJA", "", "lepiej"]);
    // A millimetre's margin: 0.125 over 0.124 is within (binary 0.0010000000000000009), 0.1251 is past.
    expect([flagOf(0.124, 0.125, 1e-3), flagOf(0.124, 0.1251, 1e-3), flagOf(0.124, 0.1229, 1e-3)]).toEqual(["", "REGRESJA", "lepiej"]);
  });

  it("counts each family's headline numbers", () => {
    const dip = [r("dip a s0", { layout: "a", seed: 0, minUp: 0.49, maxRoll: 0.9, maxPitch: 0.2 }), r("dip a s1", { layout: "a", seed: 1, minUp: 0.9, maxRoll: 0.1, maxPitch: 0.2 }), r("dip a s2", { layout: "a", seed: 2, minUp: 0.1, maxRoll: 0.1, maxPitch: 0.6 })];
    // Side, nose, layouts with an overturned median (0.49 of 0.1, 0.49, 0.9), pairs (1, 2) 0 apart.
    expect(values(dip, dipFamily("dip"))).toEqual([1, 1, 1, 0]);
    const field = [r("f1", { turns: 2, jump: 0.6, kicks: 3, deep: 0.03, deepSteps: 4, endUp: 0.4 }), r("f2", { turns: 1, jump: 0.5, kicks: 0, deep: 0.01, deepSteps: 0, endUp: 1 })];
    // Rightings, the largest jump, runs jumping > 0.5 m, kicks, the deepest floor, steps > 2 cm, lying at the end.
    expect(values(field, fieldFamily)).toEqual([3, 0.6, 1, 3, 0.03, 4, 1]);
    expect(fieldFamily.headline(field).map((h) => h.tol ?? 0)).toEqual([0, 1e-3, 0, 0, 1e-3, 0, 0]);
    const save = [r("s1", { cuts: 9, bits: 2, apart: 1, worst: 0.1, rightings: 0 }), r("s2", { cuts: 9, bits: 3, apart: 0, worst: 0, rightings: 1 })];
    expect(values(save, saveFamily)).toEqual([5, 1]);
    // Apart at the end past 1e-9 (the second only), parted on the way (a substep found, 0 counts, -1 does not).
    const mirror = [r("m1", { ground: "flat", end: 1e-9, firstSubstep: 0 }), r("m2", { ground: "flat", end: 2e-9, firstSubstep: 40 }), r("m3", { ground: "flat", end: 0, firstSubstep: -1 })];
    expect(values(mirror, mirrorFamily)).toEqual([1, 2]);
    const ledge = [r("l1", { scene: "drop1.5", minVy: -6, upAfter: 0.4, highAfter: 0.02, minUp: 0.49 }), r("l2", { scene: "drop3", minVy: -8, upAfter: null, highAfter: null, minUp: 0.5 })];
    // Overturns (0.49, not 0.5), never landed, the largest bounce and height once landed.
    expect(values(ledge, ledgeFamily)).toEqual([1, 1, 0.4, 0.02]);
    expect(ledgeFamily.headline(ledge).map((h) => h.tol ?? 0)).toEqual([0, 0, 1e-3, 1e-3]);
    const roof = [r("o1", { turns: 2, endUp: 1 }), r("o2", { turns: 0, endUp: 0.89 }), r("o3", { turns: 1, endUp: 0.9 })];
    // Turned more than once (2, not 1), never turned, not on its wheels at the end (0.89, not 0.9).
    expect(values(roof, roofFamily)).toEqual([1, 1, 1]);
  });

  it("gives every family a headline whose labels are its own and do not hang on its rows", () => {
    const some = [r("x", { layout: "a", seed: 0, minUp: 0.2, maxRoll: 1, maxPitch: 0, turns: 1, jump: 1, kicks: 1, deep: 1, deepSteps: 1, endUp: 0, bits: 1, apart: 1, end: 1, firstSubstep: 3, upAfter: null, highAfter: null })];
    for (const [name, f] of Object.entries(FAMILIES)) {
      const labels = f.headline([]).map((h) => h.label);
      expect(labels.length, name).toBeGreaterThan(0);
      expect(new Set(labels).size, name).toBe(labels.length);
      expect(f.headline(some).map((h) => h.label), name).toEqual(labels);
    }
  });

  it("puts all the families in one table, REGRESJA where the tree is worse", () => {
    const save = (bits: number, apart: number): Row[] => [r("s", { cuts: 9, bits, apart, worst: 0, rightings: 0 })];
    const field = (jump: number, deep: number): Row[] => [r("f", { turns: 1, jump, kicks: 0, deep, deepSteps: 0, endUp: 1 })];
    const ref = { save: save(0, 2), field: field(0.124, 0.03) };
    const head = { save: save(1, 0), field: field(0.125, 0.04) };
    const lines = verdict(["save", "field", "mirror"], FAMILIES, ref, head);
    expect(lines.filter((l) => l.flag).map((l) => [l.family, l.label, l.flag])).toEqual([
      ["save", "koniec różny co do bitu", "REGRESJA"],
      ["save", "rozjazd > 1e-9 m albo inne obroty", "lepiej"],
      ["field", "najgłębiej podłoga w bloku (m)", "REGRESJA"],
    ]);
    // A family without rows on either side is in the table, the same on both (no flag).
    expect(lines.filter((l) => l.family === "mirror").map((l) => [l.ref, l.head, l.flag])).toEqual([
      [0, 0, ""],
      [0, 0, ""],
    ]);
    const text = verdictReport(lines, ["origin/main", "HEAD"]);
    expect(text[0]).toBe("werdykt (niżej lepiej): regresje 2, lepiej 1, bez zmian 8");
    expect(text.find((l) => l.includes("koniec różny co do bitu"))).toMatch(/^ {2}save +koniec różny co do bitu +0 +1 {2}REGRESJA$/);
    expect(text.find((l) => l.includes("największy skok"))).toMatch(/0\.124 +0\.125$/);
  });

  it("writes a directory's JSON and text, a .json path's JSON alone", () => {
    expect(outFiles("/s/e2")).toEqual({ json: "/s/e2/car-probe.json", table: "/s/e2/car-probe.txt", dir: "/s/e2" });
    expect(outFiles("/s/e2.json")).toEqual({ json: "/s/e2.json", table: null, dir: null });
  });
});
