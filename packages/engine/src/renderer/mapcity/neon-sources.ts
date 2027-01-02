import { DISTRICT_PALETTES } from "../../npr/district-palette";
import { DUSK_LOOK } from "../../npr/dusk-look";
import type { NeonSource } from "../../npr/neon-field";
import { shopLight, shopWide, warmFront } from "../../npr/shop-fronts";
import { onClinicWall } from "../../npr/worn-mark";
import { POND } from "../../npr/koi-pond";
import type { MeshSink, Vec } from "../mesh-sink";
import type { WetPane } from "../../npr/wet-panes";
import { type FacadeFrame, type Wall, hiddenWall, seedBin } from "./facade-frame";
import { doorwaysOn } from "./facade-plan";
import { pondReach } from "./koi-wall";
import { ROD_SEED } from "./neon-curtain";
import { LAMP_SEED, LANTERN_SEED, MAP_SIGN_KIND, NEAR_ONLY } from "./sign-plan";

/**
 * The city's lights as sources of the light in the air (ADR-0143 P1d-2, `npr/neon-field.ts`), read off what is drawn: every
 * sign, tube, rod and lantern of a cell is a quad of its sign mesh with its own colour and kind, so a new kind of sign, a
 * board left out by a place of remembrance and a hologram that went off are right here without a list of their own.
 */

type Colour = readonly [number, number, number];

export const NEON_POWER = {
  /** A board: over `size` metres of it one source, `gain` times `least` and `more` for each square metre of it, `most` at the most; how far (m); this far off its wall. */
  sign: { size: 1.7, gain: 0.42, least: 0.5, more: 0.35, most: 1.5, reach: 7, out: 0.75 },
  /** The game's own signs are of full letters: so many times stronger than a board of the map, and they reach further (m). */
  own: { gain: 5.4, reach: 11 },
  /** The wall right by a board shines the most: so many times its strength more there and so far (m), a board of the map and a sign of the game's. */
  close: { gain: 3.3, own: 1.8, reach: 3.2 },
  /** A hologram, a pane of light half as strong as a board. */
  holo: 0.45,
  /** A line under the eaves: one every so many metres. */
  tube: { every: 2, power: 0.26, reach: 4.4, out: 0.7 },
  /** A curtain's rod: the vision has every third at 0.55. */
  rod: { power: 0.183, reach: 6 },
  lantern: { power: 0.1, reach: 3.8 },
  /** A shop front throws its light over the street: one every so many metres of it, this strong for a whole one, so far off the wall, which has the front's light of its own (`shopSpill`), and so high. */
  shop: { every: 3, power: 2.2, reach: 8, out: 1.3, up: 1.3 },
  /** A street lamp. */
  lamp: { power: 0.9, reach: 14 },
} as const;

const P = NEON_POWER;
const K = MAP_SIGN_KIND;
/** What throws no light on a wall: the mirrored streaks, beams, mist, glass, the plaques' small print and the blinking strips. */
const DARK_KINDS: ReadonlySet<number> = new Set([K.name, K.reflection, K.beam, K.mist, K.strobe, K.glass]);
const HOLO_KINDS: ReadonlySet<number> = new Set([K.holo, K.holoPanel]);

const linear = (c: Colour): Colour => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2];

/** A tube's colour as the dusk draws it (`districtNeon` in `dusk-look.ts`): over to the nearer of its district's two. */
export const tubeColour = (c: Colour, neon: readonly [string, string] | null): Colour => {
  if (!neon) return c;
  const v = Math.max(c[0], c[1], c[2], 0.001);
  const far = (to: Colour): number => Math.hypot(c[0] / v - to[0], c[1] / v - to[1], c[2] / v - to[2]);
  const [a, b] = neon.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as Colour) as [Colour, Colour];
  const to = far(a) < far(b) ? a : b;
  const s = DUSK_LOOK.neon.share;
  return [c[0] + (to[0] * v - c[0]) * s, c[1] + (to[1] * v - c[1]) * s, c[2] + (to[2] * v - c[2]) * s];
};

/** Quads that light as one: the letters of a name, the panes of a lantern, the sides of a rod. */
interface Heap {
  area: number;
  x: number;
  y: number;
  z: number;
  n: [number, number, number];
  readonly color: Colour;
  readonly what: "sign" | "holo" | "rod" | "lantern";
}

/** A quad of the sink: its corner, its two edges, their lengths and its normal. */
const quadAt = (sink: MeshSink, v: number) => {
  const p = (i: number): [number, number, number] => [sink.positions[3 * (v + i)]!, sink.positions[3 * (v + i) + 1]!, sink.positions[3 * (v + i) + 2]!];
  const [a, b, , d] = [p(0), p(1), p(2), p(3)];
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const;
  const n = [sink.normals[3 * v]!, sink.normals[3 * v + 1]!, sink.normals[3 * v + 2]!] as const;
  return { a, e1, e2, n, w: Math.hypot(...e1), h: Math.hypot(...e2) };
};

/** The sources of a cell's sign mesh; `dusk`: the tubes lean to their district's neon. */
export const signSources = (sink: MeshSink, neon: readonly [string, string] | null): NeonSource[] => {
  const out: NeonSource[] = [];
  const heaps = new Map<string, Heap>();
  // Every light of the plans is a quad, two faces on four corners in order (`MeshSink.quad`, `quadUv`); a lone triangle lights nothing.
  for (let i = 0; i + 5 < sink.indices.length; i += 6) {
    const v = sink.indices[i]!;
    if (Math.max(sink.indices[i + 1]!, sink.indices[i + 2]!, sink.indices[i + 4]!, sink.indices[i + 5]!) !== v + 3) {
      i -= 3;
      continue;
    }
    const near = Math.round(sink.uvs2[2 * v + 1]!);
    const kind = near >= NEAR_ONLY.kind ? near - NEAR_ONLY.kind : near;
    const seed = sink.uvs2[2 * v]!;
    if (DARK_KINDS.has(kind)) continue;
    const { a, e1, e2, n, w, h } = quadAt(sink, v);
    const area = w * h;
    if (!(area > 0)) continue;
    const own: Colour = [sink.colors[4 * v]!, sink.colors[4 * v + 1]!, sink.colors[4 * v + 2]!];
    const tube = kind === K.tube;
    const is = (s: number): boolean => tube && Math.abs(seed - s) < 0.5;
    if (is(LAMP_SEED)) continue;
    const lantern = is(LANTERN_SEED.pane) || is(LANTERN_SEED.flat);
    const rod = is(ROD_SEED);
    if (tube && !lantern && !rod) {
      const color = linear(tubeColour(own, neon));
      const long = Math.max(w, h);
      const along = w >= h ? e1 : e2;
      const across = w >= h ? e2 : e1;
      const count = Math.max(1, Math.round(long / P.tube.every));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const at = (c: 0 | 1 | 2): number => a[c] + along[c] * t + across[c] * 0.5 + n[c] * P.tube.out;
        // Short pieces (a letter's stroke, a frame's side) are as much weaker.
        out.push({ x: at(0), y: at(1) - 0.3, z: at(2), color, power: P.tube.power * Math.min(1, long / P.tube.every), reach: P.tube.reach });
      }
      continue;
    }
    const what = lantern ? "lantern" : rod ? "rod" : HOLO_KINDS.has(kind) ? "holo" : "sign";
    const round = lantern || rod;
    const [nu, nv] = round ? [1, 1] : [Math.max(1, Math.round(w / P.sign.size)), Math.max(1, Math.round(h / P.sign.size))];
    const size = round ? 0.4 : P.sign.size;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const at = (c: 0 | 1 | 2): number => a[c] + (e1[c] * (i + 0.5)) / nu + (e2[c] * (j + 0.5)) / nv;
      const [x, y, z] = [at(0), at(1), at(2)];
      const cell = [x, round ? y / 4 : y, z].map((c) => Math.floor(c / size)).join();
      const key = `${what}|${cell}|${round ? "" : n.map((c) => Math.round(c * 2)).join()}|${own.map((c) => Math.round(c * 8)).join()}`;
      const part = area / (nu * nv);
      const heap = heaps.get(key) ?? { area: 0, x: 0, y: 0, z: 0, n: [0, 0, 0], color: own, what };
      heaps.set(key, heap);
      heap.area += part;
      heap.x += x * part;
      heap.y += y * part;
      heap.z += z * part;
      for (const c of [0, 1, 2] as const) heap.n[c] += n[c] * part;
    }
  }
  for (const heap of heaps.values()) out.push(...ofHeap(heap));
  return out;
};

const ofHeap = ({ area, x, y, z, n, color, what }: Heap): NeonSource[] => {
  const at = { x: x / area, y: y / area, z: z / area, color: linear(color) };
  if (what === "lantern") return [{ ...at, power: P.lantern.power, reach: P.lantern.reach, hangs: true }];
  if (what === "rod") return [{ ...at, power: P.rod.power, reach: P.rod.reach, by: "rod", hangs: true }];
  const len = Math.hypot(...n) || 1;
  const out: Colour = [n[0] / len, n[1] / len, n[2] / len];
  const S = P.sign;
  const power = S.gain * Math.min(S.most, S.least * Math.min(1, area) + S.more * area) * (what === "holo" ? P.holo : 1);
  const board: NeonSource = { x: at.x + out[0] * S.out, y: at.y + out[1] * S.out, z: at.z + out[2] * S.out, color: at.color, power, reach: S.reach, n: out };
  return what === "holo" ? [board] : [board, { ...board, power: power * P.close.gain, reach: P.close.reach }];
};

/** A lit shop front as it is drawn: where along its wall (m), and its light. */
interface Front {
  readonly f: FacadeFrame;
  readonly w: Wall;
  readonly from: number;
  readonly to: number;
  readonly light: Colour;
}

/**
 * Whether a building's shop fronts are counted on past a doorway, as the fronts of 2077 are (`walls`, `runOn`); the others' start anew there. Null: from the wall's start as if it had no doorway,
 * which gives a light by one another front's colour or stands it in the opening: the light of the city without the wet look (ADR-0143 P1c).
 */
export type CountsOn = ((f: FacadeFrame) => boolean) | null;

/** The pieces of a wall's ground floor beside its doorways, from and to (m along it). */
const besideDoorways = (f: FacadeFrame, w: Wall): readonly (readonly [number, number])[] => {
  const out: [number, number][] = [];
  let u = 0;
  for (const o of doorwaysOn(w, f.b.doorways ?? [])) {
    if (o.u0 > u) out.push([u, o.u0]);
    u = Math.max(u, o.u1);
  }
  if (u < w.length) out.push([u, w.length]);
  return out;
};

/** The lit shop fronts, each where the wall has it; none with its shutter down. */
const litFronts = (frames: readonly FacadeFrame[], countsOn: CountsOn): Front[] =>
  frames.flatMap((f) => (!f.style.shopfront || f.b.lifted ? [] : f.walls.flatMap((w) => {
    if (w.bay <= 0 || w.length < 3 || hiddenWall(f, w)) return [];
    const seed = seedBin(f.style.seed);
    const wide = w.bay * shopWide(seed);
    const clinic = countsOn !== null && onClinicWall((w.a.x + w.b.x) / 2, (w.a.z + w.b.z) / 2);
    return (countsOn ? besideDoorways(f, w) : [[0, w.length] as const]).flatMap(([start, end]) => {
      const zero = !countsOn || countsOn(f) ? 0 : start;
      const first = Math.floor((start - zero) / wide);
      return Array.from({ length: Math.ceil((end - zero) / wide - 0.01) - first }, (_, i): Front[] => {
        const c = first + i;
        const [from, to] = [Math.max(start, zero + c * wide), Math.min(zero + (c + 1) * wide, end)];
        const t = (from + to) / 2 / w.length;
        const light = shopLight(seed, c, clinic, warmFront(seed, c, w.a.x + (w.b.x - w.a.x) * t, w.a.z + (w.b.z - w.a.z) * t, w.nz));
        return light ? [{ f, w, from, to, light }] : [];
      }).flat();
    });
  })));

/** The light of the shop fronts over the street before them, each in the front's own colour; none from a shutter. A cyan one is a venue's and tells there as its neon does. */
export const shopSources = (frames: readonly FacadeFrame[], countsOn: CountsOn = null): NeonSource[] => {
  const S = P.shop;
  return litFronts(frames, countsOn).flatMap(({ f, w, from, to, light }) => {
    const count = Math.max(1, Math.round((to - from) / S.every));
    return Array.from({ length: count }, (_, i): NeonSource => {
      const t = (from + ((to - from) * (i + 0.5)) / count) / w.length;
      return { x: w.a.x + (w.b.x - w.a.x) * t + w.nx * S.out, y: f.b.base + S.up, z: w.a.z + (w.b.z - w.a.z) * t + w.nz * S.out, color: linear(light), power: (S.power * (to - from)) / count / S.every, reach: S.reach, n: [w.nx, 0, w.nz] as const, ...(light[2] > light[1] && light[1] > light[0] ? { by: "venue" as const } : { by: "shop" as const }) };
    });
  });
};

/** Is the front from `from` metres on along its wall one of the aquarium's? */
const pondFront = (f: FacadeFrame, w: Wall, from: number): boolean => from < (pondReach(f, w, w.bay * shopWide(seedBin(f.style.seed))) ?? 0);

/** The panes of the lit shop fronts, for a wet street that mirrors them without a pass (ADR-0143 P1c): as `facadeGlass` cuts them out of the wall. */
export const shopPanes = (frames: readonly FacadeFrame[], countsOn: CountsOn): WetPane[] =>
  litFronts(frames, countsOn).flatMap(({ f, w, from, to, light }, i) => {
    const half = 0.45 * (to - from);
    if (half < 0.3 || f.ground < 1.6) return [];
    const t = (0.5 * (from + to)) / w.length;
    const color = linear(light);
    const pane: WetPane = { x: w.a.x + (w.b.x - w.a.x) * t, z: w.a.z + (w.b.z - w.a.z) * t, y: f.b.base + 0.45, top: f.b.base + f.ground - 0.85, half, nx: w.nx, nz: w.nz, color, seed: i % 97 };
    const { light: more, wide, stone } = POND.street.phone;
    return [pondFront(f, w, from) ? { ...pane, half: half * wide, color: [color[0] * more, color[1] * more, color[2] * more], stone } : pane];
  });

/** A sign or a lamp of the game's own on a wall ("RAMEN", "KLINIKA", "NEON KOI"): a board's sources along it, those of the street as high as its point light and those of the wall right by it, or a lamp's one; `light` is what it has for the point lights. */
export const propSources = (view: { readonly kind: string; readonly size?: { readonly x: number; readonly y: number; readonly z: number } }, light: { readonly position: { readonly x: number; readonly y: number; readonly z: number }; readonly color: string; readonly close?: number }, at: { readonly x: number; readonly y: number; readonly z: number }): NeonSource[] => {
  const color = [1, 3, 5].map((i) => parseInt(light.color.slice(i, i + 2), 16) / 255) as unknown as Colour;
  const { x, y, z } = light.position;
  if (view.kind !== "neon" || !view.size) return lampSources([{ x, y, z, color }]);
  const S = P.sign;
  const [ox, oz] = [x - at.x, z - at.z];
  const len = Math.hypot(ox, oz) || 1;
  const n: Colour = [ox / len, 0, oz / len];
  const wide = Math.max(view.size.x, view.size.z);
  const [nu, nv] = [Math.max(1, Math.round(wide / S.size)), Math.max(1, Math.round(view.size.y / S.size))];
  const power = P.own.gain * S.gain * Math.min(S.most, S.least + (S.more * wide * view.size.y) / (nu * nv));
  return Array.from({ length: nu * nv }, (_, i): NeonSource[] => {
    const along = (((i % nu) + 0.5) / nu - 0.5) * wide;
    const up = ((Math.floor(i / nu) + 0.5) / nv - 0.5) * view.size!.y;
    const board: NeonSource = { x: at.x + n[0] * S.out - n[2] * along, y: y + up, z: at.z + n[2] * S.out + n[0] * along, color: linear(color), power, reach: P.own.reach, n, by: "own" };
    return [board, { ...board, y: at.y + up, power: power * P.close.own * (light.close ?? 1), reach: P.close.reach }];
  }).flat();
};

/** The board of a sign of the game's own, for the same street; null for a lamp. Its letters and its frame shine, not all of it. */
export const signPane = (view: { readonly kind: string; readonly size?: { readonly x: number; readonly y: number; readonly z: number } }, light: { readonly position: { readonly x: number; readonly z: number }; readonly color: string }, at: { readonly x: number; readonly y: number; readonly z: number }): WetPane | null => {
  if (view.kind !== "neon" || !view.size) return null;
  const { size } = view;
  const [ox, oz] = [light.position.x - at.x, light.position.z - at.z];
  const len = Math.hypot(ox, oz) || 1;
  const color = linear([1, 3, 5].map((i) => parseInt(light.color.slice(i, i + 2), 16) / 255) as unknown as Colour);
  return { x: at.x, z: at.z, y: at.y - size.y / 2, top: at.y + size.y / 2, half: Math.max(size.x, size.z) / 2, nx: ox / len, nz: oz / len, color, seed: 0 };
};

/** The lanterns on chance's cables in the look without the fronts of 2077: boxes of the near mesh, which light nothing but hang there. */
export const hungSources = (spots: readonly Vec[]): NeonSource[] => spots.map(({ x, y, z }) => ({ x, y, z, color: [0, 0, 0], power: 0, reach: P.lantern.reach, hangs: true }));

/** The street lamps, from the list the wet street mirrors. */
export const lampSources = (lamps: readonly { readonly x: number; readonly y: number; readonly z: number; readonly color: Colour }[]): NeonSource[] =>
  lamps.map(({ x, y, z, color }) => ({ x, y, z, color: linear(color), power: P.lamp.power, reach: P.lamp.reach, by: "lamp" }));

/** The two neons of a place's district; the tubes keep their own colour without the dusk. */
export const neonOf = (district: keyof typeof DISTRICT_PALETTES | null): readonly [string, string] => DISTRICT_PALETTES[district ?? "shinsekai-7"].neon;
