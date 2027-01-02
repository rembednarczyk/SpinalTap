import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { type GlslProgram, type Tally, type Value, glslProgram, tally } from "./glsl-functions";

/** One pixel of the toon shader worked out on the CPU (`glsl-functions.ts`), as its program paints it: for the tests of what `main` does with its parts. */

export interface ToonPixel {
  readonly defines: readonly string[];
  /** Uniforms and varyings over the plain ones below. */
  readonly with?: Readonly<Record<string, Value | readonly number[] | readonly (readonly number[])[]>>;
  /** What the wet ground's probe holds, wherever it is looked at. */
  readonly probe?: readonly number[];
  /** What the paint's patterns hold at a place (`wall-paint.ts`), r and g and maybe b; the mean without them. */
  readonly pattern?: (u: number, v: number) => readonly [number, number, number?];
  /** What the wear's patterns hold (`wall-wear.ts`): the two noises, the cracks, the net. */
  readonly wear?: readonly [number, number, number, number];
  /** What the patron saint's picture (`wall-mural.ts`) holds at a place of its texture; none without it. */
  readonly picture?: (at: readonly number[]) => readonly number[];
  /** What a character's own picture holds; the middle grey without it. */
  readonly texel?: readonly number[];
  /** What the shade painted into its file (`sheetSampler`, ADR-0142) holds, of 255; 128 without it. */
  readonly drawn?: number;
  /** How much a varying changes from pixel to pixel; 0 without it. */
  readonly fwidth?: number;
  /** What a value changes by from pixel to pixel, to the right and down; nothing without it. */
  readonly slope?: (v: Value, down: boolean) => Value;
  /** The surface's far side. */
  readonly back?: boolean;
  /** What the neons' light in the air (`neon-field.ts`) holds at a place of its texture, wherever it is looked at; none without it. */
  readonly air?: (at: readonly number[]) => readonly number[];
  /** What the mist's own grid (`neonMist`) holds at a place of its texture; none without it. */
  readonly mist?: (at: readonly number[]) => readonly number[];
  /** What the light on the street from above (`neonOnStreet`) holds at a place of its texture; none without it. */
  readonly street?: (at: readonly number[]) => readonly number[];
}
/** The samplers of the mist and of the street, told apart by their number. */
const [MIST, STREET, WEAR, MURAL, SHADES] = [10, 11, 12, 13, 14];

const PLAIN: Record<string, unknown> = {
  vWorldPos: [0, 1, 0], vNormal: [0, 0, 1], vShadowPos: [0, 0, 0, 1], vUV: [1, 1], vUV2: [0, 0], vColor: [1, 1, 1, 1], vWater: [0, 0], cameraPosition: [0, 1, 5],
  baseColor: [0.5, 0.5, 0.5], emissiveColor: [0, 0, 0], shadeColor: [0.6, 0.6, 0.8], sunDir: [0, 0, 1], sunColor: [0.3, 0.35, 0.5], ambientColor: [0.3, 0.25, 0.4],
  rimColor: [1, 1, 1], rimStrength: 0.4, rimTint: [1, 0.54, 0.84, 0.55], gloss: 0, windows: 0, fill: 0, fillColor: [0.3, 0.3, 0.3], fogColor: [0.1, 0.09, 0.15], fogDensity: 0,
  pointPos: [], pointColor: [], pointClip: [], pointClipY: [], pointCount: 0, shadowParams: [0, 0.001, 0], shadowMatrix: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1e-6, 0], [0, 0, 0, 1]], flashLight: [0, 0, 0, 0], selfLit: 1, dither: 0, envStrength: 1, wetness: 1, wetTint: [1, 1, 1],
  streakLamp: [], streakColor: [], streakCount: 0, duskNow: [0, 0, 0, 0], neonTiles: 0, neonEye: [0, 0, 0, 0], neonPixel: [1, 1, 0, 0], envSampler: 0, baseSampler: 0, paintSampler: 7, wearSampler: WEAR, muralSampler: MURAL, shadowSampler: 0, shadowMovingSampler: 0, neonMist: MIST, sheetSampler: SHADES, neonOnStreet: STREET, neonAir: [0, 8, 1, 96], neonSteam: [0, 0, 0, 0], neonAt: [0, 12, 0, 1], gl_FrontFacing: true, gl_FragCoord: [100, 100, 0, 1], gl_FragColor: [0, 0, 0, 0],
};
const programs = new Map<string, GlslProgram>();
/** The body of a stroke that leaves a wall's brightness alone. */
const BODY = 0.6118;
const patterned = (uv: Value): number[] => {
  const [r, g, b = BODY] = pattern(...(uv as [number, number]));
  return [r, g, b, 1];
};
/** The derivatives of a pixel on its own. */
const flat = (v: Value): Value => (Array.isArray(v) ? v.map(() => 0) : 0);
let wear: NonNullable<ToonPixel["wear"]> = [0.5, 0.5, 0, 0];
let probe: readonly number[] = [0, 0, 0];
let pattern: NonNullable<ToonPixel["pattern"]> = () => [0.5, 0.5];
let width = 0;
let slope: ToonPixel["slope"];
let [texel, drawn]: [readonly number[], number] = [[0.5, 0.5, 0.5, 1], 128];
const dark = (): number[] => [0, 0, 0, 0];
let air: NonNullable<ToonPixel["air"]> = dark;
let mist: NonNullable<ToonPixel["mist"]> = dark;
let street: NonNullable<ToonPixel["street"]> = dark;
let picture: NonNullable<ToonPixel["picture"]> = dark;

/** The counter of the programs that are counted (`toonCost`). */
const spent: Tally = tally();

/** The colour and the alpha `main` leaves, and what they cost: numbers worked out, calls by name (a texture's read is one of `texture…` or `detailTex`). */
export const toonCost = (p: ToonPixel): { readonly color: number[]; readonly ops: number; readonly calls: ReadonlyMap<string, number> } => {
  spent.ops = 0;
  spent.calls.clear();
  const color = toonPixel(p, spent);
  return { color, ops: spent.ops, calls: new Map(spent.calls) };
};

/** The colour and the alpha `main` leaves. */
export const toonPixel = (p: ToonPixel, cost: Tally | null = null): number[] => {
  const key = `${cost ? "counted " : ""}${p.defines.join(" ")}`;
  const program = programs.get(key) ?? glslProgram(TOON_FRAGMENT, p.defines, { texture: (sampler, at) => [...(sampler === MIST ? mist : air)(at as number[])], textureLod: () => dark(), textureCube: () => [...probe, 1], detailTex: () => [0.5, 0.5, 0.5, 1], textureGrad: (sampler, at) => (sampler === MURAL ? [...picture(at as number[])] : [...wear]), texture2D: (sampler, uv) => (sampler === WEAR ? [...wear] : sampler === STREET ? [...street(uv as number[])] : sampler === 7 ? patterned(uv) : sampler === SHADES ? [drawn / 255, 0, 0, 1] : [...texel]), dFdx: (v) => (slope ? slope(v, false) : flat(v)), dFdy: (v) => (slope ? slope(v, true) : flat(v)), fwidth: (v) => (Array.isArray(v) ? v.map(() => width) : width) }, cost);
  programs.set(key, program);
  probe = p.probe ?? [0, 0, 0];
  pattern = p.pattern ?? (() => [0.5, 0.5]);
  wear = p.wear ?? [0.5, 0.5, 0, 0];
  width = p.fwidth ?? 0;
  slope = p.slope;
  [texel, drawn] = [p.texel ?? [0.5, 0.5, 0.5, 1], p.drawn ?? 128];
  air = p.air ?? dark;
  mist = p.mist ?? dark;
  street = p.street ?? dark;
  picture = p.picture ?? dark;
  const globals = structuredClone({ ...PLAIN, ...(p.back === undefined ? {} : { gl_FrontFacing: !p.back }), ...p.with }) as Record<string, Value>;
  return program.call("main", [], globals).out["gl_FragColor"] as number[];
};
