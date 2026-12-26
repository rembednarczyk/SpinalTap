import { describe, expect, it } from "vitest";
import type { BaseTexture, ShaderMaterial } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { DUSK } from "../src/npr/dusk-look";
import { PAINT_MARK } from "../src/npr/paint-look";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { PAINTED, PAINT_SAMPLER, WALL_PAINT, WALL_PAINT_GLSL, paintPattern, paintTexture } from "../src/npr/wall-paint";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { roofMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** The painted walls of ADR-0143 P1d-1: the patterns, what they do to a wall and its light, and the joints the brush leaves. */

const SEED = 0.41;
const META = wallMeta(3.2, 3, 1, SEED);

describe("the patterns", () => {
  const size = 128;
  const { noise, strokes } = paintPattern(size);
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

  it("tile without a seam, and are the same on every run", () => {
    const step = (a: Float32Array, x0: number, x1: number) => Array.from({ length: size }, (_, y) => Math.abs(a[y * size + x0]! - a[y * size + x1]!)).reduce((s, d) => s + d, 0) / size;
    expect(step(noise, size - 1, 0)).toBeLessThan(2 * step(noise, 40, 41));
    expect(step(strokes, size - 1, 0)).toBeLessThan(3 * step(strokes, 40, 41) + 0.02);
    expect(paintPattern(size).strokes).toEqual(strokes);
  });

  it("are the facades' alone, one texture with the paint, and none of the player's game", () => {
    const made = (look?: RendererOptions["look"]) => nullRenderer(look ? { look } : {}, { quality: "low" }) as unknown as Pick<BabylonRenderer, "materials"> & { stage: Stage };
    const { materials, stage } = made({ ...TODAY_LOOK, paint: true });
    const sampled = (m: ShaderMaterial) => (m as unknown as { _textures: Record<string, BaseTexture> })._textures[PAINT_SAMPLER];
    expect([materials.get("facade"), materials.get("mapGround"), materials.get("streetProp")].map((m) => [m.options.defines.includes(PAINTED), sampled(m) !== undefined])).toEqual([[true, true], [true, false], [false, false]]);
    const t = paintTexture(stage.scene);
    expect([t.getSize().width, t.wrapU, t.wrapV]).toEqual([256, 1, 1]);
    t.dispose();
    for (const look of [undefined, { ...TODAY_LOOK, ink: true, dusk: true }]) expect(made(look).materials.get("facade").options.defines).not.toContain(PAINTED);
  });
});

/** `wallPaint` on a wall facing along z, the patterns by their place in the tile, and where it looked. */
const wall = (pattern: (u: number, v: number, k: number) => readonly [number, number], p: readonly number[] = [3, 5, 0], n: readonly number[] = [0, 0, 1], seed = SEED) => {
  const seen: number[][] = [];
  const soft = new Set<Value | undefined>();
  const texture2D = (_: Value, uv: Value, softer?: Value): Value => {
    seen.push([...(uv as number[])]);
    soft.add(softer);
    return [...pattern((uv as number[])[0]!, (uv as number[])[1]!, seen.length - 1), 0, 1];
  };
  const program = glslProgram(WALL_PAINT_GLSL, [PAINTED, "FACADE"], { texture2D, fwidth: () => [0, 0] });
  const { value, out } = program.call("wallPaint", [[0.5, 0.4, 0.3], [...wallMeta(3.2, 3, 1, seed)], [...n], [...p]], { [PAINT_SAMPLER]: 7, brushEdge: 0 });
  return { albedo: value as number[], edge: out["brushEdge"] as number, seen, soft: [...soft] };
};

describe("a wall's paint", () => {
  it("is its colour in patches of 0.8 to 1.2 with violet streaks over them, by the vision's numbers", () => {
    // The first look is the patches', the second the streaks'.
    const of = (patch: number, streak: number) => wall((_u, _v, k) => [k === 0 ? patch : streak, 0.5]).albedo;
    // In linear light, as the vision holds its walls; the game's colours are the screen's.
    const paint = (i: number, k: number) => [0.5, 0.4, 0.3][i]! * WALL_PAINT.even * k ** (1 / 2.2);
    of(0, 0).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 0.8), 5));
    of(1, 0.5).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 1.2), 5));
    of(0.5, 0.9).forEach((x, i) => expect(x).toBeCloseTo(paint(i, [0.5, 0.46, 0.58][i]!), 5));
    expect(of(0.5, 0.56)[0]).toBeLessThan(paint(0, 0.995));
    expect(of(0.5, 0.76)[0]).toBeGreaterThan(paint(0, 0.505));
    expect(WALL_PAINT).toEqual({
      patch: { size: 11, from: 0.8, more: 0.4 }, streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] }, even: 1.09,
      brush: { size: [3.1, 0.83], reach: [0.42, 0.16], share: 0.8 }, light: { step: 0.9, up: 2.2, along: 2 }, soft: 1.5, line: 0.35, setts: [1, 2.5],
    });
  });

  it("leaves a wall as bright as it was on the average: the dusk decides how dark a street is", () => {
    const { noise } = paintPattern(128);
    const at = (u: number, v: number): readonly [number, number] => {
      const texel = (x: number) => Math.floor((((x % 1) + 1) % 1) * 128);
      return [noise[texel(v) * 128 + texel(u)]!, 0.5];
    };
    let sum = 0;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
      const [r, g, b] = wall(at, [i * 0.83, j * 1.27, 0]).albedo as [number, number, number];
      sum += (0.2126 * r) / 0.5 + (0.7152 * g) / 0.4 + (0.0722 * b) / 0.3;
    }
    expect(Math.abs(sum / 1600 - 1)).toBeLessThan(0.03);
  });

  it("is not finer than the brush: every pattern is read from a coarser mipmap", () => {
    expect(wall(() => [0.5, 0.5]).soft).toEqual([1.5]);
  });

  it("lies fixed on the wall whichever way it faces, metres along and up it, another on the next house", () => {
    const flat = () => [0.5, 0.5] as const;
    const at = (p: readonly number[], n?: readonly number[], seed?: number) => wall(flat, p, n, seed).seen;
    const [a, b] = [at([3, 5, 0]), at([4.9, 5, 0])];
    expect(Math.abs(b[1]![0]! - a[1]![0]!)).toBeCloseTo(1, 4);
    expect(at([3, 22, 0])[1]![1]! - a[1]![1]!).toBeCloseTo(1, 4);
    expect(Math.abs(at([14, 5, 0])[0]![0]! - a[0]![0]!)).toBeCloseTo(1, 4);
    expect(Math.abs(at([6.1, 5, 0])[2]![0]! - a[2]![0]!)).toBeCloseTo(1, 4);
    // Along a wall that faces x it is z that counts.
    at([9, 5, 0], [1, 0, 0]).flat().forEach((x, i) => expect(x).toBeCloseTo(at([3, 5, 0], [1, 0, 0]).flat()[i]!, 3));
    expect(Math.abs(at([9, 5, 11], [1, 0, 0])[0]![0]! - at([9, 5, 0], [1, 0, 0])[0]![0]!)).toBeCloseTo(1, 4);
    expect(at([3, 5, 0], undefined, 0.6)[0]).not.toEqual(a[0]);
  });

  it("is not a roof's, however steep", () => {
    const steep = (meta: readonly number[]) => toonPixel({ defines: ["FACADE", PAINTED], with: { vNormal: [0, 0.4, 0.9165], vUV: [0.1, 6], vUV2: meta, cameraPosition: [0, 1, 200] }, pattern: () => [1, 1] });
    const bare = (meta: readonly number[]) => toonPixel({ defines: ["FACADE"], with: { vNormal: [0, 0.4, 0.9165], vUV: [0.1, 6], vUV2: meta, cameraPosition: [0, 1, 200] } });
    expect(steep(roofMeta(SEED))).toEqual(bare(roofMeta(SEED)));
    expect(steep(META)).not.toEqual(bare(META));
    // A wall of a place of remembrance bears its mark (32) over the roofs' style, and is a wall.
    const place = [META[0], META[1] + 32];
    expect(steep(place)).not.toEqual(bare(place));
    expect(wall(() => [1, 1], [3, 5, 0], [0, 1, 0])).toEqual({ albedo: [0.5, 0.4, 0.3], edge: 0, seen: [], soft: [] });
    const roof = (defines: readonly string[]) => toonPixel({ defines: ["FACADE", ...defines], with: { vNormal: [0, 1, 0], vUV2: roofMeta(SEED) }, pattern: () => [1, 1] });
    expect(roof([PAINTED])).toEqual(roof([]));
  });
});

describe("the light on a painted wall", () => {
  it("has the edge the brush gave it: ±0.21 by the broad strokes, ±0.08 by the fine ones", () => {
    const edge = (broad: number, fine: number) => wall((_u, _v, k) => [0.5, k === 2 ? broad : fine]).edge;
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
    expect(lit(1, 1)).toBeGreaterThan(lit(0, 1) * 1.2);
    expect(lit(1, 0.5)).toBe(lit(0, 0.5));
    // By day the lamps keep theirs.
    const lamp = (strokes: number) => toonPixel({ defines: ["FACADE", PAINTED], pattern: () => [0.5, strokes], with: { vUV: [0.1, 6], vUV2: META, selfLit: 0.5, sunDir: [0, 0, -1], pointPos: [[0, 1, 5, 10]], pointColor: [[1, 1, 1, 1]], pointClip: [[-99, -99, 99, 99]], pointClipY: [[-99, 99]], pointCount: 1 } })[0] as number;
    expect(lamp(1)).toBeGreaterThan(lamp(0) * 1.1);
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
      // Only the mark is the paint's: the colour is the player's.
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

  it("of the old town's setts go with their stones, while the picture can hold a stone, and then it is one colour", () => {
    const [stone, joint] = [[0.31, 0.3], [0.3, 0.3601]] as const;
    expect(ground(4, stone[0], stone[1])[3]).toBe(thin);
    expect(ground(4, joint[0], joint[1])[3]).toBe(thin);
    const shades = (fwidth: number, defines?: readonly string[]) => new Set(Array.from({ length: 12 }, (_, i) => (ground(4, 0.05 + 0.2 * i, 0.06 + 0.24 * i, { fwidth, ...(defines ? { defines } : {}) })[0] as number).toFixed(5))).size;
    // A stone is 12 cm deep: 12 pixels, 1.7 and under one.
    expect(shades(0.01)).toBeGreaterThan(8);
    expect(shades(0.13)).toBe(1);
    expect(shades(0.13, [])).toBeGreaterThan(8);
    expect(ground(4, stone[0], stone[1], { fwidth: 0.13 })[3]).toBe(1);
    expect(ground(4, stone[0], stone[1], { fwidth: 0.045 })[3]).toBe(thin);
    expect(ground(4, stone[0], stone[1], { fwidth: 0.09 })[3]).toBe(1);
  });

  it("of a rusticated ground floor as well, on the wall", () => {
    const row = (defines: readonly string[]) => Array.from({ length: 42 }, (_, i) => toonPixel({ defines: ["FACADE", ...defines], with: { vUV: [0.02, 0.6 + i * 0.02], vUV2: META, vWorldPos: [0, 0.6 + i * 0.02, 0], cameraPosition: [0, 1, 6] } })[3]);
    const marks = row([PAINTED_INK, PAINTED]);
    expect(marks.filter((m) => m === thin).length).toBeGreaterThanOrEqual(3);
    expect(marks.filter((m) => m === thin).length).toBeLessThanOrEqual(6);
    expect(new Set(row([PAINTED_INK]))).toEqual(new Set([1]));
  });
});
