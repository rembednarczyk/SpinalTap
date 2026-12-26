import { describe, expect, it } from "vitest";
import type { BaseTexture, ShaderMaterial } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { DUSK } from "../src/npr/dusk-look";
import { PAINT_MARK } from "../src/npr/paint-look";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { PAINTED, PAINT_SAMPLER, WALL_PAINT, WALL_PAINT_GLSL, paintPattern, paintTexture } from "../src/npr/wall-paint";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { roofMeta, trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** The painted walls of ADR-0143 P1d-1: the patterns, what they do to a wall and its light, and the joints the brush leaves. */

const SEED = 0.41;
const META = wallMeta(3.2, 3, 1, SEED);

describe("the patterns", () => {
  const size = 128;
  const { noise, strokes, body } = paintPattern(size);
  const stats = (a: Float32Array) => {
    const mean = a.reduce((s, x) => s + x, 0) / a.length;
    return { mean, spread: Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / a.length), min: Math.min(...a), max: Math.max(...a) };
  };

  it("are the vision's: a noise round the middle and strokes of every shade", () => {
    const [n, s] = [stats(noise), stats(strokes)];
    expect(n.mean).toBeGreaterThan(0.4);
    expect(n.mean).toBeLessThan(0.56);
    expect(n.spread).toBeGreaterThan(0.12);
    expect([n.min >= 0, n.max <= 1, s.min >= 0, s.max <= 1]).toEqual([true, true, true, true]);
    expect(Math.abs(s.mean - 0.5)).toBeLessThan(0.08);
    expect(s.spread).toBeGreaterThan(0.17);
    // A stroke is one shade: most neighbours are alike, and where one ends it ends at once.
    const steps = Array.from({ length: size * (size - 1) }, (_, i) => Math.abs(strokes[i]! - strokes[i + size]!));
    expect(steps.filter((d) => d < 1e-6).length / steps.length).toBeGreaterThan(0.5);
    expect(steps.filter((d) => d > 0.1).length / steps.length).toBeGreaterThan(0.05);
  });

  it("have strokes of the vision's length, broad ones with fine ones over them, and the paint thinner at their edges", () => {
    const { strokes: s, body: b } = paintPattern(256);
    const at = (a: Float32Array, x: number, y: number) => a[(((Math.round(y) % 256) + 256) % 256) * 256 + (((Math.round(x) % 256) + 256) % 256)]!;
    const cell = 256 / 9;
    const alike = (dx: number, dy: number) => {
      let [sum, all] = [0, 0];
      for (let y = 0; y < 256; y += 5) for (let x = 0; x < 256; x += 5, all++) sum += Math.abs(at(s, x + dx, y + dy) - at(s, x, y)) < 0.17 ? 1 : 0;
      return sum / all;
    };
    // Longer the way the broad brush goes than across it.
    expect(alike(Math.cos(0.35) * cell, Math.sin(0.35) * cell)).toBeGreaterThan(1.1 * alike(-Math.sin(0.35) * cell, Math.cos(0.35) * cell));
    // The shorter a stroke, the more of them end in a tile: a fifth of the texels, a quarter at 0.4 of a cell, a sixth at 1.8.
    const steps = Array.from({ length: 255 * 256 }, (_, i) => Math.abs(s[i]! - s[i + 256]!));
    const share = (from: number, to: number) => steps.filter((d) => d > from && d < to).length / steps.length;
    expect(share(0.02, 0.35)).toBeGreaterThan(0.19);
    expect(share(0.02, 0.35)).toBeLessThan(0.23);
    // A third of a shade is the fine brush's: with none of it, or with most of it, one brush alone would make the great steps.
    expect(share(0.36, 1)).toBeLessThan(0.027);
    // The body: a step in the shade lies where it is thin.
    const [edge, inside]: [number[], number[]] = [[], []];
    for (let y = 0; y < 255; y++) for (let x = 0; x < 256; x++) (Math.abs(at(s, x, y + 1) - at(s, x, y)) > 0.3 ? edge : inside).push(at(b, x, y));
    const mean = (a: readonly number[]) => a.reduce((q, x) => q + x, 0) / a.length;
    expect(mean(edge)).toBeLessThan(mean(inside) - 0.08);
    expect([stats(body).min >= 0, stats(body).max <= 1]).toEqual([true, true]);
  });

  it("tile without a seam, and are the same on every run", () => {
    const step = (a: Float32Array, x0: number, x1: number) => Array.from({ length: size }, (_, y) => Math.abs(a[y * size + x0]! - a[y * size + x1]!)).reduce((s, d) => s + d, 0) / size;
    expect(step(noise, size - 1, 0)).toBeLessThan(2 * step(noise, 40, 41));
    expect(step(strokes, size - 1, 0)).toBeLessThan(3 * step(strokes, 40, 41) + 0.02);
    expect(paintPattern(size).strokes).toEqual(strokes);
  });

  it("are the facades' and the ground's alone, one texture with the paint, and none of the player's game", () => {
    const made = (look?: RendererOptions["look"]) => nullRenderer(look ? { look } : {}, { quality: "low" }) as unknown as Pick<BabylonRenderer, "materials"> & { stage: Stage };
    const { materials, stage } = made({ ...TODAY_LOOK, paint: true });
    const sampled = (m: ShaderMaterial) => (m as unknown as { _textures: Record<string, BaseTexture> })._textures[PAINT_SAMPLER];
    expect([materials.get("facade"), materials.get("mapGround"), materials.get("streetProp")].map((m) => [m.options.defines.includes(PAINTED), sampled(m) !== undefined])).toEqual([[true, true], [true, true], [false, false]]);
    expect(sampled(materials.get("mapGround"))).toBe(sampled(materials.get("facade")));
    const t = paintTexture(stage.scene);
    expect([t.getSize().width, t.wrapU, t.wrapV]).toEqual([256, 1, 1]);
    t.dispose();
    for (const look of [undefined, { ...TODAY_LOOK, ink: true, dusk: true }]) expect(made(look).materials.get("facade").options.defines).not.toContain(PAINTED);
  });
});

type Looked = readonly [number, number, number];
const EYE = [0.2126, 0.7152, 0.0722] as const;
const seenOf = (c: readonly number[]) => c.reduce((s, x, i) => s + x * EYE[i]!, 0);
const GAMMA = 1 / 2.2;
/** `wallPaint` and then `wallShade` of its paint in the light `light`; the patterns by their place in the tile and by which of the looks it is, and where it looked. */
const wall = (pattern: (u: number, v: number, k: number) => readonly number[], o: { p?: readonly number[]; n?: readonly number[]; seed?: number; night?: number; up?: number; meta?: readonly number[]; albedo?: readonly number[]; light?: number; px?: number } = {}) => {
  const seen: number[][] = [];
  const soft: (Value | undefined)[] = [];
  const texture2D = (_: Value, uv: Value, softer?: Value): Value => {
    seen.push([...(uv as number[])]);
    soft.push(softer);
    const [r, g, b = 0.5] = pattern((uv as number[])[0]!, (uv as number[])[1]!, seen.length - 1);
    return [r!, g!, b, 1];
  };
  // Both in one run, for the second goes by what the first leaves.
  const both = WALL_PAINT_GLSL.replace(/#endif\n#endif\s*$/, "vec3 shaded(vec3 c, vec2 q, vec2 m, vec3 n, vec3 p, float night, float light) {\n  return wallShade(wallPaint(c, q, m, n, p, night) * light);\n}\n#endif\n#endif\n");
  const program = glslProgram(both, [PAINTED, "FACADE"], { texture2D, fwidth: (v) => (Array.isArray(v) ? v.map(() => o.px ?? 0) : (o.px ?? 0)) });
  const args = (): Value[] => [[...(o.albedo ?? [0.5, 0.4, 0.3])], [0, o.up ?? 9], [...(o.meta ?? wallMeta(3.2, 3, 1, o.seed ?? SEED))], [...(o.n ?? [0, 0, 1])], [...(o.p ?? [3, 5, 0])], o.night ?? 1];
  const globals = { [PAINT_SAMPLER]: 7, brushEdge: 0 };
  const { value, out } = program.call("wallPaint", args(), globals);
  const looks = seen.length;
  const shade = o.light === undefined ? [] : (program.call("shaded", [...args(), o.light], globals).value as number[]);
  return { albedo: value as number[], edge: out["brushEdge"] as number, dab: out["wallDab"] as number, shade, seen: seen.slice(0, looks), soft: soft.slice(0, looks) };
};
/** The looks of `wallPaint` in their order. */
const LOOK = { patch: 0, streak: 1, broad: 2, fine: 3, hue: 4, rust: 5 } as const;
/** Every pattern at its middle but those told. */
const but = (at: Partial<Record<keyof typeof LOOK, Looked>>) => (_u: number, _v: number, k: number): Looked => at[(Object.keys(LOOK) as (keyof typeof LOOK)[])[k % 6]!] ?? [k % 6 === LOOK.streak ? 0 : 0.5, 0.5, 0.5];

describe("a wall's paint", () => {
  const [even, evenByDay] = WALL_PAINT.even;

  it("is its colour in patches of 0.8 to 1.2 with violet streaks over them, by the vision's numbers", () => {
    const of = (patch: number, streak: number) => wall(but({ patch: [patch, 0.5, 0.5], streak: [streak, 0.5, 0.5] })).albedo;
    // In linear light, as the vision holds its walls; the game's colours are the screen's.
    const paint = (i: number, k: number) => [0.5, 0.4, 0.3][i]! * even * k ** GAMMA;
    of(0, 0).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 0.8), 5));
    of(1, 0.5).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 1.2), 5));
    of(0.5, 0.9).forEach((x, i) => expect(x).toBeCloseTo(paint(i, [0.5, 0.46, 0.58][i]!), 5));
    expect(of(0.5, 0.56)[0]).toBeLessThan(paint(0, 0.995));
    expect(of(0.5, 0.76)[0]).toBeGreaterThan(paint(0, 0.505));
    expect(WALL_PAINT).toEqual({
      patch: { size: 11, from: 0.8, more: 0.4 }, streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] }, day: { patch: 1.7, streak: 0.6 }, even: [1.088, 1.035],
      dab: { broad: 0.34, fine: 0.16, power: 0.7 },
      shade: {
        from: 0.12, to: 0.36, power: 1.3, deep: 2, black: [0.05, 0.11], body: { from: 0.74, more: 0.52, even: 0.945 },
        size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8, hue: 0.3, own: 0.4, warm: [1.03, 1.09], tone: 2.4, floor: [0.04, 0.08],
      },
      board: { under: 0.45, half: 0.65, edge: 0.05, least: 2, calm: 0.35 },
      trim: { patch: 0.4, streak: 0.8, even: 1.05 }, roof: { size: 30, deep: 2, day: 0.4, haze: 1.6, soft: 3.5 },
      brush: { size: [3.1, 0.83], reach: [0.42, 0.16], share: 0.8 }, light: { step: 0.9, up: 2.2, along: 2 }, soft: 1.5, far: { wide: [6, 3], soft: 3 }, line: 0.35, least: 0.03, setts: [0.5, 1.8],
      course: { every: 0.96, half: 0.03, dark: 0.16, seen: [2, 6], dash: 1.1, on: 0.6 },
    });
  });

  it("has the strokes in its colour: by the vision's sixth and twelfth at the most", () => {
    const of = (broad: number, fine: number) => wall(but({ broad: [0.5, broad, 0.5], fine: [0.5, fine, 0.5] })).albedo[1]! / (0.4 * even);
    for (const [broad, fine, k] of [[1, 0.5, 1.17], [0, 0.5, 0.83], [0.5, 1, 1.08], [0.5, 0, 0.92]] as const) expect(of(broad, fine), `${broad} ${fine}`).toBeCloseTo(k ** GAMMA, 5);
    // The shutters take the same strokes, a little stronger, for they have no other paint.
    expect(wall(but({ broad: [0.5, 1, 0.5] })).dab).toBeCloseTo(1.17 ** 0.7, 5);
  });

  it("has weaker streaks and deeper patches by day", () => {
    const of = (patch: number, streak: number) => wall(but({ patch: [patch, 0.5, 0.5], streak: [streak, 0.5, 0.5] }), { night: 0 }).albedo[0]! / (0.5 * evenByDay);
    expect(of(0, 0)).toBeCloseTo((1 - 0.2 * 1.7) ** GAMMA, 5);
    expect(of(1, 0)).toBeCloseTo((1 + 0.2 * 1.7) ** GAMMA, 5);
    expect(of(0.5, 0.9)).toBeCloseTo((1 - 0.5 * 0.6) ** GAMMA, 5);
  });

  it("leaves a wall as bright as it was on the average, at night and by day: the dusk decides how dark a street is", () => {
    const { noise, strokes, body } = paintPattern(256);
    const at = (u: number, v: number): Looked => {
      const texel = (x: number) => Math.floor((((x % 1) + 1) % 1) * 256);
      const i = texel(v) * 256 + texel(u);
      return [noise[i]!, strokes[i]!, body[i]!];
    };
    for (const night of [1, 0]) {
      const [lit, dark]: [number[], number[]] = [[], []];
      for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) {
        const w = wall(at, { p: [i * 0.83, j * 1.27, 0], night, albedo: [0.3, 0.3, 0.3], light: 0.3 });
        lit.push(seenOf(w.albedo) / 0.3);
        dark.push(seenOf(w.shade) / 0.09);
      }
      const mean = (a: readonly number[]) => a.reduce((s, x) => s + x, 0) / a.length;
      const spread = (a: readonly number[]) => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / a.length) / mean(a);
      expect(Math.abs(mean(lit) - 1), `night ${night}`).toBeLessThan(0.02);
      expect(Math.abs(mean(dark) - 1), `night ${night}, in the shade`).toBeLessThan(0.05);
      // In the shade no light has an edge to show the brush: the paint alone does it, far over what is seen of a flat wall.
      expect(spread(dark), `night ${night}`).toBeGreaterThan(0.2);
      expect(spread(dark)).toBeGreaterThan(1.6 * spread(lit));
    }
  });

  it("is plain behind a board, half a metre under the top of the ground floor, and nowhere else", () => {
    const painted = but({ streak: [1, 0.5, 0.5], broad: [0.5, 1, 1], fine: [0.5, 1, 0.5] });
    const at = (up: number, meta?: readonly number[]) => wall(painted, { up, ...(meta ? { meta } : {}) });
    const plain = wall(but({})).albedo;
    // The storey is 3.2 m: the ground floor's top at 4, the board's middle at 3.55 and its half 0.65.
    for (const up of [2.92, 3.55, 4.18]) expect(at(up).albedo, String(up)).toEqual(plain);
    for (const up of [2.84, 4.26]) expect(at(up).albedo[0]!, String(up)).toBeLessThan(plain[0]! * 0.85);
    // The brush still goes round its light, and a trim, which has no storey, has the paint at any height.
    expect(at(3.55).edge).toBeGreaterThan(0.2);
    expect(at(3.55, trimMeta(SEED)).albedo[0]!).toBeLessThan(plain[0]! * 0.85);
    expect(at(0.05, trimMeta(SEED)).albedo[0]!).toBeLessThan(plain[0]! * 0.85);
    // Nor has a storey lower than a shop: a crate on a roof, a parapet.
    const middle = (storey: number) => at(storey * 1.25 - 0.45, wallMeta(storey, 3, 1, SEED)).albedo[0]! / plain[0]!;
    expect(middle(1.9)).toBeLessThan(0.85);
    expect(middle(2.1)).toBeCloseTo(at(3.55).albedo[0]! / plain[0]!, 2);
    expect(at(3.55).dab).toBe(1);
  });

  it("is not finer than the brush: every pattern is read from a coarser mipmap", () => {
    expect(wall(() => [0.5, 0.5]).soft).toEqual([1.5, 1.5, 1.5, 1.5, 1.5, 1.5]);
    expect(wall(() => [0.5, 0.5], { n: [0, 1, 0] }).soft).toEqual([1.5]);
  });

  it("leaves no crumbs far off: what is a few pixels wide there is read coarser yet, each by the size of its own cells", () => {
    // Pixels in a metre of the wall: a streak is 0.136 m wide, a stroke 0.344, a patch of rust 0.357.
    const at = (perMetre: number) => wall(() => [0.5, 0.5], { px: 1 / perMetre }).soft as number[];
    expect(at(6.05 / (1.9 / 14))).toEqual([1.5, 1.5, 1.5, 1.5, 1.5, 1.5]);
    expect(at(2.95 / (1.9 / 14))).toEqual([1.5, 3, 1.5, 1.5, 1.5, 1.5]);
    expect(at(2.95 / (5 / 14))).toEqual([1.5, 3, 3, 1.5, 1.5, 3]);
    const [, , broad, , , rust] = at(4.5 / (3.1 / 9));
    expect(broad).toBeCloseTo(2.25, 4);
    expect(rust).toBeLessThan(broad!);
    expect(rust).toBeGreaterThan(1.5);
  });

  it("lies fixed on the wall whichever way it faces, metres along and up it, another on the next house", () => {
    const flat = () => [0.5, 0.5] as const;
    const at = (p: readonly number[], n: readonly number[] = [0, 0, 1], seed = SEED) => wall(flat, { p, n, seed }).seen;
    const [a, b] = [at([3, 5, 0]), at([4.9, 5, 0])];
    expect(Math.abs(b[1]![0]! - a[1]![0]!)).toBeCloseTo(1, 4);
    expect(at([3, 22, 0])[1]![1]! - a[1]![1]!).toBeCloseTo(1, 4);
    expect(Math.abs(at([14, 5, 0])[0]![0]! - a[0]![0]!)).toBeCloseTo(1, 4);
    expect(Math.abs(at([6.1, 5, 0])[2]![0]! - a[2]![0]!)).toBeCloseTo(1, 4);
    expect(Math.abs(at([12, 5, 0])[4]![0]! - a[4]![0]!)).toBeCloseTo(1, 4);
    expect(Math.abs(at([8, 5, 0])[5]![0]! - a[5]![0]!)).toBeCloseTo(1, 4);
    // Along a wall that faces x it is z that counts.
    at([9, 5, 0], [1, 0, 0]).flat().forEach((x, i) => expect(x).toBeCloseTo(at([3, 5, 0], [1, 0, 0]).flat()[i]!, 3));
    expect(Math.abs(at([9, 5, 11], [1, 0, 0])[0]![0]! - at([9, 5, 0], [1, 0, 0])[0]![0]!)).toBeCloseTo(1, 4);
    expect(at([3, 5, 0], undefined, 0.6)[0]).not.toEqual(a[0]);
  });

  it("is every wall's, by the style's code: plain, with a shop front (8 to 15) and in a place of remembrance (32), and of a roof's (16) only the strokes", () => {
    const painted = () => [1, 1, 0.5] as const;
    const roofed = wall(painted, { n: [0, 1, 0] }).albedo;
    // A roof has the strokes alone, not one of the light on it is moved, and they are the ones of the ground.
    roofed.forEach((x, i) => expect(x).toBeCloseTo([0.5, 0.4, 0.3][i]! * 1.17 ** 0.7, 5));
    expect(wall(painted, { n: [0, 1, 0] })).toMatchObject({ edge: 0, seen: [[3 / 3.1, 0]] });
    for (const style of [1, 6, 8, 12, 14, 15]) for (const mark of [0, 32]) {
      const [x, y] = wallMeta(3.2, 3, style, SEED);
      expect(wall(painted, { meta: [x, y + mark] }).edge, `${style} ${mark}`).toBeGreaterThan(0.2);
    }
    const [x, y] = roofMeta(SEED);
    for (const mark of [0, 32]) expect(wall(painted, { meta: [x, y + mark] }), `roof ${mark}`).toMatchObject({ edge: 0, albedo: roofed });
    // A wall leans at the most half over: from there on it is a roof whatever its style.
    const leaning = (up: number) => wall(painted, { n: [0, up, Math.sqrt(1 - up * up)] }).edge;
    expect([leaning(0.3) > 0.2, leaning(0.49) > 0.2, leaning(0.51), leaning(0.9)]).toEqual([true, true, 0, 0]);
  });

  it("is a shop front's wall's on the screen as well, and a steep roof's is the strokes'", () => {
    const pixel = (meta: readonly number[], defines: readonly string[], strokes = 1) => toonPixel({ defines: ["FACADE", ...defines], with: { vNormal: [0, 0.4, 0.9165], vUV: [0.1, 6], vUV2: meta, cameraPosition: [0, 1, 200] }, pattern: () => [1, strokes] });
    for (const style of [1, 9, 15]) {
      const meta = wallMeta(3.2, 3, style, SEED);
      expect(pixel(meta, [PAINTED]), String(style)).not.toEqual(pixel(meta, []));
    }
    const [painted, bare] = [pixel(roofMeta(SEED), [PAINTED]), pixel(roofMeta(SEED), [])];
    expect(painted[0]! / bare[0]!).toBeCloseTo(1.17 ** 0.7, 1);
  });
});

describe("a wall in the shade", () => {
  /** What the shade makes of a wall lit to `l`, over it. */
  const over = (l: number, at: Parameters<typeof but>[0] = { broad: [0.5, 0.5, 0.6118] }, albedo: readonly number[] = [0.4, 0.4, 0.4]) => {
    const w = wall(but(at), { albedo, light: l / seenOf(wall(but(at), { albedo }).albedo) });
    return seenOf(w.shade) / l;
  };
  /** How much further two strokes lie from each other there than on a lit wall. */
  const apart = (l: number) => {
    const of = (g: number) => { const w = wall(but({ broad: [0.5, g, 0.51] }), { albedo: [0.4, 0.4, 0.4], light: l / (0.4 * even()) }); return seenOf(w.shade); };
    return Math.log(of(0.9) / of(0.1)) / Math.log((1 + 0.34 * 0.4) / (1 - 0.34 * 0.4)) / GAMMA;
  };
  const even = () => WALL_PAINT.even[0];

  it("shows its strokes the more the darker it is, for there is no light whose edge they could move", () => {
    expect(apart(0.6)).toBeCloseTo(1, 2);
    expect(apart(0.42)).toBeCloseTo(1, 2);
    expect(apart(0.24)).toBeGreaterThan(1.5);
    expect(apart(0.24)).toBeLessThan(1.85);
    expect(apart(0.13)).toBeCloseTo(2.3, 1);
    expect(apart(0.08)).toBeGreaterThan(3);
    expect(apart(0.08)).toBeLessThan(3.8);
    expect(apart(0.045)).toBeCloseTo(4.3, 1);
  });

  it("is no black hole: the least light on it lies far under what counts as shadow, and over that nothing is added", () => {
    const out = (l: number) => over(l) * l;
    expect(out(0.002)).toBeGreaterThan(0.034);
    expect(out(0.002)).toBeLessThan(0.046);
    expect(out(0.04)).toBeGreaterThan(0.045);
    expect(out(0.04)).toBeLessThan(0.056);
    expect(over(0.085)).toBeCloseTo(1, 1);
    expect(over(0.6)).toBeCloseTo(1, 2);
    // Darker is still darker.
    const steps = [0.002, 0.01, 0.02, 0.03, 0.05, 0.08, 0.12].map(out);
    steps.slice(1).forEach((x, i) => expect(x).toBeGreaterThan(steps[i]!));
  });

  it("goes in patches from plum to navy and rust, keeps the house's own hue, and on the average turns neither way", () => {
    const rb = (hue: number, rust: number, l = 0.08) => { const w = wall(but({ hue: [hue, 0.5, 0.5], rust: [rust, 0.5, 0.5] }), { albedo: [0.4, 0.4, 0.4], light: l / 0.4 }); return w.shade[0]! / w.shade[2]!; };
    const [plum, navy, rusty] = [rb(0, 0), rb(1, 0), rb(0, 1)];
    // Of the vision's own colours, (68 / 52) ^ (2.2 * 0.3) and the like.
    expect(plum / navy).toBeCloseTo(((68 / 102) / (52 / 104)) ** (2.2 * 0.3), 2);
    expect(rusty / plum).toBeGreaterThan(1.15);
    expect(rb(0.5, 0)).toBeGreaterThan(navy * 1.05);
    expect(rb(0.5, 0)).toBeLessThan(plum * 0.95);
    expect([rb(0.36, 0) < plum, rb(0.64, 0) > navy, rb(0, 0.57) > plum, rb(0, 0.78) < rusty]).toEqual([true, true, true, true]);
    expect([rb(0.34, 0), rb(0.66, 0), rb(0, 0.54), rb(0, 0.81)].map((x) => Number(x.toFixed(6)))).toEqual([plum, navy, plum, rusty].map((x) => Number(x.toFixed(6))));
    // A lit wall has none of it.
    expect(rb(0, 1, 0.6)).toBeCloseTo(rb(1, 0, 0.6), 3);
    // Over a tile of the noise the patches turn the shade neither to red nor to blue.
    const { noise } = paintPattern(64);
    const some = noise.filter((_, i) => i % 37 === 0);
    expect(some.reduce((s, x, i) => s + rb(x, some[(i * 7) % some.length]!), 0) / some.length).toBeGreaterThan(0.94);
    expect(some.reduce((s, x, i) => s + rb(x, some[(i * 7) % some.length]!), 0) / some.length).toBeLessThan(1.06);
    // The house's own hue, let back in by its share.
    const own = (albedo: readonly number[]) => { const w = wall(but({}), { albedo, light: 0.2 }); return w.shade[0]! / w.shade[2]! / (wall(but({}), { albedo }).albedo[0]! / wall(but({}), { albedo }).albedo[2]!); };
    expect(own([0.5, 0.4, 0.25]) / own([0.4, 0.4, 0.4])).toBeCloseTo(2 ** 0.4, 2);
  });
});

describe("the light on a painted wall", () => {
  it("has the edge the brush gave it: ±0.21 by the broad strokes, ±0.08 by the fine ones", () => {
    const edge = (broad: number, fine: number) => wall(but({ broad: [0.5, broad, 0.5], fine: [0.5, fine, 0.5] })).edge;
    expect([edge(1, 0.5), edge(0, 0.5), edge(0.5, 1), edge(0.5, 0)].map((x) => Number(x.toFixed(6)))).toEqual([0.21, -0.21, 0.08, -0.08]);
    // The second band of a lamp begins at 0.42 .. 0.47 of its light: a stroke moves it by a sixth of that and more.
    const lit = (strokes: number, defines: readonly string[] = [PAINTED]) => {
      const l = 0.45 / 1.8;
      const d = Math.sqrt(l);
      return toonPixel({ defines: ["FACADE", ...defines], pattern: () => [0.5, strokes], with: { vUV: [0.1, 6], vUV2: META, pointPos: [[0, 1, 10 * (1 - d), 10]], pointColor: [[1, 1, 1, 1]], pointClip: [[-99, -99, 99, 99]], pointClipY: [[-99, 99]], pointCount: 1, sunDir: [0, 0, -1] } })[0] as number;
    };
    expect(lit(1)).toBeGreaterThan(lit(0.5) + 0.03);
    expect(lit(0)).toBeLessThan(lit(0.5) - 0.03);
    expect(lit(1, [])).toBe(lit(0, []));
  });

  it("has strokes in the moon's as in the vision, and is even in the sun's, where they would lie all over the wall", () => {
    // Its second band begins at 0.42 .. 0.47 of the light: right there a stroke tips it over.
    const lit = (strokes: number, selfLit: number) => toonPixel({ defines: ["FACADE", PAINTED], pattern: () => [0.5, strokes], with: { vUV: [0.1, 6], vUV2: META, selfLit, sunColor: [1, 1, 1], sunDir: [0.893, 0, 0.45] } })[0] as number;
    // By day only the paint's own shade is left, the root of 1.25 / 0.75.
    expect(lit(1, 0.5) / lit(0, 0.5)).toBeLessThan((1.25 / 0.75) ** GAMMA * 1.01);
    expect(lit(1, 1) / lit(0, 1)).toBeGreaterThan((1.25 / 0.75) ** GAMMA * 1.2);
    // By day the lamps keep theirs.
    const lamp = (strokes: number) => toonPixel({ defines: ["FACADE", PAINTED], pattern: () => [0.5, strokes], with: { vUV: [0.1, 6], vUV2: META, selfLit: 0.5, sunDir: [0, 0, -1], pointPos: [[0, 1, 5, 10]], pointColor: [[1, 1, 1, 1]], pointClip: [[-99, -99, 99, 99]], pointClipY: [[-99, 99]], pointCount: 1 } })[0] as number;
    expect(lamp(1)).toBeGreaterThan(lamp(0) * (1.25 / 0.75) ** GAMMA * 1.1);
  });

  it("falls off up it in steps, whose edges the strokes make ragged", () => {
    const program = glslProgram(WALL_PAINT_GLSL, [PAINTED, "FACADE"], { texture2D: () => [0, 0, 0, 1], fwidth: () => [0, 0] });
    const at = (y: number, edge = 0) => program.call("brushedAt", [[2, y]], { brushEdge: edge }).value as [number, number];
    const { step, up, along } = WALL_PAINT.light;
    expect(at(0.1)).toEqual([2, step / 2]);
    expect(at(step - 0.01)[1]).toBe(at(0.01)[1]);
    expect(at(step + 0.01)[1] - at(step - 0.01)[1]).toBeCloseTo(step, 6);
    // The strongest stroke moves an edge by more than half a step, and along the wall by half a metre.
    const moved = (y: number) => at(y, 0.29)[1] - at(y)[1];
    expect(moved(step * (1.02 - 0.29 * up))).toBeCloseTo(step, 6);
    expect(moved(step * (0.98 - 0.29 * up))).toBe(0);
    expect(0.29 * up).toBeGreaterThan(0.5);
    expect(at(1, 0.29)[0] - 2).toBeCloseTo(0.29 * along, 6);
    // It is the dusk's light that falls off so: over the street brighter, the same all over a step.
    const wallAt = (y: number, defines: readonly string[] = [PAINTED]) => toonPixel({ defines: ["FACADE", DUSK, ...defines], with: { vUV: [0.1, y], vUV2: wallMeta(3.2, 3, 6, SEED), duskNow: [1, 0, 0, 0], cameraPosition: [0, 1, 300] } })[0] as number;
    expect(wallAt(5.45)).toBeCloseTo(wallAt(6.25), 9);
    expect(wallAt(5.35)).toBeGreaterThan(wallAt(5.45) * 1.02);
    expect(wallAt(5.45, [])).toBeGreaterThan(wallAt(6.25, []) * 1.02);
    // And the shop fronts' light on the wall over them, which is there at all: more than on a house without a shop.
    const overShop = (y: number, style = 9, defines: readonly string[] = [PAINTED]) => toonPixel({ defines: ["FACADE", DUSK, ...defines], with: { vUV: [0.1, y], vUV2: wallMeta(3.2, 3, style, 0.3), duskNow: [1, 0, 0, 0], cameraPosition: [0, 1, 300] } }).slice(0, 3).reduce((s, x) => s + x, 0);
    expect(overShop(4.9)).toBeGreaterThan(overShop(4.9, 1) * 1.05);
    expect(overShop(4.6)).toBeCloseTo(overShop(5.3), 9);
    expect(overShop(4.6, 9, [])).toBeGreaterThan(overShop(5.3, 9, []) * 1.05);
  });
});

describe("the paint in the whole picture of a wall", () => {
  const pixel = (at: Record<string, Value>, pattern: readonly [number, number], defines: readonly string[] = [PAINTED]) =>
    toonPixel({ defines: ["FACADE", ...defines], pattern: () => pattern, with: { sunColor: [0, 0, 0], rimStrength: 0, vUV: [0.1, 12], vUV2: META, cameraPosition: [0, 1, 200], ...at } });
  const red = (...of: Parameters<typeof pixel>) => pixel(...of)[0] as number;

  it("has the strokes stronger in the shade than in the light, and deeper patches by day than by night", () => {
    const strokes = (light: number) => red({ ambientColor: [light, light, light] }, [0.5, 1]) / red({ ambientColor: [light, light, light] }, [0.5, 0]);
    expect(strokes(0.1)).toBeGreaterThan(strokes(1.5) * 1.2);
    const patches = (selfLit: number) => red({ ambientColor: [1.5, 1.5, 1.5], selfLit }, [WALL_PAINT.streak.from, 0.5]) / red({ ambientColor: [1.5, 1.5, 1.5], selfLit }, [0, 0.5]);
    expect(patches(0.5)).toBeGreaterThan(patches(1) * 1.05);
  });

  it("leaves the dark of a roof and of a pane as it is, and goes over a shutter in plain strokes", () => {
    const dark = { ambientColor: [0.1, 0.1, 0.1] };
    const roof = { ...dark, vNormal: [0, 1, 0], vUV2: [...roofMeta(SEED)] };
    expect(pixel(roof, [0.5, 0.5])).toEqual(pixel(roof, [0.5, 0.5], []));
    // Along a street of shops at night: the panes keep every bit, one in five is shut, and that has the strokes of the wall round it.
    const shops = Array.from({ length: 60 }, (_, i) => ({ ...dark, vUV: [i * 1.5 + 0.75, 1.5], vUV2: [...wallMeta(3.2, 3, 9, SEED)], cameraPosition: [0, 1, 6] })).filter((at) => pixel(at, [0.5, 0.5], [PAINTED_INK])[3] !== 1);
    const over = shops.map((at) => red(at, [0.5, 1]) / red(at, [0.5, 0], []));
    const shut = over.filter((x) => Math.abs(x - 1) > 1e-9);
    expect(shut.length / over.length).toBeGreaterThan(0.05);
    expect(shut.length / over.length).toBeLessThan(0.5);
    for (const x of shut) expect(x).toBeCloseTo(1.25 ** 0.7, 2);
  });
});

describe("the joints on the paint", () => {
  const thin = Number(PAINT_MARK.thin.toFixed(5));
  const ground = (code: number, x: number, z: number, { defines = [PAINTED_INK, PAINTED], far = 5, fwidth = 0.01 }: { defines?: readonly string[]; far?: number; fwidth?: number } = {}) =>
    toonPixel({ defines: ["MAP_GROUND", "UV2", ...defines], fwidth, with: { vNormal: [0, 1, 0], vWorldPos: [x, 0, z], vUV: [x, z], vUV2: [code, 0], cameraPosition: [x, far, z] } });

  it("of slabs, of granite and of a footway are marked for a light brush, the stone between them is not", () => {
    for (const [code, joint, stone] of [[2, [1, 0.5], [0.5, 0.5]], [3, [1.2, 0.3], [0.6, 0.3]], [5, [0.3, 0.1], [0.45, 0.1]]] as const) {
      expect(ground(code, joint[0], joint[1])[3], `joint ${code}`).toBe(thin);
      expect(ground(code, stone[0], stone[1])[3], `stone ${code}`).toBe(1);
      // Between two strokes only the mark is the paint's: the colour is the player's.
      expect(ground(code, joint[0], joint[1]).slice(0, 3)).toEqual(ground(code, joint[0], joint[1], { defines: [] }).slice(0, 3));
    }
    // The asphalt has none.
    expect(ground(1, 1, 1)[3]).toBe(1);
  });

  it("are left to the brush as they fade far off", () => {
    // Slabs' joints fade from 25 to 75 m: from about 55 m on they are too faint to be a drawing.
    expect(ground(2, 1, 0.5, { far: 50 })[3]).toBe(thin);
    expect(ground(2, 1, 0.5, { far: 58 })[3]).toBe(1);
  });

  it("of the old town's setts go with their stones to the last trace of them, and fade slowly", () => {
    const [stone, joint] = [[0.31, 0.3], [0.3, 0.3601]] as const;
    expect(ground(4, stone[0], stone[1])[3]).toBe(thin);
    expect(ground(4, joint[0], joint[1])[3]).toBe(thin);
    /** How far the stones differ from each other, over the player's; between the courses that are left far off. */
    const drawn = (fwidth: number, defines?: readonly string[]) => {
      const of = Array.from({ length: 12 }, (_, i) => ground(4, 0.05 + 0.2 * i, 0.42 + 0.96 * i, { fwidth, ...(defines ? { defines } : {}) })[0] as number);
      return Math.max(...of) / Math.min(...of) - 1;
    };
    const left = [0.01, 0.075, 0.09, 0.11, 0.13, 0.16, 0.25].map((w) => drawn(w) / drawn(w, []));
    // A stone is 12 cm deep. At two pixels all is there, at half a pixel nothing, and in between it goes in no sudden step.
    expect(left[0]).toBeCloseTo(1, 5);
    expect(left[1]).toBeGreaterThan(0.9);
    expect(left[3]).toBeGreaterThan(0.25);
    expect(left[3]).toBeLessThan(0.5);
    expect(left[6]).toBe(0);
    left.slice(1).forEach((x, i) => expect(left[i]! - x, String(i)).toBeLessThan(0.45));
    // The brush goes over them lightly as long as there is any of them, or it would run them together at a line across the square.
    for (const w of [0.045, 0.09, 0.13, 0.18]) expect(ground(4, stone[0], stone[1], { fwidth: w })[3], String(w)).toBe(thin);
    expect(ground(4, stone[0], stone[1], { fwidth: 0.25 })[3]).toBe(1);
  });

  it("of every eighth course of them are left as a broken line where the setts are gone, and then that goes too", () => {
    // Over the courses along one line of the square, in the way of the eye: how dark each is, over the stone between them.
    const course = (fwidth: number, i = 0, z = 0.96) => {
      const [on, off] = [ground(4, 0.55 + 1.1 * i, z, { fwidth }), ground(4, 0.55 + 1.1 * i, z + 0.48, { fwidth })];
      return { dark: 1 - on[0]! / off[0]!, mark: on[3], stone: off[3] };
    };
    const all = Array.from({ length: 40 }, (_, i) => course(0.22, i));
    const lines = all.filter((c) => c.dark > 0.005);
    expect(lines.length).toBeGreaterThan(15);
    expect(lines.length).toBeLessThan(33);
    for (const c of lines) expect([c.mark, c.stone]).toEqual([thin, 1]);
    const at = all.indexOf(lines[0]!);
    // Whole with six pixels between two of them, gone with two; where the setts are drawn there is none.
    expect(course(0.22, at).dark).toBeGreaterThan(0.06);
    expect(course(0.4, at).dark).toBeGreaterThan(0.001);
    expect(course(0.4, at).dark).toBeLessThan(0.06);
    expect(course(0.5, at).dark).toBeCloseTo(0, 6);
    // A line is as wide as a pixel, or it would come and go with every step.
    const wide = (z: number, fwidth: number) => course(fwidth, at, 0.96 + z).dark;
    expect(wide(0.1, 0.22)).toBeGreaterThan(0.05);
    expect(Math.abs(wide(0.12, 0.22))).toBeLessThan(1e-3);
  });

  it("hold no strokes of their own: the ground has those of the broad brush, plain ones, in the world's metres", () => {
    const seen: number[] = [];
    const at = (strokes: number, x = 1.55, z = 6.2) => toonPixel({ defines: ["MAP_GROUND", "UV2", PAINTED], pattern: (u, v) => (seen.push(u, v), [0.5, strokes]), with: { vNormal: [0, 1, 0], vWorldPos: [x, 0, z], vUV: [x, z], vUV2: [1, 0], cameraPosition: [x, 5, z] } })[0] as number;
    expect(at(1) / at(0.5)).toBeCloseTo(1.17 ** 0.7, 2);
    expect(at(0) / at(0.5)).toBeCloseTo(0.83 ** 0.7, 2);
    expect(seen.slice(0, 2)).toEqual([0.5, 2]);
  });

  it("of the mirror of the rain in them fade with them: the glint of a joint does not outlive it", () => {
    // A joint of the wet setts glints and is darker than its stone; the same place without the paint is the measure.
    const wet = (z: number, fwidth: number, defines: readonly string[]) => toonPixel({ defines: ["MAP_GROUND", "UV2", "WATER_MASK", ...defines], fwidth, with: { vNormal: [0, 1, 0], vWorldPos: [0.31, 0, z], vUV: [0.31, z], vUV2: [4, 0], cameraPosition: [0.31, 5, z] } })[0] as number;
    const depth = (fwidth: number, defines: readonly string[] = [PAINTED]) => 1 - wet(0.3601, fwidth, defines) / wet(0.3, fwidth, defines);
    expect(depth(0.01)).toBeCloseTo(depth(0.01, []), 6);
    expect(depth(0.01)).toBeGreaterThan(0.3);
    expect(depth(0.25, [])).toBeGreaterThan(0.3);
    expect(Math.abs(depth(0.25))).toBeLessThan(0.01);
  });

  it("of a rusticated ground floor as well, on the wall", () => {
    const row = (defines: readonly string[]) => Array.from({ length: 42 }, (_, i) => toonPixel({ defines: ["FACADE", ...defines], with: { vUV: [0.02, 0.6 + i * 0.02], vUV2: META, vWorldPos: [0, 0.6 + i * 0.02, 0], cameraPosition: [0, 1, 6] } })[3]);
    const marks = row([PAINTED_INK, PAINTED]);
    expect(marks.filter((m) => m === thin).length).toBeGreaterThanOrEqual(3);
    expect(marks.filter((m) => m === thin).length).toBeLessThanOrEqual(6);
    expect(new Set(row([PAINTED_INK]))).toEqual(new Set([1]));
  });
});
