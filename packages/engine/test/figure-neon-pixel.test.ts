import { describe, expect, it } from "vitest";
import { DUSK } from "../src/npr/dusk-look";
import { FIGURE_NEON, FIGURE_NEON_CROWD, FIGURE_NEON_GLSL, FIGURE_NEON_VERTEX } from "../src/npr/figure-neon";
import { TOON_FRAGMENT, TOON_VERTEX } from "../src/npr/toon-shader";
import { type GlslProgram, type Value, functionText, glslProgram, preprocess } from "./glsl-functions";
import { type ToonPixel, toonPixel } from "./toon-pixel";

/** What the neons' light paints on a character (ADR-0143 P1d-2, `?look=neony,postacie`), worked out on the CPU: where the edge begins, what keeps its own colour. */

type Rgb = readonly [number, number, number];
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
const BLACK: Rgb = [0, 0, 0];
const HUE: Rgb = [1, 0.4, 0.6];
/** How far the normal turns in a metre: a head or a leg, and a chest or a back. */
const [ROUND, BROAD] = [20, 1];

interface Spot {
  /** The colour with the character's own rim, without it, and its paint. */
  readonly color?: Rgb;
  readonly cloth?: Rgb;
  readonly paint?: Rgb;
  /** How far it is turned from the eye: 0 to it, 1 square to it. */
  readonly turn?: number;
  /** dot(normal, to the light). */
  readonly toward?: number;
  readonly dist?: number;
  readonly bend?: number;
  /** How far behind the figure's middle, seen from the eye (m). */
  readonly behind?: number;
  /** How much the turn changes from pixel to pixel. */
  readonly px?: number;
  readonly s?: number;
  readonly hue?: Rgb;
  readonly crowd?: boolean;
}

let [bend, px] = [0, 0];
const N = [0, 1, 0];
const PLACE = [0, 1, 0];
const extern = {
  fwidth: () => px,
  // Over the pixel the place moves by a metre and the normal by `bend`, along x alone.
  dFdx: (v: Value) => (v === N ? [bend, 0, 0] : [1, 0, 0]),
  dFdy: () => [0, 0, 0],
};
const programs = { own: glslProgram(FIGURE_NEON_GLSL, [FIGURE_NEON], extern), crowd: glslProgram(FIGURE_NEON_GLSL, [FIGURE_NEON, FIGURE_NEON_CROWD], extern) };
const lit = ({ color, cloth, paint, turn = 0, toward = 0, dist = 2, behind = 0.2, s = 1, hue = HUE, crowd = false, ...more }: Spot): Rgb => {
  bend = more.bend ?? ROUND;
  px = more.px ?? 0;
  const own = cloth ?? color ?? BLACK;
  const from = [0, toward, Math.sqrt(1 - toward ** 2), s];
  // The eye along z, so what is behind the middle has the smaller z.
  const globals = { vWorldPos: PLACE, cameraPosition: [0, 1, 9], figureNeonAt: [0, behind], figureNeonFrom: from, figureNeonHue: [...hue] };
  return (programs[crowd ? "crowd" : "own"] as GlslProgram).call("figureNeon", [[...(color ?? own)], [...own], [...(paint ?? own)], N, 1 - turn, dist], globals).value as unknown as Rgb;
};
/** How much of the rim a black spot has, 0..1: its share of the light's brightest channel, on the side to the light. */
const rim = (spot: Spot): number => lit(spot)[0] / 0.95;

describe("the rim of the neons' light on a figure", () => {
  it("begins 0.52 turned from the eye and is whole at 0.56, close by, and from 4 m on at 0.36 and 0.42", () => {
    expect([0.3, 0.515].map((turn) => rim({ turn }))).toEqual([0, 0]);
    expect(rim({ turn: 0.53 })).toBeGreaterThan(0.1);
    expect(rim({ turn: 0.548 })).toBeLessThan(0.95);
    expect([0.565, 0.8, 1].map((turn) => rim({ turn }))).toEqual([near(1), near(1), near(1)]);
    const far = (turn: number) => rim({ turn, dist: 4.1 });
    expect(far(0.355)).toBe(0);
    expect(far(0.37)).toBeGreaterThan(0.03);
    expect(far(0.41)).toBeLessThan(0.97);
    expect(far(0.425)).toBeCloseTo(1, 4);
  });

  it("goes over from the one to the other from 2.5 to 4 m", () => {
    const at = (dist: number, turn: number) => rim({ turn, dist });
    // A turn that only the farther one has.
    expect([at(2.5, 0.5), at(3.9, 0.45), at(15, 0.45)]).toEqual([0, near(1), near(1)]);
    // In the middle of the way the edges lie in the middle: 0.44 and 0.49.
    expect([at(3.25, 0.435), at(3.25, 0.495)]).toEqual([0, near(1)]);
    // Just past the beginning of it, and just before its end.
    expect(at(2.6, 0.52)).toBeGreaterThan(0);
    expect(at(3.9, 0.361)).toBe(0);
  });

  it("ends with the side turned from the eye, as the dusk's: what lies behind the edge is no edge", () => {
    expect([rim({ turn: 1.19 }), rim({ turn: 1.21 })]).toEqual([near(1), 0]);
  });

  it("is softer by three tenths of a pixel from afar, not from close by", () => {
    expect(rim({ turn: 0.515, px: 0.1 })).toBe(0);
    expect(rim({ turn: 0.565, px: 0.1 })).toBeCloseTo(1, 4);
    const far = (turn: number) => rim({ turn, dist: 5, px: 0.1 });
    expect([far(0.325), far(0.455)]).toEqual([0, near(1)]);
    expect(far(0.345)).toBeGreaterThan(0.02);
    expect(far(0.435)).toBeLessThan(0.98);
  });

  it("is as bright as the light on the side to it and 0.94 of it on the side turned away, from one to the other between -0.8 and -0.1", () => {
    const r = (toward: number) => lit({ turn: 0.8, toward })[0] / 0.95;
    expect([r(-1), r(-0.81), r(-0.45), r(-0.09), r(0.2)]).toEqual([near(0.94), near(0.94), near(0.97), near(1), near(1)]);
    expect(r(-0.65)).toBeGreaterThan(0.942);
    expect(r(-0.25)).toBeLessThan(0.998);
    // The light's own colour, whatever the side.
    const [red, green, blue] = lit({ turn: 0.8, toward: -1 });
    expect([green / red, blue / red]).toEqual([near(0.4), near(0.6)]);
  });

  it("covers 0.95 of a dark cloth", () => {
    expect(lit({ turn: 0.8, cloth: [0.02, 0.1, 0.02], paint: BLACK })[1]).toBeCloseTo(0.95 * 0.4 + 0.05 * 0.1, 4);
  });

  it("takes three tenths of that on what is pale: skin, white hair", () => {
    const skin: Rgb = [0.8, 0.6, 0.5];
    const flat = lit({ cloth: skin });
    expect(flat).toEqual(skin.map((c) => near(c)));
    const edge = lit({ turn: 0.8, cloth: skin });
    // Three tenths of 0.95 of the way to the light.
    const light = 1.12 * (0.2126 * 0.8 + 0.7152 * 0.6 + 0.0722 * 0.5) / (0.2126 + 0.7152 * 0.4 + 0.0722 * 0.6);
    expect(edge).toEqual(skin.map((c, i) => near(c + (Math.min(1, HUE[i]! * light) - c) * 0.285)));
  });

  it("is made up to 1.12 of the brightness of the cloth it is on, each channel up to white, and no more than a dim light can", () => {
    const eye = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    // Pure blue light: its own brightness is 0.07 and counts as 0.35.
    const blue: Rgb = [0, 0, 1];
    const grey: Rgb = [0.6, 0.6, 0.6];
    const paint = BLACK;
    expect(lit({ turn: 0.8, cloth: grey, paint, hue: blue })[2]).toBeCloseTo(0.95 + 0.05 * 0.6, 4);
    // A turquoise light on it: 0.3 of red would be darker than the cloth by itself.
    const sea: Rgb = [0.4, 0.8, 0.7];
    const [r, g] = lit({ turn: 0.8, cloth: grey, paint, hue: sea });
    const up = Math.max(1, (1.12 * 0.6) / eye(sea));
    expect([r, g]).toEqual([near(0.95 * 0.4 * up + 0.03), near(0.95 * Math.min(1, 0.8 * up) + 0.03)]);
    const white = lit({ turn: 0.8, cloth: [0.9, 0.9, 0.9], paint, hue: sea });
    expect(white[0]).toBeCloseTo(0.95 * ((0.4 * 1.12 * 0.9) / eye(sea)) + 0.045, 4);
    // On a weak blue the cloth is made up for by 0.35 of it alone.
    const deep: Rgb = [0.1, 0.1, 1];
    expect(lit({ turn: 0.8, cloth: grey, paint, hue: deep })[0]).toBeCloseTo(0.95 * 0.1 * ((1.12 * 0.6) / 0.35) + 0.03, 4);
  });
});

describe("the rim on a chest or a back seen from aside", () => {
  const chest = (turn: number, more: Spot = {}) => rim({ turn, bend: BROAD, ...more });

  it("begins at 0.63 and is whole at 0.66 on its far end, close by, and at 0.6 and 0.66 from afar", () => {
    expect(chest(0.625)).toBe(0);
    expect(chest(0.64)).toBeGreaterThan(0.1);
    expect(chest(0.652)).toBeLessThan(0.95);
    expect(chest(0.665)).toBeCloseTo(1, 4);
    const far = (turn: number) => chest(turn, { dist: 5, behind: -1 });
    expect([far(0.595), far(0.665)]).toEqual([0, near(1)]);
    expect(far(0.615)).toBeGreaterThan(0.05);
    expect(far(0.645)).toBeLessThan(0.95);
  });

  it("is on that end alone, close by: from 6 cm before the figure's middle on, whole 4.6 cm before it", () => {
    const at = (behind: number, turn = 0.8) => chest(turn, { behind });
    expect([at(-0.3), at(-0.059)]).toEqual([0, 0]);
    // The turn it takes falls to 0.63: at 0.99 a little of the way is enough, at 0.68 nearly all of it is not.
    expect(at(-0.055, 0.97)).toBeGreaterThan(0);
    expect(at(-0.049, 0.67)).toBeLessThan(0.95);
    expect([at(-0.045, 0.67), at(0.2)]).toEqual([near(1), near(1)]);
  });

  it("is told from what is round by how its normal turns: broad up to 7 in a metre, round from 11 on", () => {
    // Turned 0.58 from the eye a head has all of its rim and a chest none.
    const at = (turned: number, turn = 0.58) => rim({ turn, bend: turned });
    expect([at(1), at(7), at(11), at(40)]).toEqual([0, 0, near(1), near(1)]);
    // Halfway its edges are at 0.575 and 0.61.
    expect([at(9, 0.57), at(9, 0.615)]).toEqual([0, near(1)]);
    expect(at(7.8, 0.624)).toBeGreaterThan(0);
    expect(at(10.2, 0.53)).toBe(0);
  });
});

describe("what keeps its own colour under a sign", () => {
  /** How much of the rim a spot of this paint has, over a black one's. */
  const share = (paint: Rgb): number => lit({ turn: 0.8, cloth: BLACK, paint, hue: [1, 1, 1] })[0] / 0.95;
  const clear = (chroma: number, bright: number): Rgb => [bright * (1 - chroma), bright * (1 - chroma), bright];

  it("is a clear paint, a bow: from half its chroma on less and less, from 0.7 on wholly", () => {
    // A blue one of 0.44: bright enough to count, too dark to be pale.
    expect(share(clear(0.49, 0.44))).toBeGreaterThan(0.98);
    expect(share(clear(0.53, 0.44))).toBeLessThan(0.96);
    expect(share(clear(0.68, 0.44))).toBeGreaterThan(0.01);
    expect(share(clear(0.71, 0.44))).toBeCloseTo(0, 5);
    expect(share([0.01, 0.01, 0.01])).toBeCloseTo(1, 5);
  });

  it("is so only where it is bright: a dark red cloth takes the light, from 0.3 on less and less, from 0.42 on none", () => {
    expect(share(clear(0.9, 0.29))).toBeCloseTo(1, 5);
    expect(share(clear(0.9, 0.33))).toBeLessThan(0.95);
    expect(share(clear(0.9, 0.4))).toBeGreaterThan(0.02);
    expect(share(clear(0.9, 0.43))).toBeCloseTo(0, 5);
  });

  it("is what is pale on its planes: a tint on the dark cloth facing the sign, none from half brightness on", () => {
    const grey = (v: number): Rgb => [v, v, v];
    /** The light on a plane to the eye, over what the paint takes of it. */
    const tint = (v: number, toward = 1) => lit({ cloth: BLACK, paint: grey(v), toward, hue: [1, 1, 1] })[0] / (v + 0.06);
    expect([tint(0), tint(0.1), tint(0.21)]).toEqual([near(0.15), near(0.15), near(0.15)]);
    expect(tint(0.27)).toBeLessThan(0.147);
    expect(tint(0.45)).toBeGreaterThan(0.003);
    expect(tint(0.51)).toBeCloseTo(0, 5);
    // It takes the light's colour, not one of its own.
    expect(lit({ cloth: BLACK, toward: 1 })).toEqual(HUE.map((c) => near(0.06 * 0.15 * c)));
    // From a turn of 0.3 to the light on, whole at 0.42, and none turned away.
    expect([tint(0.1, -1), tint(0.1, 0.29)]).toEqual([near(0), near(0)]);
    expect(tint(0.1, 0.32)).toBeGreaterThan(0.005);
    expect(tint(0.1, 0.4)).toBeLessThan(0.147);
    expect(tint(0.1, 0.43)).toBeCloseTo(0.15, 5);
  });

  it("has the character's own rim taken off the dark cloth and left on the pale: one edge, of one colour", () => {
    const [rimmed, cloth]: [Rgb, Rgb] = [[0.6, 0.3, 0.5], [0.1, 0.1, 0.1]];
    expect(lit({ color: rimmed, cloth, paint: cloth })).toEqual(cloth.map((c) => near(c)));
    expect(lit({ color: rimmed, cloth, paint: [0.8, 0.8, 0.8] })).toEqual(rimmed.map((c) => near(c)));
  });

  it("is all of it without a light, and half of it under half of one", () => {
    const spot: Spot = { color: [0.3, 0.2, 0.1], cloth: [0.1, 0.1, 0.1], turn: 0.8 };
    expect(lit({ ...spot, s: 0 })).toEqual(spot.color);
    const whole = lit(spot);
    expect(lit({ ...spot, s: 0.5 })).toEqual(whole.map((c, i) => near((c + spot.color![i]!) / 2)));
  });
});

describe("the crowd's boxes", () => {
  it("have a quarter of the rim on their sides, by the turn of what is round, wherever on the figure", () => {
    for (const more of [{ bend: BROAD }, { bend: ROUND }, { behind: -1, bend: BROAD }]) {
      expect(rim({ turn: 0.8, crowd: true, ...more })).toBeCloseTo(0.25, 4);
      expect(rim({ turn: 0.515, crowd: true, ...more })).toBe(0);
    }
  });

  /** What the vertices' program makes of the residents' lights for a vertex. */
  const vertex = (at: readonly (readonly number[])[], hue: readonly (readonly number[])[], [x, z]: readonly [number, number]) => {
    const fill = (list: readonly (readonly number[])[], empty: readonly number[]) => Array.from({ length: 16 }, (_, i) => list[i] ?? empty);
    const program = glslProgram(`void main(void) {\n${FIGURE_NEON_VERTEX.main}\n}`, [FIGURE_NEON_CROWD]);
    const { out } = program.call("main", [], { wp: [x, 1.2, z, 1], vNeonFrom: [9, 9, 9, 9], vNeonHue: [9, 9, 9], crowdNeonAt: fill(at, [1e6, 1e6, 0, 0]), crowdNeonHue: fill(hue, [0, 0, 0, 1]) } as unknown as Record<string, Value>);
    return { from: out["vNeonFrom"] as number[], hue: out["vNeonHue"] as number[] };
  };

  it("take the light of the resident they are of: the nearest within a metre", () => {
    const at = [[0, 0, 0.6, 0.8], [1.2, 0, 1, 0]];
    const hue = [[0.5, 0.25, 0.125, 0.3], [0, 0.8, 0.4, 0]];
    expect(vertex(at, hue, [0.5, 0])).toEqual({ from: [0.6, 0.3, 0.8, 0.5], hue: [1, 0.5, 0.25] });
    expect(vertex(at, hue, [0.7, 0])).toEqual({ from: [1, 0, 0, 0.8], hue: [0, 1, 0.5] });
    // The other way round in the list as well.
    expect(vertex([...at].reverse(), [...hue].reverse(), [0.5, 0]).from[3]).toBe(0.5);
    expect(vertex(at, hue, [0, 0.98]).from[3]).toBe(0.5);
    expect(vertex(at, hue, [0, 1.02])).toEqual({ from: [0, 1, 0, 0], hue: [0, 0, 0] });
    // The last of the sixteen counts too.
    expect(vertex([...Array.from({ length: 15 }, () => [50, 50, 1, 0]), [0, 0, 0, 1]], [...Array.from({ length: 15 }, () => [1, 1, 1, 0]), [0, 0, 0.7, 0]], [0, 0]).from[3]).toBeCloseTo(0.7, 6);
  });

  it("have no light from one that has none", () => {
    expect(vertex([[0, 0, 1, 0]], [[0, 0, 0, 0]], [0, 0])).toEqual({ from: [1, 0, 0, 0], hue: [0, 0, 0] });
  });
});

describe("a character's whole pixel", () => {
  const FIGURE = { fill: 0.6, baseColor: [0.05, 0.05, 0.06], duskNow: [1, 0, 0, 0] };
  const LIGHT = { figureNeonFrom: [0, 0, 1, 1], figureNeonHue: [0.36, 1, 0.8], figureNeonAt: [0, 0] };
  /** Turned this far from the eye, some metres off, lit from the eye's side. */
  const turned = (t: number, dist = 5) => ({ vNormal: [Math.sqrt(1 - (1 - t) ** 2), 0, 1 - t], cameraPosition: [0, 1, dist] });
  const pixel = (defines: readonly string[], w: ToonPixel["with"]) => toonPixel({ defines, with: { ...FIGURE, ...w } });

  it("has the sign's rim for the district's own, and today's where there is no light", () => {
    const today = pixel([DUSK], turned(0.8));
    expect(today[0]!).toBeGreaterThan(today[1]!);
    const now = pixel([DUSK, FIGURE_NEON], { ...turned(0.8), ...LIGHT });
    expect(now[1]!).toBeGreaterThan(0.9);
    expect(now[0]!).toBeLessThan(0.4);
    expect(pixel([DUSK, FIGURE_NEON], { ...turned(0.8), ...LIGHT, figureNeonFrom: [0, 0, 1, 0] })).toEqual(today);
  });

  it("has a distance of its own to the eye, and its place against the figure's", () => {
    const at = (t: number, dist: number, place = [0, 0]) => pixel([DUSK, FIGURE_NEON], { ...turned(t, dist), ...LIGHT, figureNeonAt: place })[1]!;
    // Without derivatives it is a broad one: close by it has its edge only on its far end.
    expect([at(0.8, 2, [0, 0.2]) > 0.9, at(0.8, 2, [0, -0.2]) < 0.5]).toEqual([true, true]);
    expect(at(0.8, 5, [0, -0.2])).toBeGreaterThan(0.9);
  });

  it("is painted by its own paint: a white coat keeps its planes", () => {
    const coat = { baseColor: [0.9, 0.9, 0.9], ...turned(0.1) };
    expect(pixel([DUSK, FIGURE_NEON], { ...coat, ...LIGHT })).toEqual(pixel([DUSK], coat).map((c) => near(c, 5)));
  });
});

describe("the programs without the light on the people", () => {
  // The parts of the look a figure's program is compiled with beside it.
  it.each([[[]], [[DUSK]], [["CONCRETE_PANELS", DUSK]]] as const)("have not a word of it, %s", (defines) => {
    for (const text of [TOON_VERTEX, TOON_FRAGMENT]) {
      const compiled = preprocess(text, defines).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(compiled).not.toMatch(/neon(From|Hue|Near)|figureNeon|crowdNeon|vec3 cloth/i);
    }
  });

  it("read the figure's light once in the fragment, off no texture", () => {
    const text = functionText(FIGURE_NEON_GLSL, "vec3 figureNeon(");
    expect(text).not.toMatch(/texture/);
    expect(preprocess(TOON_FRAGMENT, [DUSK, FIGURE_NEON]).match(/= figureNeon\(/g)).toHaveLength(1);
  });
});
