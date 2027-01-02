import { WET_MARK, WET_MIX_FRAGMENT, wetTraceFragment } from "../src/npr/wet-mirror";
import { type GlslProgram, type Value, glslProgram } from "./glsl-functions";

/**
 * A wet street in numbers, for the tests of what it mirrors (ADR-0143 P1c): boxes over a ground at y 0, seen by a camera, their depth and
 * colour worked out ray by ray, and the passes' own GLSL run on it on the CPU (`glsl-functions.ts`).
 */

export type P3 = readonly [number, number, number];
export interface Box {
  readonly lo: P3;
  readonly hi: P3;
  /** Its colour on the screen, or the one it has at a place. */
  readonly color: P3 | ((at: P3) => P3);
}
export interface WetScene {
  readonly boxes: readonly Box[];
  /** The eye, and how far it looks down (rad); it looks along z. */
  readonly eye?: P3;
  readonly down?: number;
  /** The mark of the ground at a place (the scene's alpha), and its colour. */
  readonly mark?: (x: number, z: number) => number;
  readonly stone?: P3 | ((at: P3) => P3);
  readonly wetness?: number;
  /** The sky's light, and how much it is night. */
  readonly sky?: readonly [number, number, number, number];
  /** What the grid of the neons holds (`neon-field.ts`) at a place of its texture; none without it. */
  readonly grid?: (at: P3) => readonly number[];
  /** How far a place (x, z of its texture) is under lanterns or curtains (`neon-hung.ts`); wholly without it. */
  readonly hung?: (at: readonly number[]) => number;
  readonly haze?: number;
  readonly lamps?: readonly (readonly number[])[];
  /** So bright is the small picture's light beside the picture's own; 1 without it. */
  readonly small?: number;
}

export const SIZE = [640, 360] as const;
/** Half the picture's height at a metre: 30 degrees up and down. */
const LENS = [Math.sqrt(3) * (SIZE[1] / SIZE[0]), Math.sqrt(3), 0, 0] as const;
export const EYE: P3 = [0, 1.6, 0];
export const { stone: STONE, water: WATER, rim: RIM } = WET_MARK;

/** The camera's axes in the world, as columns. */
const axes = ({ eye = EYE, down = 0 }: WetScene): number[][] => {
  const [s, c] = [Math.sin(down), Math.cos(down)];
  return [[1, 0, 0, 0], [0, c, s, 0], [0, -s, c, 0], [...eye, 1]];
};
/** Its inverse, for directions alone. */
const viewOf = (scene: WetScene): number[][] => {
  const a = axes(scene);
  return [0, 1, 2].map((row) => [0, 1, 2].map((col) => a[col]![row]!));
};
/** Where in the picture a place of the world is seen, uv 0..1. */
export const seenAt = (scene: WetScene, [x, y, z]: P3): [number, number] => {
  const { eye = EYE } = scene;
  const d = [x - eye[0], y - eye[1], z - eye[2]];
  const [vx, vy, vz] = axes(scene).slice(0, 3).map((a) => a[0]! * d[0]! + a[1]! * d[1]! + a[2]! * d[2]!) as [number, number, number];
  return [((vx * LENS[0]) / vz) * 0.5 + 0.5, ((vy * LENS[1]) / vz) * 0.5 + 0.5];
};
/** The street under a pixel of the picture. */
export const streetAt = (scene: WetScene, u: number, v: number): P3 => {
  const { eye = EYE } = scene;
  const w = rayOf(scene, u, v);
  const t = -eye[1] / w[1];
  return [eye[0] + w[0] * t, 0, eye[2] + w[2] * t];
};
/** The way a pixel looks, a metre deep. */
const rayOf = (scene: WetScene, u: number, v: number): P3 => {
  const c = [(u * 2 - 1) / LENS[0], (v * 2 - 1) / LENS[1], 1];
  const a = axes(scene);
  return [0, 1, 2].map((i) => a[0]![i]! * c[0]! + a[1]![i]! * c[1]! + a[2]![i]! * c[2]!) as unknown as P3;
};
/** What a pixel shows: how deep it is (0: the sky), its colour and its alpha. */
const seen = (scene: WetScene, atU: number, atV: number): { readonly d: number; readonly color: readonly number[] } => {
  // Past its edge the picture is read at the edge.
  const [u, v] = [atU, atV].map((x) => Math.min(0.9999, Math.max(0.0001, x))) as [number, number];
  const { eye = EYE, boxes, mark = () => STONE, stone = [0.1, 0.1, 0.1], sky = [0, 0, 0, 1] } = scene;
  const way = rayOf(scene, u, v);
  let d = Infinity;
  let color: readonly number[] = [...sky.slice(0, 3).map((c) => c ** (1 / 2.2)), 1];
  const at = (t: number): P3 => [eye[0] + way[0] * t, eye[1] + way[1] * t, eye[2] + way[2] * t];
  if (way[1] < 0) {
    d = -eye[1] / way[1];
    const p = at(d);
    color = [...(typeof stone === "function" ? stone(p) : stone), mark(p[0], p[2])];
  }
  for (const { lo, hi, color: its } of boxes) {
    let [from, to] = [0.01, d];
    for (const i of [0, 1, 2] as const) {
      const [a, b] = [(lo[i] - eye[i]) / way[i], (hi[i] - eye[i]) / way[i]];
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    if (from >= to) continue;
    d = from;
    color = [...(typeof its === "function" ? its(at(from)) : its), 1];
  }
  return { d: d < 1000 ? d : 0, color };
};

export const light = (c: readonly number[]): number[] => {
  const l = c.slice(0, 3).map((x) => Math.max(x, 0) ** 2.2);
  return l.map((x) => x / (1 - 0.62 * Math.min(Math.max(...l), 1)));
};
export const packed = (c: readonly number[]): number[] => c.map((x) => Math.cbrt(x / 7));
export const unpacked = (c: readonly number[]): number[] => c.map((x) => 7 * x ** 3);

const programs = new Map<string, GlslProgram>();
let now: { textures: Readonly<Record<string, (uv: readonly number[]) => readonly number[]>> } = { textures: {} };
const run = (text: string, globals: Record<string, unknown>, textures: (typeof now)["textures"]): number[] => {
  const read = (sampler: Value, at: Value): Value => [...now.textures[String(sampler)]!(at as number[])];
  const program = programs.get(text) ?? glslProgram(text, [], { texture: read, texture2D: read });
  programs.set(text, program);
  now = { textures };
  const samplers = Object.fromEntries(Object.keys(textures).map((name) => [name, name]));
  return program.call("main", [], { gl_FragColor: [0, 0, 0, 0], ...samplers, ...globals } as unknown as Record<string, Value>).out["gl_FragColor"] as number[];
};
const placed = (scene: WetScene) => ({ lens: [...LENS], toWorld: axes(scene), wet: [scene.wetness ?? 1, scene.haze ?? 0, 0, 0] });

/** What a pixel of the street mirrors, linear light; null where the pass leaves it alone. */
export const traced = (scene: WetScene, u: number, v: number, quality: "high" | "medium" = "high"): number[] | null => {
  const { grid, sky = [0, 0, 0, 1] } = scene;
  const out = run(wetTraceFragment(quality, grid !== undefined), { ...placed(scene), vUV: [u, v], size: [...SIZE], view: viewOf(scene), sky: [...sky], gl_FragCoord: [Math.floor(u * SIZE[0] / 2) + 0.5, Math.floor(v * SIZE[1] / 2) + 0.5, 0, 1] }, {
    textureSampler: ([x, y]) => [...packed(light(seen(scene, x!, y!).color).map((c) => c * (scene.small ?? 1))), 1],
    sceneSampler: ([x, y]) => seen(scene, x!, y!).color,
    depthSampler: ([x, y]) => [seen(scene, x!, y!).d, 0, 0, 1],
    neonField: (at) => grid!(at as unknown as P3),
    neonHung: (at) => [scene.hung?.(at) ?? 1, 0, 0, 1],
  });
  return out[3] === 0 ? null : unpacked(out.slice(0, 3));
};

/** The street with its reflection as the last pass leaves it, where all round a pixel `mirrored` (linear light) is what the one before found; null: nothing. */
export const mixed = (scene: WetScene, u: number, v: number, mirrored: readonly number[] | null | ((uv: readonly number[]) => readonly number[])): number[] =>
  run(WET_MIX_FRAGMENT, { ...placed(scene), vUV: [u, v], texel: [1 / SIZE[0], 1 / SIZE[1]], lamps: Array.from({ length: 8 }, (_, i) => [...(scene.lamps?.[i] ?? [0, 0, 0, 0])]) }, {
    textureSampler: (uv) => (typeof mirrored === "function" ? mirrored(uv) : mirrored ? [...packed(mirrored), 1] : [0, 0, 0, 0]),
    sceneSampler: ([x, y]) => seen(scene, x!, y!).color,
    depthSampler: ([x, y]) => [seen(scene, x!, y!).d, 0, 0, 1],
    smallSampler: ([x, y]) => [...packed(light(seen(scene, x!, y!).color)), 1],
  });
