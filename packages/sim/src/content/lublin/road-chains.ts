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

/**
 * Roads for cars, by OSM `highway`. A living street (`living_street`, strefa zamieszkania, art. 2 pkt 16 PoRD) is one:
 * cars and patrols drive it at walking pace, the walkers on its whole width going first (art. 11 ust. 4, art. 20 ust. 2;
 * the user's decision of 20.12, G-1752). One the map closes to motor vehicles comes `carFree` from the import (Kozia).
 */
const CAR_KINDS: ReadonlySet<string> = new Set(["primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "residential", "unclassified", "living_street"]);
/** Pedestrian streets a delivery van may use in the morning. */
const DELIVERY_KINDS: ReadonlySet<string> = new Set(["pedestrian"]);
/** The Old Town's streets that carry deliveries only: its side streets and living streets. */
const OLD_TOWN_KINDS: ReadonlySet<string> = new Set(["residential", "unclassified", "living_street"]);
/**
 * The Old Town's through streets: Królewska carries the trolleybus wire and its traffic past the cathedral (OSM
 * `trolley_wire=yes`, 40 km/h), not a lane of the Old Town's (the user's decision of 20.12, G-1752). Wyszyńskiego's
 * 20 m in the Old Town (w154962964) carry its cars to the node of Królewska and Podwale: the one way out of the streets
 * south of it for a patrol (G-1752, step 2, 20.12).
 */
const OLD_TOWN_THROUGH: ReadonlySet<string> = new Set(["Królewska", "Prymasa Stefana Wyszyńskiego"]);
/**
 * Through streets whose piece in the Old Town is shorter than a lane (`MIN_ROUTE`): keyed with the city's pieces of
 * their street, so it joins the street's chain past the Old Town's edge (Wyszyńskiego's 20 m to the node, G-1752).
 */
const OLD_TOWN_SPURS: ReadonlySet<string> = new Set(["Prymasa Stefana Wyszyńskiego"]);
/** Major roads are drawn one way per carriageway; their pieces are never turned round when joined. */
const DIRECTED_KINDS: ReadonlySet<string> = new Set(["primary", "primary_link", "secondary", "secondary_link"]);

/** The Old Town (`kanal`): no cars on its streets, only deliveries (ADR-0050), but on its through streets. */
const useOf = (kind: string, name: string, district: LublinChunkData["district"]): StreetUse | null => {
  if (DELIVERY_KINDS.has(kind)) return district === "kanal" || district === "shinsekai-7" ? "deliveries" : null;
  if (!CAR_KINDS.has(kind)) return null;
  return district === "kanal" && OLD_TOWN_KINDS.has(kind) && !OLD_TOWN_THROUGH.has(name) ? "deliveries" : "cars";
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

/**
 * Does heading `v` turn back from heading `u` along the other carriageway of a dual road (sharper than 100°)? A street's
 * pieces join, and its lanes drive on into its own next lane at a junction, only where it does not (G-1807).
 */
export const turnsBack = (ux: number, uz: number, vx: number, vz: number): boolean => {
  const l = Math.hypot(ux, uz) * Math.hypot(vx, vz);
  return l >= 1e-9 && (ux * vx + uz * vz) / l <= MAX_TURN_COS;
};

/** Does `b` carry on from the end of `a` (not turn back along the other carriageway of a dual road)? */
const carriesOn = (a: readonly Pt[], b: readonly Pt[]): boolean => {
  const p = a[a.length - 2]!;
  const q = a[a.length - 1]!;
  const r = b[1]!;
  return !turnsBack(q[0] - p[0], q[1] - p[1], r[0] - q[0], r[1] - q[1]);
};

/** A piece of a street: its points, its carriageway's reach at each, and which street of its chunk it is (`street`). */
export type Piece = { pts: Pt[]; half: Reach[]; directed: boolean; lanes: number; street: number };

/** A chunk's piece of a street that carries traffic, with the key its chain is grouped by. */
export type KeyedPiece = { key: string; name: string; kind: string; use: StreetUse; oneway: boolean } & Piece;

/** A chunk's pieces of the streets that carry traffic, in its streets' order. */
export const piecesOf = (c: LublinChunkData): KeyedPiece[] =>
  c.streets.flatMap((st, street) => {
    // A deptak the game made of a car street (T-324) carries only deliveries, as a pedestrian street does.
    const use = st.noVehicles ? null : st.carFree ? "deliveries" : useOf(st.kind, st.name, c.district);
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
    // A living street's pieces join only each other: a chain drives at its first piece's kind (G-1752).
    const zone = st.kind === "living_street" ? "|living" : "";
    const town = c.district === "kanal" && !(use === "cars" && OLD_TOWN_SPURS.has(st.name)) ? "kanal" : "city";
    return [{ key: `${st.name}|${use}|${town}|${oneway ? "oneway" : "both"}${zone}`, name: st.name, kind: st.kind, use, directed, oneway, pts, half, lanes: st.lanes ?? 1, street }];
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
        // An Old Town spur's chain is its street's past the Old Town's edge: of the district there (`OLD_TOWN_SPURS`).
        if (g.district === "kanal" && c.district !== "kanal" && p.key.includes("|city|")) groups.set(p.key, { ...g, district: c.district });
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

/** A two-way street whose carriageway reaches this far right of its axis has a parking strip by the kerb (m). */
export const KERB_ROOM = 4.6;

/** The lane of a two-way street: mid-carriageway, or beside the parking strip where there is one (m from the axis). */
export const laneOffset = (half: number): number => (half <= 0 ? 1.5 : half >= KERB_ROOM ? 1.6 : Math.min(2.2, Math.max(1.2, half / 2)));

/** The streets whose kerbs the parked cars line (`kerbCars`), by a chain's OSM `highway`: the side streets. */
const KERB_KINDS: ReadonlySet<string> = new Set(["residential", "tertiary", "unclassified"]);

/** Does a chain have cars parked along its kerbs? */
export const kerbed = (c: { readonly use: StreetUse; readonly kind: string }): boolean => c.use === "cars" && KERB_KINDS.has(c.kind);

/** How far right of a street's axis the cars along its kerb stand, its carriageway reaching `half` there: by the kerb, never nearer the axis than the lane's car leaves room for (m). */
export const kerbOffset = (half: number): number => Math.max(half - 1.15, laneOffset(half) + 2.2);

/**
 * The polyline moved `off` metres to its right, to the centimetre: `offsetLine` of the traffic (core's
 * `offsetPolylineRight`, each point along the normal of its chord from the point before to the point after),
 * written out here so the generator, which loads this module natively, lays the same kerb lines as the game.
 */
export const kerbLine = (pts: readonly Pt[], off: number): Pt[] =>
  pts.map((p, i): Pt => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [tx, tz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    return [Math.round((p[0] + tz * off) * 100) / 100, Math.round((p[1] - tx * off) * 100) / 100];
  });

/**
 * The arc length at each point of a polyline, from `from` at its first: its segments' lengths added one by one, a
 * segment shorter than 1e-9 m adding nothing (`pointAt` skips it). A piece of a line carries on from the measure its
 * reference gives with the same additions as the whole line, so its measures are the whole line's to the bit.
 */
export const arcOf = (pts: readonly Pt[], from = 0): number[] => {
  const out = [from];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    out.push(out[i - 1]! + (len < 1e-9 ? 0 : len));
  }
  return out;
};

const same = (a: Pt, b: Pt): boolean => a[0] === b[0] && a[1] === b[1];

/**
 * Where each piece of a street that carries traffic lies along its chain (linear referencing, ISO 19148; ADR-0115
 * B3c5a, B3c6c), keyed by its chunk and its index among the chunk's streets: the chain's id, its place in the city's
 * order of chains (`rank`) and its length; the chain's index `at` and measure `s0` of the piece's lower end (its first
 * point along the chain, its last when it runs against it; a joined end is the chain's point standing for it, within
 * `JOIN`), whether the piece runs against the chain; the chain's median reach right of its axis walked its way and walked back (`half`) and left of it walked
 * its way (`left`); the chain's `kind` when it is not the piece's; the chain's points just outside the piece
 * (`prev`, `next`) and the one standing for its lower end when that is not its own (`head`); for a street whose kerbs
 * the parked cars line, the measures of its kerb lines (`kerbLine`, walked its way and back) at the piece's lower
 * and upper end (`kerb`). Measures to the bit, as the whole chain's (`arcOf`). A tile's content can then lay what
 * lies along the street, as the whole street lays it, without the street's other chunks (`chain-pieces.ts`).
 */
export const chainRefs = (chunks: readonly LublinChunkData[]): Map<LublinChunkData, Map<number, LublinChainRef>> => {
  const out = new Map<LublinChunkData, Map<number, LublinChainRef>>();
  placedChains(chunks).forEach(({ chain, members }, rank) => {
    const pts = chain.points;
    const n = pts.length;
    const cum = arcOf(pts);
    const turned = turnedRound(chain);
    const half = [roadHalfWidth(chain, 1), roadHalfWidth(turned, 1)] as const;
    const left = roadHalfWidth(chain, -1);
    const kerbs = kerbed(chain) ? [arcOf(kerbLine(pts, kerbOffset(half[0]))), arcOf(kerbLine(turned.points, kerbOffset(half[1])))] : undefined;
    for (const m of members) {
      const [lo, hi] = [Math.min(m.first, m.last), Math.max(m.first, m.last)];
      const st = m.chunk.streets[m.street]!;
      const own = st.line;
      const ownLo: Pt = m.first > m.last ? [own[own.length - 2]!, own[own.length - 1]!] : [own[0]!, own[1]!];
      const ref: LublinChainRef = {
        id: chain.id,
        rank,
        at: lo,
        s0: cum[lo]!,
        length: cum[n - 1]!,
        ...(m.first > m.last ? { reversed: true as const } : {}),
        half,
        left,
        ...(st.kind !== chain.kind ? { kind: chain.kind } : {}),
        ...(lo > 0 ? { prev: pts[lo - 1]! } : {}),
        ...(hi < n - 1 ? { next: pts[hi + 1]! } : {}),
        ...(same(pts[lo]!, ownLo) ? {} : { head: pts[lo]! }),
        ...(kerbs ? { kerb: [kerbs[0]![lo]!, kerbs[1]![n - 1 - hi]!] as const } : {}),
      };
      const of = out.get(m.chunk) ?? new Map<number, LublinChainRef>();
      of.set(m.street, ref);
      out.set(m.chunk, of);
    }
  });
  return out;
};
