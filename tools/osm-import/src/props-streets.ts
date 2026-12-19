/**
 * Groups of the street furniture plan without positions (ADR-0047): flower baskets hang on
 * about every second pastoral lamp and candelabrum, manholes and cabinets follow the streets,
 * bins go beside bus stops and benches. Each piece by its own host or street alone (G-1551).
 */
import type { StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import { type Pt } from "./geometry.ts";
import type { Placed, PlanItem } from "./props-gen.ts";
import { fnv, sideOffset, stations, unit, yawOf } from "./props-place.ts";
import { STOP_BINS, STOP_SIGNS } from "./props-stop-signs.ts";
import type { Site, SiteStreet } from "./props-site.ts";

/** What a basket's key adds to its lamp's. */
export const BASKET = "+basket";

/** Lamps a basket hangs on. */
export const BASKET_LAMPS: ReadonlySet<StreetPropKind> = new Set(["lamp-pastoral", "lamp-candelabra"]);

const byKey = (a: Placed, b: Placed): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/**
 * Of `items`, those no nearer than `gap` to one kept before them, taken by their keys' hashes (then
 * keys and places). A piece's fate is decided within its group, the items linked by steps under
 * `gap` (one that gave way frees its other neighbour), not within `gap` of it: a group can be wide
 * (Podzamcze's ring of candelabra, about 59 m), yet a district not linked to it moves none. In their
 * own order.
 */
const spacedOut = <T extends { readonly p: Pt; readonly key: string }>(items: readonly T[], gap: number): T[] => {
  const rank = (a: T, b: T) => fnv(a.key) - fnv(b.key) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || a.p.x - b.p.x || a.p.z - b.p.z;
  const kept = new SpatialHash<Pt>(gap);
  const keep = new Set<T>();
  for (const x of [...items].sort(rank)) {
    if (kept.queryRadius(x.p.x, x.p.z, gap).some((q) => Math.hypot(q.x - x.p.x, q.z - x.p.z) < gap)) continue;
    kept.insertPoint(x.p, x.p.x, x.p.z);
    keep.add(x);
  }
  return items.filter((x) => keep.has(x));
};

/** A lamp's turn in its row: `@i:k` on a row's near side and `@i:k:b` on its far one, `@k` spread on alternating sides. */
const LAMP_TURN = /@(?:\d+:)?(\d+)(:b)?$/;

/**
 * Is the lamp one of every second in its row? The rows of lamps on both sides alternate, so every
 * second one along the street is the near side's (`@i:k`); in a row on one side only (Podwale, T-423)
 * or spread on alternating sides (`@k`) it is an even turn; a lamp in no row (an OSM node) goes by its
 * key's hash. The lamp's own key and row, not its turn in the city's list of lamps, where a lamp added
 * in a new district moved the baskets of every lamp after it (G-1551), nor its hash alone, which lost
 * the rhythm (twice as many baskets within 15 m).
 */
const everySecond = (x: Placed): boolean => {
  const m = LAMP_TURN.exec(x.key);
  if (!m) return fnv(x.key) % 2 === 0;
  return m[0].includes(":") && !x.oneSide ? m[2] === undefined : Number(m[1]) % 2 === 0;
};

/** No two baskets nearer (m) than this, where the rows of two groups or two streets meet. */
const BASKET_GAP = 15;

/** Baskets on every second pastoral lamp and candelabrum; the plan's count is no cap (G-1551). */
const baskets = (placed: readonly Placed[]): Placed[] =>
  spacedOut(placed.filter((x) => BASKET_LAMPS.has(x.prop) && !x.bare && everySecond(x)), BASKET_GAP).map((x) => ({ prop: "hanging-basket", p: x.p, yaw: x.yaw, key: `${x.key}${BASKET}` }));

/** Streets that carry traffic (not paths, steps or service lanes). */
const ROADS: ReadonlySet<string> = new Set(["primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "primary_link", "secondary_link", "tertiary_link", "trunk"]);

/** A street's segment, by its box in `segments`. */
interface Segment {
  readonly st: SiteStreet;
  readonly a: Pt;
  readonly b: Pt;
}

const SEGMENTS = new WeakMap<readonly SiteStreet[], SpatialHash<Segment>>();

/** The streets' segments by their boxes, once a list: the city's streets are a thousand polylines, asked of every sample. */
const segments = (streets: readonly SiteStreet[]): SpatialHash<Segment> => {
  let hash = SEGMENTS.get(streets);
  if (hash) return hash;
  hash = new SpatialHash<Segment>(32);
  for (const st of streets)
    for (let i = 0; i + 1 < st.line.length; i++) {
      const [a, b] = [st.line[i]!, st.line[i + 1]!];
      hash.insert({ st, a, b }, Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z));
    }
  SEGMENTS.set(streets, hash);
  return hash;
};

/** Is p within `reach` metres of the axis of one of `streets` that `keep` takes? The box asked is a centimetre wider, so no segment within reach is missed by rounding. */
export const nearStreet = (streets: readonly SiteStreet[], p: Pt, reach: number, keep: (st: SiteStreet) => boolean = () => true): boolean => {
  const r = reach + 0.01;
  return segments(streets).some(p.x - r, p.z - r, p.x + r, p.z + r, (s) => keep(s.st) && segmentDistance(p.x, p.z, s.a.x, s.a.z, s.b.x, s.b.z) < reach);
};

const carries = (st: SiteStreet): boolean => ROADS.has(st.kind) && st.kind !== "living_street";

/** Is p within `reach` metres of the axis of a street cars drive (where the traffic's lanes run)? */
export const nearTraffic = (site: Site, p: Pt, reach: number): boolean => nearStreet(site.streets, p, reach, carries);

/**
 * Stations every `spacing` metres along each road from a phase of its own hash (its name and first
 * point, and its last where another piece of its name starts there too), each with its street's normal to a side from the hash. Each road's piece in its chunk by
 * itself: spread by the city's whole length, or keyed by the road's place in the city's list, every
 * station moved when a district came in (G-1551).
 */
const roadStations = (site: Site, spacing: number, seed: string) => {
  if (!(spacing > 0)) return [];
  const roads = site.streets.filter((s) => ROADS.has(s.kind));
  const start = (r: SiteStreet) => `${r.name}:${r.line[0]!.x}:${r.line[0]!.z}`;
  const starts = new Map<string, number>();
  for (const r of roads) starts.set(start(r), (starts.get(start(r)) ?? 0) + 1);
  return roads.flatMap((r) => {
    // Pieces of one name forking from one point had one phase, their stations side by side: those take their last point too.
    const end = r.line[r.line.length - 1]!;
    const own = `${seed}:${start(r)}${starts.get(start(r))! > 1 ? `:${end.x}:${end.z}` : ""}`;
    return stations(r.line, spacing, unit(own) * spacing).map((st, k) => {
      const side = fnv(`${own}:${k}`) % 2 === 0 ? 1 : -1;
      return { p: st.p, n: { x: -st.dir.z * side, z: st.dir.x * side }, key: `${own}:${k}` };
    });
  });
};

/**
 * No two manholes nearer (m) than this: each piece of a road keeps its own phase, and where short
 * pieces meet (a junction, a chunk's edge) their stations fell up to 3 m apart (G-1551).
 */
const MANHOLE_GAP = 15;

/** Manholes on the carriageway, a metre or two off the axis. */
const manholes = (site: Site, item: PlanItem): Placed[] =>
  spacedOut(
    roadStations(site, item.spacing ?? 0, item.id).flatMap(({ p, n, key }) => {
      const q = { x: p.x + n.x * 1.6, z: p.z + n.z * 1.6 };
      return site.surfaceAt(q) === "road" ? [{ prop: "manhole" as const, p: q, yaw: yawOf(n.z, -n.x), key }] : [];
    }),
    MANHOLE_GAP,
  );

/** Things at the kerb along the roads, facing the road (cabinets): on the ground their cables run in, not on a bridge's deck. */
/** A piece at the kerb keeps this far off a bridge's deck (m): half a cabinet. */
const DECK_CLEAR = 0.5;

const atKerb = (site: Site, item: PlanItem, prop: StreetPropKind): Placed[] =>
  roadStations(site, item.spacing ?? 0, item.id).flatMap(({ p, n, key }) => {
    const d = sideOffset(site, p, n, "kerb", 3);
    if (d === null) return [];
    const q = { x: p.x + n.x * (d + 0.5), z: p.z + n.z * (d + 0.5) };
    // Clear of a deck by its footprint, not its middle only: at a bridge's end (2413.7; 311.5) a cabinet's middle 0.1 m off the
    // deck, rounded onto it, stood on the deck's edge (E4).
    const offDeck = [[0, 0], [DECK_CLEAR, 0], [-DECK_CLEAR, 0], [0, DECK_CLEAR], [0, -DECK_CLEAR]].every(([dx, dz]) => site.deckAt({ x: q.x + dx!, z: q.z + dz! }) === null);
    return offDeck ? [{ prop, p: q, yaw: yawOf(-n.x, -n.z), key }] : [];
  });

/**
 * A bin beside every bus stop and then every bench with no bin within 30 m. No cap of the plan's
 * count: the city's first hosts by key took them all, and a district added took them from others (G-1551).
 * The stop signs the plan lacked (`withStopSigns`) are hosts of their own group only (`STOP_BINS`, the plan's
 * last): the plan's groups keep their bins.
 */
const bins = (site: Site, item: PlanItem, placed: readonly Placed[], facing: (x: Placed) => number): Placed[] => {
  const have: Pt[] = placed.filter((x) => x.prop === "waste-bin").map((x) => x.p);
  const out: Placed[] = [];
  const added = (x: Placed) => x.from?.startsWith(`${STOP_SIGNS}.`) === true;
  const hosts =
    item.id === STOP_BINS
      ? placed.filter((x) => x.prop === "bus-stop" && added(x)).sort(byKey)
      : [...placed.filter((x) => (x.prop === "bus-stop" || x.prop === "bus-shelter") && !added(x)).sort(byKey), ...placed.filter((x) => x.prop === "bench").sort(byKey)];
  for (const h of hosts) {
    if (have.some((q) => Math.hypot(q.x - h.p.x, q.z - h.p.z) < 30)) continue;
    const yaw = facing(h);
    const q = { x: h.p.x + Math.cos(yaw) * 1.5, z: h.p.z - Math.sin(yaw) * 1.5 };
    if (!site.standable(q)) continue;
    have.push(q);
    out.push({ prop: "waste-bin", p: q, yaw, key: `${item.id}:${h.key}` });
  }
  return out;
};

/** Pieces of a group the plan gives no positions for, from what is already placed and the streets. */
export const placeStreetGroup = (site: Site, item: PlanItem, placed: readonly Placed[], facing: (x: Placed) => number): Placed[] => {
  switch (item.kind) {
    case "hanging-basket":
      return baskets(placed);
    case "manhole":
      return manholes(site, item);
    case "street-cabinet":
      return atKerb(site, item, "street-cabinet");
    case "waste-bin":
      return bins(site, item, placed, facing);
    default:
      return [];
  }
};
