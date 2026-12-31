import { STEP_NORM } from "@seki/core";
import { STEP_LOOK } from "../../npr/toon-city";
import { DRESS_FLAG, type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import { type HeightAt, drape } from "./ground-plan";
import { type Obb, type P2, orientedBox } from "./polygon";
import { type Uv, face, quadUv, vertex } from "./sink-ops";
import { humped, layFlight } from "./steps-flight";

const TREAD = hexColor(STEP_LOOK.tread, DRESS_FLAG.solid);
const RISER = hexColor(STEP_LOOK.riser, DRESS_FLAG.solid);

/** The shortest band drawn as a flight (m): a shorter one is a sliver, drawn as nothing (G-213). */
export const MIN_FLIGHT = 0.33;
/** Treads stand this far above the terrain they follow, like a sidewalk over the road. */
const LIFT = 0.05;

/**
 * Whether the side a-c of a band runs along the map's edge, a side of a chunk's terrain with no
 * terrain past it: the renderer's and the glitch scan's `TerrainEntries.onMapEdge`, which looks
 * for a terrain `EDGE_PROBE` past the side. Not "a terrain at the side plus a hair", which every
 * terrain answers within its margin, so it never saw the edge (G-703).
 */
export type MapEdgeAt = (a: P2, c: P2) => boolean;

/**
 * The ground `terrain` read on the map's side of its edge where the edge cut the band: the import
 * cuts a way along a chunk's edge, so a side of the band at its bounds may be the map's edge. A
 * band the edge cuts slantwise has a box running past the edge, and a drape's normals look 0.75 m
 * past its vertices; the ground there, off every chunk, is 0, and a riser down to it was a wall
 * of 20 m (G-703). At a seam between chunks the ground goes on and is read as it is, so the bands
 * on both sides share it. The surface under a point (`surfaceAt`, a bridge's deck, G-301) is read
 * with the same cut.
 */
const onItsSide = (ring: readonly P2[], terrain: HeightAt, mapEdgeAt: MapEdgeAt): HeightAt => {
  const cutAt = (of: (p: P2) => number, side: number) => {
    const v = side * Math.max(...ring.map((p) => side * of(p)));
    const cut = ring.some((p, i) => {
      const q = ring[(i + 1) % ring.length] as P2;
      return of(p) === v && of(q) === v && mapEdgeAt(p, q);
    });
    return cut ? v : side * Infinity;
  };
  const [x0, x1] = [-1, 1].map((side) => cutAt((p) => p.x, side)) as [number, number];
  const [z0, z1] = [-1, 1].map((side) => cutAt((p) => p.z, side)) as [number, number];
  if (x0 === -Infinity && x1 === Infinity && z0 === -Infinity && z1 === Infinity) return terrain;
  const clampX = (x: number) => Math.min(x1, Math.max(x0, x));
  const clampZ = (z: number) => Math.min(z1, Math.max(z0, z));
  const cut = (surface: HeightAt): HeightAt => (x, z) => surface(clampX(x), clampZ(z));
  const under = terrain.surfaceAt;
  if (!under) return cut(terrain);
  // The drape reads each surface once per corner of its grid, by the surface: one cut per surface.
  const cuts = new Map<HeightAt, HeightAt>();
  const surfaceAt = (x: number, z: number): HeightAt => {
    const s = under(clampX(x), clampZ(z));
    let c = cuts.get(s);
    if (!c) cuts.set(s, (c = cut(s)));
    return c;
  };
  return Object.assign(cut(terrain), { surfaceAt });
};

/**
 * A quad of a flight: wound to face `facing` (a tread's up, a riser's down the flight) but with
 * the normal `ramp` of the flight's ramp, so the geometry buffer sees no crease at a riser and the
 * line art draws no ink line on each; the vertex stage shades it by its face near (`STEPS_VERTEX_GLSL`).
 * `lift` per corner is uv2.y, how far the corner rises onto the ramp from far.
 */
const stepQuad = (sink: MeshSink, c: readonly [Vec, Vec, Vec, Vec], facing: Vec, ramp: Vec, color: Rgba, code: number, lift: readonly [number, number, number, number]): void => {
  const ids = c.map((p, k) => vertex(sink, p, ramp, color, [p.x, p.z] as Uv, [code, lift[k] as number]));
  face(sink, ids[0] as number, ids[1] as number, ids[2] as number, facing);
  face(sink, ids[0] as number, ids[2] as number, ids[3] as number, facing);
};

/** A tread no higher over the ground than this lies on it as a paving does, open at its edge (m). */
const CHEEK_MIN = LIFT + 0.01;
/** The slope of the normal of a side along a level stretch: next to none, but down the flight, for its shade. */
const LEAN = 0.02;
/** The longest piece of a flight's side (m): along a landing the ground bends under one level edge. */
const CHEEK_STEP = 1;
/** How far a flight's side goes into the ground (m): the terrain drawn in triangles lies off the ground read here by less. */
const CHEEK_SINK = 0.04;
/** How far the ground at a flight's end may fall from its axis to its side (m): more is the ground under a bridge's deck, off its edge. */
const KERB_FALL = 1.2;

/** How far off a side another band's steps are looked for (m): a joint of two strips. */
export const BESIDE = 0.05;
/** Whether a point off a band lies on another band of steps. */
export type StepsAt = (x: number, z: number) => boolean;

/** A point of a flight: `t` along the run from its foot, `v` across it, at the height `y`. */
type FlightPoint = (t: number, v: number, y: number) => Vec;

/**
 * The two sides of a tread from `t0` to `t1` at `y`, from its edge down into the ground (G-847):
 * a level tread stands up to 0.4 m over the ground of a steep band, and the gap was open from the
 * side. The upper edge rises with the tread's from far (`lift` at its back). Its normal is a ramp's,
 * as a riser's: the line art inks no edge where two strips of a wide flight stand a little apart in
 * height, and it is shaded as a riser is. By another band's steps (`stepsAt`) it has the treads' colour: where two strips
 * cannot be laid even it was a dark patch in the middle of the flight (G-2277). Looks only: the walk
 * stays on the ground, and no side stands where the tread lies on it as a paving (`CHEEK_MIN`).
 */
const cheeks = (sink: MeshSink, p3: FlightPoint, h: HeightAt, w: number, stepsAt: StepsAt, tread: { readonly t0: number; readonly t1: number; readonly y: number; readonly lift: number; readonly n: Vec }): void => {
  const { t0, t1, y, lift } = tread;
  const n = Math.ceil((t1 - t0) / CHEEK_STEP - 1e-9);
  for (const v of [-w, w]) {
    const [o, i] = [p3(t0, v, 0), p3(t0, 0, 0)];
    const out = { x: o.x - i.x, y: 0, z: o.z - i.z };
    for (let k = 0; k < n; k++) {
      const [f0, f1] = [k / n, (k + 1) / n];
      const [a, b] = [p3(t0 + (t1 - t0) * f0, v, y), p3(t0 + (t1 - t0) * f1, v, y)];
      const [ga, gb] = [h(a.x, a.z), h(b.x, b.z)];
      if (Math.max(y - ga, y - gb) <= CHEEK_MIN) continue;
      const foot = (p: Vec, g: number): Vec => ({ ...p, y: Math.min(y, g - CHEEK_SINK) });
      const off = p3(t0 + ((t1 - t0) * (f0 + f1)) / 2, v + Math.sign(v) * BESIDE, 0);
      stepQuad(sink, [foot(a, ga), foot(b, gb), b, a], out, tread.n, stepsAt(off.x, off.z) ? TREAD : RISER, STEP_LOOK.code.cheek, [0, 0, lift * f1, lift * f0]);
    }
  }
};

/** The run of a steps way its bands are cut along, end to end. */
export interface FlightRun {
  readonly a: P2;
  readonly b: P2;
}

/** The ground under a band is told from its run's axis's every this along it (m). */
const GROUND_STEP = 0.25;
/** Ground this much over the axis's is another ground, past a wall (m): a riser of the norm. Under a flight it is level across (`levelBands`), but in the cells a wall's breakline crosses. */
const WALLED = STEP_NORM.riserMin;
/** A band's end this near its run's is the run's (m): the tables round a corner to 0.1 m, and a chunk's edge or a neighbour's cuts it askew. */
const RUN_END = 0.3;

/** A band's box with its long side along its run, where across it (`v`) the run's axis lies and how far past its ends (`ends`, along `ux`, `uz`) the flight is laid out. */
type RunBox = Obb & { readonly v: number; readonly ends: readonly [number, number] };

/**
 * The box of a band along its run (G-2277): the strips a wide flight is cut into are a metre or two
 * long, so each strip's own box, off corners rounded to 0.1 m, turned a few degrees off the next
 * one's and started its steps elsewhere along the flight. Along the run they are all laid out from its end to its end.
 */
const alongRun = (ring: readonly P2[], { a, b }: FlightRun): RunBox => {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
  const ts = ring.map((p) => (p.x - a.x) * ux + (p.z - a.z) * uz);
  const vs = ring.map((p) => (p.z - a.z) * ux - (p.x - a.x) * uz);
  const [t0, t1] = [Math.min(...ts), Math.max(...ts)];
  const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
  const [t, v] = [(t0 + t1) / 2, (v0 + v1) / 2];
  return { cx: a.x + ux * t - uz * v, cz: a.z + uz * t + ux * v, ux, uz, halfLong: (t1 - t0) / 2, halfShort: (v1 - v0) / 2, v: -v, ends: [t0 < RUN_END ? t0 : 0, t1 > len - RUN_END ? len - t1 : 0] };
};

/** The box a band's flight is drawn in: along its run, or its own off every run. */
export const flightBox = (ring: readonly P2[], run?: FlightRun): RunBox => (run ? alongRun(ring, run) : { ...orientedBox(ring), v: 0, ends: [0, 0] });

/**
 * A flight of outdoor steps (ADR-0044) on one straight run of a map's `highway=steps`: the
 * band's long side is the run. Its risers keep the norm (`STEP_NORM`, G-840): how many and where
 * comes from the rise of the ground between the run's ends and where the ground climbs between
 * them (`layFlight`), each tread level and on or over the ground across the band, what the run is
 * longer than its treads lying in landings and level stretches at its foot and top. A run whose
 * ends lie less than a riser of the norm apart lies on the ground as paving; a level one keeps a
 * level slab with a kerb at each end. A flight's sides go down into the ground (`cheeks`, G-847). `mapEdgeAt` tells where the map's edge cut the band (G-703);
 * `osm` is how many steps the map counts on it (`osmStepCount`), `run` the way's run it is cut along (`stepRunOf`),
 * `stepsAt` where the bands beside it lie.
 */
export const planSteps = (sink: MeshSink, ring: readonly P2[], terrain: HeightAt, mapEdgeAt: MapEdgeAt = () => false, osm?: number, run?: FlightRun, stepsAt: StepsAt = () => false): void => {
  if (ring.length < 3) return;
  const h = onItsSide(ring, terrain, mapEdgeAt);
  const box = flightBox(ring, run);
  const length = box.halfLong * 2;
  if (length < MIN_FLIGHT || box.halfShort < 0.2) return;
  const at = (u: number, v: number): P2 => ({ x: box.cx + box.ux * u - box.uz * v, z: box.cz + box.uz * u + box.ux * v });
  const w = box.halfShort;
  // The ground along the run's axis, for every strip of a wide flight alike (G-2277); a strip a wall parts from it
  // stands on its own middle, for the ground there would bury the axis's treads.
  const groundAt = (u: number, v: number) => {
    const p = at(u, v);
    return h(p.x, p.z);
  };
  const reads = Math.ceil(length / GROUND_STEP);
  const buried = Array.from({ length: reads + 1 }, (_, i) => ((2 * i) / reads - 1) * box.halfLong).some((u) => groundAt(u, 0) - groundAt(u, box.v) > WALLED);
  const ground = (u: number) => groundAt(u, buried ? 0 : box.v);
  // Along the run from its low end: `t` from 0 at the foot to `length` at the top.
  const up = ground(box.halfLong) >= ground(-box.halfLong) ? 1 : -1;
  const uOf = (t: number) => up * (t - box.halfLong);
  const along = (t: number) => ground(uOf(t));
  // The flight's own ends, from the band's: as far off them for every strip of the run.
  const [foot, top] = up > 0 ? box.ends : [box.ends[1], box.ends[0]];
  const [laid, from] = [length + foot + top, (t: number) => along(t - foot)];
  // Over a crest or a hollow no level tread keeps on the ground: paving, as on a gentle run.
  const hump = humped(laid, from);
  const flight = hump ? null : layFlight(laid, from, osm);
  const base = from(0) + LIFT;
  if (!flight && (hump || from(laid) + LIFT - base >= 0.01)) {
    drape(sink, ring, h, LIFT, TREAD, (p) => [p.x, p.z], [0, 0]);
    return;
  }
  const risers = (flight?.at ?? []).map((t) => Math.max(0, Math.min(length, t - foot)));
  const r = flight?.riser ?? 0;
  const cuts = [0, ...risers, length];
  const dir = { x: box.ux * up, z: box.uz * up };
  const ramp = (slope: number): Vec => {
    const l = Math.hypot(slope, 1);
    return { x: (-slope * dir.x) / l, y: 1 / l, z: (-slope * dir.z) / l };
  };
  const p3: FlightPoint = (t, v, y) => {
    const p = at(uOf(t), v);
    return { x: p.x, y, z: p.z };
  };
  const upN = { x: 0, y: 1, z: 0 };
  const down = { x: -dir.x, y: 0, z: -dir.z };
  let below = ramp(0);
  for (let j = 0; j + 1 < cuts.length; j++) {
    const [t0, t1] = [cuts[j] as number, cuts[j + 1] as number];
    const y = base + j * r;
    if (j > 0) stepQuad(sink, [p3(t0, -w, y - r), p3(t0, w, y - r), p3(t0, w, y), p3(t0, -w, y)], down, below, RISER, STEP_LOOK.code.riser, [r, r, 0, 0]);
    if (t1 - t0 < 1e-6) continue;
    // The tread's back edge rises onto the next nosing from far; the top's stays.
    const lift = j < risers.length ? r : 0;
    // No steeper than 45°: a sliver of a tread at a foot would crease against the next in the geometry buffer.
    const n = ramp(Math.min(1, lift / (t1 - t0)));
    stepQuad(sink, [p3(t0, -w, y), p3(t1, -w, y), p3(t1, w, y), p3(t0, w, y)], upN, n, TREAD, STEP_LOOK.code.tread, [0, lift, lift, 0]);
    below = n;
    cheeks(sink, p3, h, w, stepsAt, { t0, t1, y, lift, n: lift ? n : ramp(LEAN) });
  }
  // The ends: from the ground up to the foot and the top, a kerb.
  const kerb = (t: number, to: number) => {
    const u = uOf(t);
    const from = ground(u);
    if (Math.abs(to - from) < 0.01) return;
    const l = at(u, -w);
    const rr = at(u, w);
    const uv = (p: P2): [number, number] => [p.x, p.z];
    // A kerb up from the ground faces off the flight, whichever way it climbs: turned to it, it was not drawn from outside.
    const off = Math.sign(u);
    const n = to > from ? { x: off * box.ux, y: 0, z: off * box.uz } : { x: box.ux, y: 0, z: box.uz };
    quadUv(sink, [{ x: l.x, y: from, z: l.z }, { x: rr.x, y: from, z: rr.z }, { x: rr.x, y: to, z: rr.z }, { x: l.x, y: to, z: l.z }], n, RISER, [uv(l), uv(rr), uv(rr), uv(l)]);
    // Across a slope a path keeps by an end (`fill`, step-bands.ts) the ground falls under the axis's: closed down to it as a side is (G-2278).
    const falls = [l, rr].map((p) => from - h(p.x, p.z)).map((d) => (d > CHEEK_SINK && d < KERB_FALL ? d + CHEEK_SINK : 0)) as [number, number];
    if (to < from || Math.max(...falls) === 0) return;
    const on = (p: P2, y: number): Vec => ({ x: p.x, y, z: p.z });
    stepQuad(sink, [on(l, from - falls[0]), on(rr, from - falls[1]), on(rr, from), on(l, from)], n, n, RISER, STEP_LOOK.code.cheek, [0, 0, 0, 0]);
  };
  kerb(0, base);
  kerb(length, base + risers.length * r);
};
