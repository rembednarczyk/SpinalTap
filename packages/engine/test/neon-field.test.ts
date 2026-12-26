import { describe, expect, it } from "vitest";
import { NEON_FIELD, NeonField, type NeonSource } from "../src/npr/neon-field";

/** The light of the neons in the air (ADR-0143 P1d-2): what a cell of the grid holds, without a renderer. */

const lamp = (x: number, z: number, more: Partial<NeonSource> = {}): NeonSource => ({ x, y: 4, z, color: [1, 0, 0], power: 1, reach: 8, ...more });
const all = () => false;
/** The strength of the light at a place, as the shader reads it off the cell there. */
const at = (f: NeonField, x: number, y: number, z: number): number => {
  const m = (a: number, n: number): number => ((Math.floor(a / f.step) % n) + n) % n;
  return (f.data[4 * ((m(z, f.cells) * f.high + m(y, f.high)) * f.cells + m(x, f.cells)) + 3]! / 255) ** 2 * NEON_FIELD.most;
};

describe("the light of the neons in the air", () => {
  for (const lite of [false, true]) it(`falls off from a source and is dark behind a building (${lite ? "phone" : "computer"})`, () => {
    const wall = { ring: [{ x: 4, z: -20 }, { x: 6, z: -20 }, { x: 6, z: 20 }, { x: 4, z: 20 }], top: 12 };
    const f = new NeonField(lite, () => [wall]);
    f.give("a", [lamp(1, 1)]);
    f.aim(0, 0, 0);
    f.write(all);
    expect(f.pending).toBe(0);
    expect(at(f, 1, 4, 1)).toBeGreaterThan(at(f, -3, 4, 1));
    expect(at(f, -3, 4, 1)).toBeGreaterThan(0.02);
    expect(at(f, 8.5, 4, 1)).toBe(0);
    // It goes out with its source.
    f.give("a", []);
    f.write(all);
    expect(at(f, 1, 4, 1)).toBe(0);
  });

  it("writes only the blocks a change or a step touches", () => {
    let written = 0;
    const f = new NeonField(true, () => [], () => written++);
    f.aim(0, 0, 0);
    f.write(all);
    expect(written).toBe(256);
    f.give("a", [lamp(8, 8)]);
    f.write(all);
    expect(written).toBe(256 + 9);
    f.give("a", [lamp(8, 8)]);
    f.aim(17, 0, 0);
    f.write(all);
    expect(written).toBe(256 + 9 + 16);
  });
});
