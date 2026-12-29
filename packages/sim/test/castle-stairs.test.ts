import { STEP_NORM, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { CASTLE_LANDINGS, CASTLE_RAMPS } from "../src/content/lublin/castle-stairs";
import { shapeHeight } from "../src/content/lublin/shape";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { groundY } from "../src/content/lublin/terrain";
import { LUBLIN_CHUNKS } from "../src/content/lublin";

/** The stairs from Plac Zamkowy to the castle (G-849): level landings, the climb on the mapped steps. */
const raw = MAP_CHUNKS.find((c) => c.id === "podzamcze-1-0")!.terrain;
/** On the stairs' axis at `x`, `off` metres across it. */
const at = (x: number, off = 0): [number, number] => [x, 244 - (x - 776.8) * 0.0625 + off];
const y = (x: number, off = 0) => groundY(...at(x, off));

describe("the castle's stairs (T-113, G-849)", () => {
  it.each([
    ["square", 770, 776.4],
    ["lower", 782.6, 784.4],
    ["upper", 801.4, 802.3],
    ["top", 807.8, 813.4],
  ] as const)("has its landing %s level across the stairs, x %f..%f", (name, x0, x1) => {
    for (const off of [-4.5, 0, 4.5]) for (let x = x0; x <= x1; x += 0.2) expect(Math.abs(y(x, off) - CASTLE_LANDINGS[name]), `${x.toFixed(1)} ${off}`).toBeLessThan(0.08);
  });

  it("gives each counted flight a rise of its steps by the norm, across the whole flight", () => {
    const runs = (LUBLIN_CHUNKS.find((c) => c.id === "podzamcze-1-0")!.stepRuns ?? []).filter((r) => ["w1305940836/0", "w1305889408/0", "w1305940837/0"].includes(r.id));
    expect(runs.map((r) => r.steps).reduce((a, b) => a + b, 0)).toBe(65);
    for (const { run, steps, id } of runs)
      for (const off of [-4, 0, 4]) {
        const riser = Math.abs(groundY(run[2]!, run[3]! + off) - groundY(run[0]!, run[1]! + off)) / steps;
        expect(riser, id).toBeGreaterThan(STEP_NORM.riserMin);
        expect(riser, id).toBeLessThan(STEP_NORM.riserMax);
      }
  });

  it("is walked up: no steeper than the walk's limit of 0.7 along the axis", () => {
    for (let x = 764; x < 816; x += 0.5) expect(Math.abs(y(x + 0.5) - y(x)) / 0.5, `${x}`).toBeLessThan(0.7);
  });

  it("leaves the import's terrain past a cell of the finer grid beside the stairs, before their foot and past their top", () => {
    const same = (x: number, z: number) => expect(groundY(x, z), `${x},${z}`).toBeCloseTo(terrainHeightAt(raw, x, z), 6);
    for (let x = 766; x < 815; x += 1) for (const off of [-8.4, 8.4]) same(...at(x, off));
    for (const off of [-4, 0, 4]) {
      same(...at(764.5, off));
      same(...at(815.5, off));
    }
  });

  it("covers its band without a wedge between a landing and a flight, to the stairs' edges", () => {
    // On a plain 50 m under it a point no ramp lays stays there.
    const bare: string[] = [];
    for (let x = 767.2; x < 813; x += 0.1) for (let off = -5.6; off <= 5.6; off += 0.4) if (shapeHeight(...at(x, off), -50, [], CASTLE_RAMPS) < -20) bare.push(`${x.toFixed(1)} ${off.toFixed(1)}`);
    expect(bare).toEqual([]);
  });
});
