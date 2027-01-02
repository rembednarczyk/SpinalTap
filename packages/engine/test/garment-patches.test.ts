import { describe, expect, it } from "vitest";
import { withoutPatches } from "../src/renderer/garment-cover";

/* ADR-0132 E14j: a small piece of the shirt left drawn amid the covered sleeve is not drawn either: it came through the jacket as the arm went across the body. */

const N = 12;
const STEP = 0.02;
/** A cloth of `N` by `N` squares, every square with corners of its own (`seams`) or sharing them. */
const cloth = (seams = false) => {
  const at: number[] = [];
  const all: number[] = [];
  const ids = new Map<string, number>();
  const corner = (i: number, j: number, square: number): number => {
    const key = `${i},${j}${seams ? `,${square}` : ""}`;
    if (!ids.has(key)) {
      ids.set(key, at.length / 3);
      at.push(i * STEP, j * STEP, 0);
    }
    return ids.get(key)!;
  };
  for (let s = 0; s < N * N; s++) {
    const [i, j] = [s % N, Math.floor(s / N)];
    const [a, b, c, d] = [corner(i, j, s), corner(i + 1, j, s), corner(i + 1, j + 1, s), corner(i, j + 1, s)];
    all.push(a, b, c, a, c, d);
  }
  /** The triangles of `w` by `h` squares from there. */
  const part = (i: number, j: number, w: number, h: number): number[] =>
    Array.from({ length: w * h }, (_, k) => (j + Math.floor(k / w)) * N + i + (k % w)).flatMap((s) => all.slice(s * 6, s * 6 + 6));
  return { at, all, part };
};
const sleeve = (): boolean => true;

describe("patches of cloth amid what a garment covers", () => {
  it.each([false, true])("a small one goes, with seams in the cloth: %s", (seams) => {
    const { at, all, part } = cloth(seams);
    expect(withoutPatches(part(5, 5, 2, 2), all, at, sleeve)).toEqual([]);
  });

  it("one wider than 8 cm stays, whichever way it is wide", () => {
    const { at, all, part } = cloth();
    expect(withoutPatches(part(3, 5, 3, 1), all, at, sleeve)).toEqual([]);
    for (const wide of [part(3, 5, 5, 1), part(5, 3, 1, 5)]) expect(withoutPatches(wide, all, at, sleeve)).toEqual(wide);
  });

  it("one at the cloth's edge stays, and one off the arms", () => {
    const { at, all, part } = cloth();
    const [cuff, belly] = [part(0, 5, 2, 2), part(5, 5, 2, 2)];
    expect(withoutPatches(cuff, all, at, sleeve)).toEqual(cuff);
    const offArm = belly[0]!;
    expect(withoutPatches(belly, all, at, (v) => v !== offArm)).toEqual(belly);
  });

  it("each patch by itself: a small one goes beside one that stays", () => {
    const { at, all, part } = cloth();
    const wide = part(1, 2, 6, 1);
    expect(withoutPatches([...part(8, 8, 1, 1), ...wide], all, at, sleeve)).toEqual(wide);
  });
});
