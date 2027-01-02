import { describe, expect, it } from "vitest";
import { type Surface, bakeShade, drawLips } from "../src/renderer/fringe-shade";
import { flattenSheets, headForm, headNormals, neckNormals } from "../src/renderer/head-form";

/** What the sheet shading lays over a head as its file is read (ADR-0142 C2): an egg's normals, the fringe's shade and the line of the lips. */

const sizes = (n: ArrayLike<number>): number[] => Array.from({ length: n.length / 3 }, (_, i) => Math.hypot(n[3 * i]!, n[3 * i + 1]!, n[3 * i + 2]!));

describe("the egg of a head", () => {
  const face = { at: [-0.08, 1.5, 0, 0.08, 1.5, 0, 0, 1.3, 0.1, 9, 9, 9], faces: [0, 1, 2] };
  it("is as wide and tall as the face, 12 cm deep from its front, whatever of the mesh no face uses", () => {
    const { at, half } = headForm([face], 1);
    expect([...at, ...half].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0, 1.4, -0.02, 0.08, 0.1, 0.12]);
    expect(headForm([face], -1).at[2]).toBeCloseTo(0.12, 9);
  });
  it("is no wider than 20 cm and no taller than 25, from the top", () => {
    const { at, half } = headForm([{ at: [-0.3, 1.6, 0, 0.3, 1.6, 0, 0, 0.9, 0], faces: [0, 1, 2] }], 1);
    expect([half[0], half[1], at[1]]).toEqual([0.1, 0.125, 1.6 - 0.125]);
  });

  const form = { at: [0, 0, 0], half: [0.1, 0.1, 0.1] } as const;
  const one = (p: readonly number[], part: "face" | "hair") => Array.from(headNormals(p, [0, 0, 1], form, part));
  it("turns a face as it does down to the chin, where the neck's own normals come back", () => {
    expect(one([0.1, 0, 0], "face").map((v) => Math.round(v * 1e6) / 1e6)).toEqual([1, 0, 0]);
    // 0.095 under the middle all of it, 0.112 none.
    expect(one([0.03, -0.094, 0], "face")[2]).toBe(0);
    expect(one([0.03, -0.1, 0], "face")[2]).toBeGreaterThan(0.1);
    expect(one([0.03, -0.11, 0], "face")[2]).toBeLessThan(1);
    expect(one([0.03, -0.113, 0], "face")).toEqual([0, 0, 1]);
  });
  it("turns hair round the head's axis under its middle, and every normal keeps its length", () => {
    expect(one([0.1, -0.3, 0], "hair")).toEqual([1, 0, 0]);
    expect(one([0, 0.1, 0], "hair")).toEqual([0, 1, 0]);
    expect(sizes(headNormals([0.05, 0.05, 0.02, 0.03, -0.1, 0], [0, 0, 1, 0, 0, 1], form, "face")).every((l) => Math.abs(l - 1) < 1e-6)).toBe(true);
  });
  it("makes the normals of a loose strip a hundredth as long and leaves a closed body its own", () => {
    const box = { at: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], faces: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3] };
    const at = [...box.at, 5, 0, 0, 6, 0, 0, 5, 1, 0, 6, 1, 0], own = Array.from({ length: 24 }, (_, i) => (i % 3 === 2 ? 1 : 0));
    const n = sizes(flattenSheets(at, [...box.faces, 4, 5, 6, 5, 7, 6], own, own));
    expect(n.slice(0, 4)).toEqual([1, 1, 1, 1]);
    for (const l of n.slice(4)) expect(l).toBeCloseTo(0.01, 6);
  });
});

describe("the neck of a head in the body's own skin", () => {
  it("is turned to the front from 10 cm under the head's lowest point to 11 over it, 13 cm to a side", () => {
    const one = (x: number, y: number, ahead = -1) => Array.from(neckNormals([x, y, 0], [0], [1, 0, 0], 1.35, ahead));
    for (const [x, y] of [[0.12, 1.26], [-0.12, 1.45]] as const) expect(one(x, y)[2]).toBeCloseTo(-1 / Math.hypot(1, 0.3), 6);
    expect(one(0, 1.3, 1)[2]).toBeGreaterThan(0.9);
    for (const [x, y] of [[0, 1.24], [0, 1.47], [0.14, 1.35], [-0.14, 1.35]] as const) expect(one(x, y)).toEqual([1, 0, 0]);
  });
  it("is so on its front half alone: the nape has its own normals again 2 cm behind its middle, and what no face uses counts for nothing", () => {
    const z = [-0.08, 0, 0.01, 0.019, 0.021, 0.08, 5];
    const n = neckNormals(z.flatMap((v) => [0, 1.35, v]), [0, 1, 2, 3, 4, 5], z.flatMap(() => [1, 0, 0]), 1.35, -1);
    const ahead = z.map((_, i) => -n[3 * i + 2]!);
    expect([ahead[0], ahead[1]]).toEqual([expect.closeTo(1 / Math.hypot(1, 0.3), 6), expect.closeTo(1 / Math.hypot(1, 0.3), 6)]);
    expect(ahead[2]).toBeGreaterThan(0.5);
    expect(ahead[2]).toBeLessThan(0.9);
    expect(ahead[3]).toBeGreaterThan(0.01);
    expect(ahead.slice(4).map(Math.abs)).toEqual([0, 0, 0]);
  });
});

/** A square of `half` metres about (x, y) at `z`, its texture over it. */
const square = (half: number, z: number, x = 0, y = 0): Surface => ({ at: [x - half, y - half, z, x + half, y - half, z, x + half, y + half, z, x - half, y + half, z], uv: [0, 0, 1, 0, 1, 1, 0, 1], faces: [0, 1, 2, 0, 2, 3] });
const SIZE = 64;
/** The map's value at a place of a square of 5 cm. */
const at = (map: Uint8Array, x: number, y: number): number => map[Math.floor(((y + 0.05) / 0.1) * SIZE) * SIZE + Math.floor(((x + 0.05) / 0.1) * SIZE)]!;

describe("the shade of a fringe", () => {
  // A lock a centimetre in front of the face: the light comes down by 0.9 for each metre, so its shade is 9 mm lower.
  const map = bakeShade(square(0.05, 0), [square(0.01, 0.01)], 1, 0.9, SIZE);
  it("lies lower than what casts it by the light's slope, 20 of 255, and the rest is neutral", () => {
    expect([at(map, 0, -0.009), at(map, 0.04, 0), at(map, 0, 0.007)]).toEqual([20, 128, 128]);
    expect(at(map, 0, -0.016)).toBe(20);
    expect(at(map, 0, -0.023)).toBe(128);
  });
  it("is none of a caster's own root, under 2 mm off, nor of what is behind, nor under the height it goes down to", () => {
    const over = (z: number, from?: number) => at(bakeShade(square(0.05, 0), [square(0.02, z)], 1, 0.9, SIZE, from), 0, -0.005);
    expect([over(0.0003), over(0.004), over(-0.01), over(0.01, 0.01)]).toEqual([128, 20, 128, 128]);
    expect(at(bakeShade(square(0.05, 0), [square(0.02, -0.01)], -1, 0.9, SIZE), 0, -0.005)).toBe(20);
    expect(new Set(bakeShade({ ...square(0.05, 0), uv: null }, [square(0.02, 0.01)], 1, 0.9, SIZE))).toEqual(new Set([128]));
  });
});

describe("the line of the lips", () => {
  it("is drawn 1.1 mm either side of where the mouth begins, and nowhere else", () => {
    const out = new Uint8Array(256 * 256).fill(128);
    // The face's lower side is the mouth's upper one.
    drawLips(square(0.01, 0), { at: [-0.01, -0.01, 0, 0.01, -0.01, 0, 0, -0.02, 0], faces: [0, 1, 2] }, 256, out);
    const row = (mm: number) => out[Math.floor((mm / 20) * 256) * 256 + 128];
    expect([row(0.2), row(1), row(1.3), row(10)]).toEqual([0, 0, 128, 128]);
  });
  it("is none on a face with no mouth", () => {
    const out = new Uint8Array(64 * 64).fill(128);
    drawLips(square(0.01, 0), { at: [5, 5, 5, 6, 5, 5, 5, 6, 5], faces: [0, 1, 2] }, 64, out);
    expect(new Set(out)).toEqual(new Set([128]));
  });
});
