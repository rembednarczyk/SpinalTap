import { TRAFFIC_ROUTES, TRAFFIC_ROWS, routeWhole, routesLeftCheck } from "../content/traffic";
import { halfOf, meetsOn } from "./traffic-body-stretches";

/*
 * Where the routes come in on the map's roundabouts (G-2327), read off the routes: the bodies of the one coming in against
 * those going round (`meetsOn`). Who waits for whom there: `traffic-rounds.ts`.
 */

/** Its first metres on the roundabout's lanes (m): one past where it meets these lets it in behind it; reckoning. */
const FIRST = 2;
/** The most of its way over a roundabout's lane one across it meets it on, its own length aside (m): on further it drives along it; reckoning. */
const ACROSS = 12;

const rounds = new Map<number, readonly (readonly [number, number])[]>();
/** A route's stretches round a roundabout: from the arc that brings its lane onto it to the end of the one that takes it off (m). */
export const roundsOf = (route: number): readonly (readonly [number, number])[] => {
  if (!goesRound(route)) return [];
  entriesCheck();
  const known = rounds.get(route);
  if (known) return known;
  const arcs = TRAFFIC_ROUTES[route]!.arcs ?? [];
  const parts = TRAFFIC_ROWS[route]!.id.split(">");
  const out = parts.flatMap((part, k) => (part.startsWith("Rondo") ? [[k > 0 ? arcs[k - 1]![0] : 0, k < parts.length - 1 ? arcs[k]![1] : TRAFFIC_ROWS[route]!.length] as const] : []));
  rounds.set(route, out);
  return out;
};

/** Where a route comes in on a roundabout's lanes (m along it): its bodies lie clear of them short of `from`, past them or whole on them from `to`. */
export interface Entry {
  readonly from: number;
  readonly to: number;
  /** Of each route round it: from the first place a body on it meets one coming in to the last its first metres meet. */
  readonly by: ReadonlyMap<number, readonly [number, number]>;
}

/**
 * May a body of route `a` touch one of `b`, by the boxes of their lanes' points: no further apart than two bodies reach? The
 * boxes alone left out lanes that only run beside each other (Mełgiewska's into Turystyczna, 1.5 m past those round Rondo
 * Cybulskiego): one drove in unasked, and those going round stood for it.
 */
const mayTouch = (a: number, b: number): boolean => {
  const [p, q] = [TRAFFIC_ROWS[a]!.box, TRAFFIC_ROWS[b]!.box];
  const [ha, hb] = [halfOf(a), halfOf(b)];
  const apart = Math.hypot(ha.l, ha.w) + Math.hypot(hb.l, hb.w);
  return p[0] <= q[2] + apart && q[0] <= p[2] + apart && p[1] <= q[3] + apart && q[1] <= p[3] + apart;
};

/** Does each route go round a roundabout? */
const GOES_ROUND: readonly boolean[] = TRAFFIC_ROWS.map((r) => r.id.includes("Rondo"));
export const goesRound = (route: number): boolean => GOES_ROUND[route]!;

/** Where route `a` comes in on the stretches of `b` round a roundabout; not where it goes round one itself already. */
const entriesBy = (a: number, b: number): Entry[] => {
  const own = roundsOf(a);
  const whole = 2 * halfOf(a).l;
  return roundsOf(b).flatMap(([start, end]) => {
    const met = meetsOn(a, b, start, end);
    return met.flatMap(([from], i) => {
      // A run of meetings starts where none lies just before it (samples every half metre).
      if (from <= 0 || (i > 0 && from - met[i - 1]![0] <= 1) || own.some(([s, t]) => from >= s && from <= t + whole)) return [];
      let end = i;
      while (end + 1 < met.length && met[end + 1]![0] - met[end]![0] <= 1) end++;
      // Across their lane it is past them once its run ends; on along it, once all of it is in.
      const to = met[end]![0] <= from + whole + ACROSS ? met[end]![0] : from + whole;
      let [first, last] = [Infinity, -Infinity];
      for (let k = i; k <= end && met[k]![0] <= to; k++) {
        first = Math.min(first, met[k]![1]);
        if (met[k]![0] <= from + FIRST) last = Math.max(last, met[k]![1]);
      }
      return [{ from, to, by: new Map([[b, [first, last] as const]]) }];
    });
  });
};

/** Each route's entries as read off so many of the routes round a roundabout near it that were whole then. */
const entries = new Map<number, { readonly of: readonly Entry[]; readonly whole: number }>();
const nearRounds = new Map<number, readonly number[]>();
/** The entries of the routes that left since let go, and of those read against one that did (ADR-0115 B3c8b3b). */
const entriesCheck = routesLeftCheck((kept) => {
  for (const route of entries.keys()) if (!kept(route) || nearRounds.get(route)!.some((b) => !kept(b))) entries.delete(route);
  for (const route of rounds.keys()) if (!kept(route)) rounds.delete(route);
});

/** The routes round a roundabout whose vehicles may touch a route's (`mayTouch`; the table's boxes, no tile read). */
const roundsNear = (route: number): readonly number[] => {
  let near = nearRounds.get(route);
  if (!near) nearRounds.set(route, (near = GOES_ROUND.flatMap((round, b) => (round && b !== route && mayTouch(route, b) ? [b] : []))));
  return near;
};

/**
 * Where a route comes in on the lanes of roundabouts, along it; the lanes of one roundabout as one. Over part of the map
 * tiles the routes round one far off are ghosts: read again once more of them are whole (those round one near the player are).
 */
export const entriesOf = (route: number): readonly Entry[] => {
  entriesCheck();
  const near = roundsNear(route);
  const known = entries.get(route);
  if (known && (known.whole === near.length || known.whole === near.filter(routeWhole).length)) return known.of;
  const whole = near.filter(routeWhole);
  const of: Entry[] = [];
  for (const e of whole.flatMap((b) => entriesBy(route, b)).sort((p, q) => p.from - q.from)) {
    const last = of.at(-1);
    if (last && e.from <= last.to) of[of.length - 1] = { from: last.from, to: Math.max(last.to, e.to), by: new Map([...last.by, ...e.by]) };
    else of.push(e);
  }
  entries.set(route, { of, whole: whole.length });
  return of;
};

/** Is a vehicle on its way in over a roundabout's lanes, its front on them already? */
export const onEntry = (route: number, s: number): boolean => entriesOf(route).some((e) => s > e.from && s < e.to);
