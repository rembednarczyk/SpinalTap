import { describe, expect, it } from "vitest";
import { filmShade, filmed } from "../src/npr/film-curve";
import { PAINT, PAINT_MARK, PAINT_READ, type PaintProgram, paintFragment, paintScale, paintTaps } from "../src/npr/paint-look";
import { INK_MARK, PAINTED_INK_GLSL } from "../src/npr/painted-ink";
import type { RenderQuality } from "../src/npr/quality";
import { type GlslProgram, type Value, glslProgram } from "./glsl-functions";

/** The brush of ADR-0143 P1d-1 on pictures made up here, a pixel at a time on the CPU. */

const TONE = filmShade("#433658");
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
  const globals = { vUV: [at, at], textureSampler: 1, depthSampler: 2, paint: [REACH / SIZE, REACH / SIZE, much], filmTone: [...TONE], gl_FragColor: [0, 0, 0, 0] };
  const out = program.call("main", [], globals).out["gl_FragColor"] as number[];
  return { out, looks: seen.length, reach: Math.max(...seen) };
};
/** The pass's colour in the middle of the picture, where the rim takes nothing. */
const film = (r: number, g = r, b = r) => [...filmed([r, g, b], TONE)];
const near = (got: readonly number[], want: readonly number[], digits = 4) => want.forEach((x, i) => expect(got[i]).toBeCloseTo(x, digits));
/** The same grain for the same pixel, -1..1. */
const grain = (x: number, y: number) => (((x * 7349 + y * 9151) % 17) + 17) % 17 / 8 - 1;

describe("the brush", () => {
  it("leaves an even wall as it is, in the film's colour", () => {
    near(paint(() => [0.3, 0.25, 0.4, 1]).out, film(0.3, 0.25, 0.4));
  });

  it("darkens the picture's rim, but for the marked things there", () => {
    const at = (vUV: readonly number[], alpha: number) => {
      const program = glslProgram(paintFragment({ quality: "low", depth: false, keepMarks: true }), [], { texture2D: () => [0.4, 0.4, 0.4, alpha] });
      return program.call("main", [], { vUV: [...vUV], textureSampler: 1, paint: [0.01, 0.01, 1], filmTone: [...TONE], gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as number[];
    };
    expect(at([0.98, 0.98], 1)[0]).toBeLessThan(0.85 * (at([0.5, 0.5], 1)[0] as number));
    expect(at([0.98, 0.98], INK_MARK.figure)[0]).toBe(0.4);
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

  it("takes the roughest sectors alike, or the least rough of them would be a dab with a hard edge", () => {
    // Black and white squares on the left, grey and white ones on the right: every sector is far too rough.
    const got = paint((x, y) => {
      const v = (Math.floor(x / 2) + Math.floor(y / 2)) & 1 ? 1 : x < 0 ? 0 : 0.5;
      return x === 0 && y === 0 ? [0.6, 0.6, 0.6, 1] : [v, v, v, 1];
    }).out[0] as number;
    // With three times the least weight 0.699, with half of it over 0.73, with none 0.772.
    expect(got).toBeGreaterThan(0.704);
    expect(got).toBeLessThan(0.722);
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

  it("sees a step in the dark by its share of the light, between two brightnesses", () => {
    const share = (base: number, more: number) => {
      const [lo, hi] = [base, base * (1 + more)];
      const got = paint((x) => (x >= 1 ? [hi, hi, hi, 1] : [lo, lo, lo, 1])).out[0] as number;
      return (got - (film(lo)[0] as number)) / ((film(hi)[0] as number) - (film(lo)[0] as number));
    };
    for (const more of [0.3, 0.4, 0.7]) expect(share(0.07, more), String(more)).toBeCloseTo(share(0.1, more), 1);
    expect(share(0.1, 0.4)).toBeLessThan(0.3);
    expect(share(0.07, 0.7)).toBeLessThan(0.1);
    // Over the second brightness by the plain difference, under the first by no more than there.
    expect(share(0.25, 0.3)).toBeGreaterThan(0.1);
    expect(share(0.25, 0.4)).toBeLessThan(0.06);
    expect(share(0.012, 0.7)).toBeGreaterThan(0.1);
    // The first number: a wall in the deepest shade still has its strokes by their share.
    expect(share(0.035, 0.7)).toBeLessThan(0.1);
  });
});

describe("a line finer than the brush", () => {
  const wall = 0.4;
  const WAYS = { level: (_x: number, y: number) => y, upright: (x: number) => x, rising: (x: number, y: number) => x - y, falling: (x: number, y: number) => x + y } as const;
  type Way = keyof typeof WAYS;
  /** How much of the middle pixel's own colour is left after the brush. */
  const kept = (own: number, picture: Picture, quality: RenderQuality = "high") => ((paint(picture, { quality }).out[0] as number) - (film(wall)[0] as number)) / ((film(own)[0] as number) - (film(wall)[0] as number));
  /** The same of a line a pixel wide. */
  const left = (by: number, { quality = "high", way = "level" }: { quality?: RenderQuality; way?: Way } = {}) => {
    const own = wall * (1 + by);
    return kept(own, (x, y) => (WAYS[way](x, y) === 0 ? [own, own, own, 1] : [wall, wall, wall, 1]), quality);
  };

  it.each(["high", "medium", "low"] as const)("stays on the paint on %s, dark and bright, level, upright and slanting: a cornice's edge, a rail", (quality) => {
    for (const by of [-0.5, -0.32, 0.5]) for (const way of Object.keys(WAYS) as Way[]) expect(left(by, { quality, way }), `${by} ${way}`).toBeGreaterThan(0.97);
  });

  // A line without soft edges goes up in steps: at 15° from an axis a step keeps three quarters of a dark one, the rest all of it.
  it("stays at any slant: every way it can lie has a pair of sectors on its two sides", () => {
    for (const quality of ["high", "medium"] as const) for (const by of [-0.5, 0.5]) for (let turn = 0; turn < 180; turn += 15) {
      const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
      const own = wall * (1 + by);
      expect(kept(own, (x, y) => (Math.abs(x * s - y * c) <= 0.5 ? [own, own, own, 1] : [wall, wall, wall, 1]), quality), `${quality} ${by} ${turn}°`).toBeGreaterThan(0.7);
    }
  });

  it("is one from a share of the light on, seen from both sides", () => {
    // Under the first number the brush takes it, over the second it leaves it, and between them some of it.
    expect(left(-0.1)).toBeLessThan(0.5);
    expect(left(-0.17)).toBeGreaterThan(left(-0.1) + 0.15);
    expect(left(-0.17)).toBeLessThan(0.9);
    expect(left(-0.27)).toBeGreaterThan(0.97);
  });

  it("is no crumb: what ends all round goes into the paint, where the brush looks often enough to tell", () => {
    for (const quality of ["high", "medium"] as const) for (const by of [-0.6, -0.3, 0.5]) for (const size of [1, 2]) {
      const own = wall * (1 + by);
      const crumb: Picture = (x, y) => (x >= 0 && x < size && y >= 0 && y < size ? [own, own, own, 1] : [wall, wall, wall, 1]);
      expect(kept(own, crumb, quality), `${quality} ${by} ${size}`).toBeLessThan(0.5);
      // A line may end, and turn a corner: a window's frame has no gaps there.
      for (const [name, on] of [["end", (x: number, y: number) => y === 0 && x >= 0], ["corner", (x: number, y: number) => (y === 0 && x >= 0) || (x === 0 && y >= 0)]] as const) expect(kept(own, (x, y) => (on(x, y) ? [own, own, own, 1] : [wall, wall, wall, 1]), quality), `${quality} ${by} ${name}`).toBeGreaterThan(0.97);
    }
    // By the share of its difference it has to its own sides, from both sides of both numbers.
    const own = wall * 0.5;
    const along = (share: number) => {
      const side = wall - (wall - own) * (1 - share);
      return kept(own, (x, y) => (x === 0 && y === 0 ? [own, own, own, 1] : Math.abs(y) <= 0.5 * Math.abs(x) ? [side, side, side, 1] : [wall, wall, wall, 1]));
    };
    expect(along(0.6)).toBeGreaterThan(0.95);
    expect(along(0.75)).toBeGreaterThan(0.95);
    expect(along(0.98)).toBeLessThan(0.35);
    expect(along(0.87)).toBeGreaterThan(along(0.98) + 0.1);
    expect(along(0.87)).toBeLessThan(along(0.75) - 0.1);
  });

  it("is not the edge of a broad thing, nor the grain of the dark", () => {
    // By a step in the light the pixel goes with its own side, as before.
    const step1: Picture = (x) => (x >= 0 ? [0.3, 0.3, 0.3, 1] : [0.2, 0.2, 0.2, 1]);
    const rough: Picture = (x, y) => (step1(x, y).slice(0, 3).map((c) => c + 0.02 * grain(x, y)).concat(1) as unknown as Pixel);
    expect(Math.abs((paint(rough).out[0] as number) - (film(0.3)[0] as number))).toBeLessThan(0.02);
    // One step of the target in the black is half of its light and still no line.
    const black: Picture = (_x, y) => (y === 0 ? [1 / 255, 1 / 255, 1 / 255, 1] : [2 / 255, 2 / 255, 2 / 255, 1]);
    const [got, own, dab] = [paint(black).out[0] as number, film(1 / 255)[0] as number, film(2 / 255)[0] as number];
    expect((got - own) / (dab - own)).toBeGreaterThan(0.3);
  });
});

describe("what the brush does not touch", () => {
  const own: Pixel = [0.31, 0.22, 0.4, 0];
  const marked = (alpha: number): Picture => (x, y) => (x === 0 && y === 0 ? [own[0], own[1], own[2], alpha] : [0.8, 0.8, 0.8, 1]);

  it.each([["a character", INK_MARK.figure], ["a door", INK_MARK.firm], ["a light", INK_MARK.glow], ["an outline", PAINT_MARK.clean], ["an outline mixed with the wall", 254 / 255], ["the step under a pane", 251 / 255]])("%s keeps its own colour to the bit", (_name, alpha) => {
    const { out, looks } = paint(marked(alpha));
    expect(out).toEqual([own[0], own[1], own[2], alpha]);
    expect(looks).toBe(1);
  });

  it("the world beside them is painted, and takes nothing of them", () => {
    for (const alpha of [1, PAINT_MARK.thin]) expect(paint(marked(alpha)).looks).toBeGreaterThan(1);
    const beside = (alpha: number): Picture => (x) => (x >= 2 ? [0.42, 0.3, 0.3, alpha] : [0.4, 0.3, 0.3, 1]);
    near(paint(beside(INK_MARK.figure)).out, film(0.4, 0.3, 0.3));
    near(paint(beside(PAINT_MARK.clean)).out, film(0.4, 0.3, 0.3));
    expect(paint(beside(1)).out[0]).toBeGreaterThan((film(0.4, 0.3, 0.3)[0] as number) + 0.003);
    // Nor of a pane or a joint: the wall's dab ends at it. The pane itself looks at both.
    near(paint(beside(PAINT_MARK.thin)).out, film(0.4, 0.3, 0.3));
    const pane = (alpha: number): Picture => (x) => (x >= 2 ? [0.42, 0.3, 0.3, alpha] : [0.4, 0.3, 0.3, PAINT_MARK.thin]);
    expect(paint(pane(1)).out[0]).toBeGreaterThan((film(0.4, 0.3, 0.3)[0] as number) + 0.001);
  });

  it("a pane and a far tower take a quarter of the paint, with a finer brush, and all of the film's colour", () => {
    // A faint bar a pixel wide, no line of the drawing.
    const bar = (alpha: number): Picture => (x) => (x === 0 ? [0.46, 0.46, 0.46, alpha] : [0.5, 0.5, 0.5, alpha]);
    const [frame, pane] = [film(0.46)[0] as number, film(0.5)[0] as number];
    const gone = (alpha: number) => ((paint(bar(alpha)).out[0] as number) - frame) / (pane - frame);
    expect(gone(PAINT_MARK.thin)).toBeLessThan(0.3);
    expect(gone(1)).toBeGreaterThan(2 * gone(PAINT_MARK.thin));
    near(paint(() => [0.3, 0.25, 0.4, PAINT_MARK.thin]).out, film(0.3, 0.25, 0.4));
    const reach = (alpha: number) => paint(() => [0.4, 0.3, 0.2, alpha]).reach / REACH;
    expect(reach(PAINT_MARK.thin)).toBeCloseTo(PAINT.least + (1 - PAINT.least) * PAINT.thin, 3);
    expect(reach(1)).toBeCloseTo(1, 3);
    // The marks are whole steps of the target; what is read lies half a step round each.
    expect([PAINT_MARK.clean, PAINT_MARK.thin].map((m) => m * 255)).toEqual([253, 252]);
    [...PAINT_READ.thin, PAINT_READ.full].forEach((at, i) => expect(at * 255).toBeCloseTo([251.5, 252.5, 254.5][i] as number, 6));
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

  it("its own marks read to the ink as the world did, alone and mixed with anything by the multisampling", () => {
    const ink = glslProgram(PAINTED_INK_GLSL);
    const kind = (alpha: number) => ink.call("inkKind", [Math.round(alpha * 255) / 255]).value;
    for (const mark of [PAINT_MARK.clean, PAINT_MARK.thin]) for (const other of [1, INK_MARK.figure, INK_MARK.firm, INK_MARK.glow]) for (const share of [0.25, 0.5, 0.75, 1]) expect(kind(mark * share + other * (1 - share)), `${mark} ${other} ${share}`).toBe(kind(share + other * (1 - share)));
  });
});

describe("its size and its cost", () => {
  it("holds the numbers of the vision's card (docs/plany/karta-wizji.md), Low's taps and the edge at the game's brightness", () => {
    expect(PAINT).toEqual({
      sectors: 8, tiers: { high: { taps: 6, radius: 3.4 }, medium: { taps: 4, radius: 2.6 }, low: { taps: 2, radius: 2.6 } },
      thin: 0.25, least: 0.6, far: [60, 300, 0.62], edge: 660, dim: [0.03, 0.2], line: [0.12, 0.25], speck: [0.88, 0.94],
    });
  });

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

  it("leaves the shadows far off their haze's navy, from 60 m to 160, and those of the sky", () => {
    // A cold dark wall: near by the district's plum turns it, far off a twelfth of that.
    const c: Pixel = [0.062, 0.066, 0.081, 1];
    const rb = (depth: number | null) => { const { out } = paint(() => c, { depth, quality: depth === null ? "low" : "high" }); return (out[0] as number) / (out[2] as number); };
    const [near1, far] = [rb(20), rb(400)];
    expect(near1).toBeGreaterThan(0.85);
    expect(far).toBeLessThan(0.79);
    expect(rb(59)).toBeCloseTo(near1, 9);
    expect(rb(66)).toBeLessThan(near1 - 0.0005);
    expect((rb(110) - far) / (near1 - far)).toBeGreaterThan(0.4);
    expect((rb(110) - far) / (near1 - far)).toBeLessThan(0.6);
    expect(rb(154)).toBeGreaterThan(far + 0.0005);
    expect(rb(161)).toBeCloseTo(far, 9);
    expect(rb(0)).toBeCloseTo(far, 9);
    // Without a depth, as on Low, nothing is known to be far.
    expect(rb(null)).toBeCloseTo(near1, 9);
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
