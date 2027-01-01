import { describe, expect, it } from "vitest";
import { SHEET_TONES, type SheetTone } from "../src/npr/sheet-tones";
import { toonCost, toonPixel } from "./toon-pixel";

/**
 * The numbers of the sheet shading's colour (ADR-0142 C4, accepted by the user on 1.01), worked out on the CPU. What is expected is written here as a number,
 * not read from `SHEET_LOOK`: a test that reads the number it guards passes whatever the number is.
 */

type V3 = readonly number[];
const PLUM = [0.5, 0.3, 0.4], NAVY = [0.08, 0.1, 0.2];
/** So much light from every side and no other, the surface turned to the key. */
const sky = (v: number) => ({ ambientColor: [v, v, v], sunColor: [0, 0, 0], fillColor: [0, 0, 0] });
/** A bright sky: no more light makes the paint brighter. */
const FULL = sky(4);
const paint = (tone: SheetTone, baseColor: V3, more: Readonly<Record<string, unknown>> = {}, defines: readonly string[] = []): number[] => {
  const t = SHEET_TONES[tone];
  const own = { fill: 1, sheetLight: [1, 1, 1], sheetShade: [...t.shade], sheetDeep: [...t.deep], sheetEdge: 0, sheetGamma: 0, sheetFilm: 0, sheetKind: [...t.kind], world: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] };
  return toonPixel({ defines: ["SHEET", ...defines], with: { ...own, ...FULL, baseColor: [...baseColor], ...more } as never }).slice(0, 3);
};
const grey = (v: number): number[] => [v, v, v];

describe("the light", () => {
  it("fills with the sky's: 63% of the paint at a fifth of it, 92% at a half", () => {
    const at = (v: number) => paint("cloth", grey(0.3), { ...sky(v), sheetKind: [0, 0] })[1]! / paint("cloth", grey(0.3), { sheetKind: [0, 0] })[1]!;
    expect(at(0.2)).toBeCloseTo(0.632, 3);
    expect(at(0.5)).toBeCloseTo(0.918, 3);
  });

  it("of a lamp is 0.68 of its strength on every side of a figure", () => {
    // Three metres off of six: a quarter of 0.4.
    const lamp = { pointPos: [[0, 1, 3, 6]], pointColor: [[1, 1, 1, 0.4]], pointClip: [[-99, -99, 99, 99]], pointClipY: [[-99, 99]], pointCount: 1 };
    const share = paint("cloth", grey(0.3), { ...sky(0), ...lamp, sheetKind: [0, 0] })[1]! / paint("cloth", grey(0.3), { sheetKind: [0, 0] })[1]!;
    expect(share).toBeCloseTo(0.288, 3);
  });
});

describe("the paint", () => {
  /** How far red is over green, a share of the brightness. */
  const clear = (c: V3): number => (c[0]! - c[1]!) / (0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!);

  it("is 1.55 times as clear on cloth and hair, as in the file on skin and in an eye", () => {
    expect(clear(PLUM)).toBeCloseTo(0.539, 3);
    for (const tone of ["cloth", "hair"] as const) expect(clear(paint(tone, PLUM)), tone).toBeCloseTo(0.835, 3);
    for (const tone of ["skin", "face", "eye"] as const) expect(clear(paint(tone, PLUM)), tone).toBeCloseTo(0.539, 3);
  });

  it("has its brights drawn up about 0.3, skin's by less than a third of a cloth's", () => {
    const up = (tone: SheetTone) => paint(tone, grey(0.45))[1]! / paint(tone, grey(0.3))[1]!;
    expect(up("cloth")).toBeCloseTo(1.71, 2);
    expect(up("skin")).toBeCloseTo(1.562, 2);
  });

  it("of a dark cloth is lifted by three tenths in grey and the rest in its own colour", () => {
    const [with1, without] = [[0, 0.04], [0, 0]].map((sheetKind) => paint("cloth", NAVY, { sheetKind }));
    const lift = with1!.map((v, i) => v - without![i]!);
    expect(lift[2]! / lift[0]!).toBeCloseTo(2.79, 1);
  });

  it("of two whites in the day, 0.80 and 0.88, is two different whites, neither of them full", () => {
    const day = { ambientColor: [0.75, 0.8, 0.9], sunColor: [1, 0.96, 0.88], fillColor: [0.2, 0.2, 0.2] };
    const [low, high] = [0.8, 0.88].map((v) => paint("cloth", grey(v), day)[1]!);
    expect(low).toBeCloseTo(0.983, 2);
    expect(high).toBeGreaterThan(low! + 0.01);
    expect(high).toBeLessThan(1);
  });

  it("of skin in the light is a tenth redder and a hundredth bluer, the crowd's too", () => {
    expect(SHEET_TONES.skin.light).toEqual([1.1, 1, 1.01]);
    expect(SHEET_TONES.face.light).toEqual([1.1, 1, 1.01]);
    const SKIN = [0.7, 0.5, 0.42];
    const [crowd, own] = [paint("cloth", SKIN, {}, ["SHEET_VERTEX_TONE"]), paint("skin", SKIN)];
    expect(crowd.map((v, i) => v / own[i]!)).toEqual([1.1, 1, 1.01].map((v) => expect.closeTo(v, 3)));
  });
});

describe("the price of a pixel", () => {
  const ops = (vNormal: V3, sheetFilm = 0): number => {
    const t = SHEET_TONES.cloth;
    return toonCost({ defines: ["SHEET", "TEXTURE"], with: { ...FULL, fill: 1, sheetLight: [...t.light], sheetShade: [...t.shade], sheetDeep: [...t.deep], sheetEdge: 1, sheetGamma: 1, sheetFilm, sheetKind: [...t.kind], vNormal: [...vNormal], world: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] } as never }).ops;
  };
  it("has the film's curve only on a file painted for it, and the light from behind only on an edge", () => {
    const plain = ops([0, 0, 1]);
    expect(ops([0, 0, 1], 1) - plain).toBeGreaterThan(80);
    // Turned from the eye by 0.56, under where that light begins, and by 0.64.
    expect(ops([0.898, 0, 0.44])).toBe(plain);
    expect(ops([0.933, 0, 0.36]) - plain).toBeGreaterThan(40);
  });
});
