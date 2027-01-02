import { describe, expect, it } from "vitest";
import { FIGURE_LINE_GLSL } from "../src/npr/figure-line";
import { INK_MARK, PAINTED_INK_GLSL, PAINTED_LINE_GLSL } from "../src/npr/painted-ink";
import { type Value, glslProgram } from "./glsl-functions";

/** The screen's line on a character in the sheet shading (ADR-0142 C2, `SHEET_INK`), worked out on the CPU: hems, hair over a face, skin from afar, the gleam of glasses. */

type V3 = readonly [number, number, number];
interface Spot {
  readonly d: number;
  readonly c: V3;
  readonly n?: V3;
  readonly mark?: number;
  /** The city's, not a figure's (`figure-line.ts`). */
  readonly city?: boolean;
}
const [SKIN, SHIRT, HAIR]: readonly [V3, V3, V3] = [[0.8, 0.6, 0.5], [0.5, 0.5, 0.6], [0.3, 0.3, 0.34]];
const EYEWARD: V3 = [0, 0, -1];
let picture: (x: number) => Spot = () => ({ d: 1, c: SKIN });
const at = (uv: Value): Spot => picture(Math.round((uv as number[])[0]!));
const extern = { figureAt: (uv: Value) => (at(uv).city ? 0 : 1), depthAt: (uv: Value) => at(uv).d, normalAt: (uv: Value) => [...(at(uv).n ?? EYEWARD)], markAt: (uv: Value) => at(uv).mark ?? INK_MARK.figure, sceneAt: (uv: Value) => [...at(uv).c] };
const programs = { sheet: glslProgram(FIGURE_LINE_GLSL + PAINTED_INK_GLSL + PAINTED_LINE_GLSL, ["SHEET_INK"], extern as never), today: glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], extern as never) };
/** The line at the pixel in the middle: 0 none, 1 whole. */
const line = (spots: (x: number) => Spot, which: keyof typeof programs = "sheet"): number => {
  picture = spots;
  const s = spots(0);
  return (programs[which].call("figureLine", [[...(s.n ?? EYEWARD)], s.d, s.mark ?? INK_MARK.figure], { texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], vUV: [0, 0] }).value as number[])[0]!;
};

describe("the hem of a sleeve over an arm", () => {
  const hem = (drop: number, d = 1.5, over: V3 = SHIRT) => (x: number): Spot => (x <= 0 ? { d, c: over } : { d: d + drop, c: SKIN });
  it("has a line from 6 mm of depth on, none under 4, which today's has not", () => {
    expect([0.0035, 0.0065, 0.025].map((drop) => line(hem(drop)))).toEqual([0, 1, 1]);
    expect(line(hem(0.0065), "today")).toBe(0);
    expect(line(hem(0.049))).toBeLessThan(0.05);
  });
  it("fades from 2.5 m to 4", () => {
    expect([2.45, 4.05].map((d) => line(hem(0.0065, d, [0.45, 0.45, 0.6])))).toEqual([expect.closeTo(1, 5), 0]);
    expect(line(hem(0.0065, 3.25))).toBeLessThan(0.7);
  });
  it("is where two colours meet: none on a nose over its cheek", () => {
    const like = (by: number) => line(hem(0.0065, 1.5, [0.8, 0.6, 0.5 + by]));
    expect([like(0.11), like(0.21)]).toEqual([0, 1]);
  });
});

describe("hair over a face", () => {
  const lock = (drop: number, under: V3 = SKIN) => (x: number): Spot => (x <= 0 ? { d: 1.5, c: under } : { d: 1.5 - drop, c: HAIR });
  it("has a line on the skin beside it, up to 5 cm off it and none from 8 on", () => {
    expect([0.0035, 0.0065, 0.045, 0.085].map((drop) => line(lock(drop)))).toEqual([0, 1, 1, 0]);
  });
  it("of light hair, from a brightness of 0.35 to 0.5, is three tenths as strong: whole, the tips of a white fringe were black teeth", () => {
    const over = (v: number) => line((x) => (x <= 0 ? { d: 1.5, c: SKIN } : { d: 1.48, c: [v, v, v] }));
    expect([0.34, 0.51, 0.95].map((v) => Math.round(over(v) * 100) / 100)).toEqual([1, 0.3, 0.3]);
    expect(over(0.425)).toBeCloseTo(0.65, 2);
  });
  it("only on what is warm as skin is, and not under a gleam", () => {
    expect(line(lock(0.02, [0.5, 0.5, 0.5]))).toBe(0);
    expect(line((x) => (x <= 0 ? { d: 1.5, c: SKIN } : { d: 1.48, c: HAIR, mark: INK_MARK.gleam }))).toBe(0);
  });
});

describe("a crease", () => {
  const SIDE: V3 = [1, 0, 0];
  const crease = (d: number, c: V3) => (x: number): Spot => ({ d, c, n: x <= 0 ? EYEWARD : SIDE });
  it("within skin loses three fifths from 2.8 m on, nothing up to 2, and cloth loses none", () => {
    expect([1.95, 2.85, 6].map((d) => Math.round(line(crease(d, SKIN)) * 100) / 100)).toEqual([1, 0.4, 0.4]);
    expect(line(crease(6, SHIRT))).toBe(1);
  });
  it("of a strip a pixel or two wide is none close by: a frame is a line itself", () => {
    const strip = (wide: number, d = 1.5) => (x: number): Spot => ({ d, c: SHIRT, n: x > 0 && x <= wide ? SIDE : EYEWARD });
    expect([line(strip(1)), line(strip(5)), line(strip(1, 8))]).toEqual([0, 1, 1]);
    // Nor of a slit in a cloth or between two locks, which a line on both sides filled with black.
    const slit = (wide: number, d = 1.5) => (x: number): Spot => ({ d: x > 0 && x <= wide ? d * 1.2 : d, c: SHIRT });
    expect([line(slit(2)), line(slit(4)), line(slit(5)), line(slit(2, 8))]).toEqual([0, 0, 1, 1]);
    // And of one whose floor is turned another way: three pixels are more than a frame's two, so it is the slit's rule that leaves it out.
    const turned = (wide: number) => (x: number): Spot => ({ ...slit(wide)(x), n: x > 0 && x <= wide ? SIDE : EYEWARD });
    expect([line(turned(3)), line(turned(5))]).toEqual([0, 1]);
  });
  it("is none on the gleam of a pair of glasses, nor an outline", () => {
    expect(line((x) => ({ ...crease(1.5, SHIRT)(x), mark: INK_MARK.gleam }))).toBe(0);
    expect(line((x) => ({ d: x <= 0 ? 1.5 : 9, c: SHIRT, mark: INK_MARK.gleam }))).toBe(0);
    expect(line((x) => ({ d: x <= 0 ? 1.5 : 9, c: SHIRT }))).toBe(1);
  });
});
