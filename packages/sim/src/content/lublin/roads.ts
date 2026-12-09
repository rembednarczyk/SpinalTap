import { lazy, lazyArray } from "../lazy";
import { type Box, chunkReach, perChunk } from "./chunk-reach";
import { MAP_CHUNKS } from "./map-chunks";
import { LUBLIN_MAP_CHUNKS } from "./map-table";
import type { LublinChunkData, LublinMapChunkData } from "./types";

/**
 * The map's streets as whole ways for the traffic (ADR-0050): the clipped OSM pieces of each
 * chunk joined back into polylines by name, and the paved surfaces under them, so a lane can
 * keep to the carriageway and a parked car to the kerb. Pure functions of the generated data.
 */

export type Pt = readonly [number, number];

/** How far a carriageway reaches `[left, right]` of its axis at one of its points (m; 0 off its asphalt). */
export type Reach = readonly [number, number];

/** What a street carries: cars, only the rare delivery van (pedestrian streets, the Old Town), or nothing. */
export type StreetUse = "cars" | "deliveries";

export interface RoadChain {
  readonly name: string;
  /** The OSM `highway` value of its first piece. */
  readonly kind: string;
  readonly use: StreetUse;
  readonly district: LublinChunkData["district"];
  /** As drawn in OSM (a one-way carriageway is drawn the way it is driven). */
  readonly points: readonly Pt[];
  /** Its carriageway's reach left and right at each of `points`, from the import's width (ADR-0080), not the asphalt drawn. */
  readonly half: readonly Reach[];
  /** Mapped one-way: driven only the way `points` run. */
  readonly oneway: boolean;
  /**
   * A one-way chain's lanes as the map tags them, of most of its length; 1 untagged (OSM's convention
   * for `oneway=yes`, ADR-0105). The traffic lays that many where the carriageway is wide enough.
   */
  readonly lanes: number;
}

/** Roads for cars, by OSM `highway`. */
const CAR_KINDS: ReadonlySet<string> = new Set(["primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "residential", "unclassified"]);
/** Pedestrian streets a delivery van may use in the morning. */
const DELIVERY_KINDS: ReadonlySet<string> = new Set(["pedestrian", "living_street"]);
/** Major roads are drawn one way per carriageway; their pieces are never turned round when joined. */
const DIRECTED_KINDS: ReadonlySet<string> = new Set(["primary", "primary_link", "secondary", "secondary_link"]);

/** The Old Town (`kanal`): no cars on its streets, only deliveries (ADR-0050). */
const useOf = (kind: string, district: LublinChunkData["district"]): StreetUse | null => {
  if (DELIVERY_KINDS.has(kind)) return district === "kanal" || district === "shinsekai-7" ? "deliveries" : null;
  if (!CAR_KINDS.has(kind)) return null;
  return district === "kanal" && (kind === "residential" || kind === "unclassified") ? "deliveries" : "cars";
};

/** Length of a polyline. */
export const polylineLength = (pts: readonly Pt[]): number => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return s;
};

const JOIN = 0.6;
const near = (a: Pt, b: Pt): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < JOIN;
/** Cosine of the sharpest turn where two pieces join (100°): sharper is the other carriageway turning back. */
const MAX_TURN_COS = -0.17;

/** Does `b` carry on from the end of `a` (not turn back along the other carriageway of a dual road)? */
const carriesOn = (a: readonly Pt[], b: readonly Pt[]): boolean => {
  const p = a[a.length - 2]!;
  const q = a[a.length - 1]!;
  const r = b[1]!;
  const ux = q[0] - p[0];
  const uz = q[1] - p[1];
  const vx = r[0] - q[0];
  const vz = r[1] - q[1];
  const l = Math.hypot(ux, uz) * Math.hypot(vx, vz);
  return l < 1e-9 || (ux * vx + uz * vz) / l > MAX_TURN_COS;
};

/** A piece of a street: its points and its carriageway's reach at each. */
type Piece = { pts: Pt[]; half: Reach[]; directed: boolean; lanes: number };

const piecesOf = (c: LublinChunkData): ({ key: string; name: string; kind: string; use: StreetUse; oneway: boolean } & Piece)[] =>
  c.streets.flatMap((st) => {
    // A deptak the game made of a car street (T-324) carries only deliveries, as a pedestrian street does.
    const use = st.noVehicles ? null : st.carFree ? "deliveries" : useOf(st.kind, c.district);
    if (!use) return [];
    const pts: Pt[] = [];
    const half: Reach[] = [];
    for (let i = 0; i + 1 < st.line.length; i += 2) {
      pts.push([st.line[i] as number, st.line[i + 1] as number]);
      half.push(st.half ? [st.half[i] as number, st.half[i + 1] as number] : [0, 0]);
    }
    if (pts.length < 2) return [];
    // Roundabouts are one-way however they are classified.
    const oneway = st.oneway === true;
    const directed = oneway || DIRECTED_KINDS.has(st.kind) || st.name.startsWith("Rondo");
    // One-way pieces join only each other, end to start, never turned round.
    return [{ key: `${st.name}|${use}|${c.district === "kanal" ? "kanal" : "city"}|${oneway ? "oneway" : "both"}`, name: st.name, kind: st.kind, use, directed, oneway, pts, half, lanes: st.lanes ?? 1 }];
  });

/**
 * Joins pieces of one street end to start (and, for minor two-way streets, end to end turned
 * round) until nothing joins any more. Deterministic: pieces in table order, first match wins.
 */
const joinPieces = (pieces: readonly Piece[]): { pts: Pt[]; half: Reach[]; lanes: number }[] => {
  // Each line's length by its pieces' lanes: the chain takes the lanes of most of it.
  const lengthOf = (pts: readonly Pt[]) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i]![0], q[1] - pts[i]![1]), 0);
  const lines = pieces.map((p) => ({ pts: [...p.pts], half: [...p.half], directed: p.directed, by: new Map([[p.lanes, lengthOf(p.pts)]]) }));
  for (let merged = true; merged; ) {
    merged = false;
    outer: for (let i = 0; i < lines.length; i++) {
      for (let j = 0; j < lines.length; j++) {
        if (i === j) continue;
        const a = lines[i]!;
        const b = lines[j]!;
        if (near(a.pts[a.pts.length - 1]!, b.pts[0]!) && carriesOn(a.pts, b.pts)) {
          a.pts.push(...b.pts.slice(1));
          a.half.push(...b.half.slice(1));
        } else if (!a.directed && !b.directed && near(a.pts[a.pts.length - 1]!, b.pts[b.pts.length - 1]!)) {
          // Turned round, its left is its right.
          a.pts.push(...[...b.pts].reverse().slice(1));
          a.half.push(...[...b.half].reverse().slice(1).map(([l, r]): Reach => [r, l]));
        } else continue;
        for (const [n, len] of b.by) a.by.set(n, (a.by.get(n) ?? 0) + len);
        lines.splice(j, 1);
        merged = true;
        break outer;
      }
    }
  }
  // Ties to the fewer lanes.
  const most = (by: ReadonlyMap<number, number>) => [...by].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
  return lines.map((l) => ({ pts: l.pts, half: l.half, lanes: most(l.by) }));
};

/** A street's pieces of one key as the pass over the map meets them, and where its first piece is listed (`[chunk, piece]`). */
interface Group {
  readonly name: string;
  readonly kind: string;
  readonly use: StreetUse;
  readonly district: LublinChunkData["district"];
  readonly oneway: boolean;
  readonly at: readonly [number, number];
  readonly pieces: Piece[];
}

/** A chunk's pieces of the streets that carry traffic, in its streets' order. */
const ownPieces = perChunk(piecesOf);
/** A chunk's pieces of the streets that carry traffic, what the chains are joined from: the scan checks each lies on one (`chain-piece-uncovered`). */
export const trafficPiecesOf = (c: LublinChunkData): readonly { readonly name: string; readonly use: StreetUse; readonly pts: readonly Pt[] }[] => ownPieces(c);

/** The pieces of the chunks (in the table's order) grouped by key, in the order of each key's first piece; only those named `name` when given. */
const groupsOf = (chunks: readonly (readonly [LublinChunkData, number])[], name?: string): Group[] => {
  const groups = new Map<string, Group>();
  for (const [c, ci] of chunks) {
    ownPieces(c).forEach((p, pi) => {
      if (name !== undefined && p.name !== name) return;
      const piece = { pts: p.pts, half: p.half, directed: p.directed, lanes: p.lanes };
      const g = groups.get(p.key);
      if (g) g.pieces.push(piece);
      else groups.set(p.key, { name: p.name, kind: p.kind, use: p.use, district: c.district, oneway: p.oneway, at: [ci, pi], pieces: [piece] });
    });
  }
  return [...groups.values()];
};

/** A chain and its place in the whole map's list: its key's first piece, then its place among its key's chains. */
interface Placed {
  readonly chain: RoadChain;
  readonly at: readonly [number, number, number];
}

const chainsOfGroups = (groups: readonly Group[]): Placed[] =>
  groups.flatMap((g) =>
    joinPieces(g.pieces).map(({ pts, half, lanes }, n) => ({
      chain: { name: g.name, kind: g.kind, use: g.use, district: g.district, points: pts, half, oneway: g.oneway, lanes },
      at: [g.at[0], g.at[1], n] as const,
    })),
  );

const byPlace = (a: Placed, b: Placed): number => a.at[0] - b.at[0] || a.at[1] - b.at[1] || a.at[2] - b.at[2];

/** The streets of a city of chunks, street by street (ADR-0115 B3b2). */
export interface StreetChains {
  /** Every chain, in the order of their first pieces (the table's, then each chunk's). */
  all(): RoadChain[];
  /** The chains of the streets a chunk lists, whole, in that order: the same objects for every chunk. */
  of(c: LublinChunkData): readonly RoadChain[];
  /** The chains of the streets any of the chunks lists (a map tile's, ADR-0115 B3c4), whole, each once, in that order. */
  among(cs: readonly LublinChunkData[]): RoadChain[];
  /** The chains of the streets listed by the chunks whose bounds come within `reach` of the box, in that order. */
  near(box: Box, reach: number): RoadChain[];
  /** The chunks a street named `name` is made of, in the table's order: the content its chains read. */
  reach(name: string): readonly LublinChunkData[];
}

/**
 * The streets of `chunks` (the table, in its order), street by street, each made when first asked
 * for from the chunks listing its name in the tiles' `map` layer (`layer`, which the game holds
 * for the whole city, ADR-0115 B3a): the whole street, so a chain takes the lanes of most of its
 * length and joins across every seam, and a city with only some tiles in memory gives the points,
 * ends, lanes and way of the whole map's, or fails out loud. The layer names no street without a
 * name, so such a street reads every chunk (none today, tested).
 *
 * A chain's points lie in the bounds of chunks listing its street, or within `JOIN` of them where
 * two pieces join, so `near` with a box and a reach finds every chain with a point that close.
 */
export const streetChainsOf = (chunks: readonly LublinChunkData[], layer: readonly LublinMapChunkData[]): StreetChains => {
  const order = new Map(chunks.map((c, i) => [c.id, i]));
  const named = lazy(() => {
    const out = new Map<string, number[]>();
    for (const m of layer) {
      const at = order.get(m.id);
      if (at === undefined) throw new Error(`map layer: chunk ${m.id} names streets, but the city's table has no such chunk`);
      for (const s of m.streets) {
        const list = out.get(s.name) ?? [];
        if (!list.includes(at)) list.push(at);
        out.set(s.name, list);
      }
    }
    for (const list of out.values()) list.sort((a, b) => a - b);
    return out;
  });
  const reachOf = (name: string): readonly (readonly [LublinChunkData, number])[] =>
    (name ? (named().get(name) ?? []) : chunks.map((_, i) => i)).map((i) => [chunks[i]!, i] as const);
  const streets = new Map<string, readonly Placed[]>();
  const street = (name: string): readonly Placed[] => {
    let found = streets.get(name);
    if (!found) {
      found = chainsOfGroups(groupsOf(reachOf(name), name));
      streets.set(name, found);
    }
    return found;
  };
  /**
   * The names of a chunk's streets, each checked to have the chunk in its reach: a piece the layer does not name in its
   * chunk (an entry missing or out of date) would leave the street's chains cut short without a word (the reviews of #1406).
   */
  const namesOf = (c: LublinChunkData): string[] =>
    ownPieces(c).map((p) => {
      if (p.name && !(named().get(p.name) ?? []).includes(order.get(c.id)!)) throw new Error(`street ${p.name}: chunk ${c.id} has a piece of it, but the map layer does not name it there`);
      return p.name;
    });
  const ofChunks = (cs: readonly LublinChunkData[]): RoadChain[] =>
    [...new Set(cs.flatMap(namesOf))]
      .flatMap(street)
      .sort(byPlace)
      .map((p) => p.chain);
  const own = new Map<LublinChunkData, readonly RoadChain[]>();
  const index = chunkReach(chunks);
  return {
    all: () => ofChunks(chunks),
    of: (c) => {
      if (!own.has(c)) own.set(c, ofChunks([c]));
      return own.get(c)!;
    },
    among: ofChunks,
    near: (box, reach) => ofChunks(index.near(box, reach + JOIN)),
    reach: (name) => reachOf(name).map(([c]) => c),
  };
};

/**
 * The pass over the whole map at once, as before the chains per street (ADR-0115 B3b2): the chains
 * of all the streets of `chunks` in the order of their first pieces. What `ROAD_CHAINS` and the
 * chains per chunk are tested against.
 */
export const wholeMapChains = (chunks: readonly LublinChunkData[] = MAP_CHUNKS): RoadChain[] =>
  chainsOfGroups(groupsOf(chunks.map((c, i) => [c, i] as const))).map((p) => p.chain);

/** The map's streets, street by street. */
export const STREET_CHAINS: StreetChains = streetChainsOf(MAP_CHUNKS, LUBLIN_MAP_CHUNKS);

/** Every street of the map that carries traffic, as whole polylines, in the order of their first pieces; computed on first use. */
export const ROAD_CHAINS: readonly RoadChain[] = lazyArray(() => STREET_CHAINS.all());

/** The chains of the streets a chunk lists, whole, in `ROAD_CHAINS`' order. */
export const chainsOf = (c: LublinChunkData): readonly RoadChain[] => STREET_CHAINS.of(c);

/** The chains of the streets any of the chunks lists, whole, each once, in `ROAD_CHAINS`' order. */
export const chainsAmong = (cs: readonly LublinChunkData[]): RoadChain[] => STREET_CHAINS.among(cs);

/** The chains with a point within `reach` of the box (and maybe a few more), in `ROAD_CHAINS`' order. */
export const chainsNear = (box: Box, reach: number): RoadChain[] => STREET_CHAINS.near(box, reach);

export { CARRIAGEWAY, onRoad, surfaceLiftAt, surfacesAt, waterSurfaceAt } from "./surfaces";
