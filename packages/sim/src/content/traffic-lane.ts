import { type VehicleModel, segmentParam } from "@seki/core";
import type { Pt } from "./lublin/roads";

/** The traffic's lane (ADR-0050) and the polyline helpers both its building (`traffic.ts`) and its junctions (`traffic-junctions.ts`) use. */

export type RouteUse = "cars" | "trolley" | "deliveries";

/** How much traffic the graphics quality allows (the crowd's density by default). */
export type TrafficDensity = "off" | "low" | "medium" | "high";

/**
 * How far from the player vehicles drive (m), and what share of the full traffic. Here, among the lane's light helpers,
 * so the reader of the map tiles takes the routes whole within the farthest of them (ADR-0115 B3c5c2) without loading the net.
 */
export const TRAFFIC_RANGE: Readonly<Record<TrafficDensity, { readonly radius: number; readonly share: number }>> = {
  off: { radius: 0, share: 0 },
  low: { radius: 140, share: 0.45 },
  medium: { radius: 200, share: 0.7 },
  high: { radius: 260, share: 1 },
};

/** Speed through a turn: round before a block, or into another street at a junction (m/s). */
export const TURN_SPEED = 4;

/**
 * A living street's cruising speed (m/s, `traffic-living.ts`, G-1752): 15 km/h, so a car hurrying after its timetable
 * (`HURRY`, 1.3 times) stays under the zone's 20 km/h (5.56 m/s, art. 20 ust. 2 PoRD); not under a turn's `LINK_SPEED`
 * (4 m/s), the slowest speed of the patrols' ways, whose cuts every police budget reads (`speedsOf`).
 */
export const LIVING_SPEED = 4.2;

/** Most vehicles a route holds: its ids (`VEHICLE_IDS_PER_ROUTE`, `world/traffic.ts`); a chain of joins stops short of more. */
export const ROUTE_VEHICLES_MAX = 32;

/** One lane of one road, driven from its first point to its last. */
export interface TrafficRoute {
  readonly id: string;
  readonly street: string;
  readonly use: RouteUse;
  /** The lane's line, offset from the street's axis to its side of the road. */
  readonly points: readonly Pt[];
  readonly length: number;
  /** Cruising speed, m/s. */
  readonly speed: number;
  /** Vehicles on it at full traffic. */
  readonly vehicles: number;
  /** Arc lengths where a trolleybus stops (its stops along the lane). */
  readonly stops: readonly number[];
  /** Arc length ranges of the lane's turns (round before a block, or into another street at a junction), driven at `TURN_SPEED`. */
  readonly turns?: readonly (readonly [number, number])[];
  /** Arc length ranges of the arcs it drives from lane to lane at the junctions (ADR-0055), straight on too. */
  readonly arcs?: readonly (readonly [number, number])[];
  /**
   * Arc length ranges driven off the map's paving, on a set piece's own carriageway: Alchemia's
   * driveway, its ramp down to P-1 and P-1's apron (`traffic-ramp.ts`). Its floor there is the set
   * piece's (`p1DriveFloor`), not the map's ground.
   */
  readonly ownWay?: readonly (readonly [number, number])[];
  /** Its end is its start, the way it set out: driven round and round, its vehicles on from the end to the start (the pocket south of the deptak, T-324). */
  readonly ring?: true;
  /**
   * Its lane runs on into another route's at its end (Bajkowskiego's into the pocket's ring south of the deptak, G-1008):
   * that route's index and the arc length its lane goes on from there. A vehicle reaching the end in the player's view
   * drives on along it as a guest instead of standing on its end.
   */
  readonly then?: { readonly route: number; readonly s: number };
  /** The models that drive it, by weight, where not every car of the city fits (Alchemia's hand-over cabins take cars up to a taxi). */
  readonly models?: readonly (readonly [VehicleModel, number])[];
}

/** A lane whose end lies this close to its start is driven round and round (a turn round at a dead end, a ring) (m). */
export const LOOP_GAP = 15;

/**
 * What the table of routes holds of a route (ADR-0115 B3c6b2): every field but its geometry (points, stops, turns, arcs),
 * and its points' box `[minX, minZ, maxX, maxZ]` (out to the centimetre in the table, so it holds them). Plain data held
 * whole from the start, so a reader of a route's timetable or of its box reads no tile and no ghost.
 */
export type TrafficRow = Pick<TrafficRoute, "id" | "street" | "use" | "length" | "speed" | "vehicles" | "ring" | "then" | "ownWay" | "models"> & {
  readonly box: readonly [number, number, number, number];
};

/** The point at arc length `s` of an open polyline (clamped), with the way along it. */
export const pointAt = (pts: readonly Pt[], s: number): { x: number; z: number; tx: number; tz: number } => {
  let left = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-9) continue;
    if (left <= len || i === pts.length - 1) {
      const t = Math.min(1, left / len);
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / len, tz: (b[1] - a[1]) / len };
    }
    left -= len;
  }
  const p = pts[0] ?? [0, 0];
  return { x: p[0], z: p[1], tx: 0, tz: 1 };
};

/** Arc length of the polyline's point nearest to (x, z), and how far from the line it is (+ right). */
export const projectOn = (pts: readonly Pt[], x: number, z: number): { s: number; d: number; side: number } => {
  let best = { s: 0, d: Infinity, side: 0 };
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz;
    const len = Math.sqrt(len2);
    // A segment shorter than 1e-6 m counts as its start; one of exactly 1e-12 m² is projected on (the old copy took it as its start too: no route has one).
    const t = segmentParam(x, z, a[0], a[1], b[0], b[1], 1e-12);
    const px = a[0] + dx * t;
    const pz = a[1] + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { s: acc + len * t, d, side: len > 0 ? ((x - a[0]) * dz - (z - a[1]) * dx) / len : 0 };
    acc += len;
  }
  return best;
};

/**
 * Points of a polyline every `step` from arc length `from` to `to` (both clamped to it), stepped
 * `aside` metres to its right, in one pass: a vehicle's way ahead, read every step.
 */
export const pointsAlong = (pts: readonly Pt[], from: number, to: number, step: number, aside = 0): { x: number; z: number }[] => {
  const cum = cumulative(pts);
  const out: { x: number; z: number }[] = [];
  let at = Math.max(0, from);
  // The first segment reaching `at`, found by halving: a route runs to a thousand points.
  let lo = 1;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid]! < at) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < pts.length && at <= to; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const start = cum[i - 1]!;
    const len = cum[i]! - start;
    if (len < 1e-9) continue;
    const [tx, tz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    while (at <= to && (at <= start + len || i === pts.length - 1)) {
      const t = Math.min(1, (at - start) / len);
      out.push({ x: a[0] + (b[0] - a[0]) * t + tz * aside, z: a[1] + (b[1] - a[1]) * t - tx * aside });
      if (t >= 1 && i === pts.length - 1) return out;
      at += step;
    }
  }
  return out;
};

/**
 * `pointAt` by halving over the polyline's arc lengths, for the vehicles: a route joined at the
 * junctions (ADR-0055) runs to a thousand points, and each vehicle reads it several times a step.
 */
export const pointOn = (pts: readonly Pt[], s: number): { x: number; z: number; tx: number; tz: number } => {
  const cum = cumulative(pts);
  if (pts.length < 2) return pointAt(pts, s);
  const at = Math.max(0, s);
  let lo = 1;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid]! < at) lo = mid + 1;
    else hi = mid;
  }
  // Past a zero-length step, as `pointAt` skips them.
  while (lo < pts.length - 1 && cum[lo]! - cum[lo - 1]! < 1e-9) lo++;
  const a = pts[lo - 1]!;
  const b = pts[lo]!;
  const len = cum[lo]! - cum[lo - 1]!;
  if (len < 1e-9) return pointAt(pts, s);
  const t = Math.min(1, (at - cum[lo - 1]!) / len);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / len, tz: (b[1] - a[1]) / len };
};

const lengths = new WeakMap<readonly Pt[], Float64Array>();

/** Arc length at each point of a polyline, worked out once per polyline. */
const cumulative = (pts: readonly Pt[]): Float64Array => {
  let cum = lengths.get(pts);
  if (cum) return cum;
  cum = new Float64Array(pts.length);
  for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  lengths.set(pts, cum);
  return cum;
};

/** The part of a polyline between arc lengths `from` and `to`. */
export const slice = (pts: readonly Pt[], from: number, to: number): Pt[] => {
  const a = pointAt(pts, from);
  const b = pointAt(pts, to);
  const out: Pt[] = [[a.x, a.z]];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    if (s > from && s < to) out.push(pts[i]!);
  }
  out.push([b.x, b.z]);
  return out;
};

/** Half a circle from `a` heading (tx, tz) round to `b`: the turn round in front of a block. */
export const uTurn = (a: Pt, b: Pt, tx: number, tz: number): Pt[] => {
  const cx = (a[0] + b[0]) / 2;
  const cz = (a[1] + b[1]) / 2;
  const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const out: Pt[] = [];
  for (let k = 1; k < 8; k++) {
    const t = (Math.PI * k) / 8;
    out.push([cx + (a[0] - cx) * Math.cos(t) + tx * r * Math.sin(t), cz + (a[1] - cz) * Math.cos(t) + tz * r * Math.sin(t)]);
  }
  return out;
};

type Range = readonly [number, number];

/** A piece of a route: a part of a city route (its turns and arcs come with it), or a way of its own. */
export type RoutePiece = { readonly of: TrafficRoute; readonly from: number; readonly to: number } | { readonly points: readonly Pt[]; readonly speed: number; readonly turn?: true };

/** The pieces one after another as one route of the first's street and use, its turns and arcs by arc length. */
export const stitch = (id: string, pieces: readonly RoutePiece[], vehicles: number, ring = false): TrafficRoute => {
  const points: Pt[] = [];
  const turns: Range[] = [];
  const arcs: Range[] = [];
  let len = 0;
  let time = 0;
  const push = (q: Pt) => {
    const last = points[points.length - 1];
    if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 1e-6) return;
    if (last) len += Math.hypot(q[0] - last[0], q[1] - last[1]);
    points.push(q);
  };
  for (const p of pieces) {
    const start = len;
    if ("of" in p) {
      for (const q of slice(p.of.points, p.from, p.to)) push(q);
      const moved = (rs: readonly Range[] | undefined): Range[] => (rs ?? []).filter(([a, b]) => a >= p.from && b <= p.to).map(([a, b]) => [a - p.from + start, b - p.from + start]);
      turns.push(...moved(p.of.turns));
      arcs.push(...moved(p.of.arcs));
      time += (len - start) / p.of.speed;
      continue;
    }
    for (const q of p.points) push(q);
    arcs.push([start, len]);
    if (p.turn) turns.push([start, len]);
    time += (len - start) / (p.turn ? TURN_SPEED : p.speed);
  }
  const first = pieces[0]!;
  const base = "of" in first ? first.of : null;
  const byStart = (a: Range, b: Range) => a[0] - b[0];
  return {
    id,
    street: base?.street ?? "",
    use: "cars",
    points,
    length: len,
    speed: Math.round((len / time) * 100) / 100,
    vehicles,
    stops: [],
    ...(turns.length > 0 ? { turns: turns.sort(byStart) } : {}),
    ...(arcs.length > 0 ? { arcs: arcs.sort(byStart) } : {}),
    ...(ring ? { ring: true as const } : {}),
  };
};

/** Does a lane come back to where it starts: a ring, or a turn round at a dead end back to the street's mouth? */
export const routeLoops = (r: TrafficRoute): boolean => {
  const [a, b] = [pointAt(r.points, 0), pointAt(r.points, r.length)];
  return r.ring === true || Math.hypot(a.x - b.x, a.z - b.z) < LOOP_GAP;
};
