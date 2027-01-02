import { describe, expect, it } from "vitest";
import { NEON_FIELD } from "../src/npr/neon-field";
import { WET_BEYOND_GLSL, WET_LANTERNS, WET_LANTERNS_GLSL, wetFrontGlsl } from "../src/npr/wet-beyond";
import { wetTraceFragment } from "../src/npr/wet-mirror";
import { LANTERN_COLORS } from "../src/renderer/mapcity/lantern-lines";
import { functionText, glslProgram } from "./glsl-functions";
import { ease, mix, noise } from "./wet-look";
import { WATER, type WetScene, traced } from "./wet-scene";

/** What the wet street mirrors past the top of the picture (ADR-0143, G-2152): the shader's own GLSL against the accepted numbers worked out by hand. */

const LIT = LANTERN_COLORS.map((hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2));
const close = (c: readonly number[], digits = 4) => c.map((x) => expect.closeTo(x, digits));
const hash = (x: number, y: number): number => noise(x, y);
const fract = (x: number): number => x - Math.floor(x);
type V3 = readonly [number, number, number];

describe("the lanterns' colours in the wet street", () => {
  const glsl = glslProgram(WET_LANTERNS_GLSL);
  it("are those of the lanterns on the cables", () => {
    expect(WET_LANTERNS).toEqual(LANTERN_COLORS);
  });

  it("are drawn alike often, a fifth each", () => {
    [0, 0.199, 0.201, 0.399, 0.401, 0.599, 0.601, 0.799, 0.801, 0.999].forEach((roll, i) => expect(glsl.call("anyLantern", [roll]).value, `${roll}`).toEqual(close(LIT[i >> 1]!)));
  });

  it("have for a light the one nearest to its hue, however bright it is", () => {
    for (const c of LIT) for (const much of [0.01, 1, 9]) expect(glsl.call("nearLantern", [c.map((x) => x * much)]).value).toEqual(close(c));
    // A shop's blue and a green sign: turquoise; a rose one: magenta; a plain red one: vermilion.
    for (const [light, its] of [[[0, 0.3, 1], 2], [[0, 1, 0.4], 2], [[1, 0, 0.5], 1], [[1, 0.06, 0], 3], [[0.5, 0, 1], 4], [[1, 0.6, 0], 0]] as const) expect(glsl.call("nearLantern", [[...light]]).value, `${light}`).toEqual(close(LIT[its]!));
  });
});

describe("the strokes of what hangs past the picture's top", () => {
  /** The grid's light at a place of the world, as its texture holds it. */
  let even = false;
  const light = ([x, y, z]: V3): V3 => even ? [0.19, 0.1, 0.05] : [0.1 + 0.09 * Math.sin(x), 0.08 + 0.05 * Math.sin(z * 0.7), 0.05 + 0.006 * y];
  let under: (at: readonly number[]) => number = () => 1;
  const glsl = glslProgram(functionText(wetTraceFragment("high", true), "float wetHash(") + WET_BEYOND_GLSL, [], {
    texture2D: (_, at) => [under(at as number[])],
    texture: (_, at) => [...light([(at as number[])[0]! * 256, (at as number[])[1]! * 40, (at as number[])[2]! * 256])],
  });
  interface At { readonly p: V3; readonly r: V3; readonly turn: number; readonly down: number; readonly roll: number; readonly fine: number; readonly uv: readonly [number, number]; readonly hung?: (at: readonly number[]) => number }
  const drawn = (a: At): number[] => { under = a.hung ?? (() => 1); return glsl.call("wetBeyond", [[...a.p], [...a.r], [Math.cos(a.turn), Math.sin(a.turn)], a.down, a.roll, a.fine], { vUV: [...a.uv], neonField: 0, neonHung: 0 }).value as number[]; };
  /** By hand: 136 strokes round the eye, 5.3 to 9 one behind another, each of its own width, colour and strength. */
  const hand = ({ p, r, turn, down, roll, fine, uv: [u, v], hung = () => 1 }: At): number[] => {
    const across = (turn * 136) / (2 * Math.PI);
    const i = ((Math.floor(across) % 136) + 136) % 136;
    const its = hash(i, 3);
    const along = down * mix(5.3, 9, its) + 31 * its;
    const j = Math.floor(along);
    const own = [hash(i, j + 17), hash(i + 211, j + 59), hash(i + 401, j + 103)] as const;
    const aside = ease(0, 0.2, Math.min(u, 1 - u));
    const wide = mix(0.28, 0.54, own[2]) * mix(0.62, 1, aside);
    const body = ease(0, 0.24, wide - Math.abs(fract(across) - 0.5) + (fine - 0.5) * 0.12) * ease(0, 0.38, Math.min(along - j, 1 - along + j));
    const feet = 1 + 0.7 * (1 - ease(0.16, 0.3, Math.abs(u - 0.5))) * (1 - ease(0.3, 0.45, v));
    const much = body * ease(0.1, 1, own[0]) * (0.7 + 0.5 * roll) * mix(0.55, 1, aside) * feet;
    const far = mix(5.2, 8, fract(own[0] * 7)) / r[1];
    const known = hung([(p[0] + r[0] * far) / 256, (p[2] + r[2] * far) / 256]) * (1 - ease(96, 112, far * Math.hypot(r[0], r[2])));
    const c = light([p[0] + r[0] * far + (own[1] - 0.5) * 13, p[1] + r[1] * far, p[2] + r[2] * far + (own[2] - 0.5) * 13]).map((x) => x * x * 12);
    const [top, grey] = [Math.max(...c), 0.9 * Math.min(...c)];
    const pick = fract(own[1] * 13);
    const near = LIT.map((l) => l.reduce((s, x, k) => s + x * (c[k]! - grey), 0) / Math.hypot(...l));
    const lantern = pick < 0.35 ? LIT[near.indexOf(Math.max(...near))]! : LIT[Math.floor(((pick - 0.35) / 0.65) * 5)]!;
    return lantern.map((x) => (x * much * known * 3.3 * (top - grey)) / (top + 0.05));
  };
  const PLACES: At[] = Array.from({ length: 900 }, (_, i) => {
    const q = (k: number) => hash(i + 7, k * 13 + 5);
    const [turn, down] = [(q(1) - 0.5) * 6.28, 0.15 + 0.8 * q(2)];
    return { p: [20 * q(3), 0.1, 20 * q(4)], r: [Math.cos(turn) * (1 - down), down, Math.sin(turn) * (1 - down)], turn, down, roll: q(5), fine: q(6), uv: [q(7), q(8) * 0.6] };
  });

  it("are as they were accepted: as wide, as long, as ragged, as strong and of the same colours everywhere", () => {
    const all = PLACES.map(hand);
    // The shader holds its numbers to six digits.
    PLACES.forEach((at, i) => drawn(at).forEach((x, k) => expect(Math.abs(x - all[i]![k]!), `${i}: ${x}, ${all[i]![k]}`).toBeLessThan(0.001 + 0.01 * all[i]![k]!)));
    expect(all.filter((c) => Math.max(...c) > 0.3).length).toBeGreaterThan(100);
    expect(all.filter((c) => Math.max(...c) === 0).length).toBeGreaterThan(100);
  });

  it("are only where the mirrored ray goes through what hangs, by how far it is under it", () => {
    const there = PLACES.map((at) => ({ ...at, hung: ([x, z]: readonly number[]) => ease(0, 30, x! * 256) * ease(-10, 5, z! * 256) }));
    const all = there.map(hand);
    there.forEach((at, i) => drawn(at).forEach((x, k) => expect(Math.abs(x - all[i]![k]!), `${i}`).toBeLessThan(0.002 + 0.02 * all[i]![k]!)));
    expect(all.filter((c, i) => Math.max(...c) < 0.5 * Math.max(...hand(PLACES[i]!))).length).toBeGreaterThan(100);
    for (const at of PLACES) expect(drawn({ ...at, hung: () => 0 })).toEqual([0, 0, 0]);
  });

  it("are as far as the grid is known and no farther: none past 112 m, where it holds another street", () => {
    expect(NEON_FIELD.fade).toEqual([96, 112]);
    // So far off a hair aside another lantern may be the nearest: an even light has one everywhere.
    even = true;
    /** The same strokes through what hangs at 8 m and lower so far off at the most. */
    const at = (far: number) => PLACES.map((a): At => {
      const rise = 8 / Math.hypot(far, 8);
      return { ...a, r: [Math.cos(a.turn) * Math.sqrt(1 - rise * rise), rise, Math.sin(a.turn) * Math.sqrt(1 - rise * rise)] };
    });
    for (const far of [95, 105, 130]) for (const a of at(far)) drawn(a).forEach((x, k) => expect(Math.abs(x - hand(a)[k]!), `${far}`).toBeLessThan(0.002 + 0.02 * hand(a)[k]!));
    // The lowest of them hangs at 5.2 m.
    for (const a of at((112.5 * 8) / 5.2)) expect(drawn(a)).toEqual([0, 0, 0]);
    expect(at(95).filter((a) => Math.max(...drawn(a)) > 0.3).length).toBeGreaterThan(50);
    even = false;
  });

  it("are half of one colour at the most under lanterns all alike", () => {
    const amber = glslProgram(functionText(wetTraceFragment("high", true), "float wetHash(") + WET_BEYOND_GLSL, [], { texture: () => [0.5, 0.3, 0.05], texture2D: () => [1] });
    const shares = LIT.map(() => 0);
    let sum = 0;
    for (const { uv, ...a } of PLACES) {
      const c = amber.call("wetBeyond", [[...a.p], [...a.r], [Math.cos(a.turn), Math.sin(a.turn)], a.down, a.roll, a.fine], { vUV: [...uv], neonField: 0, neonHung: 0 }).value as number[];
      const top = Math.max(...c);
      if (top === 0) continue;
      shares[LIT.findIndex((l) => l.every((x, k) => Math.abs(x / Math.max(...l) - c[k]! / top) < 1e-4))]!++;
      sum++;
    }
    expect(shares[0]! / sum).toBeLessThan(0.52);
    expect(shares[0]! / sum).toBeGreaterThan(0.4);
    for (const s of shares.slice(1)) expect(s / sum).toBeGreaterThan(0.08);
  });
});

describe("a front met past the picture's top", () => {
  /** How sure it is of it: the ray leaves the picture at `out` across, and is seen `aside` from there and `over` up where it meets what the edge shows 5 m on; -1: nothing met. */
  const sure = ({ aside = 0, over = 1, out = 0.5, rises = 0.5, on = 1 }: { aside?: number; over?: number; out?: number; rises?: number; on?: number }): number => {
    let n = 0;
    return glslProgram(`float sureOf(vec2 leaves, vec3 at, vec3 rv, vec3 r) {\n  float hit = -1.0;\n  vec2 uv = vec2(0.0);\n  float sure = 1.0;\n${wetFrontGlsl(3.3)}  return hit < 0.0 ? -1.0 : sure;\n}`, [], {
      far: () => 5 * on,
      onPicture: () => (n++ === 0 ? [0.4, 0.995] : [0.4 + aside, over]),
    }).call("sureOf", [[out, 0], [0, 0, 0], [0, 0, on], [0, rises, 0]]).value as number;
  };

  it("counts wholly to 0.4% of the picture's width beside where the edge shows it, and not from 2% on, to either side", () => {
    for (const side of [-1, 1]) {
      expect([0, 0.0039].map((x) => sure({ aside: side * x }))).toEqual([1, 1]);
      expect(sure({ aside: side * 0.006 })).toBeCloseTo(1 - ease(0.004, 0.02, 0.006), 6);
      expect(sure({ aside: side * 0.018 })).toBeCloseTo(1 - ease(0.004, 0.02, 0.018), 6);
      expect(sure({ aside: side * 0.0201 })).toBe(0);
    }
  });

  it("counts from 96% up the picture on, and wholly from 99%", () => {
    expect([0.9, 0.959].map((over) => sure({ over }))).toEqual([0, 0]);
    expect(sure({ over: 0.965 })).toBeCloseTo(ease(0.96, 0.99, 0.965), 6);
    expect(sure({ over: 0.985 })).toBeCloseTo(ease(0.96, 0.99, 0.985), 6);
    expect([0.991, 1.2].map((over) => sure({ over }))).toEqual([1, 1]);
  });

  it("is met up to 3.3 m over the street, by a ray that goes away from the eye and out within the picture's width", () => {
    expect([0.65, 0.67].map((rises) => sure({ rises }))).toEqual([1, -1]);
    expect([0.011, 0.009].map((on) => sure({ on }))).toEqual([1, -1]);
    expect([0, 0.001, 0.999, 1].map((out) => sure({ out }))).toEqual([-1, 1, 1, -1]);
  });
});

describe("the strokes of an eye that looks down steeply", () => {
  it("are all there to 32 degrees, fewer and fewer from there and none from 48 on, where they stood round its feet as a firework", () => {
    const glsl = glslProgram(WET_BEYOND_GLSL);
    const much = (deg: number) => glsl.call("wetStrokes", [Math.sin((deg * Math.PI) / 180)]).value as number;
    expect([-30, 0, 14, 22, 30, 31.9].map(much)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(much(33.5)).toBeLessThan(0.995);
    expect(much(40)).toBeCloseTo(1 - ease(0.53, 0.74, Math.sin((40 * Math.PI) / 180)), 5);
    expect(much(46.5)).toBeGreaterThan(0.001);
    expect([47.8, 50, 60, 90].map(much)).toEqual([0, 0, 0, 0]);
  });
});

describe("the shader's numbers", () => {
  it("are all floats: a whole one without its point does not compile among them", () => {
    for (const glsl of [WET_BEYOND_GLSL, wetFrontGlsl(3)]) expect(glsl.replace(/\/\/.*/g, "").match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });
});

describe("the wet street of an eye that looks down", () => {
  const scene = (night: number, grid: boolean, wall = false): WetScene => ({ boxes: wall ? [{ lo: [-90, 0, 12], hi: [90, 2.4, 13], color: [1, 0.1, 0.4] }] : [], down: wall ? 0 : 0.4, mark: () => WATER, stone: [0, 0, 0], sky: [0, 0, 0, night], ...(grid ? { grid: () => [0.5, 0.3, 0.05, 0] } : {}) });
  const places = Array.from({ length: 80 }, (_, i) => [0.1 + 0.01 * i, 0.05 + 0.03 * (i % 10)] as const);
  const most = (s: WetScene) => Math.max(...places.map((at) => Math.max(...traced(s, ...at)!)));

  it("has the strokes at night, half of them by half of it, none by day and none without the grid", () => {
    expect(most(scene(1, true))).toBeGreaterThan(0.5);
    // The air's own light is there in both, by the night as well.
    places.forEach((at) => expect(traced(scene(0.5, true), ...at)).toEqual(close(traced(scene(1, true), ...at)!.map((x) => x / 2), 5)));
    expect(most(scene(0, true))).toBe(0);
    expect(most(scene(1, false))).toBe(0);
  });

  it("has them by what hangs there and by the camera, not the pixel: none without lanterns, half under half, none at 50 degrees", () => {
    const s = scene(1, true);
    const air = places.map((at) => traced({ ...s, hung: () => 0 }, ...at)!);
    const strokes = (of: WetScene) => places.map((at, i) => traced(of, ...at)!.map((x, k) => x - air[i]![k]!));
    const whole = strokes(s);
    expect(Math.max(...whole.flat())).toBeGreaterThan(0.5);
    strokes({ ...s, hung: () => 0.5 }).forEach((c, i) => expect(c).toEqual(close(whole[i]!.map((x) => x / 2), 4)));
    const steep = (hung: number): WetScene => ({ ...s, down: (50 * Math.PI) / 180, hung: () => hung });
    for (const at of places) expect(traced(steep(1), ...at)).toEqual(traced(steep(0), ...at));
  });

  it("has none of them where the picture holds what is mirrored", () => {
    // A lit wall of 2.4 m all over the street, seen whole.
    for (const u of [0.2, 0.5, 0.8]) expect(traced(scene(1, true, true), u, 0.37)).toEqual(close(traced(scene(1, false, true), u, 0.37)!, 3));
  });

  it("has nothing of a wall seen aslant where the edge of the picture does not show what the ray meets, and all of it where the picture does", () => {
    // Three metres to the left and along the street: past the top its light lay in slanting shreds before the eye.
    const aslant: WetScene = { ...scene(1, false), boxes: [{ lo: [-3.2, 0, 3], hi: [-3, 3, 60], color: [1, 0.1, 0.4] }] };
    for (const v of [0.1, 0.15]) expect(Math.max(...traced(aslant, 0.25, v)!), `${v}`).toBeLessThan(0.01);
    expect(Math.max(...traced(aslant, 0.25, 0.4)!)).toBeGreaterThan(1);
  });
});
