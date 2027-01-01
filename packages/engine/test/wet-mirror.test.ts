import { describe, expect, it } from "vitest";
import { INK_MARK } from "../src/npr/painted-ink";
import { PAINT_MARK } from "../src/npr/paint-look";
import { WET_MARK, WET_MIX_FRAGMENT, WET_SMALL_FRAGMENT, wetTraceFragment } from "../src/npr/wet-mirror";
import { type Value, glslProgram } from "./glsl-functions";
import { EYES, band, circle, dot, film, filmRoll, glow, hue, inCircle, screen, share } from "./wet-look";
import { light, packed } from "./wet-scene";

/** What the wet street mirrors with and how (ADR-0143 P1c, `wet-mirror.ts`): the accepted picture's numbers, each from both sides, its GLSL run on the CPU. */

const near = (v: number, digits = 6) => expect.closeTo(v, digits) as number;
let read: number[][] = [];
let held: (at: readonly number[]) => number[] = () => [0, 0, 0, 0];
const trace = glslProgram(wetTraceFragment("high", true), [], { texture: (_, at) => (read.push([...(at as number[])]), held(at as number[])) });
const last = glslProgram(WET_MIX_FRAGMENT);
const num = (name: string, ...args: Value[]): number => trace.call(name, args).value as number;
const vec = (name: string, args: Value[], of = trace, globals = {}): number[] => of.call(name, args, globals).value as number[];
/** Places of the city, half a metre to three apart. */
const PLACES = Array.from({ length: 160 }, (_, i) => [320 + ((i * 7.3) % 61), -90 + ((i * 4.9) % 53)] as const);

describe("how much of a mirror the street is", () => {
  it("has a film of water in wide pools, from a roll of 0.49 and all of it from 0.56, and what stands in the puddles as it is", () => {
    for (const at of PLACES) for (const water of [0, 0.5, 1]) expect(num("wetFilm", [...at], water)).toBeCloseTo(film(at, water), 6);
    const rolls = PLACES.map((at) => [filmRoll(at), num("wetFilm", [...at], 0)] as const);
    const ends = [rolls.filter(([r]) => r < 0.49), rolls.filter(([r]) => r > 0.56), rolls.filter(([r]) => r > 0.495 && r < 0.555)];
    expect(ends.map((some) => some.length > 3)).toEqual([true, true, true]);
    expect(new Set(ends[0]!.map(([, f]) => f))).toEqual(new Set([0]));
    expect(new Set(ends[1]!.map(([, f]) => f))).toEqual(new Set([1]));
    for (const [, f] of ends[2]!) expect(f > 0 && f < 1).toBe(true);
  });

  it("mirrors 8% straight down and 60% more at a grazing look on stone, of which it holds 36%; 19% and 78% in water", () => {
    for (const water of [0, 0.5, 1]) for (const down of [0, 0.02, 0.1, 0.5, 1]) expect(last.call("wetShare", [water, down]).value).toBeCloseTo(share(water, down), 9);
    expect([[0, 1], [0, 0], [1, 1], [1, 0]].map(([w, d]) => last.call("wetShare", [w!, d!]).value)).toEqual([0.08 * 0.36, 0.68 * 0.36, 0.19, 0.97].map((v) => near(v)));
  });

  it("is cut across in bands that look one size from everywhere, from 6 cm to 8 m", () => {
    for (const at of PLACES.slice(0, 60)) for (const [away, high] of [[0.5, 1.6], [3, 1.6], [12, 1.6], [12, 0.2], [2, 0.2], [1.2, 0.1], [25, 1.6], [60, 1.6], [90, 20]] as const) expect(num("wetBand", [...at], away, high)).toBeCloseTo(band(at, away, high), 6);
  });
});

describe("the light of the picture", () => {
  it("is as many times brighter than the screen's as it nears white, and goes back over 0.6 so that it keeps its hue", () => {
    for (const c of [[0.2, 0.1, 0.05], [0.9, 0.3, 0.5], [1, 1, 1], [1.2, 0.4, 0]]) expect(vec("wetLight", [c])).toEqual(light(c).map((v) => near(v)));
    expect(vec("wetLight", [[1, 0, 0]])[0]).toBeCloseTo(1 / 0.38, 6);
    for (const c of [[0.1, 0.02, 0.3], [0.59, 0.1, 0.2], [0.61, 0.1, 0.2], [0.8, 0.3, 0.5], [5, 1, 2]]) expect(vec("wetScreen", [c])).toEqual(screen(c).map((v) => near(v)));
    expect(vec("wetScreen", [[50, 50, 50]])[0]).toBeCloseTo(1, 6);
  });

  it("is carried in eight bits up to seven times white", () => {
    for (const x of [0, 0.01, 1, 6.9]) expect(vec("wetUnpack", [vec("wetPack", [[x, x, x]])])[0]).toBeCloseTo(x, 6);
    expect(vec("wetPack", [[7, 7, 7]])).toEqual([near(1), near(1), near(1)]);
  });
});

describe("the small picture the march reads", () => {
  /** What the first pass makes of a picture, and where it reads it, in pixels from its own middle. */
  const small = (picture: (x: number, y: number) => number[], mark: (x: number, y: number) => number = () => 1) => {
    const at: number[][] = [];
    const read = (_: Value, uv: Value): Value => {
      const [x, y] = [((uv as number[])[0]! - 0.4) * 640, ((uv as number[])[1]! - 0.3) * 360] as const;
      at.push([x, y]);
      return [...picture(x, y), mark(x, y)];
    };
    const out = glslProgram(WET_SMALL_FRAGMENT, [], { texture2D: read }).call("main", [], { gl_FragColor: [0, 0, 0, 0], textureSampler: "picture", vUV: [0.4, 0.3], texel: [1 / 640, 1 / 360] } as unknown as Record<string, Value>).out["gl_FragColor"] as number[];
    return { out, at };
  };

  it("is as bright as the picture itself", () => {
    for (const c of [[0.2, 0.1, 0.05], [0.9, 0.3, 0.5], [1, 1, 1]]) expect(small(() => c).out).toEqual([...packed(light(c)).map((v) => near(v)), 1]);
  });

  it("is the mean light of the four corners round a pixel, each one off its middle", () => {
    const of = (x: number, y: number): number[] => [x > 0 ? 0.9 : 0.2, y > 0 ? 0.8 : 0.1, x * y > 0 ? 0.7 : 0.3];
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
    const { out, at } = small(of);
    expect(at).toHaveLength(4);
    expect(at).toEqual(expect.arrayContaining(corners.map(([x, y]) => [near(x), near(y)])));
    const mean = [0, 1, 2].map((i) => corners.reduce((s, [x, y]) => s + light(of(x, y))[i]! / 4, 0));
    expect(out).toEqual([...packed(mean).map((v) => near(v)), 1]);
  });

  it("leaves a drop of the rain out over the wet ground: neither the brightest nor the darkest of the four, where three of them are ground", () => {
    const drop = (x: number, y: number): number[] => (x > 0 && y > 0 ? [0.9, 0.9, 0.9] : x > 0 ? [0.05, 0.05, 0.05] : y > 0 ? [0.3, 0.3, 0.3] : [0.2, 0.2, 0.2]);
    const [lit, , a, b] = [0.9, 0.05, 0.3, 0.2].map((v) => light([v, v, v])[0]!) as [number, number, number, number];
    const all = (lit + light([0.05, 0.05, 0.05])[0]! + a + b) / 4;
    for (const mark of [WET_MARK.stone, WET_MARK.rim, WET_MARK.water]) {
      expect(small(drop, () => mark).out[0]).toBeCloseTo(packed([(a + b) / 2])[0]!, 6);
      // A wall's foot is in one of them, and in two.
      expect(small(drop, (x, y) => (x > 0 && y > 0 ? 1 : mark)).out[0]).toBeCloseTo(packed([(a + b) / 2])[0]!, 6);
      expect(small(drop, (x) => (x > 0 ? 1 : mark)).out[0]).toBeCloseTo(packed([all])[0]!, 6);
    }
    for (const other of [1, ...Object.values(INK_MARK), ...Object.values(PAINT_MARK)]) expect(small(drop, () => other).out[0], String(other)).toBeCloseTo(packed([all])[0]!, 6);
  });
});

describe("what glows in the street by night", () => {
  it("is 76% of the light itself, clearer than it is, from 0.5 on; under 0.14 a thing is 20% of itself in the night's violet", () => {
    for (const c of [[0.13, 0.01, 0.02], [0.15, 0.01, 0.02], [0.3, 0.05, 0.1], [0.49, 0.1, 0.1], [0.51, 0.1, 0.1], [2, 0.3, 0.9], [0.1, 0.1, 0.1], [0.4, 0.4, 0.4], [0.5, 0.42, 0.45], [1.5, 1.5, 1.5], [1.7, 1.1, 1.3]]) expect(vec("wetGlow", [c]), c.join()).toEqual(glow(c).map((v) => near(v)));
    const dark = [0.13, 0.01, 0.02];
    expect(vec("wetGlow", [dark])).toEqual(hue("#523a6a").map((v) => near(v * 0.2 * dot(dark, EYES))));
    // Red alone, over the second: 1.36 times as far from its grey.
    const [r] = vec("wetGlow", [[1, 0, 0]]) as [number];
    expect(r).toBeCloseTo(0.76 * (0.2126 + 1.36 * (1 - 0.2126)), 6);
  });

  it("is of a grey thing 32% of that, and only where it is 3.2 times as bright", () => {
    expect(vec("wetGlow", [[1.61, 1.61, 1.61]])[1]).toBeCloseTo(0.76 * 0.32 * 1.61, 6);
    const grey = (x: number): number => vec("wetGlow", [[x, x, x]])[1]! / x;
    expect(grey(0.44)).toBeCloseTo(0.2 * hue("#523a6a")[1]!, 6);
    expect(grey(0.47)).toBeGreaterThan(grey(0.44));
    expect(grey(1.55)).toBeLessThan(0.76 * 0.32);
  });
});

describe("the light of the grid along a mirrored ray", () => {
  const along = (p: number[], r: number[]): number[] => (read = [], vec("wetGrid", [p, r], trace, { neonField: 0 }));

  it("is read six times, from 1.6 m to 20 m of its way", () => {
    held = () => [0, 0, 0, 0];
    along([10, 1, -20], [0.6, 0, 0.8]);
    expect(read).toEqual([1.6, 3.4, 6, 9.5, 14, 20].map((t) => [near((10 + 0.6 * t) / 256, 4), near(1 / 40), near((-20 + 0.8 * t) / 256, 4)]));
  });

  it("is each reading over the metres round it, in its own colour, 0.38 at the most", () => {
    const wide = [1.7, 2.2, 3.05, 4, 5.25, 7];
    for (const strong of [0.05, 0.4, 3]) {
      const sum = [0, 0, 0];
      const c = [strong, 0.3 * strong, 0.6 * strong];
      held = ([x]) => { const k = 1 + 20 * x!; return [...c.map((v) => Math.sqrt((v * k) / 12)), Math.sqrt((strong * k) / 12)]; };
      [1.6, 3.4, 6, 9.5, 14, 20].forEach((t, i) => { const k = 1 + (20 * t) / 256; c.forEach((v, j) => (sum[j]! += (v * k * wide[i]! * strong * k) / (0.4 + strong * k))); });
      const its = sum.map((v) => 0.075 * v);
      expect(along([0, 0, 0], [1, 0, 0])).toEqual(its.map((v) => near(v / (1 + Math.max(...its) / 0.38), 5)));
    }
  });
});

describe("the circle of a lamp's light", () => {
  it("is 2.25 m wide without a rim, going out from 1.35 m on, of a lamp that hangs higher than 3 m and wholly from 3.4", () => {
    for (const d of [0, 0.7, 1.34, 1.36, 1.5, 1.8, 2, 2.2, 2.24, 2.26, 3]) for (const under of [2.9, 3.1, 3.3, 3.5, 6]) expect(last.call("wetCircle", [d, under]).value).toBeCloseTo(circle(d, under), 9);
    const at = (d: number, under = 6): number => last.call("wetCircle", [d, under]).value as number;
    expect([at(0), at(1.35), at(1.8), at(2.25), at(0, 2.99), at(0, 3.41)]).toEqual([1, 0.7, 0.35, 0, 0, 1].map((v) => near(v)));
    // Nowhere does it fall by more than an eighth of it in ten centimetres: the brown disc with a rim is gone.
    for (let d = 0; d < 2.4; d += 0.05) expect(at(d) - at(d + 0.1)).toBeLessThan(0.125);
  });

  it("lifts the stone by 0.075 in the lamp's amber, of which it takes 80%, and leaves what already shines there", () => {
    for (const c of [[0.1, 0.05, 0.2], [0.24, 0.24, 0.24], [0.3, 0.45, 0.6], [0.9, 0.6, 0.7]]) for (const on of [0, 0.3, 0.7, 0.8, 1]) expect(vec("wetLit", [c, on], last)).toEqual(inCircle(c, on).map((v) => near(v)));
    const stone = [0.1, 0.05, 0.2];
    expect(dot(vec("wetLit", [stone, 1], last), EYES) - dot(stone, EYES)).toBeCloseTo(0.075, 6);
  });
});

describe("the mark of the wet ground in the scene's alpha", () => {
  it("is told apart from the ink's and the brush's, and from each other, half a step round it", () => {
    const of = (byte: number): number => num("wetMark", byte / 255);
    expect([248, 244.5, 241].map(of)).toEqual([0, 0.5, 1]);
    for (const [byte, its] of [[248, 0], [244.5, 0.5], [241, 1]] as const) for (const off of [-1.7, 1.7]) expect(of(byte + off)).toBe(its);
    expect([249.8, 239.2].map(of)).toEqual([-1, -1]);
    for (const other of [1, ...Object.values(INK_MARK), ...Object.values(PAINT_MARK)]) expect(num("wetMark", other), String(other)).toBe(-1);
    // The water is the farthest down: half of it and half of something solid reads as less wet, never as more.
    expect(WET_MARK.water < WET_MARK.rim && WET_MARK.rim < WET_MARK.stone).toBe(true);
  });
});
