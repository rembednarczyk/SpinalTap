import { describe, expect, it } from "vitest";
import { FIGURE_NEON } from "../src/npr/figure-neon";
import { CROWD_HAIR, SHEET_TONES } from "../src/npr/sheet-tones";
import { SHEET_GLSL } from "../src/npr/toon-shader-light";
import { type Value, glslProgram } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** The light on the edges of hair in the sheet shading (ADR-0142): of the hair's own colour in the sun, in the dark and by a neon; worked out on the CPU. */

type V3 = readonly number[];
const own = glslProgram(SHEET_GLSL, ["SHEET"], { dFdx: (v: Value) => (Array.isArray(v) ? [0.0025, 0, 0] : step), dFdy: (v: Value) => (Array.isArray(v) ? [0, 0, 0] : 0), fwidth: () => 0 } as never);
let step = 0;
const call = (name: string, ...of: Value[]): Value => own.call(name, of, { vWorldPos: [0, 1, 0], cameraPosition: [0, 1, 2] }).value as Value;

describe("the light on hair", () => {
  it("is the hair's colour, twice as bright and white at most", () => {
    expect(call("hairGlow", [0.2, 0.1, 0.05])).toEqual([expect.closeTo(0.4), expect.closeTo(0.2), expect.closeTo(0.1)]);
    expect(call("hairGlow", [0.8, 0.4, 0.1])).toEqual([expect.closeTo(1), expect.closeTo(0.5), expect.closeTo(0.125)]);
    expect(call("hairGlow", [0.1, 0.2, 0.8])).toEqual([expect.closeTo(0.125), expect.closeTo(0.25), expect.closeTo(1)]);
    expect(call("hairGlow", [0, 0, 0])).toEqual([0, 0, 0]);
  });
  it("fades in over three centimetres from the edge, and is none where it would be under three pixels wide", () => {
    const at = (toEdge: number, turn = 0) => call("hairEdge", toEdge, turn) as number;
    expect([at(0), at(0.015), at(0.031)]).toEqual([1, expect.closeTo(0.5), 0]);
    expect(at(0.028)).toBeGreaterThan(0);
    expect([at(0, 0.115), at(0, 0.16), at(0, 0.205)]).toEqual([1, expect.closeTo(0.5), 0]);
  });
  it("is measured at a pixel by how far the surface still turns to its edge", () => {
    const at = (facing: number, turn: number) => { step = turn; return call("hairEdgeAt", [Math.sqrt(1 - facing * facing), 0, facing], [0, 0, 1]) as number; };
    // 0.3 to go at 0.05 a pixel of 2.5 mm: a centimetre and a half.
    expect(at(0.3, 0.05)).toBeCloseTo(0.5, 6);
    expect(at(0.3, -0.05)).toBeCloseTo(0.5, 6);
    expect([at(0.01, 0.05) > 0.98, at(0.3, 0.02), at(0.01, 0.21)]).toEqual([true, 0, 0]);
  });
});

/** A spot near the edge of a ball `r` m big seen from 2 m, its normal `facing` the eye so much, a pixel `px` m wide. */
interface Spot {
  readonly facing?: number;
  readonly px?: number;
  readonly tone?: "hair" | "cloth";
  readonly paint?: V3;
  readonly defines?: readonly string[];
  readonly with?: Readonly<Record<string, unknown>>;
  readonly side?: number;
}
const WORLD = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
const BROWN = [0.34, 0.24, 0.16];
const edge = ({ facing = 0.2, px = 0.0012, tone = "hair", paint = BROWN, defines = [], with: more = {}, side = 1 }: Spot = {}): number[] => {
  const t = SHEET_TONES[tone], out = Math.sqrt(1 - facing * facing), tan = out / facing, r = 0.1;
  const slope = (v: Value, down: boolean): Value => {
    if (Array.isArray(v)) return Math.abs(v[1]! - 1) > 1e-9 ? v.map(() => 0) : down ? [0, -px, 0] : [px, 0, -side * px * tan];
    return down ? 0 : Math.abs((v as number) - facing) < 1e-6 ? (-side * tan * px) / r : side * px * tan;
  };
  return toonPixel({
    defines: ["SHEET", ...defines],
    slope,
    with: {
      fill: 1, sheetLight: [1, 1, 1], sheetShade: [1, 1, 1], sheetDeep: [1, 1, 1], sheetEdge: 1, sheetGamma: 0, sheetFilm: 0, sheetKind: [...t.kind], baseColor: [...paint], world: WORLD,
      cameraPosition: [0, 1, 2], vNormal: [side * out, 0, facing], rimTint: [0.4, 0.5, 1, 1], rimStrength: 0, sunDir: [0.8, 0.6, 0], sunColor: [0.4, 0.4, 0.4], ambientColor: [0.3, 0.3, 0.3], ...more,
    } as never,
  }).slice(0, 3);
};
/** How much of each channel a spot has over itself without the light. */
const over = (spot: Spot, without: Readonly<Record<string, unknown>>): number[] => { const a = edge(spot), b = edge({ ...spot, with: { ...spot.with, ...without } }); return a.map((v, i) => v / b[i]!); };
const even = (v: readonly number[]): number => Math.max(...v) / Math.min(...v);

describe("the edge of hair", () => {
  const sun = (spot: Spot): number[] => { const s = (side: number) => over({ ...spot, side, with: { rimTint: [1, 1, 1, 0], ...spot.with, rimStrength: 0.4 } }, { rimStrength: 0 }); return Math.max(...s(1)) > Math.max(...s(-1)) ? s(1) : s(-1); };
  it("with the sun behind it is lit in its own colour, where a cloth is white", () => {
    const hair = sun({ facing: 0.1, px: 0.0008 }), cloth = sun({ facing: 0.1, px: 0.0008, tone: "cloth" });
    expect(Math.max(...hair)).toBeGreaterThan(1.1);
    expect(even(hair)).toBeLessThan(1.1);
    expect(even(cloth)).toBeGreaterThan(2);
    // A pixel three times as broad: under three pixels of light, on hair and on cloth none.
    for (const tone of ["hair", "cloth"] as const) expect(sun({ facing: 0.1, px: 0.0025, tone }).every((v) => Math.abs(v - 1) < 1e-6)).toBe(true);
  });
  it("with the sun behind it comes in softly from the edge, where a cloth's is whole at once", () => {
    const [hair, cloth] = (["hair", "cloth"] as const).map((tone) => [0.1, 0.3].map((facing) => Math.max(...sun({ facing, px: 0.0004, tone }))));
    // A fifth of its strength so far in; with the cloth's hard edge it was three quarters.
    expect(hair![0]).toBeGreaterThan(1.5);
    expect(hair![1]).toBeGreaterThan(1.05);
    expect(hair![1]).toBeLessThan(1.2);
    expect(cloth![1]! / cloth![0]!).toBeGreaterThan(0.95);
  });
  const crowd = (alpha: number): number => even(sun({ facing: 0.1, px: 0.0008, tone: "cloth", paint: [0.1, 0.1, 0.3], defines: ["SHEET_VERTEX_TONE", "VERTEXCOLOR"], with: { vColor: [1, 1, 1, alpha] } }));
  it("is known on the crowd's one mesh by its mark", () => {
    expect(crowd(CROWD_HAIR)).toBeLessThan(1.1);
    expect([1, 0.96, 0.84, 0].map((a) => crowd(a) > 1.3)).toEqual([true, true, true, true]);
    expect([0.86, 0.94].map((a) => crowd(a) < 1.1)).toEqual([true, true]);
  });
  it("in the dark takes no hue of the district's over twice its own, and goes out in from the edge", () => {
    const dusk = (spot: Spot) => over({ ...spot, defines: ["DUSK"], with: { duskNow: [1, 0, 0, 0] } }, { sheetEdge: 0 });
    expect(Math.max(...dusk({}))).toBeGreaterThan(1.3);
    expect(Math.max(...dusk({}))).toBeLessThanOrEqual(2.001);
    expect(Math.max(...dusk({ tone: "cloth" }))).toBeGreaterThan(4);
    expect(Math.max(...dusk({ facing: 0.42 }))).toBeLessThan(Math.max(...dusk({ facing: 0.3 })));
    expect(Math.max(...dusk({ facing: 0.1, px: 0.0025 }))).toBeCloseTo(1, 5);
  });
  it("by a neon keeps its own hue as well, and has no rim a pixel wide", () => {
    const neon = (spot: Spot) => over({ ...spot, defines: [FIGURE_NEON], with: { figureNeonFrom: [0, 0, -1, 1], figureNeonHue: [1, 0.2, 0.9], figureNeonSide: [1, 0, 0, 0], figureNeonTurn: 0, figureNeonAt: [0, 0] } }, { figureNeonFrom: [0, 0, -1, 0] });
    const hair = neon({});
    expect(Math.max(...hair)).toBeGreaterThan(1.3);
    expect(even(hair)).toBeLessThan(1.05);
    expect(even(neon({ tone: "cloth" }))).toBeGreaterThan(3);
    expect(Math.max(...neon({ facing: 0.1, px: 0.0025 }))).toBeCloseTo(1, 5);
  });
});

describe("the far side of a lock", () => {
  const lit = (back: boolean, tone: "hair" | "cloth", toEye = 1) => toonPixel({ defines: ["SHEET"], back, with: { fill: 1, sheetLight: [1, 1, 1], sheetShade: [0.2, 0.2, 0.2], sheetDeep: [0.1, 0.1, 0.1], sheetEdge: 0, sheetGamma: 0, sheetFilm: 0, sheetKind: [...SHEET_TONES[tone].kind], baseColor: [0.4, 0.4, 0.4], world: WORLD, vNormal: [0, 0, toEye], cameraPosition: [0, 1, 5] } as never })[0]!;
  it("seen through a crack is lit as the locks round it; a cloth's is turned over, and hair's that looks away", () => {
    expect(lit(true, "hair")).toBeCloseTo(lit(false, "hair"), 6);
    expect(lit(true, "cloth")).toBeLessThan(0.5 * lit(false, "cloth"));
    expect(lit(true, "hair", -1)).toBeCloseTo(lit(false, "hair"), 6);
  });
});
