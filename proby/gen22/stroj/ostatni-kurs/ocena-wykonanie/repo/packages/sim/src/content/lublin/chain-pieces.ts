import { segmentParam } from "@seki/core";
import { pointAt, projectOn } from "../traffic-lane";
import { type Box, perChunk } from "./chunk-reach";
import { MAP_REACH } from "./map-chunks";
import { JOIN, type Pt, type StreetUse, arcOf, kerbLine, piecesOf } from "./road-chains";
import type { LublinChunkData } from "./types";

/**
 * The streets' chains as the chunks in memory hold them (ADR-0115 B3c6c): each piece of a street with traffic with its
 * linear reference (ISO 19148; `chainRefs`, written by the import), so a reader along a street (the parked cars, their
 * rules of the road) reads the pieces near its place and never the street's other chunks. A chain read so is the whole
 * chain's to the bit where its pieces are in (points, measures, the kerb lines' points and measures), and has nothing
 * where they are not: a reader takes its pieces from the chunks within its reach of the place (`chainsNear`), a chunk
 * whose tile is not in failing with its name (the registry's ghost). Pattern: Linear Referencing (ISO 19148, M-values
 * as PostGIS's `ST_LineLocatePoint`) over the chunks' content, and World Partition's actor per cell (Unreal): a piece
 * belongs to its chunk. Where we differ: the reference carries more than the measure (the chain's order, its medians,
 * its points just outside the piece, its kerb lines' measures), as much as the readers need to give the whole street's
 * answer from the pieces near.
 */

/** A piece of a chain in a chunk: the chain's points from its lower end to its upper end, with their measures along the chain. */
export interface ChainPiece {
  readonly chunk: LublinChunkData;
  /** The chain's index of its first point. */
  readonly lo: number;
  readonly pts: readonly Pt[];
  /** The measure of each of `pts` along the chain (`arcOf`, carried on from the reference's `s0`). */
  readonly arc: readonly number[];
  /** The chain's points just outside it, where the chain goes on. */
  readonly prev?: Pt;
  readonly next?: Pt;
  /** The kerb lines' measures at its lower end walked the chain's way and at its upper end walked back (a street with cars along its kerbs). */
  readonly kerb?: readonly [number, number];
}

/** A point on a line at a measure: where, and the way the line runs there. */
export interface LinePoint {
  readonly x: number;
  readonly z: number;
  readonly tx: number;
  readonly tz: number;
}

/** A line known by its measures: where along it a point is nearest (`projectOn`), and the point at a measure (`pointAt`). */
export interface Along {
  /** Its length. */
  readonly length: number;
  /** The measure of its point nearest (x, z), how far that is and on which side (+ right): `projectOn`'s. */
  nearest(x: number, z: number): { readonly s: number; readonly d: number; readonly side: number };
  /** The point at measure `s` (`pointAt`'s), undefined where the line's pieces are not among those read. */
  at(s: number): LinePoint | undefined;
}

/** A whole polyline as an `Along` (the tests', and a line with no pieces). */
export const polylineAlong = (pts: readonly Pt[]): Along => ({
  length: arcOf(pts).at(-1)!,
  nearest: (x, z) => projectOn(pts, x, z),
  at: (s) => pointAt(pts, s),
});

/** A stretch of a line: its points and their measures, and whether it starts or ends the line. */
interface Stretch {
  readonly pts: readonly Pt[];
  readonly arc: readonly number[];
  readonly first: boolean;
  readonly last: boolean;
}

/**
 * The point at measure `s` of a line given by stretches in its order (`pointAt`'s): on the first segment longer than
 * 1e-9 m whose end's measure is not below `s`, before the line's start on its first, past its end on its last;
 * undefined where no stretch read holds `s`.
 */
const pointOn = (stretches: readonly Stretch[], at: number): LinePoint | undefined => {
  const s = Math.max(0, at);
  for (const { pts, arc, first, last } of stretches) {
    if (s <= arc[0]! && !first) return undefined;
    let end = -1;
    for (let k = 0; k + 1 < pts.length; k++) {
      if (arc[k + 1] === arc[k]) continue;
      end = k;
      if (s <= arc[k + 1]!) break;
    }
    if (end < 0 || (s > arc[end + 1]! && !last)) continue;
    const [a, b] = [pts[end]!, pts[end + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = Math.min(1, (s - arc[end]!) / len);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / len, tz: (b[1] - a[1]) / len };
  }
  return undefined;
};

/** A chain as the pieces read have it, its pieces in its order. */
export interface LocalChain extends Along {
  readonly id: string;
  /** Its place in the city's order of chains (`ROAD_CHAINS`). */
  readonly rank: number;
  readonly name: string;
  readonly use: StreetUse;
  readonly kind: string;
  readonly oneway: boolean;
  /** Its median reach right of its axis walked its way and walked back, and left of it walked its way. */
  readonly half: readonly [number, number];
  readonly left: number;
  readonly pieces: readonly ChainPiece[];
  /** Its segments read, in its order. */
  segments(): Generator<readonly [Pt, Pt]>;
  /** Its kerb line walked its way (`back` false) or back, `off` right of the axis, as the stretches of its pieces. */
  kerbAt(back: boolean, off: number, s: number): LinePoint | undefined;
}

/** A piece with its chain's fields, as one chunk lists it. */
interface Listed extends ChainPiece {
  readonly id: string;
  readonly rank: number;
  readonly name: string;
  readonly use: StreetUse;
  readonly kind: string;
  readonly oneway: boolean;
  readonly length: number;
  readonly half: readonly [number, number];
  readonly left: number;
}

/** A chunk's pieces of the streets with traffic, each with its reference read (`piecesOf`, the import's `chain`). */
const listedIn = perChunk((c: LublinChunkData): readonly Listed[] =>
  piecesOf(c).map((p) => {
    const ref = c.streets[p.street]!.chain;
    if (!ref) throw new Error(`chunk ${c.id}: street ${p.name} carries traffic, but has no chain reference (pnpm osm:build)`);
    const own = ref.reversed ? [...p.pts].reverse() : p.pts;
    const pts = ref.head ? [ref.head, ...own.slice(1)] : own;
    return {
      chunk: c,
      lo: ref.at,
      pts,
      arc: arcOf(pts, ref.s0),
      ...(ref.prev ? { prev: ref.prev } : {}),
      ...(ref.next ? { next: ref.next } : {}),
      ...(ref.kerb ? { kerb: ref.kerb } : {}),
      id: ref.id,
      rank: ref.rank,
      name: p.name,
      use: p.use,
      kind: ref.kind ?? p.kind,
      oneway: p.oneway,
      length: ref.length,
      half: ref.half,
      left: ref.left,
    };
  }),
);

/** A piece's kerb line, `off` right of the axis walked the chain's way or back: its points (in that walk's order) and their measures. */
const kerbStretch = (p: ChainPiece, back: boolean, off: number): Stretch => {
  if (!p.kerb) throw new Error(`a chain's piece in chunk ${p.chunk.id}: no kerb line`);
  // Its points with the chain's just outside it, so the end points' normals are the whole line's (`kerbLine`).
  const around = [...(p.prev ? [p.prev] : []), ...p.pts, ...(p.next ? [p.next] : [])];
  const walked = back ? [...around].reverse() : around;
  const from = back ? (p.next ? 1 : 0) : p.prev ? 1 : 0;
  const pts = kerbLine(walked, off).slice(from, from + p.pts.length);
  return { pts, arc: arcOf(pts, p.kerb[back ? 1 : 0]), first: back ? !p.next : !p.prev, last: back ? !p.prev : !p.next };
};

const localChain = (pieces: readonly Listed[]): LocalChain => {
  const f = pieces[0]!;
  const axis: Stretch[] = pieces.map((p) => ({ pts: p.pts, arc: p.arc, first: !p.prev, last: !p.next }));
  const kerbs = new Map<string, readonly Stretch[]>();
  function* segments(): Generator<readonly [Pt, Pt]> {
    for (const p of pieces) for (let k = 0; k + 1 < p.pts.length; k++) yield [p.pts[k]!, p.pts[k + 1]!];
  }
  return {
    id: f.id,
    rank: f.rank,
    name: f.name,
    use: f.use,
    kind: f.kind,
    oneway: f.oneway,
    half: f.half,
    left: f.left,
    length: f.length,
    pieces,
    segments,
    // `projectOn` over the segments read, each as the whole line's loop measures it, the first of equally near ones.
    nearest: (x, z) => {
      let best = { s: 0, d: Infinity, side: 0 };
      for (const p of pieces) {
        for (let k = 0; k + 1 < p.pts.length; k++) {
          const [a, b] = [p.pts[k]!, p.pts[k + 1]!];
          const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
          const len = Math.sqrt(dx * dx + dz * dz);
          const t = segmentParam(x, z, a[0], a[1], b[0], b[1], 1e-12);
          const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
          // The measure along the segment as `arcOf` measures it, so its end's is the next point's to the bit.
          const along = p.arc[k + 1] === p.arc[k] ? 0 : Math.hypot(dx, dz) * t;
          if (d < best.d) best = { s: p.arc[k]! + along, d, side: len > 0 ? ((x - a[0]) * dz - (z - a[1]) * dx) / len : 0 };
        }
      }
      return best;
    },
    at: (s) => pointOn(axis, s),
    kerbAt: (back, off, s) => {
      const key = `${back ? "b" : "f"}${off}`;
      let line = kerbs.get(key);
      if (!line) {
        const walk = pieces.map((p) => kerbStretch(p, back, off));
        line = back ? walk.reverse() : walk;
        kerbs.set(key, line);
      }
      return pointOn(line, s);
    },
  };
};

/**
 * The chains with a piece in a chunk whose bounds come within `reach` (and `JOIN`) of the box, in the city's order, each
 * with the pieces of those chunks in its order: a segment of a chain nearer than `reach` to the box lies in one of them
 * (a piece's points lie in its chunk's bounds, or within `JOIN` where two join).
 */
export const localChainsNear = (box: Box, reach: number): LocalChain[] => {
  const by = new Map<string, Listed[]>();
  for (const c of MAP_REACH.near(box, reach + JOIN)) {
    for (const p of listedIn(c)) {
      const own = by.get(p.id);
      if (own) own.push(p);
      else by.set(p.id, [p]);
    }
  }
  return [...by.values()].map((ps) => localChain(ps.sort((a, b) => a.lo - b.lo))).sort((a, b) => a.rank - b.rank);
};

/** The names of the streets with traffic a chunk has pieces of (`piecesOf`). */
export const streetNamesIn = (c: LublinChunkData): readonly string[] => listedIn(c).map((p) => p.name);
