import { type Matrix, Vector3 } from "../babylon";
import { type CarrySurface, type Flat, type Shares, type SurfacePoint, mixed, outlineOf, reachOf } from "./carry-surface";

/** The shapes straps and holsters are made of (ADR-0132 E14i), in the measures of the body, with the bones of what they lie on. */

/** What a part is made of: a place in the trousers' texture (`carry-gear.ts`). */
export type Stuff = "strap" | "leather" | "metal" | "dark";

export class CarryShape {
  readonly at: Vector3[] = [];
  readonly out: Vector3[] = [];
  readonly on: Shares[] = [];
  readonly stuff: Stuff[] = [];
  readonly faces: (readonly [number, number, number])[] = [];

  /** A flat face of corners in a row, facing `out`. */
  face(corners: readonly Vector3[], out: Vector3, stuff: Stuff, on: readonly Shares[]): void {
    const from = this.at.length;
    corners.forEach((p, i) => {
      this.at.push(p);
      this.out.push(out);
      this.on.push(on[i] ?? on[0]!);
      this.stuff.push(stuff);
    });
    for (let i = 2; i < corners.length; i++) this.faces.push([from, from + i - 1, from + i]);
  }

  /** The points so far, for what comes over them. */
  get points(): SurfacePoint[] {
    return this.at.map((at, i) => ({ at, on: this.on[i]!, outer: true }));
  }
}

/** A strap round the body in a plane. */
export interface Loop {
  readonly origin: Vector3;
  /** Across the plane, unit: a hip belt's is up. */
  readonly across: Vector3;
  readonly width: number;
  readonly pieces: number;
  /** Over an open jacket it goes straight from one of its fronts to the other, not down to what is worn under it. */
  readonly bridge?: boolean;
  /** Goes over a jacket, or the clothes of a file's figure. */
  readonly over: keyof typeof OFF;
  /** Its edges are drawn too, not its face alone. */
  readonly edges: boolean;
}

/** A place on a strap: its middle, the way out of the body, along it, and the bones there. */
export interface OnStrap {
  readonly at: Vector3;
  readonly out: Vector3;
  readonly along: Vector3;
  readonly on: Shares;
}

/** The strap's face is this far off the clothes, a jacket's that bends more in its folds the second, its edges this deep in them (m). */
const OFF = { tight: 0.0035, folds: 0.0055 } as const;
const SUNK = 0.003;
/** How far off a line looks for the clothes, and how far in from a tight band the strap gives to them (m). */
const SEEK = 0.07;
const GIVE = 0.06;
/** Cloth this far beside a strap still holds it up: it slides under its edge as the body bends (m). */
const BESIDE = 0.004;
/** The most a strap comes in or out along its length, for one: a tight one, and a belt over a jacket's folds. */
const SLOPE = { tight: 0.6, folds: 0.7 } as const;

interface Place {
  at: Vector3;
  out: Vector3;
  along: Vector3;
  on: Shares;
}

/** Each of a ring with its neighbours, mixed. */
const eased = (ring: readonly Vector3[]): Vector3[] => ring.map((v, i) => v.scale(2).add(ring[(i + 1) % ring.length]!).add(ring[(i + ring.length - 1) % ring.length]!).normalize());

/** A tight band's places in the plane, each with the way out of the clothes there, lying across the plane as they do. */
const bandOf = (under: CarrySurface, { origin, across, width, pieces }: Loop): Place[] | null => {
  const x = Math.abs(across.y) > 0.9 ? Vector3.Right() : Vector3.Cross(across, Vector3.Forward()).normalize();
  const y = Vector3.Cross(x, across).normalize();
  const rows = [-width, 0, width].map((k) => {
    const from = origin.add(across.scale(k));
    return { from, outline: outlineOf(under.cut(from, across).map((p): Flat => [Vector3.Dot(p.at.subtract(from), x), Vector3.Dot(p.at.subtract(from), y)])) };
  });
  const outline = rows[1]!.outline;
  if (rows.some((r) => r.outline.length < 3)) return null;
  const span = (k: 0 | 1): number => (Math.min(...outline.map((p) => p[k])) + Math.max(...outline.map((p) => p[k]))) / 2;
  const centre: Flat = [span(0), span(1)];
  const turns = evenTurns(outline, centre, pieces);
  const spots = turns.map(([cos, sin]) => rows.map(({ from, outline: o }) => from.add(x.scale(centre[0] + cos * reachOf(o, centre, cos, sin))).add(y.scale(centre[1] + sin * reachOf(o, centre, cos, sin)))) as [Vector3, Vector3, Vector3]);
  const alongs = spots.map((_, i) => spots[(i + 1) % pieces]![1].subtract(spots[(i + pieces - 1) % pieces]![1]).normalize());
  const outs = spots.map(([low, , high], i) => {
    const out = Vector3.Cross(alongs[i]!, high.subtract(low)).normalize();
    const [cos, sin] = turns[i]!;
    return Vector3.Dot(out, x.scale(cos).add(y.scale(sin))) < 0 ? out.scale(-1) : out;
  });
  return eased(eased(outs)).map((out, i) => ({ at: spots[i]![1], out, along: alongs[i]!, on: new Map<number, number>() }));
};

/** The strap's own width lies across it and across the way out. */
const acrossOf = ({ along, out }: Place): Vector3 => Vector3.Cross(out, along).normalize();

/** How high the highest of `corners` stands over each piece of a band, from a place to the next, across its width. */
const ridgesOf = (band: readonly Place[], corners: readonly Vector3[], width: number): number[] => band.map((a, i) => {
  const b = band[(i + 1) % band.length]!;
  const [way, side] = [b.at.subtract(a.at), acrossOf(a)];
  const long = way.lengthSquared() || 1;
  return corners.reduce((top, p) => {
    const from = p.subtract(a.at);
    const s = Vector3.Dot(from, way) / long;
    if (s < 0 || s > 1 || Math.abs(Vector3.Dot(from, side)) > width / 2 + BESIDE) return top;
    const up = Vector3.Dot(from.subtract(way.scale(s)), Vector3.Lerp(a.out, b.out, s).normalize());
    return Math.abs(up) < SEEK ? Math.max(top, up) : top;
  }, -Infinity);
});

/** Puts each place of a band just over the clothes, and gives it the bones of what it lies on. */
const layOn = (band: Place[], under: CarrySurface, { origin, across, width, bridge: open }: Loop): void => {
  const faces = under.near(origin, across, width * 2.5);
  const n = band.length;
  const look = (at: Vector3, out: Vector3) => under.hit(faces, at.add(out.scale(SEEK)), out.scale(-1), SEEK * 2);
  const edges = [-0.5, 0, 0.5];
  const middles = band.map((p) => look(p.at, p.out));
  // A garment that ends above the belt is no jacket to go over.
  const bridge = open === true && middles.filter((h) => h?.outer).length > n / 2;
  const bare = middles.map((h) => h === null || h.far > SEEK + GIVE || (bridge && !h.outer));
  const high = band.map((p, i) => {
    const next = band[(i + 1) % n]!;
    const half = { at: p.at.add(next.at).scaleInPlace(0.5), out: p.out.add(next.out).normalize() };
    const of = (at: Vector3, out: Vector3, side: Vector3) => edges.map((k) => look(at.add(side.scale(k * width)), out)).reduce((m, h) => (h && !(bridge && !h.outer) ? Math.max(m, SEEK - h.far) : m), -Infinity);
    return [of(p.at, p.out, acrossOf(p)), of(half.at, half.out, acrossOf({ ...p, ...half }))] as const;
  });
  // A fold's own ridge between two of those lines came through a strap bent over it: each corner of the cloth under a piece counts.
  const ridges = ridgesOf(band, under.cornersOf(faces).filter((p) => !(bridge && !p.outer)).map((p) => p.at), width);
  const lift = band.map((_, i) => {
    const up = Math.max(high[i]![0], high[i]![1], high[(i + n - 1) % n]![1], ridges[i]!, ridges[(i + n - 1) % n]!);
    return bare[i] ? Math.max(0, up) : Math.max(-GIVE, up);
  });
  for (let round = 0; round < n; round++)
    for (let i = 0; i < n; i++) {
      const step = (bridge ? SLOPE.folds : SLOPE.tight) * Vector3.Distance(band[i]!.at, band[(i + 1) % n]!.at);
      lift[i] = Math.max(lift[i]!, lift[(i + 1) % n]! - step);
      lift[(i + 1) % n] = Math.max(lift[(i + 1) % n]!, lift[i]! - step);
    }
  // It goes over the small folds, with no wave at its edge.
  const flat = lift.map((l, i) => Math.max(l, (lift[(i + 1) % n]! + lift[(i + n - 1) % n]!) / 2));
  // Over a gap the strap goes with what it lies on at both its ends.
  const nearest = (i: number, way: 1 | -1) => {
    for (let k = 0; k < n; k++) if (!bare[(i + way * k + n * 2) % n]) return { k, on: middles[(i + way * k + n * 2) % n]!.on };
    return null;
  };
  const on = band.map((_, i): Shares => {
    const [a, b] = [nearest(i, 1), nearest(i, -1)];
    return a && b ? mixed([[a.on, b.k + 0.001], [b.on, a.k + 0.001]]) : new Map([[0, 1]]);
  });
  band.forEach((p, i) => {
    p.at = p.at.add(p.out.scale(flat[i]!));
    // The bones of a strap change slowly along it: it is stiffer than the cloth.
    p.on = mixed([-1, 0, 1].map((k) => [on[(i + k + n) % n]!, 2 - Math.abs(k)] as const));
  });
  band.forEach((p, i) => { p.along = band[(i + 1) % n]!.at.subtract(band[(i + n - 1) % n]!.at).normalize(); });
};

/** Lays a strap round the clothes, as tight as a band goes and as wide everywhere; gives its places, or null where there is nothing to go round. */
export const layLoop = (shape: CarryShape, under: CarrySurface, loop: Loop): OnStrap[] | null => {
  const band = bandOf(under, loop);
  if (!band) return null;
  layOn(band, under, loop);
  const off = OFF[loop.over];
  const places = band.map((p) => {
    const side = acrossOf(p);
    const out = Vector3.Cross(p.along, side).normalize();
    return { ...p, side, out: Vector3.Dot(out, p.out) < 0 ? out.scale(-1) : out };
  });
  places.forEach((a, i) => {
    const b = places[(i + 1) % places.length]!;
    const spot = (p: typeof a, k: number, up: number) => p.at.add(p.side.scale((k * loop.width) / 2)).add(p.out.scale(up));
    const two = [a.on, b.on, b.on, a.on];
    const from = shape.at.length;
    shape.face([spot(a, -1, off), spot(b, -1, off), spot(b, 1, off), spot(a, 1, off)], a.out, "strap", two);
    // Round along the strap, sharp at its edges.
    shape.out[from + 1] = b.out;
    shape.out[from + 2] = b.out;
    if (!loop.edges) return;
    for (const k of [-1, 1]) shape.face([spot(a, k, -SUNK), spot(b, k, -SUNK), spot(b, k, off), spot(a, k, off)], a.side.scale(k), "dark", two);
  });
  return places.map((p) => ({ at: p.at.add(p.out.scale(off)), out: p.out, along: p.along, on: p.on }));
};

/** How much a bend of the outline by a whole turn draws the pieces to it, as so much length (m). */
const BEND = 0.5;

/** Directions to points along the outline, even by its length and closer where it bends, so a hip's curve gets more pieces than a flat belly. */
const evenTurns = (outline: readonly Flat[], centre: Flat, pieces: number): Flat[] => {
  const n = outline.length;
  const way = (i: number) => {
    const [a, b] = [outline[(i + n) % n]!, outline[(i + 1 + n) % n]!];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const bend = (i: number) => Math.abs(Math.atan2(Math.sin(way(i) - way(i - 1)), Math.cos(way(i) - way(i - 1)))) / (2 * Math.PI);
  const sides = outline.map((a, i) => {
    const b = outline[(i + 1) % n]!;
    return { a, b, long: Math.hypot(b[0] - a[0], b[1] - a[1]) + (BEND * (bend(i) + bend(i + 1))) / 2 };
  });
  const all = sides.reduce((sum, s) => sum + s.long, 0);
  const out: Flat[] = [];
  let [side, before] = [0, 0];
  for (let i = 0; i < pieces; i++) {
    const to = (all * i) / pieces;
    while (before + sides[side]!.long < to && side < sides.length - 1) before += sides[side++]!.long;
    const { a, b, long } = sides[side]!;
    const s = long > 0 ? (to - before) / long : 0;
    const [x, y] = [a[0] + (b[0] - a[0]) * s - centre[0], a[1] + (b[1] - a[1]) * s - centre[1]];
    const r = Math.hypot(x, y) || 1;
    out.push([x / r, y / r]);
  }
  return out;
};

/** A solid of a flat outline (the local X and Y of `frame`), from `near` to `far` along its Z. */
export interface Solid {
  readonly outline: readonly Flat[];
  readonly near: number;
  readonly far: number;
  /** Its far edges are cut off by this much. */
  readonly bevel: number;
  readonly frame: Matrix;
  readonly stuff: Stuff;
  /** How thick it is at a point of the outline, against the whole from `near` to `far`. */
  readonly slim?: (p: Flat) => number;
  /** The side of the outline a weapon goes in by: dark. */
  readonly mouth?: number;
  /** The near side is seen too. */
  readonly both?: boolean;
}

export const laySolid = (shape: CarryShape, { outline, near, far, bevel, frame, stuff, slim = () => 1, mouth, both = false }: Solid, on: Shares): void => {
  const n = outline.length;
  const [cx, cy] = [0, 1].map((k) => outline.reduce((s, p) => s + p[k as 0 | 1], 0) / n) as [number, number];
  const ring = (inward: number, off: number, side: 0 | 1) => outline.map((p) => {
    const [x, y] = p;
    const long = Math.hypot(x - cx, y - cy) || 1;
    const z = near + (far - near) * slim(p) * side - off;
    return Vector3.TransformCoordinates(new Vector3(x - ((x - cx) / long) * inward, y - ((y - cy) / long) * inward, z), frame);
  });
  const [back, edge, front] = [ring(0, 0, 0), ring(0, bevel, 1), ring(bevel * 1.4, 0, 1)];
  const middle = Vector3.TransformCoordinates(new Vector3(cx, cy, (near + far) / 2), frame);
  const outOf = (a: Vector3, b: Vector3, c: Vector3): Vector3 => {
    const out = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
    return Vector3.Dot(out, a.subtract(middle)) < 0 ? out.scale(-1) : out;
  };
  const fill = (side: readonly Vector3[], of: Stuff) => shape.face(side, outOf(side[0]!, side[1]!, side[2]!), of, [on]);
  fill(front, stuff);
  if (both) fill(back, stuff);
  const bands = bevel > 0 ? [[back, edge], [edge, front]] as const : [[back, front]] as const;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (const [a, b] of bands) fill([a[i]!, a[j]!, b[j]!, b[i]!], i === mouth ? "dark" : stuff);
  }
};
