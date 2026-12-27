import { SEEN } from "../src/npr/film-curve";
import { NEON, NEON_GLSL } from "../src/npr/neon-look";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { PAINTED } from "../src/npr/wall-paint";
import { type Value, functionText, glslProgram } from "./glsl-functions";

/** The neons' light on a wall worked out on the CPU (`neon-look.ts`, ADR-0143 P1d-2), its light in the air made up by the test. */

export type Rgb = readonly [number, number, number];
export const seenOf = (c: readonly number[]): number => c.reduce((s, x, i) => s + x * SEEN[i]!, 0);
export const hexOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;

const PARTS = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
let light: (at: readonly number[]) => readonly number[] = () => [0, 0, 0, 0];
let width = 0;
const extern = { texture: (_: Value, at: Value): Value => [...light(at as number[])], fwidth: (): Value => width };
const programs = { bare: glslProgram(PARTS + NEON_GLSL, [NEON, "FACADE"], extern), painted: glslProgram(`float brushEdge = 0.0;\n${PARTS}${NEON_GLSL}`, [NEON, "FACADE", PAINTED], extern) };

const call = (name: string, args: readonly Value[], o: { painted?: boolean; px?: number; globals?: Record<string, Value> } = {}): Value => {
  width = o.px ?? 0;
  return programs[o.painted ? "painted" : "bare"].call(name, args, { neonField: 0, neonAt: [0, 12, 0, 1], brushEdge: 0, ...o.globals }).value;
};

export const known = (p: Rgb, at: readonly number[] = [0, 12, 0, 1]): number => call("neonKnown", [[...p]], { globals: { neonAt: [...at] } }) as number;
/** What the wall reads at a place of a grid that holds `held` there. */
export const around = (p: Rgb, held: (at: readonly number[]) => readonly number[]): number[] => {
  light = held;
  return call("neonAround", [[...p]]) as number[];
};
export const stucco = (q: readonly [number, number], meta: readonly number[], dist = 0, n: Rgb = [0, 0, 1]): number => call("neonStucco", [[...q], [...meta], [...n], dist]) as number;

/** The wall's colour with a light of a colour (the strongest channel 1) and a strength on it. */
export const lit = (o: { color?: Rgb; paint?: Rgb; hue?: Rgb; strength: number; known?: number; painted?: boolean; px?: number; brush?: number }): number[] =>
  call("neonWall", [[...(o.color ?? [0, 0, 0])], [...(o.paint ?? [0.5, 0.5, 0.5])], [...(o.hue ?? [1, 1, 1]).map((c) => c * o.strength), o.strength], o.known ?? 1], { painted: o.painted ?? false, px: o.px ?? 0, globals: { brushEdge: o.brush ?? 0 } }) as number[];

/** A house's wall of a plaster, so bright, by a light of a colour and a strength. */
export const house = (plaster: Rgb, seen: number, o: { neon?: Rgb; strength?: number; seed?: number; stucco?: number; known?: number; night?: number; painted?: boolean; color?: Rgb } = {}): number[] =>
  call("neonHouse", [[...(o.color ?? [seen, seen, seen])], [...plaster], [...(o.neon ?? [1, 1, 1]).map((c) => c * (o.strength ?? 0)), o.strength ?? 0], o.seed ?? 0.9, o.stucco ?? 0, o.known ?? 1, o.night ?? 1], { painted: o.painted ?? false }) as number[];

/** A monument's wall of a colour that the neons alone would make `to`. */
export const monument = (color: Rgb, to: Rgb): number[] => call("neonMonument", [[...color], [...to]]) as number[];

/** How far a grey wall went over from its grey to a colour, by the channel that colour is the clearest in. */
export const shareOf = (wall: readonly number[], to: Rgb): number => {
  const [mine, full] = [wall, to].map((c) => c.map((x) => x / seenOf(c) - 1)) as [number[], number[]];
  const i = full.reduce((best, x, k) => (Math.abs(x) > Math.abs(full[best]!) ? k : best), 0);
  return mine[i]! / full[i]!;
};
