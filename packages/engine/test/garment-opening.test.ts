import { describe, expect, it } from "vitest";
import { byOpening, collarsUnder, openingOf, tuckedIn } from "../src/renderer/garment-opening";

/* The open front of a jacket over a figure's own clothes (ADR-0132 E8s), each measure from both sides. The face looks along -Z. */

type P = readonly [number, number, number];
const flat = (points: readonly P[]): number[] => points.flat();

describe("the edges of a jacket's open front", () => {
  /** A flap left of the middle: its free edge at `x`, `lean` aside over its 10 cm of height, the cloth going on out and back. */
  const flap = (x: number, { lean = 0, z = -0.1, y = 1 } = {}) => flat([[x, y, z], [x + lean, y + 0.1, z], [x + 0.3, y, z], [x + 0.3, y + 0.1, z]]);
  const TWO = [0, 1, 2, 2, 1, 3];
  const none = (): number => 0;
  /** How many edges there are, and how near the middle. */
  const found = (at: readonly number[], indices = TWO, arm: (v: number) => number = none): [number, number] => {
    const o = openingOf(at, indices, arm);
    return [o.length / 6, Math.min(...Array.from(o).filter((_, i) => i % 3 === 0))];
  };

  it("are where the cloth ends and goes up, in front, and none where two triangles meet or the hem goes round", () => {
    // The near edge and the far one of a lone flap; the hem, the top and the diagonal are none.
    expect(found(flap(0.05))[0]).toBe(1);
    expect(found(flap(0.05))[1]).toBeCloseTo(0.05, 6);
    expect(found(flap(0.05, { z: 0.1 }))[0]).toBe(0);
    // Rising 0.72 of its length it is one, 0.68 of it none: what is left is the far edge.
    expect(found(flap(0.05, { lean: 0.096 }))[1]).toBeCloseTo(0.05, 6);
    expect(found(flap(0.05, { lean: 0.108 }))[1]).toBeCloseTo(0.35, 6);
  });

  it("are no sleeve's", () => {
    expect(found(flap(0.05), TWO, (v) => (v < 2 ? 0.49 : 0))[1]).toBeCloseTo(0.05, 6);
    expect(found(flap(0.05), TWO, (v) => (v < 2 ? 0.5 : 0))[1]).toBeCloseTo(0.35, 6);
  });

  it("are the outermost layer's, of edges at one height on one side", () => {
    const beside = (by: number, up = 0) => found([...flap(0.05), ...flap(0.05 + by, { y: 1 + up })], [...TWO, ...TWO.map((v) => v + 4)])[0];
    // A lining 9 mm further in under the edge is an edge too, 11 mm further none.
    expect([beside(0.009), beside(0.011)]).toEqual([2, 1]);
    // 1.9 cm higher it is of the same place, 2.1 cm higher of another.
    expect([beside(0.05, 0.019), beside(0.05, 0.021)]).toEqual([1, 2]);
    // The other flap is its own side's.
    expect(found([...flap(0.05), ...flap(-0.4)], [...TWO, ...TWO.map((v) => v + 4)])[0]).toBe(2);
  });
});

describe("the cloth by the opening", () => {
  // From the hem at 0.9 m to the neck at 1.4 m.
  const opening = Float32Array.from([0.05, 0.9, -0.1, 0.05, 1.4, -0.1]);
  const stays = (x: number, y: number): boolean => byOpening(opening, [x, y, -0.1])(0);

  it("stays 5 cm in under a flap, and 7 cm over the hips", () => {
    expect([stays(0.099, 1.2), stays(0.101, 1.2)]).toEqual([true, false]);
    expect([stays(0.119, 1), stays(0.121, 1)]).toEqual([true, false]);
    // The hips end 15 cm over the opening's foot.
    expect([stays(0.11, 1.049), stays(0.11, 1.051)]).toEqual([true, false]);
    // Over its upper end it counts from there.
    expect([stays(0.05, 1.449), stays(0.05, 1.451)]).toEqual([true, false]);
  });
});

describe("a collar under a jacket", () => {
  /** A strip of `n` points a side, from `low` up, loose from the cloth under it. */
  const strip = (low: number, n = 5) => {
    const at = Array.from({ length: n }, (_, i): readonly P[] => [[i * 0.02, low, 0], [i * 0.02, low + 0.03, 0]]).flat();
    const indices = Array.from({ length: n - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]).flat();
    return { at: flat(at), indices };
  };
  const hides = (low: number, under: number): number => collarsUnder(strip(low).at, strip(low).indices, 1.5, (v) => v < under).size;

  it("goes whole when it lies within 8.5 cm of the jacket's top and more than three tenths of it are under", () => {
    expect([hides(1.416, 4), hides(1.414, 4)]).toEqual([10, 0]);
    expect([hides(1.45, 4), hides(1.45, 3)]).toEqual([10, 0]);
  });

  it("is a piece of its own: one sewn to the top stays, one the file only split at a seam is one", () => {
    const { at, indices } = strip(1.45);
    const far = collarsUnder([...at, 0.01, 1, 0], [...indices, 0, 2, 10], 1.5, () => true);
    expect(far.size).toBe(0);
    // Two halves, the second with points of its own at the place the first ends at; only the first is under.
    const split = [...at, ...at.slice(24).map((v, i) => v + (i % 3 === 0 && i > 2 ? 0.02 : 0)).slice(0, 6), 0.1, 1.45, 0];
    expect(collarsUnder(split, [...indices, 10, 11, 12], 1.5, (v) => v < 10).has(12)).toBe(true);
  });
});

describe("the cloth drawn in under the jacket", () => {
  // Two triangles of a square facing -Z, the normals along them.
  const at = flat([[0, 1, -0.1], [0.1, 1, -0.1], [0, 1.1, -0.1], [0.1, 1.1, -0.1]]);
  const normals = flat([[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]]);

  it("goes 6 mm in where it is covered, and stays where it is not", () => {
    const out = tuckedIn(at, normals, [0, 1, 2, 2, 1, 3], (v) => v !== 3);
    expect([0, 1, 2, 3].map((v) => Math.round(out[v * 3 + 2]! * 1e4) / 1e4)).toEqual([-0.094, -0.094, -0.094, -0.1]);
  });

  it("keeps the points of a seam together, and out where one of them is not covered", () => {
    const two = [...at, ...at.slice(0, 3)];
    const ways = [...normals, 0, 0, -1];
    const seam = (covers: (v: number) => boolean) => [0, 4].map((v) => tuckedIn(two, ways, [0, 1, 2], covers)[v * 3 + 2]!);
    expect(seam(() => true).map((z) => Math.round(z * 1e4))).toEqual([-940, -940]);
    expect(seam((v) => v !== 4).map((z) => Math.round(z * 1e4))).toEqual([-1000, -1000]);
  });

  it("turns no fold inside out: drawn in, its tip would face it the other way, and it stays", () => {
    const moved = (deep: number): number => {
      const fold = flat([[0, 1, 0], [0.1, 1, 0], [0, 1, -deep]]);
      const ways = flat([[0, 1, 0], [0, 1, 0], [0, 0.28, -0.96]]);
      return tuckedIn(fold, ways, [0, 1, 2], (v) => v === 2)[8]! + deep;
    };
    expect(moved(0.004)).toBeCloseTo(0, 6);
    expect(moved(0.02)).toBeCloseTo(0.00576, 5);
  });
});
