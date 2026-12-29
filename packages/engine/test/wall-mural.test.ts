import { describe, expect, it } from "vitest";
import { DUSK } from "../src/npr/dusk-look";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { NEON } from "../src/npr/neon-look";
import { INK_MARK, PAINTED_INK } from "../src/npr/painted-ink";
import { PAINT_MARK } from "../src/npr/paint-look";
import { MURAL, MURAL_HIGH, MURAL_LAMP_GLSL, muralPaint } from "../src/npr/wall-mural";
import { townAlpha } from "../src/npr/town-mark";
import { PAINTED } from "../src/npr/wall-paint";
import { WORN, WORN_LITE } from "../src/npr/wall-wear";
import { MURAL_MARK, WORN_MARK, muralMark, wallAlpha } from "../src/npr/worn-mark";
import { trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, functionText, glslProgram } from "./glsl-functions";
import { type ToonPixel, toonPixel } from "./toon-pixel";

/** The patron saint's picture in the facades' shader (ADR-0143 P4): what it is painted over, how light it is, and its floodlight. */

const [T0, T1] = trimMeta(0.41);
/** The uv2 of the picture's face, as `facade2077/mural.ts` gives it. */
const OWN = [T0, T1 + WORN_MARK * MURAL_MARK];
/** A worn wall of three bays, a yard off the picture. */
const [X, Y] = wallMeta(3, 3, 1, 0.41);
const WALL = [X, Y + WORN_MARK * 10];
const ALPHA = wallAlpha({ state: 1, rows: 0, under: false, floors: 3 });
const FULL = [WORN, NEON, DUSK, PAINTED, PAINTED_INK];
const SKIN = [0.6, 0.4, 0.3, 1] as const;
/** Before the picture, six metres off, by night, far from its floodlight. */
const AT = { vUV: [0.5, MURAL_HIGH + 0.25], vWorldPos: [3, 7, 0], cameraPosition: [3, 7, 6], vUV2: OWN, vColor: [1, 1, 1, 1], rimStrength: 0, sunColor: [0, 0, 0], neonField: 9, duskNow: [1, 0, 0, 0] };
const pixel = (o: Partial<ToonPixel> = {}, defines: readonly string[] = FULL): number[] => toonPixel({ picture: () => SKIN, pattern: () => [0.5, 0.5], fwidth: 0.001, ...o, defines: ["FACADE", "VERTEXCOLOR", "UV1", "UV2", "DRESS_FLAGS", ...defines], with: { ...AT, ...o.with } as never });
const close = (a: readonly number[], b: readonly number[], digits = 9) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, digits));

describe("the mark of the picture", () => {
  const is = glslProgram(`bool own(vec2 meta) {\n  return ${muralMark("meta")};\n}\n`);
  const at = (x: number, y: number, a = 1) => is.call("own", [[x, y]], { vColor: [1, 1, 1, a] }).value;
  it("is its own: none of the electronics' beside it, whatever the building's seed, and no wall's, whose first number is over it", () => {
    const y = WORN_MARK * MURAL_MARK;
    expect([at(0, y + 0.001), at(0, y + 0.999), at(0.49, y + 0.5)]).toEqual([true, true, true]);
    expect([at(0, y - 0.001), at(0, y + 1.001), at(0.51, y + 0.5)]).toEqual([false, false, false]);
    for (let mark = 0; mark < 64; mark++) if (mark !== MURAL_MARK) expect(at(T0, T1 + WORN_MARK * mark), String(mark)).toBe(false);
    // A wall two bays long with its pipe at the end has the same mark over its style.
    for (const storey of [2.6, 3, 3.6]) for (const seed of [0.01, 0.5, 0.99]) {
      const [x, z] = wallMeta(storey, 3, 1, seed);
      expect(at(x, z + y), `${storey} ${seed}`).toBe(false);
    }
  });

  it("is not a worn wall's of the city, whose attic has the same numbers: that one stays whole", () => {
    for (const of of ["plaster", "concrete"] as const) for (const [state, floors] of [[0.25, 0], [1, 3], [2, 15]] as const) {
      const a = townAlpha(state, of, floors);
      expect([at(T0, T1 + WORN_MARK * MURAL_MARK, a), at(T0, T1 + WORN_MARK * MURAL_MARK)]).toEqual([false, true]);
      for (const defines of [FULL, [WORN, WORN_LITE]]) expect(pixel({ picture: () => [0, 0, 0, 0], with: { vColor: [0.75, 0.6, 0.75, a] } }, defines)).toHaveLength(4);
    }
  });
});

describe("the picture on the wall", () => {
  it("is in the place of the plaster: neither the coat, nor the wear, nor the brush changes it", () => {
    const own = pixel();
    close(pixel({ pattern: () => [0.05, 0.9, 0.1] }), own);
    close(pixel({ wear: [1.2, 0.5, 0, 0] }), own);
    // Nor the brush's clouds in the haze before it.
    const haze = { fogDensity: 0.02, fogColor: [5, 5, 5], cameraPosition: [3, 7, 40] };
    close(pixel({ pattern: () => [0.05, 0.9, 0.1], with: haze as never }), pixel({ with: haze as never }));
    // The wall beside it knows both.
    const wall = (o: Partial<ToonPixel>) => pixel({ ...o, with: { vUV2: WALL, vUV: [3, 7], vColor: [0.75, 0.6, 0.75, ALPHA] } });
    expect(Math.abs(wall({ pattern: () => [0.05, 0.9, 0.1] })[0]! - wall({})[0]!)).toBeGreaterThan(0.01);
    expect(Math.abs(wall({ wear: [1.2, 0.5, 0, 0] })[0]! - wall({})[0]!)).toBeGreaterThan(0.01);
  });

  it("is what its texture holds there, its rows counted from forty up", () => {
    const seen: number[][] = [];
    const hue = (c: readonly number[]) => pixel({ picture: (at) => (seen.push([...at]), c) }).slice(0, 3);
    const [red, blue] = [hue([0.6, 0.1, 0.1, 1]), hue([0.1, 0.1, 0.6, 1])];
    expect(red[0]! / red[2]!).toBeGreaterThan(2 * (blue[0]! / blue[2]!));
    expect(seen[0]).toEqual([0.5, expect.closeTo(0.25, 9)]);
  });

  it("leaves the wall in sight where its paint is off by half and more", () => {
    expect(pixel({ picture: () => [0.6, 0.4, 0.3, 0.51] })).toHaveLength(4);
    expect(() => pixel({ picture: () => [0.6, 0.4, 0.3, 0.49] })).toThrow("discard");
    expect(() => pixel({ picture: () => [0.6, 0.4, 0.3, 0] }, [WORN, WORN_LITE])).toThrow("discard");
  });

  it("tells the brush of the whole picture to keep off, and leaves the lines' own marks", () => {
    for (const defines of [FULL, [WORN, PAINTED_INK]]) expect(pixel({}, defines)[3]).toBeCloseTo(PAINT_MARK.clean, 5);
    expect(pixel()[3]).toBeGreaterThan(INK_MARK.glow);
    expect(pixel({ with: { vUV2: WALL, vUV: [3, 7], vColor: [0.75, 0.6, 0.75, ALPHA] } })[3]).toBeGreaterThan(PAINT_MARK.clean + 1e-4);
  });

  it("is no worn wall's shade in the dusk but lit whole, as a monument is", () => {
    const [own, trim] = [OWN, [T0, T1 + WORN_MARK * 8]].map((vUV2) => glslProgram(functionText(TOON_FRAGMENT, "float duskMonument("), [WORN]).call("duskMonument", [vUV2], { vColor: [1, 1, 1, 1] }).value);
    expect([own, trim]).toEqual([1, 0]);
  });

  it("does nothing to a wall past it: the same pixel whatever it holds", () => {
    for (const vUV2 of [WALL, [X, Y], [T0, T1], [T0, T1 + WORN_MARK * 8]]) {
      const at = (c: readonly number[]) => pixel({ picture: () => c, with: { vUV2, vUV: [3, 7], vColor: [0.75, 0.6, 0.75, ALPHA] } });
      close(at(SKIN), at([0, 0, 0, 0]), 12);
    }
  });

  it("is not in the city without the fronts of 2077", () => {
    const at = (c: readonly number[]) => pixel({ picture: () => c }, [NEON, DUSK, PAINTED, PAINTED_INK]);
    close(at(SKIN), at([0, 0, 0, 0]), 12);
  });
});

describe("the light of the picture's paint", () => {
  /** The picture's albedo and light, from `dist` metres. */
  const painted = (defines: readonly string[], dist: number, picture: readonly number[] = SKIN, selfLit = 1) => {
    const text = `vec4 muralLight = vec4(0.0);\nbool mural = false;\nbool isMural(vec2 meta) {\n  return true;\n}\nvec3 own(vec3 albedo, vec2 vUV, vec2 vUV2, float dist, float selfLit) {\n${muralPaint(NEON)}  return albedo;\n}\n`;
    const { value, out } = glslProgram(text, [WORN, "FACADE", ...defines], { textureGrad: () => [...picture], dFdx: () => [0, 0], dFdy: () => [0, 0] }).call("own", [[0, 0, 0], [0.5, 40.5], OWN, dist, selfLit], { muralSampler: 1, albedo: [0, 0, 0] });
    return { albedo: value as number[], light: (Object.getPrototypeOf(out) as { muralLight: number[] }).muralLight };
  };
  it("is three quarters by night near, and its own from forty metres, evenly between", () => {
    const share = (dist: number) => painted([], dist).albedo[0]! / SKIN[0];
    expect([share(3), share(17.9)]).toEqual([expect.closeTo(0.78, 6), expect.closeTo(0.78, 6)]);
    expect(share(28)).toBeCloseTo((0.78 + 1.05) / 2, 6);
    expect([share(38.1), share(90)]).toEqual([expect.closeTo(1.05, 6), expect.closeTo(1.05, 6)]);
    expect(share(19)).toBeGreaterThan(0.78);
    expect(share(37)).toBeLessThan(1.05);
  });

  it("is by day a sixth to a fifth lighter than by night, near and from afar, as the sun goes between", () => {
    const at = (selfLit: number, dist: number, defines: readonly string[] = []) => painted(defines, dist, SKIN, selfLit).albedo[0]! / painted(defines, dist, SKIN, 1).albedo[0]!;
    for (const dist of [5, 60]) for (const defines of [[], [WORN_LITE]]) {
      expect(at(0.5, dist, defines)).toBeCloseTo(1.18, 6);
      expect(at(0.3, dist, defines)).toBeCloseTo(1.18, 6);
      expect(at(0.75, dist, defines)).toBeCloseTo(1.09, 6);
    }
  });

  it("is as light on a phone, whose paint was darkened by a fifth for the lines of light in it", () => {
    const [phone, desk] = [painted([WORN_LITE], 5, SKIN.map((c, i) => (i < 3 ? c * 0.82 : c))), painted([], 5)];
    close(phone.albedo, desk.albedo, 6);
    // No paint is as light as to shine: `wydaj.py` stops it at 209 of 255.
    expect(painted([WORN_LITE], 5, [209 / 255, 0.7, 0.1, 1]).light[3]).toBe(0);
    expect(painted([WORN_LITE], 5, [0.1, 0.855, 0.1, 1]).light[3]).toBe(0);
    expect(painted([WORN_LITE], 5, [0.1, 0.92, 0.1, 1]).light).toEqual([0.1, 0.92, 0.1, expect.closeTo(0.5, 6)]);
    for (const c of [[0.985, 0.1, 0.1, 1], [0.1, 0.985, 0.1, 1], [0.1, 0.1, 0.985, 1]]) expect(painted([WORN_LITE], 5, c).light[3], c.join()).toBe(1);
    // Off the phone the lines are pieces of their own.
    expect(painted([], 5, [1, 1, 1, 1]).light).toEqual([0, 0, 0, 0]);
  });

  it("shines on a phone by its own colour, whatever lights the wall, as bright as the night lets it", () => {
    const line = [0.35, 1, 0.8, 1];
    for (const selfLit of [1, 0.5]) close(pixel({ picture: () => line, with: { selfLit, fogDensity: 0 } }, [WORN, WORN_LITE]).slice(0, 3), line.slice(0, 3).map((c) => c * selfLit), 6);
  });

  it("is under a third of the haze that lies before the wall", () => {
    const share = (vUV2: readonly number[]) => {
      const at = (fogDensity: number) => pixel({ with: { vUV2, fogDensity, fogColor: [5, 5, 5], cameraPosition: [3, 7, 40] } }, [WORN])[0]!;
      return (at(0.01) - at(0)) / (5 - at(0));
    };
    expect(share(OWN) / share([T0, T1])).toBeCloseTo(0.3, 3);
  });
});

describe("the floodlight over the picture", () => {
  const [x, y, z] = MURAL.lamp.at;
  /** The light it throws on a wall facing `n`, `from` metres under it and `off` behind it. */
  const flood = (under: number, off: number, o: { n?: readonly number[]; selfLit?: number } = {}) => {
    const text = `float band(float x) {\n  return x;\n}\nvec3 own(vec3 n, vec3 vWorldPos, float selfLit) {\n  vec3 lit = vec3(0.0);\n${MURAL_LAMP_GLSL}  return lit;\n}\n`;
    return glslProgram(text, [WORN, "FACADE"]).call("own", [[...(o.n ?? [0, 0, -1])], [x, y - under, z + off], o.selfLit ?? 1]).value as number[];
  };
  const sum = (c: readonly Value[]) => c.reduce<number>((s, v) => s + (v as number), 0);

  it("falls off to nothing ten metres away, and lights a wall that faces it even where the light only grazes it", () => {
    expect(sum(flood(9.9, 1))).toBeGreaterThan(0);
    expect(sum(flood(10.1, 1))).toBe(0);
    // Strength times the band's scale, the square of the way to the reach, and the share of its turn.
    const [r] = flood(3, 1);
    const far = Math.hypot(3, 1);
    expect(r).toBeCloseTo(0.7 * 1.8 * (1 - far / 10) ** 2 * (1 / far + (1 - 1 / far) * 0.45), 4);
  });

  it("has every number of the shader's as a float: a whole one would not compile", () => {
    expect(MURAL_LAMP_GLSL).toContain("floodFar < 10.0)");
    expect(MURAL_LAMP_GLSL).toContain("vec3(1.0, 0.86, 0.68)");
  });

  it("is warm, by night alone, and on no wall turned from it", () => {
    const [r, g, b] = flood(3, 1) as [number, number, number];
    expect([g / r, b / r]).toEqual([expect.closeTo(0.86, 5), expect.closeTo(0.68, 5)]);
    expect(sum(flood(3, 1, { n: [0, 0, 1] }))).toBe(0);
    expect(sum(flood(3, 1, { selfLit: 0.5 }))).toBe(0);
    expect(sum(flood(3, 1, { selfLit: 0.75 }))).toBeCloseTo((r + g + b) / 2, 6);
  });

  it("lights the picture in the game's own shader, and no wall without the fronts of 2077", () => {
    const at = (vWorldPos: readonly number[], defines: readonly string[]) => sum(pixel({ with: { vWorldPos, vNormal: [0, 0, -1], cameraPosition: [x, y - 3, z - 5] } }, defines).slice(0, 3));
    const [lit, dark] = [[x, y - 2, z + 1], [x + 25, y - 2, z + 1]];
    expect(at(lit, [WORN]) / at(dark, [WORN])).toBeGreaterThan(1.3);
    expect(at(lit, [])).toBeCloseTo(at(dark, []), 9);
  });
});
