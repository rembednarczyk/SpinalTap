import { describe, expect, it } from "vitest";
import { filmed } from "../src/npr/film-curve";
import { OUTLINE_MARK, PAINT, PAINT_FROM, type PaintProgram, paintFragment, paintScale, paintTaps } from "../src/npr/paint-look";
import { INK_MARK, PAINTED_INK_GLSL } from "../src/npr/painted-ink";
import type { RenderQuality } from "../src/npr/quality";
import { type GlslProgram, type Value, glslProgram } from "./glsl-functions";

/** The brush of ADR-0143 P1d-1 on pictures made up here, a pixel at a time on the CPU. */

type Pixel = readonly [number, number, number, number];
type Picture = (x: number, y: number) => Pixel;
const SIZE = 64;
/** The brush's radius in the pixels of these pictures. */
const REACH = 4;

/** The colour of the middle pixel after the pass, how often it looked at the picture, and how far. */
const paint = (picture: Picture, { quality = "high", depth = null, keepMarks = true, much = 1 }: { quality?: RenderQuality; depth?: number | null; keepMarks?: boolean; much?: number } = {}) => {
  const seen: number[] = [];
  const texture2D = (sampler: Value, uv: Value): Value => {
    if (sampler === 2) return [depth as number, 0, 0, 1];
    const [u, v] = uv as [number, number];
    const [x, y] = [Math.floor(u * SIZE), Math.floor(v * SIZE)];
    seen.push(Math.hypot(u * SIZE - SIZE / 2 - 0.5, v * SIZE - SIZE / 2 - 0.5));
    return [...picture(x - SIZE / 2, y - SIZE / 2)];
  };
  const spec: PaintProgram = { quality, depth: depth !== null, keepMarks };
  const program: GlslProgram = glslProgram(paintFragment(spec), [], { texture2D });
  const at = (SIZE / 2 + 0.5) / SIZE;
  const globals = { vUV: [at, at], textureSampler: 1, depthSampler: 2, paint: [REACH / SIZE, REACH / SIZE, much], gl_FragColor: [0, 0, 0, 0] };
  const out = program.call("main", [], globals).out["gl_FragColor"] as number[];
  return { out, looks: seen.length, reach: Math.max(...seen) };
};
const film = (r: number, g = r, b = r) => [...filmed([r, g, b])];
const near = (got: readonly number[], want: readonly number[], digits = 4) => want.forEach((x, i) => expect(got[i]).toBeCloseTo(x, digits));
/** The same grain for the same pixel, -1..1. */
const grain = (x: number, y: number) => (((x * 7349 + y * 9151) % 17) + 17) % 17 / 8 - 1;

describe("the brush", () => {
  it("leaves an even wall as it is, in the film's colour", () => {
    near(paint(() => [0.3, 0.25, 0.4, 1]).out, film(0.3, 0.25, 0.4));
  });

  it("runs a rough surface together into one dab", () => {
    const rough: Picture = (x, y) => [0.3 + 0.03 * grain(x, y), 0.3 + 0.03 * grain(x, y), 0.3 + 0.03 * grain(x, y), 1];
    const own = Math.abs((rough(0, 0)[0] as number) - 0.3);
    expect(own).toBeGreaterThan(0.02);
    const got = paint(rough).out[0] as number;
    const flat = film(0.3)[0] as number;
    expect(Math.abs(got - flat)).toBeLessThan(0.012);
  });

  it("keeps an edge an edge: a pixel by it takes its own side alone", () => {
    const edge: Picture = (x) => (x >= -1 ? [0.5, 0.5, 0.5, 1] : [0.15, 0.15, 0.15, 1]);
    expect(paint(edge).out[0]).toBeCloseTo(film(0.5)[0] as number, 2);
    const over: Picture = (x) => (x >= 1 ? [0.5, 0.5, 0.5, 1] : [0.15, 0.15, 0.15, 1]);
    expect(paint(over).out[0]).toBeCloseTo(film(0.15)[0] as number, 2);
  });

  it("takes a sector with a slight spread in part: the edge number, from both sides", () => {
    // Half the picture is brighter by `by`: how much of it the middle pixel takes.
    const share = (by: number) => {
      const got = paint((x) => (x >= 1 ? [0.4 + by, 0.4 + by, 0.4 + by, 1] : [0.4, 0.4, 0.4, 1])).out[0] as number;
      return (got - (film(0.4)[0] as number)) / ((film(0.4 + by)[0] as number) - (film(0.4)[0] as number));
    };
    expect(share(0.04)).toBeGreaterThan(0.3);
    expect(share(0.16)).toBeLessThan(0.33);
    expect(share(0.3)).toBeLessThan(0.05);
  });
});

describe("what the brush does not touch", () => {
  const own: Pixel = [0.31, 0.22, 0.4, 0];
  const marked = (alpha: number): Picture => (x, y) => (x === 0 && y === 0 ? [own[0], own[1], own[2], alpha] : [0.8, 0.8, 0.8, 1]);

  it.each([["a character", INK_MARK.figure], ["a door", INK_MARK.firm], ["a light", INK_MARK.glow], ["an outline", OUTLINE_MARK], ["the edge of an outline before the world", 254 / 255]])("%s keeps its own colour to the bit", (_name, alpha) => {
    const { out, looks } = paint(marked(alpha));
    expect(out).toEqual([own[0], own[1], own[2], alpha]);
    expect(looks).toBe(1);
  });

  it("the world beside them is painted, and takes nothing of them", () => {
    expect(PAINT_FROM).toBeLessThan(1);
    expect(paint(marked(1)).looks).toBeGreaterThan(1);
    const beside = (alpha: number): Picture => (x) => (x >= 2 ? [0.42, 0.3, 0.3, alpha] : [0.4, 0.3, 0.3, 1]);
    near(paint(beside(INK_MARK.figure)).out, film(0.4, 0.3, 0.3));
    near(paint(beside(254 / 255)).out, film(0.4, 0.3, 0.3));
    expect(paint(beside(1)).out[0]).toBeGreaterThan((film(0.4, 0.3, 0.3)[0] as number) + 0.003);
  });

  it("the scanner's picture, as far as the scanner is on", () => {
    const wall: Picture = () => [0.4, 0.3, 0.2, 1];
    expect(paint(wall, { much: 0 }).out).toEqual([0.4, 0.3, 0.2, 1]);
    expect(paint(wall, { much: 0 }).looks).toBe(1);
    near(paint(wall, { much: 0.5 }).out, film(0.4, 0.3, 0.2).map((x, i) => (x + ([0.4, 0.3, 0.2][i] as number)) / 2));
  });

  it("hands the marks on to the ink, and without it leaves a solid picture", () => {
    expect(paint(marked(INK_MARK.figure)).out[3]).toBe(INK_MARK.figure);
    expect(paint(marked(INK_MARK.figure), { keepMarks: false }).out[3]).toBe(1);
  });

  it("an outline reads to the ink as the world did, alone and mixed with anything by the multisampling", () => {
    const ink = glslProgram(PAINTED_INK_GLSL);
    const kind = (alpha: number) => ink.call("inkKind", [Math.round(alpha * 255) / 255]).value;
    for (const other of [1, INK_MARK.figure, INK_MARK.firm, INK_MARK.glow]) for (const share of [0.25, 0.5, 0.75, 1]) expect(kind(OUTLINE_MARK * share + other * (1 - share)), `${other} ${share}`).toBe(kind(share + other * (1 - share)));
  });
});

describe("its size and its cost", () => {
  it("looks 48 times round a pixel on High, 32 on Medium and 16 on Low", () => {
    const wall: Picture = () => [0.4, 0.3, 0.2, 1];
    expect((["high", "medium", "low"] as const).map((quality) => paint(wall, { quality }).looks)).toEqual([49, 33, 17]);
  });

  it("reaches as far as it is told, and spreads its samples over the area", () => {
    const wall: Picture = () => [0.4, 0.3, 0.2, 1];
    for (const quality of ["high", "medium", "low"] as const) expect(paint(wall, { quality }).reach).toBeCloseTo(REACH, 3);
    for (const taps of [2, 4, 6]) paintTaps(taps).forEach(([x, y], i) => expect(Math.hypot(x, y)).toBeCloseTo(Math.sqrt((i + 1) / taps), 9));
    // All of a sector's samples lie in its eighth of the turn, or the sectors would run into each other.
    for (const [x, y] of paintTaps(6)) expect(Math.abs(Math.atan2(y, x))).toBeLessThan(Math.PI / 4);
  });

  it("draws finer far off, and on the sky as on what is farthest", () => {
    const wall: Picture = () => [0.4, 0.3, 0.2, 1];
    const reach = (depth: number) => paint(wall, { depth }).reach / REACH;
    const [from, to, least] = PAINT.far;
    expect(reach(from * 0.9)).toBeCloseTo(1, 3);
    expect(reach(from * 1.5)).toBeLessThan(0.999);
    expect(reach((from + to) / 2)).toBeCloseTo((1 + least) / 2, 3);
    expect(reach(to * 0.9)).toBeGreaterThan(least + 0.003);
    expect(reach(to * 1.1)).toBeCloseTo(least, 3);
    expect(reach(0)).toBeCloseTo(least, 3);
  });

  it("is as broad as the vision's on its picture, and follows the picture's size", () => {
    expect(paintScale(1280, 720)).toBeCloseTo(1.4, 6);
    expect(paintScale(2560, 1440)).toBeCloseTo(2.8, 6);
    // A phone held upright: by its width, a little finer.
    expect(paintScale(720, 1280)).toBeCloseTo(0.95, 6);
    // Just under and just over the least.
    expect(paintScale(640, 280)).toBe(0.55);
    expect(paintScale(640, 290)).toBeCloseTo((290 * 1.4) / 720, 6);
  });
});
