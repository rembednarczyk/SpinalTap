import { VEHICLE_SIZE, type VehicleModel, bodiesOf } from "@seki/core";
import { CAR_MODELS, TRAFFIC_ROUTES, TRAFFIC_ROWS, routesLeftCheck } from "../content/traffic";
import { pointOn } from "../content/traffic-lane";

/**
 * Where along two routes the bodies of their vehicles can meet at all (G-744), read once per pair
 * of routes as the vehicles first come near each other: the widest and longest vehicle of each
 * route at every half metre of both and just before and past every bend, each as long as the way
 * it covers to the samples beside it, so nothing between two samples is missed (as the vehicles
 * read them, G-768). Two lanes of a street that keep apart never get there, so the vehicles read
 * their bodies against each other only on those stretches: at a bend, down a narrow street.
 */

/** Samples along a route (m), and how far before and past a bend one is taken: reckoning, no driver's rule. */
const SAMPLE = 0.5;
const PAST_BEND = 0.01;
/** Room the bodies leave each other (m), as the vehicles read them (`traffic-bodies.ts`, rule of the game). */
const GAP = 0.1;
/** Grid cell the samples are sorted into (m): reckoning. */
const CELL = 8;
/** Cells either way two bodies that touch may lie apart: two trolleybuses' half diagonals, 12.9 m (`meetsOn`); reckoning. */
const REACH_CELLS = 2;

export type Sample = { readonly s: number; readonly x: number; readonly z: number; readonly fx: number; readonly fz: number };

/** The models of a route's vehicles, from the table's row (plain data, ADR-0115 B3c6b2). */
const modelsOf = (route: number): readonly VehicleModel[] => {
  const r = TRAFFIC_ROWS[route]!;
  if (r.use === "trolley") return ["trolleybus"];
  if (r.use === "deliveries") return ["van", "delivery"];
  return (r.models ?? CAR_MODELS).flatMap(([m]) => bodiesOf(m));
};

/** Half the widest and of the longest vehicle of a route, and a margin; as long as the way it covers to the samples beside it too. */
export const halfOf = (route: number): { readonly w: number; readonly l: number } => {
  const ms = modelsOf(route);
  return { w: Math.max(...ms.map((m) => VEHICLE_SIZE[m].width)) / 2 + GAP / 2, l: Math.max(...ms.map((m) => VEHICLE_SIZE[m].length)) / 2 + GAP / 2 + SAMPLE / 2 };
};

/** A grid cell's key. */
const cellOf = (cx: number, cz: number): number => (cx + 5000) * 10000 + (cz + 5000);

const samplesOf = new Map<number, ReadonlyMap<number, readonly Sample[]>>();
const samples = (route: number) => {
  routesCheck();
  const known = samplesOf.get(route);
  if (known) return known;
  const r = TRAFFIC_ROUTES[route]!;
  const at: number[] = [];
  for (let s = 0; s <= r.length; s += SAMPLE) at.push(s);
  let acc = 0;
  for (let i = 1; i + 1 < r.points.length; i++) {
    acc += Math.hypot(r.points[i]![0] - r.points[i - 1]![0], r.points[i]![1] - r.points[i - 1]![1]);
    at.push(acc - PAST_BEND, acc + PAST_BEND);
  }
  const all: Sample[] = at.map((s) => {
    const p = pointOn(r.points, s);
    return { s, x: p.x, z: p.z, fx: p.tx, fz: p.tz };
  });
  const grid = new Map<number, Sample[]>();
  for (const p of all) {
    const k = cellOf(Math.floor(p.x / CELL), Math.floor(p.z / CELL));
    const list = grid.get(k);
    if (list) list.push(p);
    else grid.set(k, [p]);
  }
  samplesOf.set(route, grid);
  return grid;
};

const reach = (p: Sample, h: { w: number; l: number }, ux: number, uz: number): number => h.l * Math.abs(p.fx * ux + p.fz * uz) + h.w * Math.abs(p.fz * ux - p.fx * uz);

/** Do the two bodies overlap along the unit axis (ux, uz)? */
const along = (p: Sample, hp: { w: number; l: number }, q: Sample, hq: { w: number; l: number }, ux: number, uz: number): boolean =>
  Math.abs((q.x - p.x) * ux + (q.z - p.z) * uz) < reach(p, hp, ux, uz) + reach(q, hq, ux, uz);

/** A body of half sizes `h` as the samples read it: with its margin, as long as the way it covers to the samples beside it. */
export const bodyAt = (h: { readonly w: number; readonly l: number }): { readonly w: number; readonly l: number } => ({ w: h.w + GAP / 2, l: h.l + GAP / 2 + SAMPLE / 2 });

/** Do the two bodies overlap along every axis of both? Written out, no array of axes a pair: read for every pair of samples near each other (G-1651). */
export const meet = (p: Sample, hp: { w: number; l: number }, q: Sample, hq: { w: number; l: number }): boolean =>
  along(p, hp, q, hq, p.fx, p.fz) && along(p, hp, q, hq, p.fz, -p.fx) && along(p, hp, q, hq, q.fx, q.fz) && along(p, hp, q, hq, q.fz, -q.fx);

/** Sorted arc lengths of route `a` at which a body of it meets one of route `b` somewhere, and of `b` likewise. */
const stretchesOf = new Map<string, { readonly a: readonly number[]; readonly b: readonly number[] }>();
/** The samples and stretches of the routes that left since (ADR-0115 B3c8b3b) let go: made again of the pieces back. */
const routesCheck = routesLeftCheck((kept) => {
  for (const route of samplesOf.keys()) if (!kept(route)) samplesOf.delete(route);
  for (const key of stretchesOf.keys()) if (!key.split(":").every((r) => kept(Number(r)))) stretchesOf.delete(key);
  pointsBoxes.forEach((_, route) => kept(route) || (pointsBoxes[route] = undefined));
});

/** A route's points' own box, made on first use (the traffic's look round the player, `traffic-spawn.ts`), again once it left and came back. */
const pointsBoxes: (readonly [number, number, number, number] | undefined)[] = [];
export const pointsBox = (route: number): readonly [number, number, number, number] => {
  routesCheck();
  let b = pointsBoxes[route];
  if (!b) {
    const pts = TRAFFIC_ROUTES[route]!.points;
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    pointsBoxes[route] = b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  }
  return b;
};
const stretches = (a: number, b: number): { readonly a: readonly number[]; readonly b: readonly number[] } => {
  routesCheck();
  const key = `${a}:${b}`;
  const known = stretchesOf.get(key);
  if (known) return known;
  const [ha, hb] = [halfOf(a), halfOf(b)];
  const apart = Math.hypot(ha.l, ha.w) + Math.hypot(hb.l, hb.w);
  const B = samples(b);
  const [onA, onB] = [new Set<number>(), new Set<number>()];
  // Cell by cell of route `a`, against the cells of `b` round it: two routes far apart cost nothing.
  for (const [k, ps] of samples(a)) {
    const [cx, cz] = [Math.floor(k / 10000) - 5000, (k % 10000) - 5000];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of B.get(cellOf(cx + i, cz + j)) ?? [])
          for (const p of ps) {
            if (Math.abs(p.x - q.x) > apart || Math.abs(p.z - q.z) > apart || !meet(p, ha, q, hb)) continue;
            onA.add(p.s);
            onB.add(q.s);
          }
  }
  const out = { a: [...onA].sort((x, y) => x - y), b: [...onB].sort((x, y) => x - y) };
  stretchesOf.set(key, out);
  stretchesOf.set(`${b}:${a}`, { a: out.b, b: out.a });
  return out;
};

/**
 * Where a body of route `a` meets one of route `b` on `b`'s stretch [from, to] (a roundabout's, `traffic-rounds.ts`), each
 * pair as `[arc length on a, arc length on b]`, sorted along `a`: both of the pair, which `stretches` keeps apart.
 */
export const meetsOn = (a: number, b: number, from: number, to: number): readonly (readonly [number, number])[] => {
  const [ha, hb] = [halfOf(a), halfOf(b)];
  const out: [number, number][] = [];
  const A = samples(a);
  for (const qs of samples(b).values())
    for (const q of qs) {
      if (q.s < from || q.s > to) continue;
      const [cx, cz] = [Math.floor(q.x / CELL), Math.floor(q.z / CELL)];
      for (let i = -REACH_CELLS; i <= REACH_CELLS; i++) for (let j = -REACH_CELLS; j <= REACH_CELLS; j++) for (const p of A.get(cellOf(cx + i, cz + j)) ?? []) if (meet(p, ha, q, hb)) out.push([p.s, q.s]);
    }
  return out.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
};

/** Is there an arc length of the sorted `at` within [from, to]? */
const within = (at: readonly number[], from: number, to: number): boolean => {
  let [lo, hi] = [0, at.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (at[mid]! < from) lo = mid + 1;
    else hi = mid;
  }
  return lo < at.length && at[lo]! <= to;
};

/**
 * Could a body of route `a` driving from arc length `sa` to `ta` meet one of route `b` driving from
 * `sb` to `tb`? Only on the stretches where the two routes' bodies meet at all.
 */
export const mayMeet = (a: number, sa: number, ta: number, b: number, sb: number, tb: number): boolean => {
  if (a === b) return true;
  const st = stretches(a, b);
  return within(st.a, sa - SAMPLE, ta + SAMPLE) && within(st.b, sb - SAMPLE, tb + SAMPLE);
};

/** The samples of routes `a` and `b` at which the widest and longest of their vehicles meet at all (`traffic-narrows.ts`). */
export const meetingSamples = (a: number, b: number): { readonly a: readonly Sample[]; readonly b: readonly Sample[] } => {
  const st = stretches(a, b);
  const of = (route: number, at: readonly number[]): readonly Sample[] => {
    const on = new Set(at);
    return [...samples(route).values()].flat().filter((p) => on.has(p.s)).sort((p, q) => p.s - q.s);
  };
  return { a: of(a, st.a), b: of(b, st.b) };
};
