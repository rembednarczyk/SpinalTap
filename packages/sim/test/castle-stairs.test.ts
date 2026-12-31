import { STEP_NORM, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { CASTLE_CELL, CASTLE_LANDINGS, CASTLE_RAMPS } from "../src/content/lublin/castle-stairs";
import { BAND_CELL, bandReach } from "../src/content/lublin/step-bands";
import { stepBandsOf } from "../src/content/lublin/terrain-items";
import { shapeHeight } from "../src/content/lublin/shape";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { SHAPED_TERRAIN, groundY } from "../src/content/lublin/terrain";
import { LUBLIN_CHUNKS } from "../src/content/lublin";

/** The stairs from Plac Zamkowy to the castle (G-849): level landings, the climb on the mapped steps. */
const raw = MAP_CHUNKS.find((c) => c.id === "podzamcze-1-0")!.terrain;
/** On the stairs' axis at `x`, `off` metres square across it, as their flights are cut. */
const at = (x: number, off = 0): [number, number] => [x + off * 0.0625, 244 - (x - 776.8) * 0.0625 + off];
const y = (x: number, off = 0) => groundY(...at(x, off));

describe("the castle's stairs (T-113, G-849)", () => {
  it.each([
    ["square", 770, 776.4],
    ["lower", 782.6, 784.4],
    ["upper", 801.4, 802.3],
    ["top", 806.6, 809.4],
  ] as const)("has its landing %s level across the stairs, x %f..%f", (name, x0, x1) => {
    for (const off of [-4.5, 0, 4.5]) for (let x = x0; x <= x1; x += 0.2) expect(Math.abs(y(x, off) - CASTLE_LANDINGS[name]), `${x.toFixed(1)} ${off}`).toBeLessThan(0.08);
  });

  it("leads the top landing on from its level stretch into the NMT's slope, no kerb between them or at its end", () => {
    const nmt = (x: number, off: number) => terrainHeightAt(raw, ...at(x, off));
    for (const off of [-4.5, 0, 4.5]) {
      expect(Math.abs(y(809.4, off) - CASTLE_LANDINGS.top), `${off}`).toBeLessThan(0.01);
      for (let x = 809.4; x < 817; x += 0.2) expect(Math.abs(y(x + 0.5, off) - y(x, off)) / 0.5, `${x.toFixed(1)} ${off}`).toBeLessThan(0.12);
      expect(Math.abs(y(814, off) - nmt(814, off)), `${off}`).toBeLessThan(0.1);
    }
  });

  it("gives each counted flight a rise of its steps by the norm, across the whole flight", () => {
    const runs = (LUBLIN_CHUNKS.find((c) => c.id === "podzamcze-1-0")!.stepRuns ?? []).filter((r) => ["w1305940836/0", "w1305889408/0", "w1305940837/0"].includes(r.id));
    expect(runs.map((r) => r.steps!).reduce((a, b) => a + b, 0)).toBe(65);
    for (const { run, steps, id } of runs)
      for (const off of [-4, 0, 4]) {
        const riser = Math.abs(groundY(run[2]!, run[3]! + off) - groundY(run[0]!, run[1]! + off)) / steps!;
        expect(riser, id).toBeGreaterThan(STEP_NORM.riserMin);
        expect(riser, id).toBeLessThan(STEP_NORM.riserMax);
      }
  });

  it("is walked up: no steeper than the walk's limit of 0.7 along the axis", () => {
    for (let x = 764; x < 816; x += 0.5) expect(Math.abs(y(x + 0.5) - y(x)) / 0.5, `${x}`).toBeLessThan(0.7);
  });

  it("moves the ground on the stairs' band and a cell round it, and nowhere else on the map, to the bit", () => {
    const { fine, ...tile } = SHAPED_TERRAIN.get("podzamcze-1-0")!;
    expect([tile.cell, tile.cols, tile.rows]).toEqual([raw.cell, raw.cols, raw.rows]);
    // In the parts of the other flights' ground (G-2278), level across them too, whose own cells are theirs: on 1.25 m the last
    // flight's slope ran on past its top step (the landings' test), on 0.625 m its steps stood uneven (`steps-norm.test.ts`).
    expect(CASTLE_CELL).toBe(BAND_CELL);
    expect(tile.cell / fine!.parts).toBe(BAND_CELL);
    const others = stepBandsOf("podzamcze-1-0").map(bandReach);
    const byAnother = (x: number, z: number) => others.some((b) => x > b.minX - 2.5 && x < b.maxX + 2.5 && z > b.minZ - 2.5 && z < b.maxZ + 2.5);
    const last = [tile.originX + (tile.cols - 1) * tile.cell, tile.originZ + (tile.rows - 1) * tile.cell] as const;
    let [past, moved] = [0, 0];
    for (let x = tile.originX; x <= last[0]; x += 0.7)
      for (let z = tile.originZ; z <= last[1]; z += 0.7) {
        const same = Object.is(terrainHeightAt({ ...tile, fine }, x, z), terrainHeightAt(tile, x, z));
        // A cell with a moved point reaches at most its own 2.5 m past the band and its bank, 7.35 m to either side.
        const beside = x > 766.6 - 2.5 && x < 814 + 2.5 && Math.abs(z - at(x)[1]) < 7.35 + 2.5;
        if (!beside) past += same || byAnother(x, z) ? 0 : 1;
        else moved += same ? 0 : 1;
      }
    expect(past).toBe(0);
    expect(moved).toBeGreaterThan(1000);
  });

  it("covers its band without a wedge between a landing and a flight, to the stairs' edges", () => {
    // On a plain 50 m under it a point no ramp lays stays there, the banks beside the stairs left out.
    const bare: string[] = [];
    for (let x = 767.2; x < 813; x += 0.1) for (let off = -5.6; off <= 5.6; off += 0.4) if (shapeHeight(...at(x, off), -50, [], CASTLE_RAMPS.filter((r) => r.blend === 0)) < -20) bare.push(`${x.toFixed(1)} ${off.toFixed(1)}`);
    expect(bare).toEqual([]);
  });

  it("banks every piece of it end to end, but short of the stairs' own foot and top, where the ground is the import's", () => {
    const [banks, pieces] = [CASTLE_RAMPS.filter((r) => r.blend > 0), CASTLE_RAMPS.filter((r) => r.blend === 0)];
    expect(banks.length).toBe(pieces.length);
    const off = (p: { x: number; z: number }, q: { x: number; z: number }) => +Math.hypot(p.x - q.x, p.z - q.z).toFixed(3);
    const short = pieces.flatMap((r, i) => [[r.a, off(r.a, banks[i]!.a)] as const, [r.b, off(r.b, banks[i]!.b)] as const]).filter(([, d]) => d > 0);
    expect(short.map(([p, d]) => [Math.round(p.x), d]).sort(([p], [q]) => p! - q!)).toEqual([[766, 1.6], [814, 1.6]]);
  });
});
