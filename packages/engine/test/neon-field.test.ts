import { describe, expect, it } from "vitest";
import { NEON_FIELD, NeonField, type NeonSolid, type NeonSource, neonFalloff } from "../src/npr/neon-field";
import { NEON_POWER } from "../src/renderer/mapcity/neon-sources";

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

  const near = (v: number, digits = 3) => expect.closeTo(v, digits) as number;
  const lit = (sources: readonly NeonSource[], solids: readonly NeonSolid[] = [], eye: readonly [number, number, number] = [0, 0, 0]): NeonField => {
    const f = new NeonField(false, () => solids);
    f.give("a", sources);
    f.aim(...eye);
    f.write(all);
    return f;
  };
  const box = (x0: number, z0: number, x1: number, z1: number, top: number): NeonSolid => ({ ring: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], top });

  it("falls off as the vision's: by the square of the way, and wholly at its reach", () => {
    expect([0, 1, 3, 7.9, 8, 9].map((d) => neonFalloff(d, 8))).toEqual([near(1 / 0.6), near(0.8661), near(0.1614), near(0.0000393, 6), 0, 0]);
    expect(neonFalloff(3, 6)).toBeCloseTo(0.1379, 3);
  });

  it("has a grid of 256 by 40 by 256 m in blocks of 16, a metre to a cell on a computer and two on a phone", () => {
    const of = (lite: boolean) => { const f = new NeonField(lite, () => []); return [f.step, f.cells, f.high, f.side, f.data.length]; };
    expect(of(false)).toEqual([1, 256, 40, 16, 4 * 256 * 40 * 256]);
    expect(of(true)).toEqual([2, 128, 20, 8, 4 * 128 * 20 * 128]);
  });

  it("holds what each source gives at a cell's middle, up to 12, its colour by its strength", () => {
    const f = lit([lamp(0.5, 0.5, { y: 4.5, power: 2, color: [1, 0.5, 0.1] })]);
    const cell = (x: number, y: number, z: number, c: number) => (f.data[4 * ((z * f.high + y) * f.cells + x) + c]! / 255) ** 2 * 12;
    // A root in 255 steps: a hundredth part up or down.
    expect(cell(3, 4, 0, 3)).toBeCloseTo(2 * 0.1614, 2);
    expect(cell(3, 4, 0, 1)).toBeCloseTo(0.1614, 2);
    expect(cell(0, 7, 0, 0)).toBeCloseTo(2 * 0.1614, 2);
    expect(at(lit([lamp(0.5, 0.5, { y: 4.5, power: 6 })]), 0, 4, 0)).toBeCloseTo(10, 0);
    expect(at(lit([lamp(0.5, 0.5, { y: 4.5, power: 8 })]), 0, 4, 0)).toBe(12);
  });

  it("is before a board by its whole light and behind it by an eighth", () => {
    const board = (n?: readonly [number, number, number]) => lit([lamp(0.5, 0.5, { y: 4.5, power: 5, ...(n ? { n } : {}) })]);
    const [round, east] = [board(), board([1, 0, 0])];
    const share = (x: number, y: number, z: number) => at(east, x, y, z) / at(round, x, y, z);
    // 3 m off: the way is 3 of 3.3 along the normal.
    expect(share(3, 4, 0)).toBeCloseTo(0.5 + 1.5 / 3.3, 1);
    expect(share(0, 4, 3)).toBeCloseTo(0.5, 1);
    expect(share(-3, 4, 0)).toBeCloseTo(0.12, 1);
    expect(share(-3, 4, 0)).toBeGreaterThan(0.09);
  });

  it("goes over a roof that is lower than the way and not through one that is higher", () => {
    // From 8 m up at x 0.5 to a cell at x 8.5 and 2 m: halfway the light is 5 m up.
    const source = lamp(0.5, 0.5, { y: 8.5, reach: 14, power: 5 });
    const over = (top: number) => at(lit([source], [box(3.9, -5, 5.1, 5, top)]), 8, 2, 0);
    expect(over(5.4)).toBeGreaterThan(0);
    expect(over(5.6)).toBe(0);
    expect(at(lit([source], [box(3.9, -5, 5.1, 5, 5.6)]), 8, 5, 0)).toBeGreaterThan(0);
  });

  it("is stopped by a metre that is a house all over, not by one its wall runs through", () => {
    const wall = (x0: number, x1: number) => at(lit([lamp(0.5, 0.5, { y: 4.5, power: 5 })], [box(x0, -5, x1, 5, 20)]), 6, 4, 0);
    expect(wall(3.04, 3.96)).toBe(0);
    expect(wall(3.1, 3.9)).toBeGreaterThan(0);
    // Along a front its own wall takes nothing away.
    const front = lit([lamp(0.5, 0.5, { y: 4.5, power: 5 })], [box(-20, 0.6, 20, 20, 20)]);
    expect(at(front, 5, 4, 0)).toBeGreaterThan(0.05);
  });

  it("has its foot 8 m under the street and goes with it in steps of 8, with half a step to spare", () => {
    const f = new NeonField(true, () => []);
    const at = (street: number, x = 0) => (f.aim(x, 0, street), f.floor);
    expect(at(0)).toBe(-8);
    expect([3, 3.9, -0.1].map((s) => at(s))).toEqual([-8, -8, -16]);
    // Up only from 12 m over the foot, so a slope between two steps does not send it up and down.
    expect([3.9, 4.1].map((s) => at(s))).toEqual([-16, -8]);
    expect([11.9, 12.1].map((s) => at(s))).toEqual([-8, 0]);
    // After a jump it is under the new street, whatever it was under before.
    expect(at(27, 500)).toBe(16);
    // There without the slack: 11 m over the foot is its next step, which a walk leaves.
    expect([at(35, 500), at(35, 1000)]).toEqual([16, 24]);
  });

  it("comes up again only where the eye went further than 48 m at once", () => {
    const f = new NeonField(true, () => []);
    expect([[0, 0], [47, 0], [94, 0], [94, 49], [94, 96.9], [94, 96.9]].map(([x, z]) => f.aim(x!, z!, 0))).toEqual([true, false, false, true, false, false]);
  });

  it("knows all the wall reads: 112 m and more to every side of the eye, wherever in a block it is", () => {
    for (const x of [0, 7.9, 8.1, 15.9]) for (const side of [-1, 1]) {
      const f = lit([lamp(x + side * 112, 0.5, { y: 4.5 })], [], [x, 0, 0]);
      expect(at(f, x + side * 112, 4, 0)).toBeGreaterThan(0.5);
    }
    expect(NEON_FIELD.fade[1]).toBeLessThanOrEqual(NEON_FIELD.size / 2 - NEON_FIELD.block / 2);
  });

  it("has no source that reaches beyond the blocks next to its own", () => {
    const reaches = [NEON_POWER.sign.reach, NEON_POWER.own.reach, NEON_POWER.close.reach, NEON_POWER.tube.reach, NEON_POWER.rod.reach, NEON_POWER.lantern.reach, NEON_POWER.shop.reach, NEON_POWER.lamp.reach];
    expect(Math.max(...reaches)).toBe(NEON_FIELD.reach);
    expect(NEON_FIELD.reach).toBeLessThanOrEqual(NEON_FIELD.block);
  });

  it("writes the nearest block first and stops when its time is spent, and no pixel sees half a block", () => {
    const cells: string[] = [];
    const f = new NeonField(false, () => [], (x, z) => cells.push(`${x}:${z}`));
    f.give("a", [lamp(8, 8, { y: 4.5 }), lamp(9, 9, { y: 4.5 })]);
    f.aim(8, 8, 0);
    f.write(() => true);
    // One source of the two: nothing is in the grid yet.
    expect([cells.length, f.pending, at(f, 8, 4, 8)]).toEqual([0, 256, 0]);
    f.write(() => true);
    expect(at(f, 8, 4, 8)).toBe(0);
    f.write(() => true);
    expect(cells).toEqual(["0:0"]);
    expect(f.pending).toBe(255);
    expect(at(f, 8, 4, 8)).toBeGreaterThan(1);
    f.write(all);
    expect([cells.length, f.pending]).toEqual([256, 0]);
  });

  it("begins a half written block again when its light changes meanwhile", () => {
    const f = new NeonField(false, () => []);
    f.give("a", [lamp(8, 8, { y: 4.5 }), lamp(9, 9, { y: 4.5 })]);
    f.aim(8, 8, 0);
    f.write(() => true);
    f.give("a", []);
    f.write(all);
    expect(at(f, 8, 4, 8)).toBe(0);
  });

  it("sees a source move, turn another colour or go dimmer, and a house come and go", () => {
    let solids: NeonSolid[] = [];
    let written = 0;
    const f = new NeonField(true, () => solids, () => written++);
    f.give("a", [lamp(8, 8, { y: 5 })]);
    f.give("b", [lamp(8, 9, { y: 5 })]);
    f.aim(0, 0, 0);
    f.write(all);
    for (const more of [{ y: 6 }, { y: 6, color: [0, 1, 0] as const }, { y: 6, color: [0, 1, 0] as const, power: 0.5 }]) {
      written = 0;
      f.give("a", [lamp(8, 8, more)]);
      f.write(all);
      expect(written).toBe(9);
    }
    const before = at(f, 13, 5, 9);
    expect(before).toBeGreaterThan(0);
    solids = [box(9.9, 0, 12.1, 16, 20)];
    f.touch(9.9, 0, 12.1, 16);
    f.write(all);
    expect(at(f, 13, 5, 9)).toBe(0);
    solids = [];
    f.touch(9.9, 0, 12.1, 16);
    f.write(all);
    expect(at(f, 13, 5, 9)).toBe(before);
  });
});
