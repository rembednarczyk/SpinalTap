import { PAINTED, PAINT_SAMPLER, WALL_PAINT_GLSL } from "../src/npr/wall-paint";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, glslProgram } from "./glsl-functions";

/** A painted wall worked out on the CPU (`wall-paint.ts`, ADR-0143 P1d-1), its patterns made up by the test. */

export const SEED = 0.41;
export const META = wallMeta(3.2, 3, 1, SEED);

export type Looked = readonly [number, number, number];
const EYE = [0.2126, 0.7152, 0.0722] as const;
export const seenOf = (c: readonly number[]) => c.reduce((s, x, i) => s + x * EYE[i]!, 0);
export const GAMMA = 1 / 2.2;
/** `wallPaint` and then `wallShade` of its paint in the light `light`; the patterns by their place in the tile and by which of the looks it is, and where it looked. */
export const wall = (pattern: (u: number, v: number, k: number) => readonly number[], o: { p?: readonly number[]; n?: readonly number[]; seed?: number; night?: number; up?: number; meta?: readonly number[]; albedo?: readonly number[]; light?: number; px?: number } = {}) => {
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
  return { albedo: value as number[], edge: out["brushEdge"] as number, dab: out["wallDab"] as number, out, shade, seen: seen.slice(0, looks), soft: soft.slice(0, looks) };
};
/** The looks of `wallPaint` in their order. */
const LOOK = { patch: 0, streak: 1, broad: 2, fine: 3, hue: 4, rust: 5 } as const;
/** Every pattern at its middle but those told. */
export const but = (at: Partial<Record<keyof typeof LOOK, Looked>>) => (_u: number, _v: number, k: number): Looked => at[(Object.keys(LOOK) as (keyof typeof LOOK)[])[k % 6]!] ?? [k % 6 === LOOK.streak ? 0 : 0.5, 0.5, 0.5];
