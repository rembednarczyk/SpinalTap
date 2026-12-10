import type { LublinChainRef, LublinChunkData } from "./types";

/**
 * The streets' chains as pure functions of the chunks (ADR-0050, ADR-0115 B3c5a): the clipped OSM
 * pieces of each chunk joined back into polylines by name, each with its stable id, and where every
 * piece lies along its chain (linear referencing, ISO 19148). Type imports only: the generator
 * (`pnpm osm:build`) loads this module natively to write the chains' references into the chunks,
 * and the game (`roads.ts`) joins the same chains street by street.
 */

export type Pt = readonly [number, number];

/** How far a carriageway reaches `[left, right]` of its axis at one of its points (m; 0 off its asphalt). */
export type Reach = readonly [number, number];

/** What a street carries: cars, only the rare delivery van (pedestrian streets, the Old Town), or nothing. */
export type StreetUse = "cars" | "deliveries";

export interface RoadChain {
  /**
   * Its own id, whatever else the city holds (ADR-0115 B3c5a): the chunk and the index among its streets of the
   * chain's own piece listed first in the table (`krakowskie-2-0.3`; a piece is on one chain only). The routes'
   * ids and the vehicles' draws take it, so a district added before it, or another chain of its street, moves
   * none of them; an index in the city's list of chains would.
   */
  readonly id: string;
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

export const JOIN = 0.6;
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

/** A piece of a street: its points, its carriageway's reach at each, and which street of its chunk it is (`street`). */
export type Piece = { pts: Pt[]; half: Reach[]; directed: boolean; lanes: number; street: number };

/** A chunk's piece of a street that carries traffic, with the key its chain is grouped by. */
export type KeyedPiece = { key: string; name: string; kind: string; use: StreetUse; oneway: boolean } & Piece;

/** A chunk's pieces of the streets that carry traffic, in its streets' order. */
export const piecesOf = (c: LublinChunkData): KeyedPiece[] =>
  c.streets.flatMap((st, street) => {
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
    return [{ key: `${st.name}|${use}|${c.district === "kanal" ? "kanal" : "city"}|${oneway ? "oneway" : "both"}`, name: st.name, kind: st.kind, use, directed, oneway, pts, half, lanes: st.lanes ?? 1, street }];
  });

/** Where a piece lies on its joined line: the indices of the line's points standing for its first and last (first > last: turned round). */
export interface Member {
  readonly piece: number;
  readonly first: number;
  readonly last: number;
}

/** A joined line: its points, reaches and lanes, and its pieces (by their place in the group) along it. */
export type Joined = { pts: Pt[]; half: Reach[]; lanes: number; members: Member[] };

/**
 * Joins pieces of one street end to start (and, for minor two-way streets, end to end turned
 * round) until nothing joins any more. Deterministic: pieces in table order, first match wins.
 */
const joinPieces = (pieces: readonly Piece[]): Joined[] => {
  // Each line's length by its pieces' lanes: the chain takes the lanes of most of it.
  const lines = pieces.map((p, piece) => ({
    pts: [...p.pts],
    half: [...p.half],
    directed: p.directed,
    by: new Map([[p.lanes, polylineLength(p.pts)]]),
    members: [{ piece, first: 0, last: p.pts.length - 1 }] as Member[],
  }));
  for (let merged = true; merged; ) {
    merged = false;
    outer: for (let i = 0; i < lines.length; i++) {
      for (let j = 0; j < lines.length; j++) {
        if (i === j) continue;
        const a = lines[i]!;
        const b = lines[j]!;
        // `b`'s first point (end to start) or last (turned round) is dropped: `a`'s last stands for it.
        const base = a.pts.length - 1;
        const n = b.pts.length - 1;
        if (near(a.pts[a.pts.length - 1]!, b.pts[0]!) && carriesOn(a.pts, b.pts)) {
          a.pts.push(...b.pts.slice(1));
          a.half.push(...b.half.slice(1));
          a.members.push(...b.members.map((m) => ({ piece: m.piece, first: base + m.first, last: base + m.last })));
        } else if (!a.directed && !b.directed && near(a.pts[a.pts.length - 1]!, b.pts[b.pts.length - 1]!)) {
          // Turned round, its left is its right.
          a.pts.push(...[...b.pts].reverse().slice(1));
          a.half.push(...[...b.half].reverse().slice(1).map(([l, r]): Reach => [r, l]));
          a.members.push(...b.members.map((m) => ({ piece: m.piece, first: base + n - m.first, last: base + n - m.last })));
        } else continue;
        for (const [k, len] of b.by) a.by.set(k, (a.by.get(k) ?? 0) + len);
        lines.splice(j, 1);
        merged = true;
        break outer;
      }
    }
  }
  // Ties to the fewer lanes.
  const most = (by: ReadonlyMap<number, number>) => [...by].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
  return lines.map((l) => ({ pts: l.pts, half: l.half, lanes: most(l.by), members: l.members }));
};

/** A street's pieces of one key as the pass over the map meets them, with each piece's chunk and where its first piece is listed (`[chunk, piece]`). */
export interface Group {
  readonly name: string;
  readonly kind: string;
  readonly use: StreetUse;
  readonly district: LublinChunkData["district"];
  readonly oneway: boolean;
  readonly at: readonly [number, number];
  readonly pieces: Piece[];
  readonly chunks: LublinChunkData[];
}

/**
 * The pieces of the chunks (in the table's order, `[chunk, its place]`) grouped by key, in the order of each key's
 * first piece; only those named `name` when given. `pieces` gives a chunk's (a cache of `piecesOf` in the game).
 */
export const groupsOf = (chunks: readonly (readonly [LublinChunkData, number])[], pieces: (c: LublinChunkData) => readonly KeyedPiece[], name?: string): Group[] => {
  const groups = new Map<string, Group>();
  for (const [c, ci] of chunks) {
    pieces(c).forEach((p, pi) => {
      if (name !== undefined && p.name !== name) return;
      const piece = { pts: p.pts, half: p.half, directed: p.directed, lanes: p.lanes, street: p.street };
      const g = groups.get(p.key);
      if (g) {
        g.pieces.push(piece);
        g.chunks.push(c);
      } else groups.set(p.key, { name: p.name, kind: p.kind, use: p.use, district: c.district, oneway: p.oneway, at: [ci, pi], pieces: [piece], chunks: [c] });
    });
  }
  return [...groups.values()];
};

/** A chain, its place in the whole map's list (its key's first piece, then its place among its key's chains), and its pieces along it. */
export interface Placed {
  readonly chain: RoadChain;
  readonly at: readonly [number, number, number];
  readonly members: readonly (Member & { readonly chunk: LublinChunkData; readonly street: number })[];
}

/** A chain's id: its piece listed first in the table, by its chunk and its index among the chunk's streets. */
const chainId = (g: Group, piece: number): string => `${g.chunks[piece]!.id}.${g.pieces[piece]!.street}`;

export const chainsOfGroups = (groups: readonly Group[]): Placed[] =>
  groups.flatMap((g) => {
    return joinPieces(g.pieces).map(({ pts, half, lanes, members }, n) => ({
      chain: { id: chainId(g, Math.min(...members.map((m) => m.piece))), name: g.name, kind: g.kind, use: g.use, district: g.district, points: pts, half, oneway: g.oneway, lanes },
      at: [g.at[0], g.at[1], n] as const,
      members: members.map((m) => ({ ...m, chunk: g.chunks[m.piece]!, street: g.pieces[m.piece]!.street })),
    }));
  });

export const byPlace = (a: Placed, b: Placed): number => a.at[0] - b.at[0] || a.at[1] - b.at[1] || a.at[2] - b.at[2];

/** The chains of all the streets of `chunks` (the table, in its order) in the order of their first pieces, with their pieces. */
export const placedChains = (chunks: readonly LublinChunkData[]): Placed[] => chainsOfGroups(groupsOf(chunks.map((c, i) => [c, i] as const), piecesOf));

/** A street's axis and its carriageway's reach `[left, right]` at each of its points. */
export interface Street {
  readonly points: readonly Pt[];
  readonly half: readonly Reach[];
}

/** The street walked the other way: its points reversed, its left its right. */
export const turnedRound = (st: Street): Street => ({ points: [...st.points].reverse(), half: [...st.half].reverse().map(([l, r]): Reach => [r, l]) });

/**
 * How far the carriageway reaches to the right (`side` 1) or the left (-1) of the street's axis
 * at arc length `s` (m): the nearer point's, as the import reads each point's reach over the
 * stretch it stands for, from halfway to the point before to halfway to the next. Read linearly
 * between the points, a bay by one point widened the street up to the next one 70 m on.
 */
export const reachAt = (st: Street, s: number, side: 1 | -1): number => {
  const k = side === 1 ? 1 : 0;
  const pts = st.points;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    if (acc + seg >= s || i === pts.length - 1) return st.half[s - acc < seg / 2 ? i - 1 : i]![k];
    acc += seg;
  }
  return st.half[0]?.[k] ?? 0;
};

/** How far the carriageway reaches to the right of a street's axis: the median (or quantile `q`) over samples every 10 m (m). */
export const roadHalfWidth = (st: Street, side: 1 | -1 = 1, q = 0.5): number => {
  const out: number[] = [];
  const len = polylineLength(st.points);
  for (let s = 5; s < len; s += 10) {
    const w = reachAt(st, s, side);
    if (w > 0) out.push(w);
  }
  if (out.length === 0) return 0;
  out.sort((a, b) => a - b);
  return out[Math.floor((out.length - 1) * q + 0.5)]!;
};

const cm = (v: number): number => Math.round(v * 100) / 100;

/**
 * Where each piece of a street that carries traffic lies along its chain (linear referencing, ISO 19148; ADR-0115
 * B3c5a), keyed by its chunk and its index among the chunk's streets: the chain's id and length, the measure of the
 * piece's first point (a joined piece's first point is the chain's point standing for it, within `JOIN`), whether
 * the piece runs against the chain, and the chain's median reach right of its axis walked its way and walked back
 * (what the kerbs' cars read, `kerbCars`), all to the centimetre. A tile's content can then say where along the
 * whole street its pieces lie without the street's other chunks.
 */
export const chainRefs = (chunks: readonly LublinChunkData[]): Map<LublinChunkData, Map<number, LublinChainRef>> => {
  const out = new Map<LublinChunkData, Map<number, LublinChainRef>>();
  for (const { chain, members } of placedChains(chunks)) {
    const cum = [0];
    for (let i = 1; i < chain.points.length; i++) cum.push(cum[i - 1]! + Math.hypot(chain.points[i]![0] - chain.points[i - 1]![0], chain.points[i]![1] - chain.points[i - 1]![1]));
    const half = [roadHalfWidth(chain, 1), roadHalfWidth(turnedRound(chain), 1)] as const;
    for (const m of members) {
      const of = out.get(m.chunk) ?? new Map<number, LublinChainRef>();
      of.set(m.street, { id: chain.id, s0: cm(cum[m.first]!), length: cm(cum[cum.length - 1]!), half, ...(m.first > m.last ? { reversed: true as const } : {}) });
      out.set(m.chunk, of);
    }
  }
  return out;
};
