import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { BOTH_HANDS, FINGER_KEY, FINGER_TOLERANCE, FIST_DEGREES, fingersAt } from "../../../packages/engine/src/renderer/clips/finger-table.ts";
import { type HandPoints, type Point, amounts, fingerClipsModule, fingerRow, flexion, keptFingers, mirroredFingers, rowError } from "../src/finger-math.ts";

const RAD = Math.PI / 180;
/**
 * A left hand along +X, the palm down, the thumb ahead (+Z): each finger's joints bent down by
 * `bend` degrees each, the finger set aside by `splay` degrees.
 */
const hand = (bend: readonly number[], splay = 0, mirror = false): HandPoints => {
  const fingers = [2, 1, 0, -1, -2].map((z, i) => {
    let at: Point = i === 0 ? [0.3, 0, 0.4] : [1, 0, z * 0.2];
    const joints = [at];
    let down = 0;
    for (let j = 0; j < 3; j++) {
      down += (bend[i] ?? 0) * RAD;
      const aside = i === 0 ? 0 : z * splay * RAD;
      at = [at[0] + 0.3 * Math.cos(down) * Math.cos(aside), at[1] - 0.3 * Math.sin(down), at[2] + 0.3 * Math.cos(down) * Math.sin(aside)];
      joints.push(at);
    }
    return joints;
  });
  const turn = (p: Point): Point => (mirror ? [-p[0], p[1], p[2]] : p);
  return { wrist: [0, 0, 0], fingers: fingers.map((f) => f.map(turn)) };
};
const ten = (v: number): number[] => new Array<number>(BOTH_HANDS).fill(v);

describe("the fingers of a clip for the engine (G-2017)", () => {
  it("sums the bends of a finger's joints towards the palm, either hand's, and not its splay", () => {
    for (const mirror of [false, true]) {
      const side = mirror ? -1 : 1;
      const bent = flexion(hand([10, 20, 30, 60, 85], 0, mirror), side);
      // The thumb's two outer joints, the others' three.
      [20, 60, 90, 180, 255].forEach((d, i) => expect(bent[i]).toBeCloseTo(d, 6));
      flexion(hand([0, 0, 0, 0, 0], 12, mirror), side).forEach((d) => expect(d).toBeCloseTo(0, 6));
      expect(flexion(hand([0, -5, 0, 0, 0], 0, mirror), side)[1]).toBeCloseTo(-15, 6);
    }
  });

  it("counts them from the bind pose, 0 straight or bent back, 1 a fist or tighter", () => {
    const five = (v: number): number[] => FIST_DEGREES.map((d) => d * v);
    const bind = [5, 0, 0, 0, 0];
    expect(amounts(bind, bind)).toEqual([0, 0, 0, 0, 0]);
    amounts(five(0.5), [0, 0, 0, 0, 0]).forEach((v) => expect(v).toBeCloseTo(0.5, 9));
    expect(amounts(five(1.3), [0, 0, 0, 0, 0])).toEqual([1, 1, 1, 1, 1]);
    expect(amounts(five(-0.2), [0, 0, 0, 0, 0])).toEqual([0, 0, 0, 0, 0]);
  });

  it("keeps one key for a hand that hardly moves, and as few as follow every frame within the tolerance", () => {
    // A little finger swinging by `deg` in all, over 31 frames.
    const swing = (deg: number): number[][] => Array.from({ length: 31 }, (_, f) => ten(0.4).map((v, i) => (i % 5 === 4 ? v + ((deg / FIST_DEGREES[4]!) * (1 - Math.cos((2 * Math.PI * f) / 30))) / 2 : v)));
    expect(fingerRow(swing(2 * FINGER_TOLERANCE - 1.5))).toHaveLength(FINGER_KEY);
    const over = fingerRow(swing(2 * FINGER_TOLERANCE + 1.5))!;
    expect(over.length).toBeGreaterThan(FINGER_KEY);
    for (const deg of [12, 40, 120]) {
      const frames = swing(deg);
      const row = fingerRow(frames)!;
      const keys = row.length / FINGER_KEY;
      expect(rowError(row, frames)).toBeLessThanOrEqual(FINGER_TOLERANCE);
      expect(keys, `${deg} degrees: ${keys} keys of ${frames.length} frames`).toBeLessThan(9);
      expect(row[row.length - FINGER_KEY]).toBe(30);
    }
    // A straight ramp needs its two ends alone.
    expect(fingerRow(Array.from({ length: 41 }, (_, f) => ten(f / 40)))).toHaveLength(2 * FINGER_KEY);
  });

  it("gives no fingers for a file whose hands never leave the bind pose, whatever its thumb does", () => {
    const thumb = (rest: number): number[][] => [0, 1].map(() => ten(rest).map((v, i) => (i % 5 === 0 ? 0.2 : v)));
    expect(fingerRow(thumb(0))).toBeNull();
    expect(fingerRow(thumb(0.02))).not.toBeNull();
  });

  it("reads a row at any moment: between keys, held past the last, and over a loop's end to its start", () => {
    const row = [0, ...ten(20), 4, ...ten(60), 6, ...ten(40)];
    const at = (x: number): number => fingersAt(row, 9, x)[3]!;
    expect([0, 1, 4, 5, 6, 8].map(at)).toEqual([0.2, 0.3, 0.6, 0.5, 0.4, 0.4]);
    expect(at(8.5)).toBeCloseTo(0.3, 9);
    expect(fingersAt([0, ...ten(35)], 9, 7.3)).toEqual(ten(0.35));
    // Each finger its own: the left thumb first, the right little finger last.
    const each = Array.from({ length: BOTH_HANDS }, (_, i) => 5 * (i + 1));
    expect(fingersAt([0, ...each], 9, 3)).toEqual(each.map((v) => v / 100));
  });

  it("turns a clip left for right with half a loop on, as its legs", () => {
    const frames = [0, 1, 2, 3].map((f) => Array.from({ length: BOTH_HANDS }, (_, i) => f * 10 + i));
    expect(mirroredFingers(frames)[0]).toEqual([25, 26, 27, 28, 29, 20, 21, 22, 23, 24]);
    expect(mirroredFingers(frames)[3]![0]).toBe(15);
  });

  it("writes the table and reads it back, for an import of some clips only", () => {
    const rows = { legs: { walk: [0, ...ten(3)] }, body: { idle: [0, ...ten(4)], smoke: [0, ...ten(5), 9, ...ten(6)] } };
    expect(keptFingers(fingerClipsModule(rows))).toEqual(rows);
  });

  it("keeps the committed table small: under 60 KB, 15 KB gzipped (the budget of G-2017)", () => {
    const table = readFileSync(new URL("../../../packages/engine/src/renderer/clips/finger-clips.generated.ts", import.meta.url));
    expect(table.length).toBeLessThan(60_000);
    expect(gzipSync(table, { level: 9 }).length).toBeLessThan(15_000);
    // The generator writes what is committed: no edit by hand.
    expect(fingerClipsModule(keptFingers(table.toString()))).toBe(table.toString());
  });
});
