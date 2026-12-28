import { FILM, SEEN } from "../src/npr/film-curve";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { PAINT_SAMPLER } from "../src/npr/wall-paint";
import { WALL_WEAR, WALL_WEAR_GLSL, WALL_WORN_AIR_GLSL, WALL_WORN_DAY_GLSL, WEAR_SAMPLER, WORN, WORN_LITE } from "../src/npr/wall-wear";
import { WORN_MARK, type WallCode, wallAlpha } from "../src/npr/worn-mark";
import { trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type GlslProgram, type Value, functionText, glslProgram } from "./glsl-functions";

/** A worn wall of the fronts of 2077 worked out on the CPU (`wall-wear.ts`, ADR-0143 P3a-3): its own GLSL, the patterns made up by the test. */

export type Vec = readonly number[];
export const seenOf = (c: Vec): number => c.reduce((s, x, i) => s + x * SEEN[i]!, 0);

/** What the two textures hold at a place of theirs: the wear's noises, cracks and net, and the coat's strokes. */
export interface Patterns {
  readonly coarse: number;
  readonly fine: number;
  readonly crack: number;
  readonly net: number;
  readonly coat: number;
}
const EVEN: Patterns = { coarse: 0.5, fine: 0.5, crack: 0, net: 0, coat: 0 };
type Drawn = Partial<Patterns> | ((u: number, v: number, sampler: string) => Partial<Patterns>);

let drawn: Drawn = {};
let px: Vec = [0.001, 0.001];
let looks: { readonly sampler: string; readonly at: Vec }[] = [];
/** What `fwidth` gives a single number: how fast a pattern changes from pixel to pixel. */
let steep = 0;

const texel = (sampler: Value, uv: Value): Value => {
  const name = sampler === 1 ? WEAR_SAMPLER : PAINT_SAMPLER;
  const [u, v] = uv as number[];
  looks.push({ sampler: name, at: [u!, v!] });
  const p = { ...EVEN, ...(typeof drawn === "function" ? drawn(u!, v!, name) : drawn) };
  return sampler === 1 ? [p.coarse, p.fine, p.crack, p.net] : [0.5, 0.5, 0.5, p.coat];
};
const extern = {
  texture2D: texel, textureGrad: texel,
  fwidth: (v: Value): Value => (Array.isArray(v) ? [...px] : steep),
  dFdx: (): Value => [px[0]!, 0], dFdy: (): Value => [0, px[1]!],
};
const HASH = "float hash(vec2 p) {\n  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);\n}\n";
const PARTS = ["float facadeMaterial(", "void facadeDecode("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
/** What the shader does in `main` once the sun is known, and after the mist, as functions of what they read there. */
const AFTER = `vec3 dayOf(vec3 albedo, float moon) {\n${WALL_WORN_DAY_GLSL}\n  return albedo;\n}\nvec3 airOf(vec3 color, float dist) {\n${WALL_WORN_AIR_GLSL}\n  return color;\n}\n`;
const programs = new Map<string, GlslProgram>();
const programOf = (defines: readonly string[]): GlslProgram => {
  const key = defines.join(" ");
  const made = programs.get(key) ?? glslProgram(HASH + PARTS + WALL_WEAR_GLSL + AFTER, [WORN, "FACADE", ...defines], extern);
  programs.set(key, made);
  return made;
};

export interface How {
  readonly drawn?: Drawn;
  /** Metres to a pixel, along and up. */
  readonly px?: number | Vec;
  readonly steep?: number;
  readonly lite?: boolean;
  readonly neon?: boolean;
  readonly painted?: boolean;
  readonly globals?: Readonly<Record<string, Value>>;
}
/** Any function of the wear's GLSL. */
export const wear = (name: string, args: readonly Value[], o: How = {}) => {
  drawn = o.drawn ?? {};
  px = typeof o.px === "object" ? o.px : [o.px ?? 0.001, o.px ?? 0.001];
  steep = o.steep ?? 0;
  looks = [];
  const program = programOf([...(o.neon ? ["NEON"] : []), ...(o.lite ? [WORN_LITE] : []), ...(o.painted ? ["PAINTED"] : [])]);
  const { value, out } = program.call(name, args, { [WEAR_SAMPLER]: 1, [PAINT_SAMPLER]: 2, sunDir: [0, 0.4, 0.9], selfLit: 1, cameraPosition: [0, 0, 10], vWorldPos: [0, 0, 0], ...o.globals });
  return { value, out, looks };
};

/** The wall at q as `wearPlace` has it, its edge ragged by a noise about 0.5: how far inside a place without plaster it is (m). */
export const spotAt = (args: readonly Value[], ragged: number): number => wear("wearRagged", [wear("wearPlace", args).value, ragged]).value as number;

/** A neutral plaster: no warm house, no silver, no calm and no red one. */
export const PLASTER: Vec = [0.5, 0.4, 0.5];
/** A tenement of three bays of 3 m and storeys of 3 m over a ground floor of 3.75, its fields left out, no pipe. */
export const HOUSE = { storey: 3, bay: 3, bays: 3, ground: 3.75, style: 1, seed: 0.4 } as const;
export const VISION: WallCode = { state: 1, rows: 0, under: false, floors: 3 };

export interface WallAt extends How {
  readonly q: Vec;
  readonly night?: number;
  readonly albedo?: Vec;
  readonly hue?: Vec;
  readonly code?: Partial<WallCode>;
  /** The alpha itself, in place of a code's. */
  readonly alpha?: number;
  readonly style?: number;
  readonly seed?: number;
  readonly bays?: number;
  readonly bay?: number;
  /** 1 a pipe at the wall's start, 2 at its end. */
  readonly pipe?: 0 | 1 | 2;
  /** For a trim: its mark in place of a wall's. */
  readonly trim?: number;
  readonly n?: Vec;
  readonly meta?: Vec;
}
/** The wall at q (m along it and up): `k` = what is left of its paint's light, channel by channel, in linear light and before the night's power; `out` the shader's own variables after it. */
export const wall = (o: WallAt) => {
  const night = o.night ?? 1;
  const albedo = o.albedo ?? [0.4, 0.4, 0.4];
  const seed = o.seed ?? HOUSE.seed;
  const [x, y] = o.trim === undefined ? wallMeta(HOUSE.storey, o.bay ?? HOUSE.bay, o.style ?? HOUSE.style, seed) : trimMeta(seed);
  const mark = o.trim ?? 1 + 3 * (o.bays ?? HOUSE.bays) + (o.pipe ?? 0);
  const { value, out, looks: seen } = wear("wallWear", [[...albedo], [...o.q], [...(o.meta ?? [x, y + WORN_MARK * mark])], o.alpha ?? wallAlpha({ ...VISION, ...o.code }), [...(o.n ?? [0, 0, 1])], night, [...(o.hue ?? PLASTER)], 0.5], o);
  const paint = value as number[];
  const power = (1 + (WALL_WEAR.night - 1) * night) / FILM.gamma;
  const k = paint.map((c, i) => (c / albedo[i]!) ** (1 / power));
  return { paint, k, bare: out["wearBare"] as number, out, looks: seen };
};
/** How many metres each pattern's tile is along the wall, look by look: read at a place and 10 cm on. */
export const tilesOf = (at: (u: number) => { readonly looks: readonly { readonly at: Vec }[] }): number[] => {
  const [here, on] = [at(2.7).looks, at(2.8).looks];
  return here.map((l, i) => 0.1 / (on[i]!.at[0]! - l.at[0]!));
};
