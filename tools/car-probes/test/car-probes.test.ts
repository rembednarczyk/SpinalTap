import { describe, expect, it } from "vitest";
import { REPO } from "../../osm-import/src/paths.ts";
import { mergeShards } from "../src/car-probe.ts";
import { compareFamily, familyReport } from "../src/compare.ts";
import { dipCounts, dipFamily } from "../src/families/dips.ts";
import { fieldFamily } from "../src/families/field.ts";
import { FAMILIES, familiesOf } from "../src/families/index.ts";
import { ledgeFamily } from "../src/families/ledge.ts";
import { mirrorFamily } from "../src/families/mirror.ts";
import { saveFamily } from "../src/families/save.ts";
import type { Row } from "../src/family.ts";
import { loadSim } from "../src/sim-modules.ts";

/**
 * The car physics' probes as a tool (decision of 12.12): the comparison of two trees' rows on a fixture, and a small
 * sample of each family on the game's code with numbers fixed from main (d51094e3). A change of the car's physics that
 * moves them is the tool working: update the numbers with the commit that changes the physics, and say which.
 */

const dip = dipFamily("dip");
const row = (key: string, minUp: number, roll: number, hash = "h", seed = 0): Row => ({ key, v: { layout: key.split(" s")[0]!, seed, minUp, maxPitch: 0.2, maxRoll: roll }, hash });

describe("car:probe comparison", () => {
  it("lists an overturn gained before a larger change of roll, stars the table and counts the bits", () => {
    const ref = [row("dip a s0", 0.9, 0.3, "a"), row("dip b s0", 0.9, 0.1, "b"), row("dip c s0", 0.9, 0.2, "c")];
    const head = [row("dip a s0", 0.2, 0.9, "a2"), row("dip b s0", 0.9, 0.5, "b2"), row("dip c s0", 0.9, 0.2, "c2")];
    const c = compareFamily(dip, ref, head);
    expect([c.bits, c.outcomes, c.missing]).toEqual([3, 1, 0]);
    // The third differs to the bit only: counted, not listed.
    expect(c.changes.map((x) => [x.key, x.outcome])).toEqual([
      ["dip a s0", ["–", "bok"]],
      ["dip b s0", ["–", "–"]],
    ]);
    const lines = familyReport("dip", c, ["origin/main", "HEAD"], 1);
    expect(lines[0]).toBe("dip: 3 przebiegów; zmienione co do bitu 3, wynik inny 1");
    expect(lines.find((l) => l.includes("przewrotki na bok"))).toMatch(/ 0 {2}1 {2}\*$/);
    expect(lines.at(-2)).toBe("  - dip a s0: – → bok; maxRoll 0.3→0.9, minUp 0.9→0.2, maxPitch 0.2→0.2");
    expect(lines.at(-1)).toBe("  - … i 1 więcej (pełna lista w --out)");
    expect(compareFamily(dip, ref, ref)).toMatchObject({ bits: 0, outcomes: 0, changes: [] });
    expect(compareFamily(dip, ref, head.slice(1)).missing).toBe(1);
  });

  it("counts overturns below an up of 0.5, pairs split by more than 0.4 of roll and layouts whose median run overturns", () => {
    const at = (layout: string, seed: number, minUp: number, roll: number): Row => row(`dip ${layout} s${seed}`, minUp, roll, "", seed);
    const rows = [
      // Overturned on its side at 0.49, not at 0.5; over its nose when it pitched more than it rolled.
      at("x", 0, 0.49, 0.9),
      at("x", 1, 0.5, 0.9),
      at("x", 2, 0.49, 0.1),
      // Pairs (3, 4) 0.4 apart: not split; (5, 6) 0.41 apart: split; (1, 2) 0.8 apart: split.
      at("x", 3, 0.9, 0.5),
      at("x", 4, 0.9, 0.9),
      at("x", 5, 0.9, 0.5),
      at("x", 6, 0.9, 0.91),
      // A layout whose median run overturns (0.49 of 0.49, 0.49, 0.9), and one at the boundary (0.5).
      at("y", 0, 0.49, 0.9),
      at("y", 1, 0.49, 0.9),
      at("y", 2, 0.9, 0.9),
      at("z", 0, 0.5, 0.9),
      at("z", 1, 0.5, 0.9),
      at("z", 2, 0.1, 0.9),
    ];
    expect(dipCounts(rows)).toEqual({ side: 4, nose: 1, layouts: 1, splits: 2 });
  });

  it("merges the shards in the cases' order and unfolds the families' names", () => {
    const [a, b, c] = ledgeFamily.cases(true).map((x) => x.key);
    const r = (key: string): Row => ({ key, v: {}, hash: key });
    expect(mergeShards([{ ledge: [r(c!), r(a!)] }, { ledge: [r(b!)] }], ["ledge"], true).ledge!.map((x) => x.key)).toEqual([a, b, c]);
    expect(familiesOf("mirror,dips")).toEqual(["dip", "ditch", "hump", "mirror"]);
    expect(familiesOf("all")).toEqual(Object.keys(FAMILIES));
    expect(() => familiesOf("dipx")).toThrow(/no such family/);
    expect(dip.cases(false)).toHaveLength(4320);
    expect(dip.cases(true)).toHaveLength(1440);
  });
});

describe("car:probe on the game's code (main d51094e3)", async () => {
  const m = await loadSim(REPO);
  const pick = <C extends { key: string }>(cs: readonly C[], keys: readonly string[]): C[] => keys.map((k) => cs.find((c) => c.key === k)!);

  it("dip 0.6x6@20: the sedan's and datsun's skewed starts overturn on their side, the taxi's in one pair", () => {
    const cases = dip.cases(false).filter((c) => c.depth === 0.6 && c.len === 6 && c.speed === 20 && ["sedan", "taxi", "datsun"].includes(c.model));
    const rows = cases.map((c) => dip.run(m, c) as Row);
    expect(dipCounts(rows)).toEqual({ side: 14, nose: 0, layouts: 2, splits: 0 });
  });

  it("mirror: level ground keeps the pair symmetric; in the dip it first parts in substep 206, both rear wheels at the stop (G-1235)", () => {
    const [flat, inDip] = pick(mirrorFamily.cases(false), ["flat sedan steer 0.3 @20 ±0.013", "dip0.6x7 sedan steer 0 @20 ±0.021"]);
    expect((mirrorFamily.run(m, flat!) as Row).v.firstSubstep).toBe(-1);
    expect((mirrorFamily.run(m, inDip!) as Row).v).toMatchObject({ firstSubstep: 206 });
  });

  it("save: in a turn (the tyres' slip angles saved), every cut loaded drives on to the same end to the bit", async () => {
    const [c] = pick(saveFamily.cases(true), ["steer0.5@15 sedan quick"]);
    expect((await saveFamily.run(m, c!)).v).toMatchObject({ cuts: 11, bits: 0, apart: 0, worst: 0 });
  });

  it("field and ledge: a sedan's numbers on the blocks and off the ledge", () => {
    const [f] = pick(fieldFamily.cases(true), ["sedan 0.1,0 quick"]);
    expect((fieldFamily.run(m, f!) as Row).v).toEqual({ turns: 1, jump: 0.022, jumpAt: 309, kicks: 2, kick: 0.061, deep: 0.0001, deepSteps: 0, minUp: 0.99, endUp: 1, dist: 0.543 });
    const [l] = pick(ledgeFamily.cases(true), ["ledge1.5@10 sedan s0"]);
    expect((ledgeFamily.run(m, l!) as Row).v).toEqual({ scene: "ledge1.5@10", minVy: -4.2108, upAfter: 0.7261, highAfter: 0.625, minUp: 0.9375 });
  });
});
