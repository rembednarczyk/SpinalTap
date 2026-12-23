import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { BOTH_HANDS, FINGER_KEY, FIST_DEGREES, fingersAt } from "../../../packages/engine/src/renderer/clips/finger-table.ts";
import { type HandPoints, type Point, amounts, bendsOf, fingerClipsModule, fingerRow, flexion, gameThumbAside, keptFingers, mirroredFingers, rowErrors, thumbAside, thumbRoot } from "../src/finger-math.ts";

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
const both = (v: number): number[] => new Array<number>(BOTH_HANDS).fill(v);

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
    const five = (v: number): number[] => FIST_DEGREES.slice(1).map((d) => d * v);
    const bind = [5, 0, 0, 0, 0];
    expect(amounts(bind, bind)).toEqual([0, 0, 0, 0, 0]);
    amounts(five(0.5), [0, 0, 0, 0, 0]).forEach((v) => expect(v).toBeCloseTo(0.5, 9));
    expect(amounts(five(1.3), [0, 0, 0, 0, 0])).toEqual([1, 1, 1, 1, 1]);
    expect(amounts(five(-0.2), [0, 0, 0, 0, 0])).toEqual([0, 0, 0, 0, 0]);
  });

  it("reads how far aside the thumb's tip is, over the hand's length, whichever hand and way it faces", () => {
    // The hand's middle knuckle is 1 from the wrist, the thumb's root 0.4 aside and its joints straight on.
    for (const mirror of [false, true]) expect(thumbAside(hand([0, 0, 0, 0, 0], 0, mirror))).toBeCloseTo(0.4, 9);
    const { wrist, fingers } = hand([0, 0, 0, 0, 0]);
    const out: HandPoints = { wrist, fingers: fingers.map((f, i) => (i === 0 ? [...f.slice(0, 3), [1.2, -0.3, 0.9] as const] : f)) };
    expect(thumbAside(out)).toBeCloseTo(0.9, 9);
    const twice = (p: Point): Point => [p[0] * 2 + 5, p[1] * 2, p[2] * 2 - 3];
    expect(thumbAside({ wrist: twice(out.wrist), fingers: out.fingers.map((f) => f.map(twice)) })).toBeCloseTo(0.9, 9);
  });

  it("closes the thumb's root as far as lays its tip where the clip's is, whatever its outer joints do", () => {
    // The game's thumb: far out in the bind pose, along the middle line in a fist (measured on seki.vrm).
    expect(gameThumbAside(0, 0)).toBeCloseTo(1.19, 1);
    expect(gameThumbAside(1, 1)).toBeCloseTo(0.04, 1);
    for (const outer of [0, 0.3, 0.86, 1]) {
      for (const root of [0.1, 0.5, 0.9]) expect(thumbRoot(gameThumbAside(root, outer), outer)).toBeCloseTo(root, 3);
      expect(thumbRoot(3, outer)).toBeLessThan(0.001);
      expect(thumbRoot(-1, outer)).toBeGreaterThan(0.999);
    }
    // A thumb that hardly bends beside a closed hand is brought in; one bent sharply but set out is not laid across the palm.
    expect(thumbRoot(0.51, 0.02)).toBeGreaterThan(0.85);
    expect(thumbRoot(0.57, 1)).toBeLessThan(0.35);
  });

  it("gives a hand's six bends: the thumb's root, then thumb to little finger", () => {
    const bends = bendsOf(hand([10, 20, 30, 60, 85]), hand([0, 0, 0, 0, 0]), 1);
    expect(bends).toHaveLength(BOTH_HANDS / 2);
    [20, 60, 90, 180, 255].forEach((d, i) => expect(bends[i + 1]).toBeCloseTo(Math.min(1, d / FIST_DEGREES[i + 1]!), 6));
    expect(bends[0]).toBeCloseTo(thumbRoot(0.4, 20 / FIST_DEGREES[1]!), 9);
  });

  it("follows the thumb's root more closely than a finger: within 3 degrees", () => {
    const swing = (deg: number): number[][] => Array.from({ length: 31 }, (_, f) => both(0.4).map((v, i) => (i % 6 === 0 ? v + ((deg / FIST_DEGREES[0]!) * (1 - Math.cos((2 * Math.PI * f) / 30))) / 2 : v)));
    expect(fingerRow(swing(5.5))).toHaveLength(FINGER_KEY);
    expect(fingerRow(swing(6.8))!.length).toBeGreaterThan(FINGER_KEY);
    expect(rowErrors(fingerRow(swing(16))!, swing(16))[0]).toBeLessThanOrEqual(3);
  });

  it("keeps one key for a hand that hardly moves, and as few as follow every frame within 5 degrees", () => {
    // A little finger swinging by `deg` in all, over 31 frames.
    const swing = (deg: number): number[][] => Array.from({ length: 31 }, (_, f) => both(0.4).map((v, i) => (i % 6 === 5 ? v + ((deg / FIST_DEGREES[5]!) * (1 - Math.cos((2 * Math.PI * f) / 30))) / 2 : v)));
    expect(fingerRow(swing(8.5))).toHaveLength(FINGER_KEY);
    const over = fingerRow(swing(11.5))!;
    expect(over.length).toBeGreaterThan(FINGER_KEY);
    for (const deg of [12, 40, 120]) {
      const frames = swing(deg);
      const row = fingerRow(frames)!;
      const keys = row.length / FINGER_KEY;
      expect(Math.max(...rowErrors(row, frames))).toBeLessThanOrEqual(5);
      expect(keys, `${deg} degrees: ${keys} keys of ${frames.length} frames`).toBeLessThan(9);
      expect(row[row.length - FINGER_KEY]).toBe(30);
    }
    // A straight ramp needs its two ends alone.
    expect(fingerRow(Array.from({ length: 41 }, (_, f) => both(f / 40)))).toHaveLength(2 * FINGER_KEY);
    // Keys go by even percents where the tolerance allows (45 is written as 46), which keeps the file small.
    expect(fingerRow(Array.from({ length: 41 }, (_, f) => both((0.45 * f) / 40)))!.slice(-BOTH_HANDS)).toEqual(new Array(BOTH_HANDS).fill(46));
  });

  it("gives no fingers for a file whose hands never leave the bind pose, whatever its thumb does", () => {
    const thumb = (rest: number): number[][] => [0, 1].map(() => both(rest).map((v, i) => (i % 6 < 2 ? 0.2 : v)));
    expect(fingerRow(thumb(0))).toBeNull();
    expect(fingerRow(thumb(0.02))).not.toBeNull();
  });

  it("reads a row at any moment: between keys, held past the last, and over a loop's end to its start", () => {
    const row = [0, ...both(20), 4, ...both(60), 6, ...both(40)];
    const at = (x: number): number => fingersAt(row, 9, x)[3]!;
    expect([0, 1, 4, 5, 6, 8].map(at)).toEqual([0.2, 0.3, 0.6, 0.5, 0.4, 0.4]);
    expect(at(8.5)).toBeCloseTo(0.3, 9);
    expect(fingersAt([0, ...both(35)], 9, 7.3)).toEqual(both(0.35));
    // Each finger its own: the left thumb first, the right little finger last.
    const each = Array.from({ length: BOTH_HANDS }, (_, i) => 5 * (i + 1));
    expect(fingersAt([0, ...each], 9, 3)).toEqual(each.map((v) => v / 100));
  });

  it("turns a clip left for right with half a loop on, as its legs", () => {
    const frames = [0, 1, 2, 3].map((f) => Array.from({ length: BOTH_HANDS }, (_, i) => f * 100 + i));
    expect(mirroredFingers(frames)[0]).toEqual([206, 207, 208, 209, 210, 211, 200, 201, 202, 203, 204, 205]);
    expect(mirroredFingers(frames)[3]![0]).toBe(106);
  });

  it("writes the table and reads it back, for an import of some clips only", () => {
    const rows = { legs: { walk: [0, ...both(3)] }, body: { idle: [0, ...both(4)], smoke: [0, ...both(5), 9, ...both(6)] } };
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
