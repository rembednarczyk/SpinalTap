import { type CityKitData, swatchUv } from "../city-kit-data";

/**
 * A drone's lights as lamps, not blocks (the user's note of 22.11): every light of the model (its triangles on a neon
 * swatch: the patrol's red and blue bar, the navigation lights and the white strobes on the fans' ducts, the belly
 * light) is cut out and drawn again as a lens, a low dome over its footprint on a dark housing ring, round in plan, as
 * a lamp's lens is. One light is one run of triangles sharing corners (G-1155: grouped by swatch and side, the bar and a
 * navigation light became one lens between them, in the air). A lamp is a box set into the airframe with the face it
 * stands on left open (tools/city_drones.py, `boxDrone`): its housing goes on that foot, its dome looks away from it. A
 * closed box looks along its thinnest side, away from the drone's middle; a long thin one (a screen's neon stripes)
 * stays a strip. Aviation's lights (FAA AC 20-30, EASA CS-23): steady red on the left, green on the right, white
 * anti-collision strobes; a light that flashes keeps its dome in a range of its own, so the views blink it (`flashLit`)
 * and its housing stays. Pure data, no Babylon.
 */

/** A drone's mesh as data, one template drawn at every drone of its kind. */
export interface DroneTemplate {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly colors: Float32Array;
  readonly indices: Uint32Array;
  readonly vertexCount: number;
  /** The lights that flash (their vertex ranges), none when absent. */
  readonly flashes?: readonly DroneFlash[];
}

/** How a light flashes: `hz` times a second, lit for `duty` of each cycle from `phase` in it. */
export interface Blink {
  readonly phase: number;
  readonly hz: number;
  readonly duty: number;
  /** Only a light on the drone's top flashes (the patrol's bar, not its belly light of the same blue). */
  readonly top?: boolean;
}

/** A range of the template's vertices that flashes, and how. */
export interface DroneFlash extends Blink {
  readonly from: number;
  readonly to: number;
}

export interface LensedTemplate extends DroneTemplate {
  readonly flashes: readonly DroneFlash[];
}

/** The anti-collision strobes' swatch: the cold white of the lit windows. */
export const STROBE_SWATCH = "win-white";
/** The strobes: 60 flashes a minute (aviation's 40 to 100), each a sixth of a second. */
export const STROBE: Blink = { phase: 0, hz: 1, duty: 0.16 };

/** Is a flash lit at `time` (the game's seconds), `beat` (0 to 1) shifting its cycle per drone? */
export const flashLit = (f: Blink, time: number, beat: number): boolean => {
  const u = (time * f.hz + f.phase + beat) % 1;
  return (u < 0 ? u + 1 : u) < f.duty;
};

/** The lights' swatches. */
const LIGHTS: ReadonlySet<string> = new Set(["neon-red", "neon-blue", "neon-green", "neon-amber", "neon-pink", "neon-cyan", STROBE_SWATCH]);
/** Segments round a lens and its rings up (a dome of a few steps reads round at a drone's size). */
const SEG = 12;
const RINGS = 3;
/** The housing's ring: this much wider than the lens (on the old light's footprint), this tall, on the kit's dark trim. */
const RIM = 0.015;
const RIM_H = 0.012;
/** A light this many times longer than wide is a strip, not a lamp. */
const STRIP = 3;

type V = readonly [number, number, number];

interface Light {
  readonly swatch: string;
  readonly tris: number[];
  readonly min: [number, number, number];
  readonly max: [number, number, number];
}

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-4;

/** The template's light triangles by light (one run of triangles of a swatch sharing corners), and the rest. */
const splitLights = (data: CityKitData, t: DroneTemplate): { keep: number[]; lights: Light[] } => {
  const uvOf = [...LIGHTS].map((s) => [s, swatchUv(data, s)] as const);
  const swatchOf = (v: number): string | null => uvOf.find(([, uv]) => near(t.uvs[v * 2] ?? -1, uv[0]) && near(t.uvs[v * 2 + 1] ?? -1, uv[1]))?.[0] ?? null;
  const at = (v: number): string => `${Math.round(t.positions[v * 3]! * 1e4)},${Math.round(t.positions[v * 3 + 1]! * 1e4)},${Math.round(t.positions[v * 3 + 2]! * 1e4)}`;
  const keep: number[] = [];
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r)!;
    return r;
  };
  const lit: { key: string; s: string; tri: number[] }[] = [];
  for (let i = 0; i < t.indices.length; i += 3) {
    const tri = [t.indices[i]!, t.indices[i + 1]!, t.indices[i + 2]!];
    const s = swatchOf(tri[0]!);
    if (!s || tri.some((v) => swatchOf(v) !== s)) {
      keep.push(...tri);
      continue;
    }
    const keys = tri.map((v) => `${s}:${at(v)}`);
    for (const k of keys) if (!parent.has(k)) parent.set(k, k);
    for (const k of keys.slice(1)) parent.set(find(k), find(keys[0]!));
    lit.push({ key: keys[0]!, s, tri });
  }
  const lights = new Map<string, Light>();
  for (const { key, s, tri } of lit) {
    const root = find(key);
    const l = lights.get(root) ?? { swatch: s, tris: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    l.tris.push(...tri);
    for (const v of tri) {
      for (let a = 0; a < 3; a++) {
        l.min[a] = Math.min(l.min[a]!, t.positions[v * 3 + a]!);
        l.max[a] = Math.max(l.max[a]!, t.positions[v * 3 + a]!);
      }
    }
    lights.set(root, l);
  }
  // In a fixed order (by swatch and place), so the same model gives the same template.
  const order = (l: Light): string => `${l.swatch}:${l.min.map((x) => x.toFixed(3)).join(",")}`;
  return { keep, lights: [...lights.values()].sort((a, b) => (order(a) < order(b) ? -1 : 1)) };
};

/**
 * The side a lamp stands on: the one face of its box left open (its foot, on the airframe), as the axis and the way it
 * looks (away from the foot); null for a closed box.
 */
const openFoot = (t: DroneTemplate, l: Light): { axis: number; out: 1 | -1 } | null => {
  const open: { axis: number; out: 1 | -1 }[] = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const end of [l.min[axis]!, l.max[axis]!]) {
      let face = false;
      for (let i = 0; i < l.tris.length && !face; i += 3) face = [0, 1, 2].every((k) => Math.abs(t.positions[l.tris[i + k]! * 3 + axis]! - end) < 1e-4);
      if (!face) open.push({ axis, out: end === l.min[axis] ? 1 : -1 });
    }
  }
  return open.length === 1 ? open[0]! : null;
};

/** The vertex arrays a lensed template is built into. */
interface Out {
  readonly pos: number[];
  readonly nor: number[];
  readonly uvs: number[];
  readonly col: number[];
  readonly ind: number[];
}

/**
 * A light's lens: the housing ring on its foot (its side toward the airframe along `axis`), the dome out to its other
 * side, over its footprint less the ring. Returns where its dome starts (what flashes: the housing stays).
 */
const addLens = (o: Out, l: Light, axis: number, out: number, uv: readonly [number, number], trim: readonly [number, number]): number => {
  const [ua, va] = [(axis + 1) % 3, (axis + 2) % 3];
  const c = [0, 1, 2].map((a) => (l.min[a]! + l.max[a]!) / 2);
  const ru = Math.max((l.max[ua]! - l.min[ua]!) / 2 - RIM, 0.01);
  const rv = Math.max((l.max[va]! - l.min[va]!) / 2 - RIM, 0.01);
  // No taller than the light it replaces: the ring and the dome within its box, so the drone keeps its size.
  const h = Math.max(l.max[axis]! - l.min[axis]! - RIM_H, 0.01);
  const foot = out > 0 ? l.min[axis]! : l.max[axis]!;
  /** A vertex at `w` out from the foot and (u, v) across, its normal (nw out, nu, nv across). */
  const vert = (w: number, u: number, v: number, nw: number, nu: number, nv: number, t: readonly [number, number]): number => {
    const p = [0, 0, 0];
    const n = [0, 0, 0];
    p[axis] = foot + out * w;
    p[ua] = c[ua]! + u;
    p[va] = c[va]! + v;
    n[axis] = out * nw;
    n[ua] = nu;
    n[va] = nv;
    o.pos.push(p[0]!, p[1]!, p[2]!);
    o.nor.push(n[0]!, n[1]!, n[2]!);
    o.uvs.push(t[0], t[1]);
    o.col.push(1, 1, 1, 1);
    return o.pos.length / 3 - 1;
  };
  // Wound as the kit's boxes (`GeometrySink.quad`): the face normal (b - a) x (c - a) against the vertex normals.
  const tri = (a: number, b: number, d: number): void => {
    const P = (k: number, i: number) => o.pos[k * 3 + i]!;
    const e1 = [P(b, 0) - P(a, 0), P(b, 1) - P(a, 1), P(b, 2) - P(a, 2)];
    const e2 = [P(d, 0) - P(a, 0), P(d, 1) - P(a, 1), P(d, 2) - P(a, 2)];
    const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const N = (i: number) => o.nor[a * 3 + i]! + o.nor[b * 3 + i]! + o.nor[d * 3 + i]!;
    if (n[0]! * N(0) + n[1]! * N(1) + n[2]! * N(2) > 0) o.ind.push(a, d, b);
    else o.ind.push(a, b, d);
  };
  // The housing: a dark ring a little wider than the lens, as tall as a bezel.
  for (let k = 0; k < SEG; k++) {
    const [a0, a1] = [(k / SEG) * 2 * Math.PI, ((k + 1) / SEG) * 2 * Math.PI];
    const [c0, s0, c1, s1] = [Math.cos(a0), Math.sin(a0), Math.cos(a1), Math.sin(a1)];
    const p0 = vert(0, (ru + RIM) * c0, (rv + RIM) * s0, 0, c0, s0, trim);
    const p1 = vert(0, (ru + RIM) * c1, (rv + RIM) * s1, 0, c1, s1, trim);
    const p2 = vert(RIM_H, (ru + RIM) * c1, (rv + RIM) * s1, 0, c1, s1, trim);
    const p3 = vert(RIM_H, (ru + RIM) * c0, (rv + RIM) * s0, 0, c0, s0, trim);
    tri(p0, p1, p2);
    tri(p0, p2, p3);
  }
  // The lens: rings of a dome (a quarter circle in profile), from the ring's top to its crown.
  const dome = o.pos.length / 3;
  const rings: number[][] = [];
  for (let r = 0; r <= RINGS; r++) {
    const a = (r / RINGS) * (Math.PI / 2);
    const [k, up] = [Math.cos(a), Math.sin(a)];
    rings.push(Array.from({ length: SEG }, (_, s) => (s / SEG) * 2 * Math.PI).map((b) => vert(RIM_H + h * up, ru * k * Math.cos(b), rv * k * Math.sin(b), up, k * Math.cos(b), k * Math.sin(b), uv)));
  }
  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < SEG; s++) {
      const [a, b] = [rings[r]![s]!, rings[r]![(s + 1) % SEG]!];
      const [c2, d] = [rings[r + 1]![s]!, rings[r + 1]![(s + 1) % SEG]!];
      tri(a, b, c2);
      tri(b, d, c2);
    }
  }
  return dome;
};

/**
 * The template with its lights as lenses. `flash` names the swatches that blink and how: the patrol's red and blue,
 * half a cycle apart; the white strobes flash always (`STROBE`). The airframe and the strips keep their triangles.
 */
export const withLenses = (data: CityKitData, t: DroneTemplate, flash: Readonly<Record<string, Blink>> = {}): LensedTemplate => {
  const { keep, lights } = splitLights(data, t);
  const o: Out = { pos: Array.from(t.positions), nor: Array.from(t.normals), uvs: Array.from(t.uvs), col: Array.from(t.colors), ind: keep };
  const trim = swatchUv(data, "dark");
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 1; i < t.positions.length; i += 3) {
    lo = Math.min(lo, t.positions[i]!);
    hi = Math.max(hi, t.positions[i]!);
  }
  const flashes: DroneFlash[] = [];
  for (const l of lights) {
    const c: V = [(l.min[0] + l.max[0]) / 2, (l.min[1] + l.max[1]) / 2, (l.min[2] + l.max[2]) / 2];
    // A closed box: a strip when long and thin, else a lamp looking along its thinnest side away from the middle.
    let foot = openFoot(t, l);
    if (!foot) {
      const size = [0, 1, 2].map((a) => l.max[a]! - l.min[a]!);
      const axis = size.indexOf(Math.min(...size));
      const across = size.filter((_, a) => a !== axis).sort((a, b) => b - a);
      if (across[0]! > STRIP * across[1]!) {
        o.ind.push(...l.tris);
        continue;
      }
      foot = { axis, out: c[axis]! >= (axis === 1 ? (lo + hi) / 2 : 0) ? 1 : -1 };
    }
    const dome = addLens(o, l, foot.axis, foot.out, swatchUv(data, l.swatch), trim);
    const blink = l.swatch === STROBE_SWATCH ? STROBE : flash[l.swatch];
    const onTop = c[1] > lo + 0.7 * (hi - lo);
    if (blink && (!blink.top || onTop)) flashes.push({ ...blink, from: dome, to: o.pos.length / 3 });
  }
  return {
    positions: Float32Array.from(o.pos),
    normals: Float32Array.from(o.nor),
    uvs: Float32Array.from(o.uvs),
    colors: Float32Array.from(o.col),
    indices: Uint32Array.from(o.ind),
    vertexCount: o.pos.length / 3,
    flashes,
  };
};
