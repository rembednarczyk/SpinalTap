import { MeshSink } from "../src/renderer/mesh-sink";
import { type Level, type Pt, type Site, SuperFrame } from "../src/renderer/mapcity/superstructure/frame";
import { type Bearing, type Layer, Ledger, type LitFace, type Pane, type Tri } from "../src/renderer/mapcity/superstructure/load";

/**
 * Does a superstructure of 2077 stand (ADR-0143, P3b)? Reads the triangles of its bearing pieces, not what its type says
 * of them: every storey and deck has something under it, every piece a way down to the roof, no beam spans or sticks out
 * further than its kind may.
 */

export const LOAD = {
  /** How near two pieces touch, and how far under a storey its support may end (m). */
  touch: 0.1,
  /** How far, level, a point of a storey's underside may be from what carries it (m). */
  reach: 1.6,
  /** The longest a beam goes between two supports (m), and a truss, a strut or a yoke's girder. */
  span: 8.1,
  trussSpan: 20,
  /** The longest free end of a beam with nothing under its outer half (m). */
  free: 1.2,
  /** How far apart the points of an underside are tried (m). */
  step: 0.4,
} as const;

export interface Report {
  /** Points under the storeys tried, and those with nothing under them. */
  readonly tried: number;
  readonly unsupported: readonly string[];
  /** Pieces and storeys with no way down to the roof. */
  readonly hanging: readonly string[];
  /** Beams that span too far, and free ends too long. */
  readonly long: readonly string[];
  readonly free: readonly string[];
}

type Box = readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
interface Piece extends Bearing {
  readonly points: readonly Pt[];
  readonly box: Box;
}

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const length = (a: Pt): number => Math.hypot(a[0], a[1], a[2]);

/** Points every 0.2 m along the edges of a piece's triangles. */
const pointsOf = (tris: readonly Tri[]): Pt[] => tris.flatMap((t) => t.flatMap((a, i) => {
  const b = t[(i + 1) % 3]!;
  const n = Math.max(1, Math.ceil(length(sub(b, a)) / 0.2));
  return Array.from({ length: n + 1 }, (_, j) => lerp(a, b, j / n));
}));
const boxOf = (pts: readonly Pt[]): Box => ([0, 1, 2] as const).map((k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))] as const) as unknown as Box;

/** How far a point is from a triangle (Ericson, the closest point by its regions). */
export const toTriangle = (p: Pt, [a, b, c]: Tri): number => {
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const to = (q: Pt): number => length(sub(p, q));
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return to(a);
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return to(b);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(lerp(a, b, d1 / (d1 - d3)));
  const cp = sub(p, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return to(c);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(lerp(a, c, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(lerp(b, c, (d4 - d3) / (d4 - d3 + d5 - d6)));
  const q = 1 / (va + vb + vc);
  return to([a[0] + ab[0] * vb * q + ac[0] * vc * q, a[1] + ab[1] * vb * q + ac[1] * vc * q, a[2] + ab[2] * vb * q + ac[2] * vc * q]);
};

const near = (a: Box, b: Box, e: number): boolean => a.every(([lo, hi], k) => lo <= b[k]![1] + e && hi >= b[k]![0] - e);
const within = (p: Pt, b: Box, e: number): boolean => p.every((x, k) => x >= b[k]![0] - e && x <= b[k]![1] + e);
const layerBox = (l: Layer): Box => [[l.u0, l.u1], [l.v0, l.v1], [l.w0, l.w1]];

/** Where g touches h: g's points on h's faces and h's on g's. */
const contacts = (g: Piece, h: Piece): Pt[] => (near(g.box, h.box, LOAD.touch) ? [...g.points.filter((p) => h.triangles.some((t) => toTriangle(p, t) <= LOAD.touch)), ...h.points.filter((p) => g.triangles.some((t) => toTriangle(p, t) <= LOAD.touch))] : []);
const meets = (g: Piece, h: Piece): boolean => near(g.box, h.box, LOAD.touch) && (g.points.some((p) => h.triangles.some((t) => toTriangle(p, t) <= LOAD.touch)) || h.points.some((p) => g.triangles.some((t) => toTriangle(p, t) <= LOAD.touch)));

/** What stands on the roof, and what stands on that, until nothing more does. */
const grounded = (pieces: readonly Piece[], layers: readonly Layer[]): { readonly pieces: boolean[]; readonly layers: boolean[] } => {
  const boxes = layers.map(layerBox);
  const p = pieces.map((g) => g.box[1][0] <= LOAD.touch);
  const l = layers.map((x) => x.v0 <= LOAD.touch);
  for (let more = true; more; ) {
    more = false;
    pieces.forEach((g, i) => {
      if (!p[i] && (pieces.some((h, j) => p[j] && meets(g, h)) || boxes.some((b, j) => l[j] && g.points.some((q) => within(q, b, LOAD.touch))))) p[i] = more = true;
    });
    boxes.forEach((b, j) => {
      if (!l[j] && (pieces.some((g, i) => p[i] && g.points.some((q) => within(q, b, LOAD.touch))) || boxes.some((c, i) => l[i] && i !== j && near(c, b, LOAD.touch)))) l[j] = more = true;
    });
  }
  return { pieces: p, layers: l };
};

/** The edges of a piece's triangles between two heights, seen from above. */
const outlineBetween = (tris: readonly Tri[], lo: number, hi: number): (readonly [Pt, Pt])[] => tris.flatMap((t) => {
  let poly: Pt[] = [...t];
  for (const [y, s] of [[lo, 1], [hi, -1]] as const) {
    poly = poly.flatMap((a, i) => {
      const b = poly[(i + 1) % poly.length]!;
      const [x, z] = [s * (a[1] - y), s * (b[1] - y)];
      return [...(x >= 0 ? [a] : []), ...(x * z < 0 ? [lerp(a, b, x / (x - z))] : [])];
    });
  }
  return poly.map((a, i) => [a, poly[(i + 1) % poly.length]!] as const);
});
const flatDistance = (u: number, w: number, [a, b]: readonly [Pt, Pt]): number => {
  const [x, z] = [b[0] - a[0], b[2] - a[2]];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * x + (w - a[2]) * z) / (x * x + z * z || 1)));
  return Math.hypot(u - a[0] - t * x, w - a[2] - t * z);
};

/** Pieces that are long by nature; the rest are beams. */
const LONG = /truss|cross girder|yoke girder|strut/;
/** What holds up a beam even where it runs alongside it. */
const CARRIES = /bracket|strut/;
/** What lies level and is held by others: the pieces whose free ends are looked at. */
const LEVEL = /shelf|girder|beam|saddle|truss|crane/;

/** The spans and the free ends of a level piece along its length. */
const beam = (g: Piece, i: number, pieces: readonly Piece[], layers: readonly Layer[], up: readonly boolean[]): { readonly long: string | null; readonly free: string | null } => {
  const none = { long: null, free: null };
  const k = g.box[0][1] - g.box[0][0] > g.box[2][1] - g.box[2][0] ? 0 : 2;
  const [lo, hi] = g.box[k];
  if (!LEVEL.test(g.kind) || g.box[1][1] - g.box[1][0] > 1.2 || hi - lo < LOAD.free) return none;
  const held: number[] = [];
  pieces.forEach((h, j) => {
    // The gantry's truss and cross girders hang on its two girders, not they on them.
    if (g.kind === "yoke girder" && /truss|cross/.test(h.kind)) return;
    // Another beam alongside carries nothing of this one; a bracket under it does.
    const [tall, wide, deep] = [h.box[1][1] - h.box[1][0], h.box[0][1] - h.box[0][0], h.box[2][1] - h.box[2][0]];
    if (j === i || (!CARRIES.test(h.kind) && Math.min(wide, deep) < 1 && tall < 1.2 && tall < Math.max(wide, deep) && (wide > deep ? 0 : 2) === k)) return;
    for (const p of contacts(g, h)) held.push(Math.max(lo, Math.min(hi, p[k])));
  });
  layers.forEach((l, j) => {
    // A beam rests on a storey's top or runs into its walls; one at a storey's foot carries it.
    if (!up[j] || g.box[1][0] < l.v0 + 0.2 || g.box[1][0] > l.v1 + LOAD.touch) return;
    for (const p of g.points) if (p[0] >= l.u0 - LOAD.touch && p[0] <= l.u1 + LOAD.touch && p[2] >= l.w0 - LOAD.touch && p[2] <= l.w1 + LOAD.touch) held.push(p[k]);
  });
  held.sort((a, b) => a - b);
  if (held.length === 0) return { long: `${g.kind}: nothing holds it`, free: null };
  const span = Math.max(0, ...held.slice(1).map((x, j) => x - held[j]!));
  const end = Math.max(held[0]! - lo, hi - held.at(-1)!);
  const most = LONG.test(g.kind) ? LOAD.trussSpan : LOAD.span;
  return { long: span > most + 1e-9 ? `${g.kind}: ${span.toFixed(2)} m` : null, free: end > LOAD.free + 1e-9 ? `${g.kind}: ${end.toFixed(2)} m` : null };
};

/** How far a superstructure comes out over the street, and how far over the building's rise what is no mast and no small tank (m). */
export const OVERHANG = 0.95;
export const tooFarOut = (corners: Ledger["corners"]): number => corners.filter((c) => c.p[2] > OVERHANG + 1e-6).length;
export const tooHigh = (corners: Ledger["corners"], rise: number): number => corners.filter((c) => !c.over && c.p[1] > rise + 1e-6).length;

/** The longest run of a heart's panes in one colour and one strength, side by side. */
export const SAME_PANES = 5;
export const longestRun = (panes: readonly Pane[]): number => {
  let [best, run] = [0, 0];
  panes.forEach((p, i) => {
    const q = panes[i - 1];
    run = q && q.color === p.color && Math.abs(q.strength - p.strength) < 0.01 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
};

/** Lit enough to read as light in the picture (`pomiar.py`: 130 of 255), and turned to the street. */
export const LIT = 130 / 255;
/** The lit field a street sees, square to it, of the front's length by the rise. */
export const litShare = (lit: readonly LitFace[], front: number, rise: number): number => lit.reduce((sum, { tri: [a, b, c], colors }) => {
  if (Math.max(...colors.flat()) <= LIT) return sum;
  return sum + Math.max(0, ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2);
}, 0) / (front * rise);
/** The most of its field a quiet house lights. */
export const QUIET = 0.05;

/** Looks a drawn superstructure over; `without` leaves out some of its bearing pieces, by index. */
export const loadOf = (ledger: Ledger, without: (b: Bearing, index: number) => boolean = () => false): Report => {
  const pieces: Piece[] = ledger.bearings.filter((b, i) => b.triangles.length > 0 && !without(b, i)).map((b) => {
    const points = pointsOf(b.triangles);
    return { ...b, points, box: boxOf(points) };
  });
  const { layers } = ledger;
  const up = grounded(pieces, layers);
  const unsupported: string[] = [];
  let tried = 0;
  layers.forEach((l, i) => {
    if (l.v0 <= LOAD.touch) return;
    const under = pieces.flatMap((g, j) => (up.pieces[j] ? outlineBetween(g.triangles, l.v0 - LOAD.touch, l.v0 + LOAD.touch) : []));
    for (let u = l.u0 + 0.05; u <= l.u1; u += LOAD.step) for (let w = l.w0 + 0.05; w <= l.w1; w += LOAD.step) {
      tried++;
      if (layers.some((k, j) => j !== i && up.layers[j] && Math.abs(k.v1 - l.v0) <= LOAD.touch && u >= k.u0 - 0.01 && u <= k.u1 + 0.01 && w >= k.w0 - 0.01 && w <= k.w1 + 0.01)) continue;
      if (!under.some((e) => flatDistance(u, w, e) <= LOAD.reach)) unsupported.push(`${l.v0.toFixed(2)} m up at ${u.toFixed(1)}, ${w.toFixed(1)}`);
    }
  });
  const beams = pieces.map((g, i) => beam(g, i, pieces, layers, up.layers));
  return {
    tried, unsupported,
    hanging: [...pieces.filter((_, i) => !up.pieces[i]).map((g) => g.kind), ...layers.filter((_, i) => !up.layers[i]).map((l) => `storey at ${l.v0.toFixed(2)}`)],
    long: beams.flatMap((b) => b.long ?? []), free: beams.flatMap((b) => b.free ?? []),
  };
};

/** A straight front of its own, for a type off the map: along x, the street towards +z. */
export const testSite = (front: number): Site => ({ x: 0, z: 0, along: { x: 1, z: 0 }, out: { x: 0, z: 1 }, roof: 12, over: 12, length: front, seed: 0.3 });

/** Draws into a ledger and throwaway meshes. */
export const drawn = (front: number | Site, level: Level, draw: (fr: SuperFrame) => void): { readonly ledger: Ledger; readonly solid: MeshSink; readonly signs: MeshSink } => {
  const [ledger, solid, signs] = [new Ledger(), new MeshSink(), new MeshSink()];
  draw(new SuperFrame({ solid, signs }, typeof front === "number" ? testSite(front) : front, level, ledger));
  return { ledger, solid, signs };
};
