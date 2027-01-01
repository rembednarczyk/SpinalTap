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
    return this.at.map((at, i) => ({ at, on: this.on[i]! }));
  }
}

/** A strap round the body in a plane. */
export interface Loop {
  readonly origin: Vector3;
  /** Across the strap, unit: a hip belt's is up. */
  readonly across: Vector3;
  readonly width: number;
  readonly pieces: number;
}

/** A place on a strap: its middle, the way out of the body, along it, and the bones there. */
export interface OnStrap {
  readonly at: Vector3;
  readonly out: Vector3;
  readonly along: Vector3;
  readonly on: Shares;
}

/** The strap's face is this far off the clothes, its edges this deep in them (m). */
const OFF = 0.006;
const SUNK = 0.004;

/** Lays a strap round the clothes, as tight as a band goes; gives its places, or null where there is nothing to go round. */
export const layLoop = (shape: CarryShape, under: CarrySurface, { origin, across, width, pieces }: Loop): OnStrap[] | null => {
  const x = Math.abs(across.y) > 0.9 ? Vector3.Right() : Vector3.Cross(across, Vector3.Forward()).normalize();
  const y = Vector3.Cross(x, across).normalize();
  const rows = [-0.5, 0, 0.5].map((k) => {
    const from = origin.add(across.scale(k * width));
    const points = under.cut(from, across).map((p) => ({ flat: [Vector3.Dot(p.at.subtract(from), x), Vector3.Dot(p.at.subtract(from), y)] as Flat, on: p.on }));
    return { from, points, outline: outlineOf(points.map((p) => p.flat)) };
  });
  if (rows.some((r) => r.outline.length < 3)) return null;
  const middle = rows[1]!;
  const span = (k: 0 | 1): number => (Math.min(...middle.outline.map((p) => p[k])) + Math.max(...middle.outline.map((p) => p[k]))) / 2;
  const centre: Flat = [span(0), span(1)];
  const turns = evenTurns(middle.outline, centre, pieces);
  const places = turns.map(([cos, sin]) => {
    const [low, mid, high] = rows.map((r) => reachOf(r.outline, centre, cos, sin)) as [number, number, number];
    const swell = Math.max(0, mid - (low + high) / 2);
    const way = x.scale(cos).add(y.scale(sin));
    const spot = (row: 0 | 2, reach: number) => rows[row]!.from.add(x.scale(centre[0])).add(y.scale(centre[1])).add(way.scale(reach + swell));
    const near = [...middle.points].sort((a, b) => Math.hypot(a.flat[0] - centre[0] - cos * mid, a.flat[1] - centre[1] - sin * mid) - Math.hypot(b.flat[0] - centre[0] - cos * mid, b.flat[1] - centre[1] - sin * mid)).slice(0, 3);
    return { low: spot(0, low), high: spot(2, high), on: mixed(near.map((p) => [p.on, 1])) };
  });
  // The bones of a strap change slowly along it: it is stiffer than the cloth.
  const on = places.map((_, i) => mixed([-2, -1, 0, 1, 2].map((k) => [places[(i + k + pieces) % pieces]!.on, 3 - Math.abs(k)] as const)));
  const flat = places.map((p, i) => {
    const along = places[(i + 1) % pieces]!.low.subtract(places[(i + pieces - 1) % pieces]!.low).normalize();
    const up = p.high.subtract(p.low).normalize();
    const out = Vector3.Cross(along, up).normalize();
    if (Vector3.Dot(out, p.low.subtract(middle.from.add(x.scale(centre[0])).add(y.scale(centre[1])))) < 0) out.scaleInPlace(-1);
    return { ...p, along, up, out, on: on[i]! };
  });
  flat.forEach((a, i) => {
    const b = flat[(i + 1) % pieces]!;
    const [oa, ob] = [a.out.scale(OFF), b.out.scale(OFF)];
    const [ia, ib] = [a.out.scale(-SUNK), b.out.scale(-SUNK)];
    const two = [a.on, b.on, b.on, a.on];
    const from = shape.at.length;
    shape.face([a.low.add(oa), b.low.add(ob), b.high.add(ob), a.high.add(oa)], a.out, "strap", two);
    // Round along the strap, sharp at its edges.
    shape.out[from + 1] = b.out;
    shape.out[from + 2] = b.out;
    shape.face([a.low.add(ia), b.low.add(ib), b.low.add(ob), a.low.add(oa)], a.up.scale(-1), "dark", two);
    shape.face([a.high.add(oa), b.high.add(ob), b.high.add(ib), a.high.add(ia)], a.up, "dark", two);
  });
  return flat.map((p) => ({ at: p.low.add(p.high).scale(0.5).add(p.out.scale(OFF)), out: p.out, along: p.along, on: p.on }));
};

/** Directions to points evenly far apart along the outline, so a flat belly and a hip's curve get as many pieces by length. */
const evenTurns = (outline: readonly Flat[], centre: Flat, pieces: number): Flat[] => {
  const sides = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    return { a, b, long: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const all = sides.reduce((n, s) => n + s.long, 0);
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

/** A solid of a flat outline (the local X and Y of `frame`), from `near` to `far` along its Z, the far side drawn in by `taper`. */
export interface Solid {
  readonly outline: readonly Flat[];
  readonly near: number;
  readonly far: number;
  readonly taper: number;
  readonly frame: Matrix;
  readonly stuff: Stuff;
  /** The side of the outline a weapon goes in by: dark. */
  readonly mouth?: number;
  /** The near side is seen too. */
  readonly both?: boolean;
}

export const laySolid = (shape: CarryShape, { outline, near, far, taper, frame, stuff, mouth, both = false }: Solid, on: Shares): void => {
  const n = outline.length;
  const [cx, cy] = [0, 1].map((k) => outline.reduce((s, p) => s + p[k as 0 | 1], 0) / n) as [number, number];
  const put = (x: number, y: number, z: number) => Vector3.TransformCoordinates(new Vector3(x, y, z), frame);
  const back = outline.map(([x, y]) => put(x, y, near));
  const front = outline.map(([x, y]) => {
    const long = Math.hypot(x - cx, y - cy) || 1;
    return put(x - ((x - cx) / long) * taper, y - ((y - cy) / long) * taper, far);
  });
  const middle = put(cx, cy, (near + far) / 2);
  const outOf = (a: Vector3, b: Vector3, c: Vector3): Vector3 => {
    const out = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
    return Vector3.Dot(out, a.subtract(middle)) < 0 ? out.scale(-1) : out;
  };
  const fill = (side: readonly Vector3[], of: Stuff) => shape.face(side, outOf(side[0]!, side[1]!, side[2]!), of, [on]);
  fill(front, stuff);
  if (both) fill(back, stuff);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    fill([back[i]!, back[j]!, front[j]!, front[i]!], i === mouth ? "dark" : stuff);
  }
};
