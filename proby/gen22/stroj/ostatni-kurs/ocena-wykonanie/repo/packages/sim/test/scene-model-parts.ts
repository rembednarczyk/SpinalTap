import type { ModelMesh } from "./scene-models";

/*
 * A model's parts (G-1517, round 4): the pieces of its mesh joined by no vertex, as Blender builds them (a box, a tube, a
 * lathe each a closed piece; the glTF splits a corner's vertex by its faces' normals, so the corners are welded by place
 * first, to a tenth of a millimetre), and which of them touch: one within `reach` of another, or through it.
 */

export interface Part {
  /** Its vertices (indices into the mesh's). */
  readonly vertices: readonly number[];
  /** Its triangles (indices of their first index). */
  readonly triangles: readonly number[];
  /** Its box in the model's frame: min x, y, z, max x, y, z. */
  readonly box: readonly [number, number, number, number, number, number];
}

const find = (up: Int32Array, a: number): number => {
  while (up[a] !== a) a = up[a] = up[up[a]!]!;
  return a;
};

/** The mesh's parts: its triangles joined by their vertices' places. */
export const partsOf = ({ positions: p, indices }: ModelMesh): Part[] => {
  const n = p.length / 3;
  const welded = new Int32Array(n);
  const places = new Map<string, number>();
  for (let k = 0; k < n; k++) {
    const key = `${Math.round(p[3 * k]! * 1e4)},${Math.round(p[3 * k + 1]! * 1e4)},${Math.round(p[3 * k + 2]! * 1e4)}`;
    welded[k] = places.get(key) ?? k;
    if (!places.has(key)) places.set(key, k);
  }
  const up = Int32Array.from({ length: n }, (_, k) => k);
  for (let t = 0; t < indices.length; t += 3) {
    const a = find(up, welded[indices[t]!]!);
    for (const v of [indices[t + 1]!, indices[t + 2]!]) up[find(up, welded[v]!)] = a;
  }
  const byRoot = new Map<number, { vertices: number[]; triangles: number[] }>();
  const of = (v: number) => {
    const root = find(up, welded[v]!);
    if (!byRoot.has(root)) byRoot.set(root, { vertices: [], triangles: [] });
    return byRoot.get(root)!;
  };
  for (let t = 0; t < indices.length; t += 3) of(indices[t]!).triangles.push(t);
  for (let k = 0; k < n; k++) if (byRoot.has(find(up, welded[k]!))) of(k).vertices.push(k);
  return [...byRoot.values()].map(({ vertices, triangles }) => {
    const box: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const v of vertices) {
      for (let c = 0; c < 3; c++) {
        box[c] = Math.min(box[c]!, p[3 * v + c]!);
        box[c + 3] = Math.max(box[c + 3]!, p[3 * v + c]!);
      }
    }
    return { vertices, triangles, box };
  });
};

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The squared distance from `q` to the triangle `a b c` (Ericson, "Real-Time Collision Detection" 5.1.5). */
const triangleDistance2 = (q: V3, a: V3, b: V3, c: V3): number => {
  const [ab, ac, aq] = [sub(b, a), sub(c, a), sub(q, a)];
  const [d1, d2] = [dot(ab, aq), dot(ac, aq)];
  const at = (s: number, t: number) => {
    const d = sub(q, [a[0] + ab[0] * s + ac[0] * t, a[1] + ab[1] * s + ac[1] * t, a[2] + ab[2] * s + ac[2] * t]);
    return dot(d, d);
  };
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bq = sub(q, b);
  const [d3, d4] = [dot(ab, bq), dot(ac, bq)];
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cq = sub(q, c);
  const [d5, d6] = [dot(ab, cq), dot(ac, cq)];
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return at(1 - w, w);
  }
  const den = 1 / (va + vb + vc);
  return at(vb * den, vc * den);
};

/** Whether the segment `p q` crosses the triangle `a b c` (Möller-Trumbore). */
const crosses = (p: V3, q: V3, a: V3, b: V3, c: V3): boolean => {
  const [e1, e2, dir] = [sub(b, a), sub(c, a), sub(q, p)];
  const h = cross(dir, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return false;
  const s = sub(p, a);
  const u = dot(s, h) / det;
  if (u < 0 || u > 1) return false;
  const r = cross(s, e1);
  const v = dot(dir, r) / det;
  if (v < 0 || u + v > 1) return false;
  const t = dot(e2, r) / det;
  return t >= 0 && t <= 1;
};

/** The squared distance between the segments `p1 q1` and `p2 q2` (Ericson 5.1.9). */
const segmentDistance2 = (p1: V3, q1: V3, p2: V3, q2: V3): number => {
  const [d1, d2, r] = [sub(q1, p1), sub(q2, p2), sub(p1, p2)];
  const [a, e, f] = [dot(d1, d1), dot(d2, d2), dot(d2, r)];
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  let [s, t] = [0, 0];
  if (a <= 1e-12 && e <= 1e-12) [s, t] = [0, 0];
  else if (a <= 1e-12) t = clamp(f / e);
  else {
    const c = dot(d1, r);
    if (e <= 1e-12) s = clamp(-c / a);
    else {
      const b = dot(d1, d2);
      const den = a * e - b * b;
      s = den > 1e-12 ? clamp((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) [t, s] = [0, clamp(-c / a)];
      else if (t > 1) [t, s] = [1, clamp((b - c) / a)];
    }
  }
  const d = sub([p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t]);
  return dot(d, d);
};

type Box = readonly [number, number, number, number, number, number];
const boxesMeet = (a: Box, b: Box, reach: number): boolean =>
  a[0] <= b[3] + reach && b[0] <= a[3] + reach && a[1] <= b[4] + reach && b[1] <= a[4] + reach && a[2] <= b[5] + reach && b[2] <= a[5] + reach;
const boxOf = (...ps: V3[]): Box => [
  Math.min(...ps.map((q) => q[0])),
  Math.min(...ps.map((q) => q[1])),
  Math.min(...ps.map((q) => q[2])),
  Math.max(...ps.map((q) => q[0])),
  Math.max(...ps.map((q) => q[1])),
  Math.max(...ps.map((q) => q[2])),
];

/** Each part's edges and triangles with their boxes, made once: `touching` reads them for every pair of parts. */
const EDGES = new WeakMap<Part, readonly { e: V3; f: V3; box: Box }[]>();
const TRIANGLES = new WeakMap<Part, readonly { x: V3; y: V3; z: V3; box: Box }[]>();
const pointAt = ({ positions: p }: ModelMesh, v: number): V3 => [p[3 * v]!, p[3 * v + 1]!, p[3 * v + 2]!];

/** A part's edges near a box, each with its own box. */
const edgesNear = (mesh: ModelMesh, part: Part, box: Box, reach: number) => {
  let all = EDGES.get(part);
  if (!all) {
    const at = (v: number) => pointAt(mesh, v);
    all = part.triangles
      .flatMap((t) => [0, 1, 2].map((e) => [at(mesh.indices[t + e]!), at(mesh.indices[t + ((e + 1) % 3)]!)] as const))
      .map(([e, f]) => ({ e, f, box: boxOf(e, f) }));
    EDGES.set(part, all);
  }
  return all.filter((s) => boxesMeet(s.box, box, reach));
};

/** A part's triangles, each with its box. */
const trianglesOf = (mesh: ModelMesh, part: Part) => {
  let all = TRIANGLES.get(part);
  if (!all) {
    const at = (v: number) => pointAt(mesh, v);
    all = part.triangles.map((t) => {
      const [x, y, z] = [at(mesh.indices[t]!), at(mesh.indices[t + 1]!), at(mesh.indices[t + 2]!)];
      return { x, y, z, box: boxOf(x, y, z) };
    });
    TRIANGLES.set(part, all);
  }
  return all;
};

/**
 * Whether part `a` reaches part `b`: a vertex of it within `reach` of a triangle of `b`, an edge of it within `reach` of
 * one of `b`'s (two boxes crossed face to face) or through a triangle of `b` (a post through a slab).
 */
const reaches = (mesh: ModelMesh, a: Part, b: Part, reach: number): boolean => {
  const near = a.vertices.map((v) => pointAt(mesh, v)).filter((q) => boxesMeet([...q, ...q], b.box, reach));
  const edges = edgesNear(mesh, a, b.box, reach);
  const theirs = edgesNear(mesh, b, a.box, reach);
  if (theirs.some(({ e, f, box }) => edges.some((s) => boxesMeet(s.box, box, reach) && segmentDistance2(e, f, s.e, s.f) <= reach * reach))) return true;
  return trianglesOf(mesh, b).some(({ x, y, z, box }) => {
    if (near.some((q) => boxesMeet([...q, ...q], box, reach) && triangleDistance2(q, x, y, z) <= reach * reach)) return true;
    return edges.some((s) => boxesMeet(s.box, box, 0) && crosses(s.e, s.f, x, y, z));
  });
};

/** Which parts touch which: for each part, the parts within `reach` of it or through it. */
export const touching = (mesh: ModelMesh, parts: readonly Part[], reach: number): number[][] => {
  const out = parts.map((): number[] => []);
  for (let a = 0; a < parts.length; a++) {
    for (let b = a + 1; b < parts.length; b++) {
      if (!boxesMeet(parts[a]!.box, parts[b]!.box, reach)) continue;
      if (reaches(mesh, parts[a]!, parts[b]!, reach) || reaches(mesh, parts[b]!, parts[a]!, reach)) {
        out[a]!.push(b);
        out[b]!.push(a);
      }
    }
  }
  return out;
};
