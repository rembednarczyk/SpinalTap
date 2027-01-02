import { describe, expect, it } from "vitest";
import { FIGURE_NEON, FIGURE_NEON_CROWD, FIGURE_NEON_GLSL } from "../src/npr/figure-neon";
import { type Value, glslProgram } from "./glsl-functions";

/** The neons' light on a character in the sheet shading (ADR-0142 C2), worked out on the CPU: flat patches with an edge, one hue to a side of a face. */

type V3 = readonly number[];
const [FIRST, SECOND]: readonly [V3, V3] = [[1, 0, 0.5], [0, 1, 1]];
let outer = 1;
/** How much brighter than itself hair is in a light on its edge. */
let glowing = 1;
const extern = { fwidth: () => 0, dFdx: (v: Value) => (Array.isArray(v) && Math.abs(v[1]! - 1) < 1e-9 ? [1, 0, 0] : [20, 0, 0]), dFdy: () => [0, 0, 0], outerEdge: () => outer, hairEdgeAt: () => 1, hairGlow: (c: Value) => (c as number[]).map((v) => v * glowing) };
const text = `float sheetSkin = 0.0;\nfloat sheetHair = 0.0;\nuniform vec2 sheetKind;\n${FIGURE_NEON_GLSL}`;
const programs = { own: glslProgram(text, [FIGURE_NEON, "SHEET"], extern as never), crowd: glslProgram(text, [FIGURE_NEON, FIGURE_NEON_CROWD, "SHEET"], extern as never) };
interface Spot {
  /** Turned so far to the side of the second light (the cosine; the eye along z), and up. */
  readonly side: number;
  readonly up?: number;
  readonly skin?: number;
  readonly kind?: readonly [number, number];
  readonly paint?: V3;
  readonly second?: number;
  readonly lean?: number;
  readonly toEye?: number;
  /** Turned to the first light. */
  readonly toward?: number;
}
const GREY: V3 = [0.4, 0.4, 0.4];
const lit = ({ side, up = 0, skin = 1, kind = [1, 0], paint = GREY, second = 1, lean = 1, toEye = 1, toward = -1 }: Spot, which: keyof typeof programs = "own"): number[] => {
  const n = [side, up, Math.sqrt(Math.max(0, 1 - side * side - up * up))];
  // The first light's way, as it stands to the normal.
  const from = toward > 0 ? n.map((v) => v * toward) : [0, 0, -1];
  const names = { figureNeonFrom: [...from, 1], figureNeonHue: [...FIRST], figureNeonSide: [lean, ...SECOND.map((v) => v * second)], figureNeonTurn: 0, figureNeonAt: [0, 0] };
  return programs[which].call("figureNeon", [[...paint], [...paint], [...paint], n, toEye, 2], { vWorldPos: [0, 1, 0], cameraPosition: [0, 1, 9], sheetSkin: skin, sheetHair: skin === 0 && kind[0] === 0 && kind[1] === 0 ? 1 : 0, sheetKind: [...kind], ...names }).value as number[];
};
/** How far a spot has gone to the second light's hue: red goes out. */
const teal = (spot: Spot, which?: keyof typeof programs): number => 1 - lit(spot, which)[0]! / lit({ ...spot, second: 0, side: 0, up: 0 }, which)[0]!;

describe("the second light's patch", () => {
  it("begins at 0.42 to its side on skin and at 0.56 on cloth, flat from there on", () => {
    expect([0.4, 0.44, 0.9].map((side) => Math.round(teal({ side }) * 1000) / 1000)).toEqual([0, 0.62, 0.62]);
    const cloth = { skin: 0, kind: [0, 0.07] } as const;
    expect([0.54, 0.58].map((side) => teal({ ...cloth, side }) > 0.1)).toEqual([false, true]);
    expect(teal({ ...cloth, side: 0.9 })).toBeCloseTo(0.62 * 0.55, 5);
  });
  it("on hair is a fourth as strong, and an eye has none", () => {
    expect(teal({ side: 0.9, skin: 0, kind: [0, 0] })).toBeCloseTo(0.62 * 0.25, 5);
    expect(lit({ side: 0.9, skin: 0, kind: [-1, 0] })).toEqual(lit({ side: 0.9, skin: 0, kind: [-1, 0], second: 0 }));
  });
  it("goes to the other side with the sign, and narrows to the edge as it goes over", () => {
    expect(teal({ side: -0.9, lean: -1 })).toBeCloseTo(0.62, 5);
    expect(teal({ side: 0.9, lean: -1, skin: 0, kind: [0, 0.07] })).toBeCloseTo(0, 5);
    expect([1, 0.5, 0.05].map((lean) => teal({ side: 0.9, lean }) > 0.1)).toEqual([true, true, false]);
  });
  it("on a face begins at 0.58 by the cheekbone and 0.2 later at the eye and the jaw", () => {
    const face = { kind: [1, -1] } as const;
    const from = (up: number) => { for (let side = 0.4; side < 0.93; side += 0.005) if (teal({ ...face, side, up }) > 0.3) return side; return 1; };
    expect(from(-0.35)).toBeCloseTo(0.58, 1);
    expect(Math.abs(from(-0.35) - 0.58)).toBeLessThan(0.02);
    expect(Math.abs(from(0.05) - 0.78)).toBeLessThan(0.02);
    expect(from(-0.6)).toBeGreaterThan(0.64);
  });
});

describe("the rim in a hollow of the figure", () => {
  it("stays on light cloth, and is none on dark cloth nor on hair", () => {
    const rim = (paint: V3, kind: readonly [number, number]) => { const at = (toEye: number) => lit({ side: 0, skin: 0, second: 0, paint, kind, toEye }).join(); outer = 0; try { return at(0.3) !== at(1); } finally { outer = 1; } };
    const [white, dark]: readonly [V3, V3] = [[0.8, 0.8, 0.8], [0.1, 0.1, 0.1]];
    expect([rim(white, [0, 0.04]), rim(dark, [0, 0.04]), rim(white, [0, 0])]).toEqual([true, false, false]);
  });
  it("is none there on light hair however far it turns away, where its outline has one", () => {
    const rim = (kind: readonly [number, number], on: number) => { const at = (toEye: number) => lit({ side: 0, skin: 0, second: 0, paint: [0.8, 0.8, 0.8], kind, toEye }).join(); [outer, glowing] = [on, 0.5]; try { return at(0.1) !== at(1); } finally { [outer, glowing] = [1, 1]; } };
    expect([rim([0, 0], 0), rim([0, 0], 1), rim([0, 0.04], 0)]).toEqual([false, true, true]);
  });
});

describe("the first light", () => {
  const pink = (spot: Spot) => lit({ second: 0, ...spot })[1]! / GREY[1]!;
  it("is a breath on skin turned to it by 0.34, none under 0.3, and more of it on light cloth", () => {
    expect([pink({ side: 0, toward: 0.29 }), pink({ side: 0, toward: 0.35 })]).toEqual([expect.closeTo(1, 5), expect.closeTo(0.88, 2)]);
  });
  it("is a whole patch down its own side of the skin, from 0.66", () => {
    expect([0.64, 0.68].map((s) => pink({ side: -s }) < 0.5)).toEqual([false, true]);
  });
  it("is off a face on the second light's side", () => {
    const face = (side: number, second: number) => lit({ side, second, kind: [1, -1], toward: 0.9 });
    expect(face(0.35, 1)[1]).toBeCloseTo(0.4, 5);
    expect(face(0.05, 1)[1]).toBeLessThan(0.38);
    expect(face(0.35, 0)[1]).toBeLessThan(0.38);
  });
});

describe("the crowd", () => {
  it("has the second light's patch too, and six tenths of the rim", () => {
    expect(teal({ side: 0.9 }, "crowd")).toBeCloseTo(0.62, 5);
    const rim = (which: keyof typeof programs) => lit({ side: 0, skin: 0, kind: [0, 0.07], second: 0, toEye: 0.3, toward: 0.9 }, which)[0]! - lit({ side: 0, skin: 0, kind: [0, 0.07], second: 0, toward: 0.9 }, which)[0]!;
    expect(rim("crowd") / rim("own")).toBeCloseTo(0.6, 1);
  });
});
