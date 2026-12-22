import type { Pt } from "../content/lublin/roads";
import { LANE_GRAPH, TRAFFIC_ROUTES, pointAt, projectOn } from "../content/traffic";
import { slice } from "../content/traffic-lane";
import { BOX_SLACK, LINK_SPEED, type LaneEdge, type LaneGraph, type LanePoint, offBox } from "../content/lane-graph";
import type { LanePath } from "./components/police";

export type { LanePath } from "./components/police";
export type { LanePoint } from "../content/lane-graph";

/*
 * The searches of Tessen's patrol cars on a call (ADR-0116 §4, stage 5a) over the graph of the car lanes: the routes of
 * the traffic linked where they meet (`lane-graph-make.ts`). Since ADR-0115 B3c6b the graph is the map tiles' (`LANE_GRAPH`,
 * `lane-graph.ts`): a node, the edges out of it, the nodes of a route and the edges into a node are each the whole
 * city's or an error naming what is not loaded. Each search here reads only through those and through the points of
 * whole routes (a ghost's are an error naming it), so one that ends over part of the tiles has read what it reads over
 * the whole city, in the same order, and gives the same answer; else it throws. The searches near a point take the
 * routes whose box (the table's, which holds their points) lies near enough, so they read nothing of the routes far off.
 */

/** The graph the game reads: the tiles' (ADR-0115 B3c6b). */
export const laneGraph = (): LaneGraph => LANE_GRAPH;

/** The point of the graph's routes nearest (x, z), with how far off it lies; null with no route. The lower route on a tie. */
export const nearestLanePoint = (x: number, z: number): (LanePoint & { readonly d: number }) | null => {
  const g = LANE_GRAPH;
  // The nearest box first: a route whose box lies further than the nearest point found has none nearer.
  const near = g.routes.map((i) => ({ i, off: offBox(g.box(i), x, z) })).sort((a, b) => a.off - b.off || a.i - b.i);
  let best: (LanePoint & { d: number }) | null = null;
  for (const { i, off } of near) {
    if (best && off > best.d + BOX_SLACK) break;
    const q = projectOn(TRAFFIC_ROUTES[i]!.points, x, z);
    if (!best || q.d < best.d || (q.d === best.d && i < best.route)) best = { route: i, s: q.s, d: q.d };
  }
  return best;
};

/** The points of the graph's routes within `within` m of (x, z), the nearest first (the lower route on a tie). */
export const lanePointsNear = (x: number, z: number, within: number): (LanePoint & { readonly d: number })[] => {
  const g = LANE_GRAPH;
  const out: (LanePoint & { d: number })[] = [];
  for (const i of g.routes) {
    if (offBox(g.box(i), x, z) > within + BOX_SLACK) continue;
    const q = projectOn(TRAFFIC_ROUTES[i]!.points, x, z);
    if (q.d <= within) out.push({ route: i, s: q.s, d: q.d });
  }
  return out.sort((a, b) => a.d - b.d || a.route - b.route);
};

/** A binary min-heap of node ids by their `f`, the lower id first on a tie (a deterministic order). */
class Open {
  private readonly items: number[] = [];
  constructor(private readonly f: (n: number) => number) {}
  get size(): number {
    return this.items.length;
  }
  private less(a: number, b: number): boolean {
    const [fa, fb] = [this.f(a), this.f(b)];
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

/** A number per node id, `Infinity` for one not yet reached: the searches' costs, over the ids of the nodes they reach. */
const reckon = (): { get: (n: number) => number; set: (n: number, v: number) => void; keys: () => number[] } => {
  const m = new Map<number, number>();
  return { get: (n) => m.get(n) ?? Infinity, set: (n, v) => void m.set(n, v), keys: () => [...m.keys()] };
};

/** A disc a search is held within: its centre and radius (m). */
export interface Round {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

/** Two points of a way this near are one (m): `join` keeps the first. */
export const JOIN_GAP = 1e-3;

/** Joins two pieces of line, the second's first point dropped where it is the first's last (within `JOIN_GAP`). */
const join = (into: Pt[], speeds: number[], piece: readonly Pt[], speed: number): void => {
  for (const p of piece) {
    const last = into[into.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < JOIN_GAP) continue;
    into.push(p);
    speeds.push(speed);
  }
};

/** The search's start and goal: ids past every node's, so a tie goes to a node first, as over the whole graph. */
const START = Number.MAX_SAFE_INTEGER - 1;
const GOAL = Number.MAX_SAFE_INTEGER;

/**
 * The edges out of `n` with the start and the goal joined in along their routes: from the start to its route's next node
 * (or straight to the goal ahead on it), into the goal from the last of its route's nodes before it.
 */
const edgesOf = (g: LaneGraph, n: number, from: LanePoint, to: LanePoint): readonly LaneEdge[] => {
  if (n === START) {
    const r = TRAFFIC_ROUTES[from.route]!;
    const next = g.along(from.route).find((k) => g.node(k).s >= from.s);
    const out: LaneEdge[] = next === undefined ? [] : [{ to: next, cost: (g.node(next).s - from.s) / r.speed, length: g.node(next).s - from.s, arc: null }];
    if (to.route === from.route && to.s >= from.s) out.push({ to: GOAL, cost: (to.s - from.s) / r.speed, length: to.s - from.s, arc: null });
    return out;
  }
  const own = g.out(n);
  const p = g.node(n);
  if (p.route !== to.route || p.s > to.s) return own;
  const after = g.along(to.route).find((k) => g.node(k).s > p.s);
  // Only from the last node before the goal: the ones further back reach it through that one.
  if (after !== undefined && g.node(after).s <= to.s) return own;
  return [...own, { to: GOAL, cost: (to.s - p.s) / TRAFFIC_ROUTES[to.route]!.speed, length: to.s - p.s, arc: null }];
};

/**
 * The quickest way from `from` to `to` along the routes and their links (A*, Hart, Nilsson and Raphael
 * 1968): the cost is the time at the routes' speeds, the heuristic the distance at the fastest one, so it
 * never overestimates and the way found is the quickest. Ties go to the lower node id. Null with none.
 * `heuristic` 0 makes it Dijkstra's (the tests compare the two). The start's own estimate is never read
 * (it is alone when it leaves the open list), so it is not reckoned: the start's route need not be whole
 * for its point, only for its nodes.
 *
 * Cut by cost at `most` (s; ADR-0115 B3c6d2, k1581 D2): the search stops, with no way, when the node it takes off the
 * open list has an f past it. The heuristic is consistent (no edge's nodes lie further apart than its cost at the
 * fastest speed, `EDGE_SLACK`), so the nodes leave the list by f, the goal's being the way's cost: a way costing `most`
 * at most is found as uncut, having read what uncut reads first; a dearer one is no way. Never cut by length: a slower,
 * shorter way past a cut by length would answer where the quickest is too long (k1581 D2).
 *
 * Held within `round` (G-1662): only a node within `round.r` of its point is expanded, so the search reads the routes
 * through that disc and those they turn into (`links`) and no further; a way leaving it is no way.
 */
export const laneRoute = (from: LanePoint, to: LanePoint, heuristic = 1, most = Infinity, round: Round | null = null): LanePath | null => {
  const g = LANE_GRAPH;
  const end = pointAt(TRAFFIC_ROUTES[to.route]!.points, to.s);
  const placeOf = (n: number): { x: number; z: number } => {
    const p = n === START ? from : g.node(n);
    return pointAt(TRAFFIC_ROUTES[p.route]!.points, p.s);
  };
  const h = (n: number): number => {
    if (n === GOAL) return 0;
    const q = placeOf(n);
    return (heuristic * Math.hypot(q.x - end.x, q.z - end.z)) / g.top;
  };
  const [cost, f] = [reckon(), reckon()];
  const prev = new Map<number, number>();
  const via = new Map<number, LaneEdge>();
  const closed = new Set<number>();
  const open = new Open(f.get);
  cost.set(START, 0);
  f.set(START, 0);
  open.push(START);
  while (open.size > 0) {
    const n = open.pop();
    if (closed.has(n)) continue;
    if (f.get(n) > most) return null;
    closed.add(n);
    if (n === GOAL) break;
    const q = round && placeOf(n);
    if (round && q && Math.hypot(q.x - round.x, q.z - round.z) > round.r) continue;
    for (const e of edgesOf(g, n, from, to)) {
      const c = cost.get(n) + e.cost;
      if (c >= cost.get(e.to)) continue;
      cost.set(e.to, c);
      f.set(e.to, c + h(e.to));
      prev.set(e.to, n);
      via.set(e.to, e);
      open.push(e.to);
    }
  }
  if (!prev.has(GOAL)) return null;
  const chain: number[] = [];
  for (let n: number | undefined = GOAL; n !== undefined; n = prev.get(n)) chain.unshift(n);
  return pathOf(g, chain, via, from, to, cost.get(GOAL));
};

/**
 * A way's piece along a route is this long at most (m): a longer straight one of the route's (Aleja Tysiąclecia's 124 m by
 * Plac Zamkowy, Niecała's 153 m) is cut into equal parts on it, so the way's points lie no further apart (G-1447).
 */
const WAY_PIECE = 100;

/** The points with each piece longer than `WAY_PIECE` cut into equal parts on its straight, unrounded. */
export const denser = (pts: readonly Pt[]): Pt[] =>
  pts.flatMap((p, i) => {
    if (i === 0) return [p];
    const q = pts[i - 1]!;
    const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / WAY_PIECE);
    return Array.from({ length: n }, (_, k): Pt => (k === n - 1 ? p : [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]));
  });

/**
 * A way to where it sets off from is this short bit of its lane up to there (m, over `JOIN_GAP`), never a line of no
 * length (G-1873): a unit back from its call on its own beat had one point for a way, which the save's reader refuses,
 * and which gives a car no heading but north.
 */
const STAND = 0.01;

/** The line of a way found: along each route between its nodes (`denser`), along each link's arc; `STAND` of its lane with nowhere to go. */
const pathOf = (g: LaneGraph, chain: readonly number[], via: ReadonlyMap<number, LaneEdge>, from: LanePoint, to: LanePoint, cost: number): LanePath => {
  const pointOf = (n: number): LanePoint => (n === START ? from : n === GOAL ? to : g.node(n));
  const points: Pt[] = [];
  const speeds: number[] = [];
  for (let k = 1; k < chain.length; k++) {
    const e = via.get(chain[k]!)!;
    const [a, b] = [pointOf(chain[k - 1]!), pointOf(chain[k]!)];
    if (e.arc) join(points, speeds, e.arc, LINK_SPEED);
    else if (a.route === b.route && b.s >= a.s) {
      const r = TRAFFIC_ROUTES[a.route]!;
      join(points, speeds, denser(slice(r.points, a.s, b.s)), r.speed);
    }
  }
  if (points.length < 2) {
    const r = TRAFFIC_ROUTES[from.route]!;
    const p = pointAt(r.points, from.s);
    return lanePath([[p.x - p.tx * STAND, p.z - p.tz * STAND], [p.x, p.z]], [r.speed, r.speed], cost);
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
  const g = LANE_GRAPH;
  const dist = reckon();
  const open = new Open(dist.get);
  // The goal's route's nodes before it reach it along the route.
  for (const k of g.along(to.route)) {
    const s = g.node(k).s;
    if (s <= to.s) {
      dist.set(k, to.s - s);
      open.push(k);
    }
  }
  const done = new Set<number>();
  while (open.size > 0) {
    const n = open.pop();
    if (done.has(n) || dist.get(n) > most) continue;
    done.add(n);
    for (const e of g.into(n)) {
      const d = dist.get(n) + e.length;
      if (d < dist.get(e.to)) {
        dist.set(e.to, d);
        open.push(e.to);
      }
    }
  }
  const out: { at: LanePoint; length: number }[] = [];
  for (const n of dist.keys().sort((a, b) => a - b)) {
    const d = dist.get(n);
    if (d >= least && d <= most) out.push({ at: { route: g.node(n).route, s: g.node(n).s }, length: d });
  }
  return out;
};
