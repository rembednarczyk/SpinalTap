import { type TrafficRoute, pointAt, projectOn, slice } from "../../src/content/traffic-lane";
import type { Pt } from "../../src/content/lublin/roads";
import { LINK_SPEED, type LaneEdge, type LanePoint, drivable } from "../../src/content/lane-graph";
import { makeLaneGraph } from "../../src/content/lane-graph-make";
import { clearOfParked } from "../../src/content/parked-cars";
import { denser, lanePath } from "../../src/world/police-lanes";
import type { LanePath } from "../../src/world/components/police";

/**
 * The searches of the patrol cars on a call as main had them before ADR-0115 B3c6b (`police-lanes.ts` and the choice of
 * a unit in `police-call-system.ts` at 56603304): over the graph made from the whole city's routes (`laneGraph`, with
 * `into`, `along` and `top`), every route's points read. The tests hold the game's searches over the tiles' graph equal
 * to these.
 */

export interface MainGraph {
  readonly routes: readonly number[];
  readonly nodes: readonly LanePoint[];
  readonly out: readonly (readonly LaneEdge[])[];
  readonly into: readonly (readonly LaneEdge[])[];
  readonly along: ReadonlyMap<number, readonly number[]>;
  readonly top: number;
}

/** Main's `laneGraph()` over `routes`. */
export const mainGraph = (all: readonly TrafficRoute[]): MainGraph => {
  const { nodes, out } = makeLaneGraph(all, clearOfParked);
  const routes = all.flatMap((r, i) => (drivable(r) ? [i] : []));
  const along = new Map<number, number[]>(routes.map((i) => [i, nodes.flatMap((n, k) => (n.route === i ? [k] : []))]));
  const into: LaneEdge[][] = nodes.map(() => []);
  out.forEach((es, n) => es.forEach((e) => into[e.to]!.push({ ...e, to: n })));
  const top = Math.max(LINK_SPEED, ...routes.map((i) => all[i]!.speed));
  return { routes, nodes, out, into, along, top };
};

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

const join = (into: Pt[], speeds: number[], piece: readonly Pt[], speed: number): void => {
  for (const p of piece) {
    const last = into[into.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1e-3) continue;
    into.push(p);
    speeds.push(speed);
  }
};

/** Main's searches over `g`, the routes `R` read whole. */
export const mainSearches = (R: readonly TrafficRoute[], g: MainGraph) => {
  const nearestLanePoint = (x: number, z: number): (LanePoint & { readonly d: number }) | null => {
    let best: (LanePoint & { d: number }) | null = null;
    for (const i of g.routes) {
      const q = projectOn(R[i]!.points, x, z);
      if (!best || q.d < best.d) best = { route: i, s: q.s, d: q.d };
    }
    return best;
  };
  const lanePointsNear = (x: number, z: number, within: number): (LanePoint & { readonly d: number })[] => {
    const out: (LanePoint & { d: number })[] = [];
    for (const i of g.routes) {
      const q = projectOn(R[i]!.points, x, z);
      if (q.d <= within) out.push({ route: i, s: q.s, d: q.d });
    }
    return out.sort((a, b) => a.d - b.d || a.route - b.route);
  };
  const pathOf = (chain: readonly number[], via: readonly (LaneEdge | null)[], from: LanePoint, to: LanePoint, cost: number): LanePath => {
    const pointOf = (n: number): LanePoint => (n === g.nodes.length ? from : n === g.nodes.length + 1 ? to : g.nodes[n]!);
    const points: Pt[] = [];
    const speeds: number[] = [];
    for (let k = 1; k < chain.length; k++) {
      const e = via[chain[k]!]!;
      const [a, b] = [pointOf(chain[k - 1]!), pointOf(chain[k]!)];
      if (e.arc) join(points, speeds, e.arc, LINK_SPEED);
      else if (a.route === b.route && b.s >= a.s) join(points, speeds, denser(slice(R[a.route]!.points, a.s, b.s)), R[a.route]!.speed);
    }
    // Since G-1873 a way to where it sets off from is the last centimetre of its lane, not one point.
    if (points.length < 2) {
      const [p, { speed }] = [pointAt(R[from.route]!.points, from.s), R[from.route]!];
      return lanePath([[p.x - p.tx * 0.01, p.z - p.tz * 0.01], [p.x, p.z]], [speed, speed], cost);
    }
    return lanePath(points, speeds, cost);
  };
  const laneRoute = (from: LanePoint, to: LanePoint, heuristic = 1): LanePath | null => {
    const [start, goal] = [g.nodes.length, g.nodes.length + 1];
    const end = pointAt(R[to.route]!.points, to.s);
    const h = (n: number): number => {
      if (n === goal) return 0;
      const p = n === start ? from : g.nodes[n]!;
      const q = pointAt(R[p.route]!.points, p.s);
      return (heuristic * Math.hypot(q.x - end.x, q.z - end.z)) / g.top;
    };
    const edgesOf = (n: number): readonly LaneEdge[] => {
      if (n === start) {
        const r = R[from.route]!;
        const next = (g.along.get(from.route) ?? []).find((k) => g.nodes[k]!.s >= from.s);
        const out: LaneEdge[] = next === undefined ? [] : [{ to: next, cost: (g.nodes[next]!.s - from.s) / r.speed, length: g.nodes[next]!.s - from.s, arc: null }];
        if (to.route === from.route && to.s >= from.s) out.push({ to: goal, cost: (to.s - from.s) / r.speed, length: to.s - from.s, arc: null });
        return out;
      }
      const own = g.out[n] ?? [];
      const p = g.nodes[n];
      if (!p || p.route !== to.route || p.s > to.s) return own;
      const after = (g.along.get(to.route) ?? []).find((k) => g.nodes[k]!.s > p.s);
      if (after !== undefined && g.nodes[after]!.s <= to.s) return own;
      return [...own, { to: goal, cost: (to.s - p.s) / R[to.route]!.speed, length: to.s - p.s, arc: null }];
    };
    const size = g.nodes.length + 2;
    const cost = new Float64Array(size).fill(Infinity);
    const f = new Float64Array(size).fill(Infinity);
    const prev = new Int32Array(size).fill(-1);
    const via: (LaneEdge | null)[] = new Array<LaneEdge | null>(size).fill(null);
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
    return pathOf(chain, via, from, to, cost[goal]!);
  };
  const startsToward = (to: LanePoint, least: number, most: number): { readonly at: LanePoint; readonly length: number }[] => {
    const dist = new Float64Array(g.nodes.length).fill(Infinity);
    const open = new Open(dist);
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
  /** Main's choice of a unit for a call at `goal` (`call` its place), the free patrols at `at` and none in her sight: the nearest way if 400 m at most, else the nearest patrol coming in from 120-260 m short. */
  const answer = (call: { x: number; z: number }, goal: LanePoint, free: readonly { unit: number; at: LanePoint }[]): { unit: number; path: LanePath } | null => {
    let best: { unit: number; path: LanePath } | null = null;
    for (const { unit, at } of free) {
      const path = laneRoute(at, goal);
      if (path && path.length <= 400 && (!best || path.cost < best.path.cost)) best = { unit, path };
    }
    if (best) return best;
    const starts = startsToward(goal, 120, 260);
    starts.sort((a, b) => Math.abs(a.length - 200) - Math.abs(b.length - 200) || a.at.route - b.at.route || a.at.s - b.at.s);
    const path = starts[0] ? laneRoute(starts[0].at, goal) : null;
    if (!path) return null;
    const lane = (p: LanePoint) => pointAt(R[p.route]!.points, p.s);
    const units = free.map(({ unit, at }) => ({ unit, d: Math.hypot(lane(at).x - call.x, lane(at).z - call.z) }));
    units.sort((a, b) => a.d - b.d || a.unit - b.unit);
    return units[0] ? { unit: units[0].unit, path } : null;
  };
  return { nearestLanePoint, lanePointsNear, laneRoute, startsToward, answer };
};
