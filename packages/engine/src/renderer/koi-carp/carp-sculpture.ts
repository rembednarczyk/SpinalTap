import { TUBE_ROW } from "../koi-sign-plan";
import { plainMeta } from "../mapcity/facade-frame";
import { MeshSink, hexColor } from "../mesh-sink";
import { BEAT, LONG, type Fin, type Motion, type P3, REST, SNOUT, TIP, add, cross, dot, finMotion, fins, half, mix, patched, restFrame, skin, snoutAt, sub, swayAt, unit, whiskers } from "./carp-shape";

/**
 * The carp of sheet metal and neon on the terrace over Neon Koi (ADR-0143 P4, the user's choice A): scales in rows over a
 * dark body, smooth plates on its head, fins of folded sheet, tubes only where they carry the outline, two posts to stand on
 * and three small floodlights at its foot, whose light is in its colours. Its tail and its fins move slowly by the CPU.
 */
type Rgb = P3;
const rgb = (hex: string): Rgb => {
  const [r, g, b] = hexColor(hex);
  return [r, g, b];
};
const PAINT = { bone: rgb("#f4e7cf"), shade: rgb("#cdb7b4"), red: rgb("#e2401c"), wine: rgb("#9c2430"), gold: rgb("#f0a63a"), ink: rgb("#0d0b14"), steel: rgb("#3a3f52"), eye: rgb("#ffd98a") } as const;

/** Its paint's light in the floodlights by night and in the street's shade by day, over the paint itself. */
export const SHOWN = { night: 0.62, day: 1.5 } as const;
/** The halves of its tubes (m): with the sign's they keep to 2 hundredths of the wall (247 m²). */
const TUBE = 0.0405;
/** Over the pink tube's texture: its core is near white, and over metal in the floodlights the whole of it looked so. */
const ROSE: Rgb = [1, 0.6, 0.8];
/** The floodlights on the terrace, along the front, and the size of their glass (m). */
export const FLOODS = { x: [318.6, 315.1, 311.9], y: 12.42, z: -94.75, glass: [0.3, 0.12] } as const;
/** How far a floodlight lights the metal well (m), and the least the metal has without them, as from the street. */
const FLOOD = { reach: 3.2, least: 0.72, more: 0.62, most: 1.12 } as const;

/** What moves a vertex: how it goes with the beat, and the world's ways of `y` and `z` there. */
interface Joint extends Motion {
  readonly at: P3;
  readonly up: P3;
  readonly out: P3;
}

const META = plainMeta(0.3);
const STILL: Motion = { sway: 0, flap: [0, 0], lag: 0 };

/** One mesh of it and the joints of its vertices. */
export class Part {
  readonly sink = new MeshSink();
  readonly joints: (Joint | null)[] = [];
  /** The paint of a vertex and how much of the floodlights is on it; the tubes' and the lamps' is their own light. */
  readonly paint: { readonly c: Rgb; readonly lit: number }[] = [];

  /** A flat piece of the fish given by its own coordinates, facing away from `from`. */
  piece(pts: readonly P3[], from: P3 | null, c: Rgb, move: readonly Motion[] | null = null, both = false, tone = 1): void {
    const frames = pts.map((p) => restFrame(p[0]));
    const at = pts.map((p, i): P3 => add(add(frames[i]!.p, frames[i]!.up, p[1]), frames[i]!.out, p[2]));
    let n: P3 = [0, 0, 0];
    for (let i = 1; i + 1 < at.length; i++) n = add(n, cross(sub(at[i]!, at[0]!), sub(at[i + 1]!, at[0]!)));
    if (Math.hypot(...n) < 1e-6) return;
    n = unit(n);
    if (from && dot(n, from) < 0) n = [-n[0], -n[1], -n[2]];
    const joints = pts.map((p, i): Joint | null => {
      const m = move?.[i] ?? { ...STILL, sway: swayAt(p[0]) };
      return m.sway || m.flap[0] || m.flap[1] ? { ...m, at: at[i]!, up: frames[i]!.up, out: frames[i]!.out } : null;
    });
    this.flat(at, n, c, joints, tone);
    if (both) this.flat(at, [-n[0], -n[1], -n[2]], c, joints, tone);
  }

  flat(at: readonly P3[], n: P3, c: Rgb, joints: readonly (Joint | null)[] | null, tone = 1, uv: readonly (readonly [number, number])[] | null = null): void {
    const { sink } = this;
    const base = sink.vertexCount;
    at.forEach((p, i) => {
      sink.positions.push(...p);
      sink.normals.push(...n);
      sink.colors.push(1, 1, 1, 1);
      sink.uvs.push(...(uv?.[i] ?? [0, 0]));
      sink.uvs2.push(...META);
      this.joints.push(joints?.[i] ?? null);
      this.paint.push({ c, lit: tone * flood(p, n) });
    });
    for (let i = 1; i + 1 < at.length; i++) {
      const front = dot(cross(sub(at[i]!, at[0]!), sub(at[i + 1]!, at[0]!)), n) > 0;
      sink.indices.push(base, base + (front ? i + 1 : i), base + (front ? i : i + 1));
    }
  }

  /** A box along the world's axes. */
  box(lo: P3, hi: P3, c: Rgb, sides: string): void {
    const q = (x: 0 | 1, y: 0 | 1, z: 0 | 1): P3 => [x ? hi[0] : lo[0], y ? hi[1] : lo[1], z ? hi[2] : lo[2]];
    const all: Record<string, readonly [P3[], P3]> = {
      f: [[q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)], [0, 0, 1]],
      l: [[q(0, 0, 0), q(0, 0, 1), q(0, 1, 1), q(0, 1, 0)], [-1, 0, 0]],
      r: [[q(1, 0, 0), q(1, 0, 1), q(1, 1, 1), q(1, 1, 0)], [1, 0, 0]],
      t: [[q(0, 1, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1)], [0, 1, 0]],
    };
    for (const s of sides) this.flat(all[s]![0], all[s]![1], c, null);
  }

  /** A rod of the world with `n` sides. */
  rod(a: P3, b: P3, r: number, n: number, c: Rgb): void {
    const t = unit(sub(b, a));
    const s = unit(cross(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
    const q = cross(s, t);
    const ring = (p: P3, k: number): P3 => add(add(p, s, Math.cos((k / n) * 2 * Math.PI + 0.785) * r), q, Math.sin((k / n) * 2 * Math.PI + 0.785) * r);
    for (let k = 0; k < n; k++) {
      const pts = [ring(a, k), ring(a, k + 1), ring(b, k + 1), ring(b, k)];
      this.flat(pts, unit(sub(mix(pts[0]!, pts[1]!, 0.5), a)), c, null);
    }
  }
}

/** The floodlights' light on a face. */
const flood = (p: P3, n: P3): number => {
  let l = 0;
  for (const x of FLOODS.x) {
    const d = sub([x, FLOODS.y, FLOODS.z + 0.5], p);
    l += (Math.max(0, dot(unit(d), n)) * 0.8 + 0.2) * (FLOOD.reach ** 2 / (FLOOD.reach ** 2 + dot(d, d)));
  }
  return Math.min(FLOOD.most, FLOOD.least + FLOOD.more * l);
};

export interface CarpPlan {
  readonly metal: Part;
  readonly tubes: Part;
  /** How far along the fish each of the tubes' vertices lies, 0..1 and on past its ends: the wave of light goes by it. */
  readonly along: number[];
  /** The light seen from in front: the tubes' and the floodlights' glass (m²). */
  readonly light: number;
}

/** The way out of the spine at a point of the skin. */
const outward = (t: number, f: number): P3 => {
  const frame = restFrame(t * LONG);
  const a = (f * Math.PI) / 180;
  return add(add([0, 0, 0], frame.up, Math.sin(a)), frame.out, Math.cos(a));
};

const body = (b: Part): void => {
  // The dark under the scales: the gaps between them are their ink.
  const [n, m] = [14, 8];
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const q = (a: number, c: number): P3 => skin(0.02 + (a / n) * 0.98, (c / m) * 360, -0.05);
    b.piece([q(i, k), q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)], outward((i + 0.5) / n, ((k + 0.5) / m) * 360), PAINT.ink);
  }
  const [rows, from, to] = [13, 0.235, 0.985];
  for (let i = 0; i < rows; i++) {
    const t = from + ((to - from) * i) / rows;
    const dt = ((to - from) / rows) * 1.26;
    const count = Math.max(6, Math.round(5 + (7 * half(t)) / half(0.3)));
    for (let k = 0; k < count; k++) {
      const f = (((k + (i % 2) * 0.5) * 360) / count + 90) % 360;
      const g = f > 180 ? f - 360 : f;
      const w = (0.455 * 360) / count;
      const red = patched(t + dt / 2, g);
      const tone = g > -38 && g < 150 ? 1 : g < -150 ? 0.8 : 0.4;
      const c = red ? (tone < 0.7 ? PAINT.wine : PAINT.red) : tone < 0.7 ? PAINT.shade : PAINT.bone;
      const tip = 0.62;
      b.piece([skin(t, f - w, 0.012), skin(t, f + w, 0.012), skin(t + dt * tip, f + w * 0.96, 0.1), skin(t + dt, f, 0.115), skin(t + dt * tip, f - w * 0.96, 0.1)], outward(t + dt / 2, f), c, null, false, tone * ((i * 3 + k) % 5 === 0 ? 0.88 : 1));
    }
  }
};

const head = (b: Part): void => {
  const rings = [0, 0.045, 0.1, 0.165, 0.245];
  const angles = [-180, -140, -100, -62, -25, 8, 38, 68, 90, 125, 155, 180];
  const q = (t: number, f: number): P3 => skin(t + (t > 0.2 ? 0.018 * Math.cos((f * Math.PI) / 180) : 0), f, 0.03 + (t > 0.2 ? 0.05 : 0));
  for (let i = 0; i < 4; i++) for (let k = 0; k + 1 < angles.length; k++) {
    const f = (angles[k]! + angles[k + 1]!) / 2;
    const seen = f > -40 && f < 150;
    const c = f > 30 && f < 150 && i > 0 ? PAINT.red : seen ? PAINT.bone : PAINT.shade;
    b.piece([q(rings[i]!, angles[k]!), q(rings[i]!, angles[k + 1]!), q(rings[i + 1]!, angles[k + 1]!), q(rings[i + 1]!, angles[k]!)], outward((rings[i]! + rings[i + 1]!) / 2, f), c, null, false, seen ? 1 : 0.62);
  }
  // Its snout is rounded and of bone, as the hologram's: a flat black end was the mouth of a pipe from the clinic's side.
  const on = (i: number, f: number): P3 => snoutAt(i, f, i ? 0 : 0.03);
  const front = REST.along(0);
  for (let k = 0; k + 1 < angles.length; k++) {
    const [f, g] = [angles[k]!, angles[k + 1]!];
    const seen = f + g > -80 && f + g < 300;
    for (let i = 0; i < SNOUT.length; i++) {
      const pts = i + 1 < SNOUT.length ? [on(i, f), on(i, g), on(i + 1, g), on(i + 1, f)] : [on(i, f), on(i, g), [-TIP, 0, 0] as P3];
      b.piece(pts, add(outward(0, (f + g) / 2), front, -i), seen ? PAINT.bone : PAINT.shade, null, false, seen ? 1 : 0.62);
    }
  }
  const ink = (line: readonly P3[], r: number): void => tube(b, line, r, (at, n, joints) => b.flat(at, n, PAINT.ink, joints));
  ink(Array.from({ length: 7 }, (_, i) => skin(0.232 + 0.018 * Math.cos(((-75 + i * 25) * Math.PI) / 180), -75 + i * 25, 0.11)), 0.05);
  // Its mouth: up over the snout from its far side.
  ink([snoutAt(1, 208, 0.01), [-TIP - 0.01, -0.045, 0], snoutAt(1, -28, 0.01), ...Array.from({ length: 5 }, (_, i) => skin(0.012 + i * 0.02, -22 - i * 7, 0.05))], 0.045);
  // The eye: three flat rounds, one on the other.
  const [t, f] = [0.105, 14];
  const o = skin(t, f, 0.06);
  const n = unit(sub(skin(t, f, 0.3), skin(t, f)));
  const x = unit(cross(n, [0, 1, 0]));
  const y = cross(x, n);
  const round = (r: number, e: number, c: Rgb, sides: number, tone: number): void =>
    b.piece(Array.from({ length: sides }, (_, i) => add(add(add(o, x, Math.cos((i / sides) * 6.283) * r), y, Math.sin((i / sides) * 6.283) * r), n, e)), outward(t, f), c, null, false, tone);
  round(0.235, 0.03, PAINT.ink, 10, 1);
  round(0.18, 0.045, PAINT.eye, 10, 1.6);
  round(0.095, 0.06, PAINT.ink, 8, 1);
};

const finPlates = (b: Part, fin: Fin): void => {
  const m = [fin.root.map((p) => finMotion(fin.name, p, 0)), fin.edge.map((p) => finMotion(fin.name, p, 1))] as const;
  for (let i = 0; i + 1 < fin.root.length; i++) {
    b.piece([fin.root[i]!, fin.root[i + 1]!, fin.edge[i + 1]!, fin.edge[i]!], null, i % 2 ? PAINT.red : fin.name === "back" ? PAINT.wine : PAINT.gold, [m[0][i]!, m[0][i + 1]!, m[1][i + 1]!, m[1][i]!], true, 0.95);
  }
};

/** A tube of three sides along a line of the fish. */
const tube = (b: Part, line: readonly P3[], r: number | ((q: number) => number), put: (at: P3[], n: P3, joints: (Joint | null)[], i: number) => void, move: readonly Motion[] | null = null): void => {
  const last = line.length - 1;
  const at = line.map((p) => {
    const f = restFrame(p[0]);
    return { p: add(add(f.p, f.up, p[1]), f.out, p[2]), f };
  });
  const joint = at.map(({ p, f }, i): Joint | null => {
    const m = move?.[i] ?? { ...STILL, sway: swayAt(line[i]![0]) };
    return m.sway || m.flap[0] || m.flap[1] ? { ...m, at: p, up: f.up, out: f.out } : null;
  });
  const ring = at.map(({ p }, i) => {
    const t = unit(sub(at[Math.min(last, i + 1)]!.p, at[Math.max(0, i - 1)]!.p));
    const s = unit(cross(t, Math.abs(t[2]) > 0.99 ? [1, 0, 0] : [0, 0, 1]));
    const q = cross(s, t);
    const wide = typeof r === "number" ? r : r(i / last);
    return [0, 1, 2].map((k): P3 => add(add(p, s, Math.cos((k / 3) * 2 * Math.PI + Math.PI / 2) * wide), q, Math.sin((k / 3) * 2 * Math.PI + Math.PI / 2) * wide));
  });
  for (let i = 0; i < last; i++) for (let k = 0; k < 3; k++) {
    const pts = [ring[i]![k]!, ring[i]![(k + 1) % 3]!, ring[i + 1]![(k + 1) % 3]!, ring[i + 1]![k]!];
    const mid = mix(mix(pts[0]!, pts[1]!, 0.5), mix(pts[2]!, pts[3]!, 0.5), 0.5);
    const c = unit(cross(sub(pts[1]!, pts[0]!), sub(pts[3]!, pts[0]!)));
    const n: P3 = dot(c, sub(mid, mix(at[i]!.p, at[i + 1]!.p, 0.5))) < 0 ? [-c[0], -c[1], -c[2]] : c;
    // Each vertex goes with its own place of the line, not with the corner of the tube.
    const js = [joint[i], joint[i], joint[i + 1], joint[i + 1]].map((j, c2) => (j ? { ...j, at: pts[c2]! } : null));
    put(pts, n, js, i);
  }
};

const stand = (b: Part): number => {
  const [roof, back] = [12.2, FLOODS.z] as const;
  const under = (t: number): P3 => {
    const f = restFrame(t * LONG);
    return add(f.p, f.up, -half(t) + 0.05);
  };
  const [a, c] = [under(0.36), under(0.7)];
  for (const p of [a, c]) {
    b.rod([p[0], roof + 0.05, p[2] - 0.25], p, 0.085, 4, PAINT.steel);
    b.box([p[0] - 0.28, roof, p[2] - 0.55], [p[0] + 0.28, roof + 0.12, p[2] + 0.05], PAINT.steel, "flrt");
  }
  b.rod([a[0], roof + 0.9, a[2] - 0.2], [c[0], roof + 0.9, c[2] - 0.2], 0.05, 4, PAINT.steel);
  b.rod([a[0], roof + 0.1, a[2] - 0.2], [c[0], roof + 0.9, c[2] - 0.2], 0.035, 3, PAINT.steel);
  const [w, h] = FLOODS.glass;
  for (const x of FLOODS.x) {
    b.box([x - w / 2 - 0.05, roof, back - 0.3], [x + w / 2 + 0.05, FLOODS.y, back - 0.02], PAINT.steel, "flrt");
    // Its glass looks up at the fish, away from the street.
    b.flat([[x - w / 2, FLOODS.y + 0.01, back - 0.3], [x + w / 2, FLOODS.y + 0.01, back - 0.3], [x + w / 2, FLOODS.y + 0.01, back - 0.3 + h], [x - w / 2, FLOODS.y + 0.01, back - 0.3 + h]], [0, 1, 0], PAINT.eye, null, 1.5);
  }
  return FLOODS.x.length * w * h;
};

export const planCarp = (): CarpPlan => {
  const [metal, tubes] = [new Part(), new Part()];
  const along: number[] = [];
  let light = 0;
  const neon = (line: readonly P3[], r: number | ((q: number) => number), row: number, move: readonly Motion[] | null = null): void => {
    const wide = (i: number): number => (typeof r === "number" ? r : r(i / (line.length - 1)));
    tube(tubes, line, r, (at, n, joints, i) => {
      tubes.flat(at, n, row === TUBE_ROW.pink ? ROSE : [1, 1, 1], joints, 1, [[0.12, row], [0.88, row], [0.88, row], [0.12, row]]);
      along.push(...[i, i, i + 1, i + 1].map((k) => line[k]![0] / LONG));
    }, move);
    for (let i = 0; i + 1 < line.length; i++) light += Math.hypot(...sub(line[i + 1]!, line[i]!)) * (wide(i) + wide(i + 1));
  };
  body(metal);
  head(metal);
  const all = fins();
  for (const fin of all) finPlates(metal, fin);
  for (const fin of all) {
    if (fin.name === "belly" || fin.name === "vent") continue;
    const line = [fin.root[0]!, ...fin.edge, fin.root[fin.root.length - 1]!];
    neon(line.map((p): P3 => [p[0], p[1], p[2] + 0.03]), TUBE, TUBE_ROW.coral, line.map((p, i) => finMotion(fin.name, p, i === 0 || i === line.length - 1 ? 0 : 1)));
  }
  neon(Array.from({ length: 7 }, (_, i) => skin((i / 6) * 0.29, 86, 0.09)), TUBE, TUBE_ROW.coral);
  neon(Array.from({ length: 7 }, (_, i) => skin(0.66 + (i / 6) * 0.33, 88, 0.09)), TUBE, TUBE_ROW.coral);
  neon(Array.from({ length: 15 }, (_, i) => skin(0.02 + (i / 14) * 0.95, -74, 0.09)), TUBE, TUBE_ROW.pink);
  for (const w of whiskers()) neon(w, (q) => 0.05 - 0.03 * q, TUBE_ROW.coral);
  light += stand(metal);
  return { metal, tubes, along, light };
};

/**
 * The outline of its neon against the sky, seven points from the nose over the back to the tail: whether a house is before
 * the fish is judged at these. The middle alone was hidden from a sixth of the places the tubes are seen from.
 */
export const outline = ({ sink: { positions: p } }: Part): P3[] =>
  Array.from({ length: 7 }, (_, i) => {
    const [x, y] = [Math.cos((Math.PI * i) / 6), Math.sin((Math.PI * i) / 6)];
    let far = 0;
    for (let v = 3; v < p.length; v += 3) if (p[v]! * x + p[v + 1]! * y > p[far]! * x + p[far + 1]! * y) far = v;
    return [p[far]!, p[far + 1]!, p[far + 2]!];
  });

/** Moves the vertices with the beat at `t` seconds: into `out` (the mesh's positions), from the plan's own. */
export const beat = (part: Part, out: Float32Array, t: number): void => {
  const w = (2 * Math.PI) / BEAT.tail;
  const v = (2 * Math.PI) / BEAT.fin;
  for (let i = 0; i < part.joints.length; i++) {
    const j = part.joints[i];
    if (!j) continue;
    const f = Math.sin(v * t - j.lag);
    const z = BEAT.wide * j.sway * Math.sin(w * t - 1.6 * j.sway) + j.flap[1] * f;
    const y = j.flap[0] * f;
    for (let k = 0; k < 3; k++) out[3 * i + k] = j.at[k]! + j.up[k]! * y + j.out[k]! * z;
  }
};
