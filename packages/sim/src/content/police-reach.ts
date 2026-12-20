import { CITY_DISTRICT_IDS, type CityDistrictId, MAP_TILE_SIZE } from "@seki/core";
import { BOX_SLACK, LINK_SPEED, drivable, offBox } from "./lane-graph";
import { LIVING_SPEED, type RouteUse, TRAFFIC_RANGE } from "./traffic-lane";

/*
 * How far Tessen's searches on a call read (ADR-0116 §4, ADR-0115 B3c6d2), from the table of routes alone: the beats,
 * the speeds the A* reckons with, its cut by cost and the routes a call near the player may read, which the traffic's
 * ring holds whole (`TrafficRing.wanted`, k1581 D1–D5). Each bound is a bound on what the search over the whole city
 * reads, so a search over the routes it names reads them whole and answers as over the whole city (ADR-0115 B3c6b1).
 *
 * Patterns: A* with an admissible heuristic and a cut by cost (Hart, Nilsson and Raphael 1968: a node whose f lies past
 * the cost of the goal is never expanded before it), World Partition's loading range round a streaming source (Unreal),
 * here per search: the ring a call may need, ahead of the call.
 */

/** A patrol answers when its way to the call is this long at most (m): else a unit comes in nearer (ADR-0116 §4). */
export const NEAR_UNIT = 400;
/** A unit coming in starts this far of driving short of the call (m), the nearest to `COME_IN.best` it can. */
export const COME_IN = { least: 120, most: 260, best: 200 } as const;
/**
 * How far from the player Tessen is called (m): to a crime of the street foiled (`callPolice`), and a crime started
 * within `CRIME_REACH` is left once she is further than `CRIME_LEAVE` (80 m) from it, so one foiled lies nearer (a test
 * holds the two equal).
 */
export const CALL_REACH = 80;
/** Within this share of a vehicle's radius nobody comes or goes in her sight (the traffic's and the police's). */
export const SEEN_SHARE = 0.6;
/** At most this many units on calls at once (ADR-0116 §4). */
export const MAX_UNITS = 3;
/**
 * How much shorter than the sum of its edges' lengths a way's line may be (m): joining two pieces drops a point within a
 * millimetre of the one before (`JOIN_GAP`), at most two millimetres shorter a join. A test holds every way found to it.
 */
export const CUT_SLACK = 1;
/**
 * How much nearer than the length of an edge its two nodes' points may lie (m): a lane's end on into its `then` and a
 * ring's round are edges of no length whose ends meet but for the last bits of a double. A test holds every edge to it,
 * so the heuristic (the distance at the fastest speed) never overestimates an edge: it is consistent.
 */
export const EDGE_SLACK = 1e-6;
/** The patrols' radius round the player: the full traffic's (`PATROL_RADIUS`, G-1147). */
const BEAT_RADIUS = TRAFFIC_RANGE.high.radius;

/** What the searches take of a route: its table row. */
export interface ReachRow {
  readonly use: RouteUse;
  readonly ownWay?: unknown;
  readonly speed: number;
  readonly box: readonly [number, number, number, number];
  readonly links?: readonly number[];
}

/** The fastest and the slowest speed a call's way is driven at (m/s): the drivable routes' and a turn's (`LINK_SPEED`). */
export const speedsOf = (rows: readonly ReachRow[]): { readonly top: number; readonly least: number } => {
  const speeds = rows.flatMap((r) => (drivable(r) ? [r.speed] : []));
  return { top: Math.max(LINK_SPEED, ...speeds), least: Math.min(LINK_SPEED, ...speeds) };
};

/**
 * The cost past which no way is `NEAR_UNIT` long (s): every edge of a way is driven at `least` at the slowest, so a way
 * of that length costs this at most (k1581 D2). A* cut there answers as uncut for every way a patrol answers by.
 */
export const nearCost = (least: number): number => (NEAR_UNIT + CUT_SLACK) / least;

/**
 * Half the span of a near patrol's A*'s ellipse round a call's goal (m; its foci at most `NEAR_UNIT` apart, cut at
 * `nearCost`): no node it expands lies further off the goal, so a call's ring holds every route within it (k1581 D1).
 */
export const callSpan = (least: number, top: number): number => (nearCost(least) * top + NEAR_UNIT + CUT_SLACK) / 2;

/**
 * A unit drives back to its beat this far at most (m, at the slowest speed): its way back (`wayBack`) is cut at that
 * cost (`backCost`, k1608 W2), so a lane by it with no way to its beat reads no further than the ellipse round the two
 * whose span that cost drives at the fastest speed, never the whole graph it reaches. Past it there is no way back, and
 * the unit leaves out of her sight, as with none. A test holds the dearest way to each beat from anywhere on the graph
 * under it: on the map of 11.12 249 s at most (994 m at the slowest speed), on the map with Niecała, whose streets joined
 * the city's into one graph, 295 s (1178 m, from Podzamcze to Szewska over Wodopojna, G-1429).
 */
export const WAY_BACK = 1200;

/** The cost past which no way back is driven (s): `WAY_BACK` at the slowest speed (k1608 W2), as `nearCost` for a patrol's way. */
export const backCost = (least: number): number => (WAY_BACK + CUT_SLACK) / least;

/** One patrol's beat: its unit, the lane it drives and the district it keeps. */
export interface PatrolBeat {
  readonly unit: number;
  readonly route: number;
  readonly district: CityDistrictId;
}

/** What a beat takes of a route: its row. */
export interface BeatRow {
  readonly use: RouteUse;
  readonly ownWay?: unknown;
  readonly then?: unknown;
  readonly length: number;
  readonly speed: number;
  readonly street: string;
}

/** Beats in each district with car lanes. */
export const PATROLS_PER_DISTRICT = 2;
/** No beat on a stub of a street (m). */
const MIN_BEAT = 150;

/**
 * Could a patrol keep this lane: cars' (no Rynek, no deptak: theirs are the delivery vans'), the city's own, long enough,
 * not a living street's, driven at its walking pace (G-1752: Zamkowa's loop up to the castle took Plac Zamkowy's beat)?
 */
const beatable = (r: BeatRow): boolean => r.use === "cars" && !r.ownWay && !r.then && r.length >= MIN_BEAT && r.speed > LIVING_SPEED;

/**
 * The beats (ADR-0116 §4): two in each district, on the lanes that come back to where they start first, then the
 * longest, never two on one street; of the table's rows, each route's district and whether it loops.
 */
export const beatsOf = (rows: readonly BeatRow[], district: (route: number) => string | null, loops: (route: number) => boolean): PatrolBeat[] => {
  const out: PatrolBeat[] = [];
  for (const d of CITY_DISTRICT_IDS) {
    const lanes = rows.flatMap((r, i) => (beatable(r) && district(i) === d ? [{ r, i, round: loops(i) }] : []));
    lanes.sort((a, b) => Number(b.round) - Number(a.round) || b.r.length - a.r.length || a.i - b.i);
    const streets = new Set<string>();
    for (const { r, i } of lanes) {
      if (streets.size >= PATROLS_PER_DISTRICT) break;
      if (streets.has(r.street)) continue;
      streets.add(r.street);
      out.push({ unit: out.length, route: i, district: d });
    }
  }
  return out;
};

/** How far (x, z) lies from a box's farthest corner: no point of the box lies further. */
const farCorner = (b: readonly [number, number, number, number], x: number, z: number): number => Math.hypot(Math.max(x - b[0], b[2] - x), Math.max(z - b[1], b[3] - z));

/** How a route's box lies from (x, z) for a ring: whole ones a quarter tile nearer (hysteresis, as the content's ring). */
type Within = (route: number, d: number) => boolean;
const withinOf =
  (rows: readonly ReachRow[], x: number, z: number, whole: (route: number) => boolean): Within =>
  (route, d) =>
    offBox(rows[route]!.box, x, z) <= d + (whole(route) ? MAP_TILE_SIZE / 4 : 0) + BOX_SLACK;

/**
 * The routes the searches of a call within `CALL_REACH` of (x, z), or of where the player is `ahead` m on, may read, to
 * be whole (k1581 D1, D2, D5); `whole` routes a quarter tile further (hysteresis). From the table alone:
 * - the goal: the lane's point nearest the call, no further from the call than any drivable route's farthest corner;
 * - A* from a patrol within `NEAR_UNIT` of the goal, cut at `nearCost`: a node it expands lies off the goal by half the
 *   way's span at the fastest speed and the patrol's distance at most (the ellipse round the two, its foci at most
 *   `NEAR_UNIT` apart), and the nodes it reckons one edge on lie on the routes those turn into (`links`). The way of a
 *   unit coming in is quicker (`COME_IN.most` at the slowest speed), so it reads within the same ellipse;
 * - the search back from the goal (`COME_IN.most` of driving): the edges into its nodes, from every route turning in.
 */
export const searchRoutes = (rows: readonly ReachRow[], x: number, z: number, ahead: number, whole: (route: number) => boolean): Set<number> => {
  const { top, least } = speedsOf(rows);
  const within = withinOf(rows, x, z, whole);
  const reach = CALL_REACH + ahead;
  const lanes = rows.flatMap((r, i) => (drivable(r) ? [i] : []));
  const goal = 2 * reach + Math.min(...lanes.map((i) => farCorner(rows[i]!.box, x, z)));
  const search = callSpan(least, top);
  const out = new Set<number>();
  for (const i of lanes) if (within(i, goal + search)) for (const k of [i, ...(rows[i]!.links ?? [])]) out.add(k);
  rows.forEach((r, j) => {
    if (r.links?.some((k) => within(k, goal + COME_IN.most + CUT_SLACK))) out.add(j);
  });
  return out;
};

/**
 * The beats a unit on a call near (x, z) may come from, to be whole with the routes they turn into (k1581 D4): the
 * unit coming in from the beat nearest the call reads the beats in the order of their boxes up to the farthest corner of
 * the nearest beat free to come (two units out on calls at most, and every beat whose patrol she may see within
 * `SEEN_SHARE` of the patrols' radius), so its point, its way back and its beat on are read whole. A patrol answering
 * from within `NEAR_UNIT` is on a route `searchRoutes` holds.
 */
export const unitRoutes = (rows: readonly ReachRow[], beats: readonly PatrolBeat[], x: number, z: number, ahead: number, whole: (route: number) => boolean): Set<number> => {
  const within = withinOf(rows, x, z, whole);
  const reach = CALL_REACH + ahead;
  const seen = beats.filter((b) => within(b.route, BEAT_RADIUS * SEEN_SHARE + ahead)).length;
  const corners = beats.map((b) => farCorner(rows[b.route]!.box, x, z)).sort((a, b) => a - b);
  const nearest = corners[Math.min(MAX_UNITS - 1 + seen, corners.length - 1)] ?? 0;
  const out = new Set<number>();
  for (const b of beats) if (within(b.route, nearest + 2 * reach)) for (const k of [b.route, ...(rows[b.route]!.links ?? [])]) out.add(k);
  return out;
};
