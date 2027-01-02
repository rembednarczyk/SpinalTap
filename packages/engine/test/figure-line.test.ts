import { afterEach, describe, expect, it } from "vitest";
import { ShaderStore, geometryPixelShader } from "../src/babylon";
import { FIGURE_LINE_GLSL, figureDepthFragment } from "../src/npr/figure-line";
import { LINE_ART_FRAGMENT } from "../src/npr/line-art";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";

/** The screen's line on a character in the sheet shading (ADR-0142): none in a slit or along what is a pixel or two wide, the city's as it was. Worked out on the CPU. */

type V3 = readonly number[];
interface Spot { readonly d: number; readonly n?: V3; readonly city?: boolean }
const [EYE, SIDE]: readonly [V3, V3] = [[0, 0, -1], [1, 0, 0]];
let picture: (x: number, y: number) => Spot = () => ({ d: 1 });
const at = (uv: Value): Spot => picture(...((uv as number[]).slice(0, 2).map(Math.round) as [number, number]));
const extern = { figureAt: (uv: Value) => (at(uv).city ? 0 : 1), depthAt: (uv: Value) => at(uv).d, normalAt: (uv: Value) => [...(at(uv).n ?? EYE)] };
const rule = glslProgram(FIGURE_LINE_GLSL, [], extern as never);
/** How much of its line the pixel in the middle keeps towards the one to its right. */
const keeps = (spots: typeof picture): number => {
  picture = spots;
  const s = spots(0, 0);
  return rule.call("figureKeeps", [[...(s.n ?? EYE)], s.d, [1, 0]], { texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], vUV: [0, 0] }).value as number;
};

describe("a figure's line", () => {
  const slit = (wide: number, { off = 0, d = 2 } = {}) => keeps((x) => (x > 0 && x <= wide ? { d: d * 1.2 } : { d: x > 0 ? d + off : d }));
  it("is none in a slit up to four pixels wide, whole in a broader one", () => {
    expect([1, 2, 4, 5].map((w) => slit(w))).toEqual([0, 0, 0, 1]);
  });
  it("is whole where what lies past it is over 12 mm nearer or farther, turned another way, or the city", () => {
    expect([0.011, 0.013, -0.011, -0.013].map((off) => slit(2, { off }))).toEqual([0, 1, 0, 1]);
    expect(keeps((x) => (x <= 0 ? { d: 2 } : x <= 2 ? { d: 2.4 } : { d: 2, n: SIDE }))).toBe(1);
    expect(keeps((x) => (x <= 0 ? { d: 2 } : x <= 2 ? { d: 2.4 } : { d: 2, city: true }))).toBe(1);
  });
  it("has its numbers written as the shader wants them", () => {
    expect(FIGURE_LINE_GLSL).toContain("smoothstep(4.0, 5.0, d)");
  });
  it("is the screen's own again from 5 m, and not yet at 4", () => {
    expect([3.95, 4.5, 5.05].map((d) => slit(2, { d }))).toEqual([0, expect.closeTo(0.5), 1]);
  });
  const strip = (wide: number, { long = true, city = false } = {}) => keeps((x, y) => (x > 0 ? { d: 2.5, n: SIDE, city } : x > -wide && (long || y === 0) ? { d: 2 } : { d: 2.5, n: SIDE }));
  it("is none on the tip of a lock two pixels wide, but along a hem as narrow, on what is three, and before the city", () => {
    expect([strip(1, { long: false }), strip(2, { long: false }), strip(3, { long: false })]).toEqual([0, 0, 1]);
    expect(strip(2)).toBe(1);
    expect(strip(2, { long: false, city: true })).toBe(1);
  });
  it("is whole on the tip of a lock before the sky, which has a figure's mark and no depth", () => {
    const tip = (wide: number, d: number) => keeps((x, y) => (x > 0 || x <= -wide || y !== 0 ? { d } : { d: 2 }));
    expect([1, 2, 3].map((wide) => tip(wide, 0))).toEqual([1, 1, 1]);
    // Any depth at all is a figure's.
    expect([1, 2].map((wide) => tip(wide, 0.5))).toEqual([0, 0]);
  });
  it("goes on two pixels each way to be a hem's", () => {
    const hem = (up: number, down: number) => keeps((x, y) => (x > 0 ? { d: 2.5, n: SIDE } : x > -2 && y <= up && y >= -down ? { d: 2 } : { d: 2.5, n: SIDE }));
    expect([hem(2, 2), hem(1, 2), hem(2, 1)]).toEqual([1, 0, 0]);
  });
});

describe("the line-art pass", () => {
  // The reader of shaders has no arrays of its own: the four neighbours are handed in.
  const FOUR = LINE_ART_FRAGMENT.replace(/vec2 offs\[4\];\n(\s*offs\[\d\] = .*;\n){4}/, "");
  const line = (defines: string[], city: boolean, spots: typeof picture = (x) => ({ d: x === 1 || x === 2 ? 2.4 : 2, city })): number => {
    picture = spots;
    const read = (sampler: Value, uv: Value): Value => (sampler === 1 ? [at(uv).d, 0, 0, 1] : sampler === 2 ? [...(at(uv).n ?? EYE), at(uv).city ? 1 : 0] : [1, 1, 1, 1]);
    const program = glslProgram(FOUR, defines, { texture2D: read, textureLod: read, texture: read } as never);
    const globals = { gl_FragColor: [0, 0, 0, 0], textureSampler: 0, depthSampler: 1, normalSampler: 2, texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], vUV: [0, 0], offs: [[1, 0], [-1, 0], [0, 1], [0, -1]], inkColor: [0, 0, 0], inkStrength: 1, shadeParams: [0, 0, 1, 0], shadeTint: [1, 1, 1] };
    return 1 - (program.call("main", [], globals as never).out["gl_FragColor"] as number[])[0]!;
  };
  it("leaves the slit of a figure clean in the sheet shading alone, and the city's slits as they are", () => {
    expect([line(["SHEET_INK"], false), line(["SHEET_INK"], true), line([], false)]).toEqual([0, 1, 1]);
    // Nor where the slit's floor is turned another way as well, as between two locks; before the city it is a crease.
    const turned = (city: boolean) => line(["SHEET_INK"], city, (x) => ({ d: 2, city, ...(x === 1 || x === 2 ? { n: SIDE } : {}) }));
    expect([turned(false), turned(true)]).toEqual([0, 1]);
    // A post before a figure keeps its edge.
    expect(line(["SHEET_INK"], true, (x) => (x > 0 ? { d: 2.5 } : { d: 2, city: true }))).toBe(1);
  });
});

describe("the depth and the normals", () => {
  const own = geometryPixelShader.shader;
  afterEach(() => void (ShaderStore.ShadersStore[geometryPixelShader.name] = own));
  it("say by the normals' alpha what bones move: a figure 0, all else 1", () => {
    const out = figureDepthFragment(own);
    expect(out).toContain("#if NUM_BONE_INFLUENCERS>0\n#define FIGURE_MARK 0.0\n#else\n#define FIGURE_MARK 1.0\n#endif\n");
    expect(out).toContain("vec4(normalOutput,FIGURE_MARK)");
    expect(figureDepthFragment(out)).toBe(out);
    expect(() => figureDepthFragment("void main(){}")).toThrow(/geometry shader/);
  });
  it("do so in the sheet shading alone", () => {
    const stored = (sheetShading: boolean) => { ShaderStore.ShadersStore[geometryPixelShader.name] = own; nullRenderer({ sheetShading }); return ShaderStore.ShadersStore[geometryPixelShader.name]!.includes("FIGURE_MARK"); };
    expect([stored(true), stored(false)]).toEqual([true, false]);
  });
});
