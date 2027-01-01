import { type Pt, polylineLength } from "./lublin/roads";
import { type TrafficRoute, ownEnd, pointAt, routeLoops, slice } from "./traffic-lane";
import { bezier, onCarriageway, tightest } from "./traffic-junctions";
import { HALF_CAR, LINE_ROOM, lineClear } from "./lane-room";
import { LINK_SPEED, type LaneEdge, type LanePoint, drivable } from "./lane-graph";

/*
 * The graph of the car lanes Tessen's patrol cars drive on a call (ADR-0116 §4, stage 5a), made from the whole city's
 * routes. The traffic's routes (`TRAFFIC_ROUTES`, ADR-0050, ADR-0055) never branch: a lane's end goes on into one start
 * at a junction, so a vehicle of the traffic keeps its route for good. A car on a call has to turn off: this graph links
 * the routes where they meet. Its nodes are points of the routes: their ends and every place a link leaves or joins
 * one; its edges are the routes between those points, driven their own way, and the links, each a Bézier arc on the
 * carriageway as the junctions' arcs are (`traffic-junctions.ts`), from a route a few metres short of where it meets
 * another to a few metres past it on the other, at crossings, mouths of side streets and lanes' ends alike.
 *
 * Since ADR-0115 B3c6b the game does not make it: `pnpm osm:props` bakes it into the map tiles (`traffic-bake.ts`) and
 * the game reads it from them (`lane-graph.ts`). A tool that bakes the tiles makes it itself (the net `own`), and the
 * tests hold the tiles' graph equal to this one.
 */

/** Two routes meet where they come this close (m): two crossing lanes, a side street's end by the main road's lane. */
const MEET = 10;
/** A lane's end, or another's start, meets a route from further off (m): a lane stops short of a junction's arcs (`stopsShort`, up to 48 m). */
const END_REACH = 30;
/** A route is sampled this often looking for where another meets it (m). */
const SAMPLE = 2;
/** Of two meetings of the same two routes closer than this along the first, the nearer one stands (m). */
const MEET_APART = 40;
/** Headings within this (cosine, about 30 degrees) run side by side; below `OPPOSITE` they come the other way: no turn between them mid-route. */
const STRAIGHT_COS = 0.87;
const OPPOSITE_COS = -0.7;
/** How far back from the meeting the arc leaves the first route and on past it joins the second (m), tried least first. */
const CUTS = [0, 2, 4, 6, 8, 10, 12, 14];
const pairsOf = (cuts: readonly number[]): (readonly [number, number])[] => cuts.flatMap((x) => cuts.map((y) => [x, y] as const)).sort((p, q) => p[0] + p[1] - q[0] - q[1] || p[0] - q[0]);
const CUT_PAIRS = pairsOf(CUTS);
/**
 * A lane that starts further than `MEET` off another, across a dual carriageway's median (a side street off its far
 * side: Wodopojna off Al. Solidarności driven west, G-1429), is joined by an arc that leaves the near lane further back,
 * so that it crosses the median through its gap on the carriageway: cuts up to `END_REACH`, tried when `CUTS` give none.
 */
const ACROSS_PAIRS = pairsOf(Array.from({ length: END_REACH / 2 + 1 }, (_, k) => 2 * k)).filter(([x, y]) => Math.max(x, y) > CUTS[CUTS.length - 1]!);
/** The tightest bend of a link (m): the junctions' arcs'. */
const MIN_RADIUS = 3;

/** The graph as plain data: its nodes and the edges out of each, by id. */
export interface LaneGraphData {
  readonly nodes: readonly LanePoint[];
  readonly out: readonly (readonly LaneEdge[])[];
}

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
/** A route's points' box. */
export const boxOf = (r: TrafficRoute): Box => {
  const xs = r.points.map((p) => p[0]);
  const zs = r.points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
};
const near = (a: Box, b: Box, d: number): boolean => a.minX - d <= b.maxX && b.minX - d <= a.maxX && a.minZ - d <= b.maxZ && b.minZ - d <= a.maxZ;

type Sample = { readonly s: number; readonly x: number; readonly z: number };
/** A route's samples (`samplesOf`), and the same by `x`, for the search of the samples of another near one (`meetings`). */
type Samples = { readonly along: readonly Sample[]; readonly byX: readonly Sample[] };

/** A route's points every `SAMPLE` m, with their arc lengths, its end included. */
const samplesOf = (r: TrafficRoute): Samples => {
  const along: Sample[] = [];
  for (let s = 0; ; s = Math.min(r.length, s + SAMPLE)) {
    const p = pointAt(r.points, s);
    along.push({ s, x: p.x, z: p.z });
    if (s >= r.length) return { along, byX: [...along].sort((m, n) => m.x - n.x) };
  }
};

/** The first of `samples` (by `x`) at `x` or past it. */
const firstFrom = (samples: readonly Sample[], x: number): number => {
  let [lo, hi] = [0, samples.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid]!.x < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

/**
 * Where route `b` meets route `a`: pairs of their sampled points close enough (`MEET`, a lane's end
 * or a start `END_REACH`), the closest pair first, every other within `MEET_APART` of a kept one along
 * both routes left out. Both routes are read along: a route that turns round at a dead end comes back
 * past its own start, so the nearest point of it alone would miss one of the two meetings there.
 * Only `b`'s samples within `END_REACH` (and a metre) across `x` of each of `a`'s are tried: every pair the sort below
 * orders, the same as all of them tried (G-1626: all of them took most of the graph's 1.7 s).
 */
const meetings = (a: TrafficRoute, b: TrafficRoute, as: Samples, bs: Samples): { s: number; t: number; d: number }[] => {
  const close: { s: number; t: number; d: number }[] = [];
  for (const p of as.along)
    for (let k = firstFrom(bs.byX, p.x - END_REACH - 1); k < bs.byX.length && bs.byX[k]!.x <= p.x + END_REACH + 1; k++) {
      const q = bs.byX[k]!;
      const reach = p.s >= a.length - SAMPLE || q.s <= SAMPLE ? END_REACH : MEET;
      if (Math.abs(p.x - q.x) > reach || Math.abs(p.z - q.z) > reach) continue;
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d <= reach) close.push({ s: p.s, t: q.s, d });
    }
  close.sort((m, n) => m.d - n.d || m.s - n.s || m.t - n.t);
  const out: { s: number; t: number; d: number }[] = [];
  for (const m of close) if (out.every((o) => Math.abs(o.s - m.s) >= MEET_APART || Math.abs(o.t - m.t) >= MEET_APART)) out.push(m);
  return out;
};

/** Is (x, z) clear of the parked cars (`clearOfParked`)? Told, not imported: the cars are laid off the lanes of the net this is made for. */
export type OffParked = (x: number, z: number, room: number) => boolean;

export type Turn = { readonly s: number; readonly t: number; readonly arc: Pt[]; readonly length: number };

/**
 * The arcs from route `a` at `s` back into route `b` at `t` on by the cuts of `pairs`, the least cut first: those that drive forwards,
 * no tighter than `MIN_RADIUS`, on the carriageway. Each is made once, when first asked for, and kept (`found`): asked again for
 * less room (`linksBetween`), the same arcs took most of the graph's time (G-2324).
 */
function* arcsOf(a: TrafficRoute, s: number, b: TrafficRoute, t: number, pairs: typeof CUT_PAIRS): Generator<Turn> {
  for (const [back, on] of pairs) {
    const [sa, tb] = [s - back, t + on];
    if (sa < 0 || tb > b.length) continue;
    const p = pointAt(a.points, sa);
    const q = pointAt(b.points, tb);
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    if (Math.hypot(dx, dz) < 1 || dx * p.tx + dz * p.tz <= 0 || dx * q.tx + dz * q.tz <= 0) continue;
    const arc = bezier([p.x, p.z], p, [q.x, q.z], q);
    if (tightest(arc) >= MIN_RADIUS && onCarriageway(arc)) yield { s: sa, t: tb, arc, length: polylineLength(arc) };
  }
}

/** The first of a meeting's `arcs` `room` m at least from the map's solids and the parked cars (G-2163, G-2168), by the room asked. */
export const firstClear = (arcs: Generator<Turn>, offParked: OffParked): ((room: number) => Turn | null) => {
  const found: Turn[] = [];
  return (room) => {
    for (let i = 0; ; i++) {
      if (i === found.length) {
        const next = arcs.next();
        if (next.done) return null;
        found.push(next.value);
      }
      const { arc, length } = found[i]!;
      if (lineClear((d) => pointAt(arc, d), length, room, offParked)) return found[i]!;
    }
  };
};

type Link = { readonly from: LanePoint; readonly to: LanePoint; readonly arc: Pt[] };

/** The links from route `ia` into route `ib` where they meet: turning (not side by side, not back), or a lane's end into a start. */
const linksBetween = (routes: readonly TrafficRoute[], ia: number, ib: number, samples: (i: number) => Samples, offParked: OffParked): Link[] => {
  const [a, b] = [routes[ia]!, routes[ib]!];
  const out: Link[] = [];
  for (const m of meetings(a, b, samples(ia), samples(ib))) {
    const [ta, tb] = [pointAt(a.points, m.s), pointAt(b.points, m.t)];
    const dot = ta.tx * tb.tx + ta.tz * tb.tz;
    const ends = m.s >= a.length - SAMPLE || m.t <= SAMPLE;
    if (dot < OPPOSITE_COS || (dot > STRAIGHT_COS && !ends)) continue;
    const by = (pairs: typeof CUT_PAIRS) => firstClear(arcsOf(a, m.s, b, m.t, pairs), offParked);
    const wide = (of: ReturnType<typeof firstClear>) => of(LINE_ROOM) ?? of(HALF_CAR);
    const short = by(CUT_PAIRS);
    // Across a median, or where a solid stands in every short arc's way: further back, past it. One with none by the solids is no link.
    const arc = wide(short) ?? ((m.d > MEET && m.t <= SAMPLE) || short(0) ? wide(by(ACROSS_PAIRS)) : null);
    if (arc) out.push({ from: { route: ia, s: arc.s }, to: { route: ib, s: arc.t }, arc: arc.arc });
  }
  return out;
};

/** A route up to its own lane's end: the links turn off it there every way they can, not off the street it runs on into (G-2288). */
const ownLane = (r: TrafficRoute): TrafficRoute => {
  const length = ownEnd(r);
  return length < r.length ? { ...r, points: slice(r.points, 0, length), length } : r;
};

/** The lane graph (ADR-0116 §4) of the whole city's routes, as main made it on the first call before ADR-0115 B3c6b. */
export const makeLaneGraph = (made: readonly TrafficRoute[], offParked: OffParked): LaneGraphData => {
  const all = made.map(ownLane);
  const routes = all.flatMap((r, i) => (drivable(r) ? [i] : []));
  const boxes = new Map(routes.map((i) => [i, boxOf(all[i]!)] as const));
  const sampled = new Map<number, Samples>();
  const samples = (i: number): Samples => sampled.get(i) ?? sampled.set(i, samplesOf(all[i]!)).get(i)!;
  const links: Link[] = [];
  for (const ia of routes) for (const ib of routes) if (ia !== ib && near(boxes.get(ia)!, boxes.get(ib)!, END_REACH)) links.push(...linksBetween(all, ia, ib, samples, offParked));
  // The points of each route: its ends and its own lane's, where links leave and join it, where it runs on into another (`then`).
  const at = new Map<number, Set<number>>(routes.map((i) => [i, new Set([0, all[i]!.length, made[i]!.length])]));
  for (const l of links) {
    at.get(l.from.route)!.add(l.from.s);
    at.get(l.to.route)!.add(l.to.s);
  }
  for (const i of routes) {
    const then = all[i]!.then;
    if (then && at.has(then.route)) at.get(then.route)!.add(then.s);
  }
  const nodes: LanePoint[] = [];
  const along = new Map<number, number[]>();
  const index = new Map<string, number>();
  for (const i of routes) {
    const ids = [...at.get(i)!].sort((x, y) => x - y).map((s) => {
      index.set(`${i}:${s}`, nodes.length);
      nodes.push({ route: i, s });
      return nodes.length - 1;
    });
    along.set(i, ids);
  }
  const out: LaneEdge[][] = nodes.map(() => []);
  for (const i of routes) {
    const r = made[i]!;
    const ids = along.get(i)!;
    for (let k = 1; k < ids.length; k++) {
      const ds = nodes[ids[k]!]!.s - nodes[ids[k - 1]!]!.s;
      out[ids[k - 1]!]!.push({ to: ids[k]!, cost: ds / r.speed, length: ds, arc: null });
    }
    const last = ids[ids.length - 1]!;
    if (r.ring) out[last]!.push({ to: ids[0]!, cost: 0, length: 0, arc: null });
    else if (routeLoops(r)) {
      // A turn round at a dead end, driven round and round by the traffic: its end goes on into its start, else a start with
      // no link into it (Plac Zamkowy's, by the castle) is reached by no way, nor is a beat's point before its first link (G-1429).
      const [a, b] = [pointAt(r.points, ownEnd(r)), pointAt(r.points, 0)];
      const gap = Math.hypot(b.x - a.x, b.z - a.z);
      out[index.get(`${i}:${ownEnd(r)}`)!]!.push({ to: ids[0]!, cost: gap / LINK_SPEED, length: gap, arc: null });
    }
    if (r.then && along.has(r.then.route)) out[last]!.push({ to: index.get(`${r.then.route}:${r.then.s}`)!, cost: 0, length: 0, arc: null });
  }
  for (const l of links) {
    const len = l.arc.reduce((acc, p, k) => (k === 0 ? 0 : acc + Math.hypot(p[0] - l.arc[k - 1]![0], p[1] - l.arc[k - 1]![1])), 0);
    out[index.get(`${l.from.route}:${l.from.s}`)!]!.push({ to: index.get(`${l.to.route}:${l.to.s}`)!, cost: len / LINK_SPEED, length: len, arc: l.arc });
  }
  return { nodes, out };
};
