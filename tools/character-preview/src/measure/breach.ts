/**
 * Parts that go into each other in a pose and do not at rest (ADR-0132 E2b): a prosthesis into the shirt, a thigh
 * through the trousers. What is inside already at rest (the skin under a shirt, a collar sunk into the shoulder)
 * is built so and is not reported.
 */
import { Surface, type Triangles } from "./surface.ts";

export interface NamedTriangles extends Triangles {
  readonly name: string;
  /** The bone that holds each vertex the most (`FigurePart.bones`). */
  readonly bones: Int16Array;
}

export interface Breach {
  /** The part whose points are inside, and the part they are inside of. */
  readonly part: string;
  readonly into: string;
  /** Depth of the deepest point, millimetres. */
  readonly mm: number;
  readonly points: number;
  /** Where that point is, metres, and the bone that holds it. */
  readonly at: readonly [number, number, number];
  readonly bone: number;
}

/** The points a surface is asked about: its vertices, then the middles of its triangles. */
const samples = ({ positions, indices }: Triangles): Float64Array => {
  const out = new Float64Array(positions.length + indices.length);
  out.set(positions);
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; k++) out[positions.length + i + k] = (positions[indices[i]! * 3 + k]! + positions[indices[i + 1]! * 3 + k]! + positions[indices[i + 2]! * 3 + k]!) / 3;
  return out;
};

/** The bone of a sample: its vertex's, or that of the first corner of its triangle. */
const boneOf = (part: NamedTriangles, at: number): number => part.bones[at < part.positions.length ? at / 3 : part.indices[at - part.positions.length]!] ?? -1;

/**
 * Every pair once, by the deeper of its two sides, deepest first. `rest` and `posed` hold the same parts with the
 * same vertices in both poses. A point nearest to an open edge (a cuff, a hem) has no side and is left out.
 */
export const breaches = (rest: readonly NamedTriangles[], posed: readonly NamedTriangles[]): Breach[] => {
  const out: Breach[] = [];
  const now = posed.map((p) => ({ points: samples(p), surface: new Surface(p) }));
  const before = rest.map((p) => ({ points: samples(p), surface: null as Surface | null }));
  now.forEach((a, i) => {
    now.forEach((b, j) => {
      if (i === j || b.surface.count === 0 || a.surface.count === 0) return;
      const box = b.surface.bounds;
      let deepest: Pick<Breach, "mm" | "at" | "bone"> | null = null;
      let points = 0;
      for (let s = 0; s < a.points.length; s += 3) {
        const [x, y, z] = [a.points[s]!, a.points[s + 1]!, a.points[s + 2]!];
        if (x < box[0]! || y < box[1]! || z < box[2]! || x > box[3]! || y > box[4]! || z > box[5]!) continue;
        const here = b.surface.nearest(x, y, z)!;
        if (here.outside || here.rim) continue;
        const was = before[i]!.points;
        const old = (before[j]!.surface ??= new Surface(rest[j]!)).nearest(was[s]!, was[s + 1]!, was[s + 2]!)!;
        if (!old.outside) continue;
        points++;
        if (!deepest || here.distance * 1000 > deepest.mm) deepest = { mm: here.distance * 1000, at: [x, y, z], bone: boneOf(posed[i]!, s) };
      }
      if (deepest) out.push({ part: posed[i]!.name, into: posed[j]!.name, mm: deepest.mm, points, at: deepest.at, bone: deepest.bone });
    });
  });
  out.sort((a, b) => b.mm - a.mm);
  return out.filter((b, i) => !out.slice(0, i).some((o) => o.part === b.into && o.into === b.part));
};
