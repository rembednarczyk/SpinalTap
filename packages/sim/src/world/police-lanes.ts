import type { Pt } from "../content/lublin/roads";
import { TRAFFIC_ROUTES, type TrafficRoute, pointAt, projectOn } from "../content/traffic";
import { slice } from "../content/traffic-lane";
import { bezier, onCarriageway, tightest } from "../content/traffic-junctions";
import { lazy } from "../content/lazy";
import type { LanePath } from "./components/police";

export type { LanePath } from "./components/police";

/*
 * The graph of the car lanes Tessen's patrol cars drive on a call (ADR-0116 §4, stage 5a). The traffic's
 * routes (`TRAFFIC_ROUTES`, ADR-0050, ADR-0055) never branch: a lane's end goes on into one start at a
 * junction, so a vehicle of the traffic keeps its route for good. A car on a call has to turn off: this
 * graph links the routes where they meet. Its nodes are points of the routes: their ends and every place
 * a link leaves or joins one; its edges are the routes between those points, driven their own way, and
 * the links, each a Bézier arc on the carriageway as the junctions' arcs are (`traffic-junctions.ts`),
 * from a route a few metres short of where it meets another to a few metres past it on the other, at
 * crossings, mouths of side streets and lanes' ends alike. Built once, on the first call.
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
const CUT_PAIRS = CUTS.flatMap((x) => CUTS.map((y) => [x, y] as const)).sort((p, q) => p[0] + p[1] - q[0] - q[1] || p[0] - q[0]);
/** The tightest bend of a link (m): the junctions' arcs'. */
const MIN_RADIUS = 3;
/** A link's arc is driven this fast for its cost (m/s): a turn's speed of the traffic. */
const LINK_SPEED = 4;

/** A point of a route: its index in `TRAFFIC_ROUTES` and the arc length along it. */
export interface LanePoint {
  readonly route: number;
  readonly s: number;
}

interface Edge {
  readonly to: number;
  /** Seconds to drive it at its route's speed (a link at a turn's). */
  readonly cost: number;
  /** Its length (m). */
  readonly length: number;
  /** A link's arc; null along a route, or from a ring's end to its start. */
  readonly arc: readonly Pt[] | null;
}

export interface LaneGraph {
  /** The routes of the graph: the city's car lanes, not a set piece's own carriageway. */
  readonly routes: readonly number[];
  readonly nodes: readonly LanePoint[];
  readonly out: readonly (readonly Edge[])[];
  /** The edges into each node, `to` naming where they come from. */
  readonly into: readonly (readonly Edge[])[];
  /** The nodes of each route, by arc length. */
  readonly along: ReadonlyMap<number, readonly number[]>;
  /** The fastest route's speed (m/s): the heuristic's, so it never overestimates. */
  readonly top: number;
}

/** A route a call may take: cars', on the map's paving (not Alchemia's ramp to P-1). */
const drivable = (r: TrafficRoute): boolean => r.use === "cars" && !r.ownWay;

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const boxOf = (r: TrafficRoute): Box => {
  const xs = r.points.map((p) => p[0]);
  const zs = r.points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
};
const near = (a: Box, b: Box, d: number): boolean => a.minX - d <= b.maxX && b.minX - d <= a.maxX && a.minZ - d <= b.maxZ && b.minZ - d <= a.maxZ;

/** A route's points every `SAMPLE` m, with their arc lengths, its end included. */
const samplesOf = (r: TrafficRoute): { s: number; x: number; z: number }[] => {
  const out: { s: number; x: number; z: number }[] = [];
  for (let s = 0; ; s = Math.min(r.length, s + SAMPLE)) {
    const p = pointAt(r.points, s);
    out.push({ s, x: p.x, z: p.z });
    if (s >= r.length) return out;
  }
};

/**
 * Where route `b` meets route `a`: pairs of their sampled points close enough (`MEET`, a lane's end
 * or a start `END_REACH`), the closest pair first, every other within `MEET_APART` of a kept one along
 * both routes left out. Both routes are read along: a route that turns round at a dead end comes back
 * past its own start, so the nearest point of it alone would miss one of the two meetings there.
 */
const meetings = (a: TrafficRoute, b: TrafficRoute): { s: number; t: number; d: number }[] => {
  const [as, bs] = [samplesOf(a), samplesOf(b)];
  const close: { s: number; t: number; d: number }[] = [];
  for (const p of as)
    for (const q of bs) {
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

/** The arc from route `a` at `s` back into route `b` at `t` on: the least cut back that drives forwards, no tighter than `MIN_RADIUS`, on the carriageway. */
const linkArc = (a: TrafficRoute, s: number, b: TrafficRoute, t: number): { s: number; t: number; arc: Pt[] } | null => {
  for (const [back, on] of CUT_PAIRS) {
    const [sa, tb] = [s - back, t + on];
    if (sa < 0 || tb > b.length) continue;
    const p = pointAt(a.points, sa);
    const q = pointAt(b.points, tb);
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    if (Math.hypot(dx, dz) < 1 || dx * p.tx + dz * p.tz <= 0 || dx * q.tx + dz * q.tz <= 0) continue;
    const arc = bezier([p.x, p.z], p, [q.x, q.z], q);
    if (tightest(arc) >= MIN_RADIUS && onCarriageway(arc)) return { s: sa, t: tb, arc };
  }
  return null;
};

type Link = { readonly from: LanePoint; readonly to: LanePoint; readonly arc: Pt[] };

/** The links from route `ia` into route `ib` where they meet: turning (not side by side, not back), or a lane's end into a start. */
const linksBetween = (ia: number, ib: number): Link[] => {
  const [a, b] = [TRAFFIC_ROUTES[ia]!, TRAFFIC_ROUTES[ib]!];
  const out: Link[] = [];
  for (const m of meetings(a, b)) {
    const [ta, tb] = [pointAt(a.points, m.s), pointAt(b.points, m.t)];
    const dot = ta.tx * tb.tx + ta.tz * tb.tz;
    const ends = m.s >= a.length - SAMPLE || m.t <= SAMPLE;
    if (dot < OPPOSITE_COS || (dot > STRAIGHT_COS && !ends)) continue;
    const arc = linkArc(a, m.s, b, m.t);
    if (arc) out.push({ from: { route: ia, s: arc.s }, to: { route: ib, s: arc.t }, arc: arc.arc });
  }
  return out;
};

/** The lane graph (ADR-0116 §4): plain data of the traffic's net, made on the first call. */
export const laneGraph = lazy((): LaneGraph => {
  const routes = TRAFFIC_ROUTES.flatMap((r, i) => (drivable(r) ? [i] : []));
  const boxes = new Map(routes.map((i) => [i, boxOf(TRAFFIC_ROUTES[i]!)] as const));
  const links: Link[] = [];
  for (const ia of routes) for (const ib of routes) if (ia !== ib && near(boxes.get(ia)!, boxes.get(ib)!, END_REACH)) links.push(...linksBetween(ia, ib));
  // The points of each route: its ends, where links leave and join it, where it runs on into another (`then`).
  const at = new Map<number, Set<number>>(routes.map((i) => [i, new Set([0, TRAFFIC_ROUTES[i]!.length])]));
  for (const l of links) {
    at.get(l.from.route)!.add(l.from.s);
    at.get(l.to.route)!.add(l.to.s);
  }
  for (const i of routes) {
    const then = TRAFFIC_ROUTES[i]!.then;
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
  const out: Edge[][] = nodes.map(() => []);
  for (const i of routes) {
    const r = TRAFFIC_ROUTES[i]!;
    const ids = along.get(i)!;
    for (let k = 1; k < ids.length; k++) {
      const ds = nodes[ids[k]!]!.s - nodes[ids[k - 1]!]!.s;
      out[ids[k - 1]!]!.push({ to: ids[k]!, cost: ds / r.speed, length: ds, arc: null });
    }
    const last = ids[ids.length - 1]!;
    if (r.ring) out[last]!.push({ to: ids[0]!, cost: 0, length: 0, arc: null });
    if (r.then && along.has(r.then.route)) out[last]!.push({ to: index.get(`${r.then.route}:${r.then.s}`)!, cost: 0, length: 0, arc: null });
  }
  for (const l of links) {
    const len = l.arc.reduce((acc, p, k) => (k === 0 ? 0 : acc + Math.hypot(p[0] - l.arc[k - 1]![0], p[1] - l.arc[k - 1]![1])), 0);
    out[index.get(`${l.from.route}:${l.from.s}`)!]!.push({ to: index.get(`${l.to.route}:${l.to.s}`)!, cost: len / LINK_SPEED, length: len, arc: l.arc });
  }
  const into: Edge[][] = nodes.map(() => []);
  out.forEach((es, n) => es.forEach((e) => into[e.to]!.push({ ...e, to: n })));
  const top = Math.max(LINK_SPEED, ...routes.map((i) => TRAFFIC_ROUTES[i]!.speed));
  return { routes, nodes, out, into, along, top };
});

/** The point of the graph's routes nearest (x, z), with how far off it lies; null with no route. */
export const nearestLanePoint = (x: number, z: number): (LanePoint & { readonly d: number }) | null => {
  let best: (LanePoint & { d: number }) | null = null;
  for (const i of laneGraph().routes) {
    const q = projectOn(TRAFFIC_ROUTES[i]!.points, x, z);
    if (!best || q.d < best.d) best = { route: i, s: q.s, d: q.d };
  }
  return best;
};

/** The points of the graph's routes within `within` m of (x, z), the nearest first (the lower route on a tie). */
export const lanePointsNear = (x: number, z: number, within: number): (LanePoint & { readonly d: number })[] => {
  const out: (LanePoint & { d: number })[] = [];
  for (const i of laneGraph().routes) {
    const q = projectOn(TRAFFIC_ROUTES[i]!.points, x, z);
    if (q.d <= within) out.push({ route: i, s: q.s, d: q.d });
  }
  return out.sort((a, b) => a.d - b.d || a.route - b.route);
};

/** A binary min-heap of node ids by their `f`, the lower id first on a tie (a deterministic order). */
class Open {
  private readonly items: number[] = [];
  constructor(private readonly f: Float64Array) {}
  get size(): number {
    return this.items.length;
  }
  private less(a: number, b: number): boolean {
    const [fa, fb] = [this.f[a]!, this.f[b]!];
    return fa < fb || (fa === fb && a < b);
  }
  push(n: number): void {
    const h = this.items;
    h.push(n);
    for (let i = h.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!this.less(h[i]!, h[p]!)) break;
      [h[i], h[p]] = [h[p]!, h[i]!];
      i = p;
    }
  }
  pop(): number {
    const h = this.items;
    const top = h[0]!;
    const last = h.pop()!;
    if (h.length === 0) return top;
    h[0] = last;
    for (let i = 0; ; ) {
      const [l, r] = [2 * i + 1, 2 * i + 2];
      let m = i;
      if (l < h.length && this.less(h[l]!, h[m]!)) m = l;
      if (r < h.length && this.less(h[r]!, h[m]!)) m = r;
      if (m === i) break;
      [h[i], h[m]] = [h[m]!, h[i]!];
      i = m;
    }
    return top;
  }
}

/** Joins two pieces of line, the second's first point dropped where it is the first's last. */
const join = (into: Pt[], speeds: number[], piece: readonly Pt[], speed: number): void => {
  for (const p of piece) {
    const last = into[into.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1e-3) continue;
    into.push(p);
    speeds.push(speed);
  }
};

/**
 * The quickest way from `from` to `to` along the routes and their links (A*, Hart, Nilsson and Raphael
 * 1968): the cost is the time at the routes' speeds, the heuristic the distance at the fastest one, so it
 * never overestimates and the way found is the quickest. Ties go to the lower node id. Null with none.
 * `heuristic` 0 makes it Dijkstra's (the tests compare the two).
 */
export const laneRoute = (from: LanePoint, to: LanePoint, heuristic = 1): LanePath | null => {
  const g = laneGraph();
  const [start, goal] = [g.nodes.length, g.nodes.length + 1];
  const end = pointAt(TRAFFIC_ROUTES[to.route]!.points, to.s);
  const h = (n: number): number => {
    if (n === goal) return 0;
    const p = n === start ? from : g.nodes[n]!;
    const q = pointAt(TRAFFIC_ROUTES[p.route]!.points, p.s);
    return (heuristic * Math.hypot(q.x - end.x, q.z - end.z)) / g.top;
  };
  // The start and the goal joined in along their routes: from the start to its route's next node (or straight to the goal ahead on it), into the goal from its route's nodes before it.
  const edgesOf = (n: number): readonly Edge[] => {
    if (n === start) {
      const r = TRAFFIC_ROUTES[from.route]!;
      const next = (g.along.get(from.route) ?? []).find((k) => g.nodes[k]!.s >= from.s);
      const out: Edge[] = next === undefined ? [] : [{ to: next, cost: (g.nodes[next]!.s - from.s) / r.speed, length: g.nodes[next]!.s - from.s, arc: null }];
      if (to.route === from.route && to.s >= from.s) out.push({ to: goal, cost: (to.s - from.s) / r.speed, length: to.s - from.s, arc: null });
      return out;
    }
    const own = g.out[n] ?? [];
    const p = g.nodes[n];
    if (!p || p.route !== to.route || p.s > to.s) return own;
    const after = (g.along.get(to.route) ?? []).find((k) => g.nodes[k]!.s > p.s);
    // Only from the last node before the goal: the ones further back reach it through that one.
    if (after !== undefined && g.nodes[after]!.s <= to.s) return own;
    return [...own, { to: goal, cost: (to.s - p.s) / TRAFFIC_ROUTES[to.route]!.speed, length: to.s - p.s, arc: null }];
  };
  const size = g.nodes.length + 2;
  const cost = new Float64Array(size).fill(Infinity);
  const f = new Float64Array(size).fill(Infinity);
  const prev = new Int32Array(size).fill(-1);
  const via: (Edge | null)[] = new Array<Edge | null>(size).fill(null);
  const closed = new Uint8Array(size);
  const open = new Open(f);
  cost[start] = 0;
  f[start] = h(start);
  open.push(start);
  while (open.size > 0) {
    const n = open.pop();
    if (closed[n]) continue;
    closed[n] = 1;
    if (n === goal) break;
    for (const e of edgesOf(n)) {
      const c = cost[n]! + e.cost;
      if (c >= cost[e.to]!) continue;
      cost[e.to] = c;
      f[e.to] = c + h(e.to);
      prev[e.to] = n;
      via[e.to] = e;
      open.push(e.to);
    }
  }
  if (prev[goal] === -1) return null;
  const chain: number[] = [];
  for (let n = goal; n !== -1; n = prev[n]!) chain.unshift(n);
  return pathOf(g, chain, via, from, to, cost[goal]!);
};

/** The line of a way found: along each route between its nodes, along each link's arc. */
const pathOf = (g: LaneGraph, chain: readonly number[], via: readonly (Edge | null)[], from: LanePoint, to: LanePoint, cost: number): LanePath => {
  const pointOf = (n: number): LanePoint => (n === g.nodes.length ? from : n === g.nodes.length + 1 ? to : g.nodes[n]!);
  const points: Pt[] = [];
  const speeds: number[] = [];
  for (let k = 1; k < chain.length; k++) {
    const e = via[chain[k]!]!;
    const [a, b] = [pointOf(chain[k - 1]!), pointOf(chain[k]!)];
    if (e.arc) join(points, speeds, e.arc, LINK_SPEED);
    else if (a.route === b.route && b.s >= a.s) {
      const r = TRAFFIC_ROUTES[a.route]!;
      join(points, speeds, slice(r.points, a.s, b.s), r.speed);
    }
  }
  if (points.length === 0) {
    const p = pointAt(TRAFFIC_ROUTES[from.route]!.points, from.s);
    points.push([p.x, p.z]);
    speeds.push(TRAFFIC_ROUTES[from.route]!.speed);
  }
  return lanePath(points, speeds, cost);
};

/** A way along `points`, each driven at `speeds` (m/s), its arc lengths reckoned. */
export const lanePath = (points: readonly Pt[], speeds: readonly number[], cost = 0): LanePath => {
  const cum = [0];
  for (let k = 1; k < points.length; k++) cum.push(cum[k - 1]! + Math.hypot(points[k]![0] - points[k - 1]![0], points[k]![1] - points[k - 1]![1]));
  return { points, speeds, cum, length: cum[cum.length - 1]!, cost };
};

/**
 * The nodes of the graph from which `to` lies between `least` and `most` metres of driving (the
 * shortest way), by their id: a search back from the goal over the edges into each node (Dijkstra's
 * on lengths). Where a car on a call can come in from, when no patrol is near enough (ADR-0116 §4).
 */
export const startsToward = (to: LanePoint, least: number, most: number): { readonly at: LanePoint; readonly length: number }[] => {
  const g = laneGraph();
  const dist = new Float64Array(g.nodes.length).fill(Infinity);
  const open = new Open(dist);
  // The goal's route's nodes before it reach it along the route.
  for (const k of g.along.get(to.route) ?? []) {
    const s = g.nodes[k]!.s;
    if (s <= to.s) {
      dist[k] = to.s - s;
      open.push(k);
    }
  }
  const done = new Uint8Array(g.nodes.length);
  while (open.size > 0) {
    const n = open.pop();
    if (done[n] || dist[n]! > most) continue;
    done[n] = 1;
    for (const e of g.into[n]!) {
      const d = dist[n]! + e.length;
      if (d < dist[e.to]!) {
        dist[e.to] = d;
        open.push(e.to);
      }
    }
  }
  const out: { at: LanePoint; length: number }[] = [];
  dist.forEach((d, n) => {
    if (d >= least && d <= most) out.push({ at: g.nodes[n]!, length: d });
  });
  return out;
};
