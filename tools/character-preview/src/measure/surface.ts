/**
 * A triangle surface to ask about: the nearest point with its side, and the first triangle on a ray. A tree of
 * boxes over the triangles; sides come from angle-weighted normals, so they are right at edges and corners too.
 */

export interface Triangles {
  /** x, y, z a vertex, metres. */
  readonly positions: Float32Array;
  /** Three vertices a triangle; (b - a) x (c - a) points out of its front. */
  readonly indices: Uint32Array;
}

export interface Nearest {
  readonly distance: number;
  /** In front of the surface (outside); false behind it. */
  readonly outside: boolean;
  /** On an open edge of the surface (a hem, a cuff), where it has no side. */
  readonly rim: boolean;
}

export interface Hit {
  readonly t: number;
  readonly triangle: number;
  /** The ray meets the triangle's front. */
  readonly front: boolean;
}

/** Vertices closer than this are one: the file splits them at seams of the texture and of the normals. */
const WELD = 1e-5;
const LEAF = 6;
const EPS = 1e-12;

/** The first vertex at each vertex's place. */
export const weld = (positions: Float32Array): Uint32Array => {
  const first = new Map<string, number>();
  const out = new Uint32Array(positions.length / 3);
  for (let v = 0; v < out.length; v++) {
    const key = `${Math.round(positions[v * 3]! / WELD)},${Math.round(positions[v * 3 + 1]! / WELD)},${Math.round(positions[v * 3 + 2]! / WELD)}`;
    const known = first.get(key);
    if (known === undefined) first.set(key, v);
    out[v] = known ?? v;
  }
  return out;
};

/** The separate pieces of a surface: a number for each triangle, pieces in the order of their first triangle. */
export const shellsOf = (surface: Triangles): Uint32Array => {
  const same = weld(surface.positions);
  const parent = Uint32Array.from(same, (_, i) => i);
  const top = (v: number): number => {
    let r = v;
    while (parent[r] !== r) r = parent[r]!;
    while (parent[v] !== r) [parent[v], v] = [r, parent[v]!];
    return r;
  };
  const { indices } = surface;
  for (let i = 0; i < indices.length; i += 3) {
    const a = top(same[indices[i]!]!);
    parent[top(same[indices[i + 1]!]!)] = a;
    parent[top(same[indices[i + 2]!]!)] = a;
  }
  const number = new Map<number, number>();
  return Uint32Array.from({ length: indices.length / 3 }, (_, t) => {
    const root = top(same[indices[t * 3]!]!);
    if (!number.has(root)) number.set(root, number.size);
    return number.get(root)!;
  });
};

export class Surface {
  readonly count: number;
  /** Corners of the triangles, nine numbers each. */
  private readonly corners: Float64Array;
  /** Unit normals of the triangles. */
  private readonly faces: Float64Array;
  /** Normal of each corner and of each edge (from corner k to k + 1), nine numbers a triangle. */
  private readonly atCorner: Float64Array;
  private readonly atEdge: Float64Array;
  private readonly open: Uint8Array;
  private readonly order: Uint32Array;
  /** Six numbers a box, then its children (or the range of `order`). */
  private readonly boxes: number[] = [];
  private readonly nodes: { readonly from: number; readonly to: number; left: number; right: number }[] = [];

  constructor(surface: Triangles) {
    const { positions, indices } = surface;
    this.count = indices.length / 3;
    this.corners = Float64Array.from({ length: indices.length * 3 }, (_, i) => positions[indices[Math.floor(i / 3)]! * 3 + (i % 3)]!);
    this.faces = new Float64Array(this.count * 3);
    this.atCorner = new Float64Array(this.count * 9);
    this.atEdge = new Float64Array(this.count * 9);
    this.open = new Uint8Array(this.count * 3);
    this.normals(surface);
    this.order = Uint32Array.from({ length: this.count }, (_, i) => i);
    if (this.count > 0) this.split(0, this.count);
  }

  private normals({ positions, indices }: Triangles): void {
    const same = weld(positions);
    const corner = new Map<number, [number, number, number]>();
    const edge = new Map<string, { n: [number, number, number]; faces: number }>();
    const c = this.corners;
    const keyOf = (t: number, k: number): string => {
      const [a, b] = [same[indices[t * 3 + k]!]!, same[indices[t * 3 + ((k + 1) % 3)]!]!];
      return a < b ? `${a},${b}` : `${b},${a}`;
    };
    for (let t = 0; t < this.count; t++) {
      const o = t * 9;
      const [ux, uy, uz] = [c[o + 3]! - c[o]!, c[o + 4]! - c[o + 1]!, c[o + 5]! - c[o + 2]!];
      const [vx, vy, vz] = [c[o + 6]! - c[o]!, c[o + 7]! - c[o + 1]!, c[o + 8]! - c[o + 2]!];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const len = Math.hypot(n[0]!, n[1]!, n[2]!);
      if (len < EPS) continue; // a triangle without an area has no side
      for (let k = 0; k < 3; k++) this.faces[t * 3 + k] = n[k]! / len;
      for (let k = 0; k < 3; k++) {
        const angle = this.angleAt(t, k);
        const at = corner.get(same[indices[t * 3 + k]!]!) ?? [0, 0, 0];
        const e = edge.get(keyOf(t, k)) ?? { n: [0, 0, 0], faces: 0 };
        for (let x = 0; x < 3; x++) {
          at[x]! += this.faces[t * 3 + x]! * angle;
          e.n[x]! += this.faces[t * 3 + x]!;
        }
        e.faces++;
        corner.set(same[indices[t * 3 + k]!]!, at);
        edge.set(keyOf(t, k), e);
      }
    }
    const rim = new Set<number>();
    for (const [key, e] of edge) if (e.faces === 1) for (const v of key.split(",")) rim.add(Number(v));
    for (let t = 0; t < this.count; t++)
      for (let k = 0; k < 3; k++) {
        const v = same[indices[t * 3 + k]!]!;
        const e = edge.get(keyOf(t, k));
        this.atCorner.set(corner.get(v) ?? [0, 0, 0], t * 9 + k * 3);
        this.atEdge.set(e?.n ?? [0, 0, 0], t * 9 + k * 3);
        this.open[t * 3 + k] = (e?.faces === 1 ? 1 : 0) | (rim.has(v) ? 2 : 0);
      }
  }

  private angleAt(t: number, k: number): number {
    const c = this.corners;
    const [p, q, r] = [t * 9 + k * 3, t * 9 + ((k + 1) % 3) * 3, t * 9 + ((k + 2) % 3) * 3];
    const u = [c[q]! - c[p]!, c[q + 1]! - c[p + 1]!, c[q + 2]! - c[p + 2]!];
    const v = [c[r]! - c[p]!, c[r + 1]! - c[p + 1]!, c[r + 2]! - c[p + 2]!];
    const d = (u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!) / (Math.hypot(...u) * Math.hypot(...v) || 1);
    return Math.acos(Math.max(-1, Math.min(1, d)));
  }

  private split(from: number, to: number): number {
    const id = this.nodes.length;
    const node = { from, to, left: -1, right: -1 };
    this.nodes.push(node);
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++)
      for (let k = 0; k < 9; k++) {
        const x = this.corners[this.order[i]! * 9 + k]!;
        if (x < lo[k % 3]!) lo[k % 3] = x;
        if (x > hi[k % 3]!) hi[k % 3] = x;
      }
    this.boxes.push(...lo, ...hi);
    if (to - from <= LEAF) return id;
    const size = hi.map((h, k) => h - lo[k]!);
    const axis = size.indexOf(Math.max(...size));
    const middle = (t: number): number => this.corners[t * 9 + axis]! + this.corners[t * 9 + 3 + axis]! + this.corners[t * 9 + 6 + axis]!;
    this.order.subarray(from, to).sort((a, b) => middle(a) - middle(b) || a - b);
    const half = (from + to) >> 1;
    node.left = this.split(from, half);
    node.right = this.split(half, to);
    return id;
  }

  private boxDistance(id: number, p: readonly number[]): number {
    let d = 0;
    for (let k = 0; k < 3; k++) {
      const x = p[k]!;
      const out = Math.max(this.boxes[id * 6 + k]! - x, 0, x - this.boxes[id * 6 + 3 + k]!);
      d += out * out;
    }
    return d;
  }

  /** Low and high corner of the whole surface. */
  get bounds(): readonly number[] {
    return this.boxes.slice(0, 6);
  }

  /** The nearest point of the surface; null when it is empty. */
  nearest(x: number, y: number, z: number): Nearest | null {
    if (this.count === 0) return null;
    const p = [x, y, z];
    let best = Infinity;
    let at: { t: number; part: number; q: readonly number[] } | null = null;
    const stack = [0];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (this.boxDistance(id, p) >= best) continue;
      const node = this.nodes[id]!;
      if (node.left >= 0) {
        const [l, r] = [this.boxDistance(node.left, p), this.boxDistance(node.right, p)];
        if (l < r) stack.push(node.right, node.left);
        else stack.push(node.left, node.right);
        continue;
      }
      for (let i = node.from; i < node.to; i++) {
        const t = this.order[i]!;
        const c = closest(this.corners, t * 9, p);
        const d = (c.q[0]! - x) ** 2 + (c.q[1]! - y) ** 2 + (c.q[2]! - z) ** 2;
        if (d < best) {
          best = d;
          at = { t, ...c };
        }
      }
    }
    if (!at) return null;
    // 0-2 the corner, 3-5 the edge from corner k, 6 the face.
    const { t, part, q } = at;
    const [table, o] = part < 3 ? [this.atCorner, t * 9 + part * 3] : part < 6 ? [this.atEdge, t * 9 + (part - 3) * 3] : [this.faces, t * 3];
    const side = (x - q[0]!) * table[o]! + (y - q[1]!) * table[o + 1]! + (z - q[2]!) * table[o + 2]!;
    const rim = part < 3 ? (this.open[t * 3 + part]! & 2) !== 0 : part < 6 ? (this.open[t * 3 + part - 3]! & 1) !== 0 : false;
    return { distance: Math.sqrt(best), outside: side >= 0, rim };
  }

  /** The first triangle on a ray, or null. */
  cast(o: readonly [number, number, number], d: readonly [number, number, number]): Hit | null {
    if (this.count === 0) return null;
    let hit: Hit | null = null;
    const stack = [0];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (!this.crosses(id, o, d, hit?.t ?? Infinity)) continue;
      const node = this.nodes[id]!;
      if (node.left >= 0) {
        stack.push(node.left, node.right);
        continue;
      }
      for (let i = node.from; i < node.to; i++) {
        const t = this.order[i]!;
        const at = meet(this.corners, t * 9, o, d);
        if (at === null || at >= (hit?.t ?? Infinity)) continue;
        const f = this.faces;
        hit = { t: at, triangle: t, front: d[0] * f[t * 3]! + d[1] * f[t * 3 + 1]! + d[2] * f[t * 3 + 2]! < 0 };
      }
    }
    return hit;
  }

  private crosses(id: number, o: readonly number[], d: readonly number[], max: number): boolean {
    let [near, far] = [0, max];
    for (let k = 0; k < 3; k++) {
      const [lo, hi] = [this.boxes[id * 6 + k]!, this.boxes[id * 6 + 3 + k]!];
      if (Math.abs(d[k]!) < EPS) {
        if (o[k]! < lo || o[k]! > hi) return false;
        continue;
      }
      const [a, b] = [(lo - o[k]!) / d[k]!, (hi - o[k]!) / d[k]!];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near <= far;
  }
}

/** Möller and Trumbore's meeting of a ray and a triangle; null when they miss. */
const meet = (c: Float64Array, i: number, o: readonly number[], d: readonly number[]): number | null => {
  const [ux, uy, uz] = [c[i + 3]! - c[i]!, c[i + 4]! - c[i + 1]!, c[i + 5]! - c[i + 2]!];
  const [vx, vy, vz] = [c[i + 6]! - c[i]!, c[i + 7]! - c[i + 1]!, c[i + 8]! - c[i + 2]!];
  const [px, py, pz] = [d[1]! * vz - d[2]! * vy, d[2]! * vx - d[0]! * vz, d[0]! * vy - d[1]! * vx];
  const det = ux * px + uy * py + uz * pz;
  if (Math.abs(det) < EPS) return null;
  const [sx, sy, sz] = [o[0]! - c[i]!, o[1]! - c[i + 1]!, o[2]! - c[i + 2]!];
  const u = (sx * px + sy * py + sz * pz) / det;
  if (u < 0 || u > 1) return null;
  const [qx, qy, qz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
  const v = (d[0]! * qx + d[1]! * qy + d[2]! * qz) / det;
  if (v < 0 || u + v > 1) return null;
  const t = (vx * qx + vy * qy + vz * qz) / det;
  return t > 0 ? t : null;
};

/** The point of a triangle nearest to `p` and the part it lies on (Ericson, Real-Time Collision Detection, 5.1.5). */
const closest = (c: Float64Array, i: number, p: readonly number[]): { q: readonly number[]; part: number } => {
  const a = [c[i]!, c[i + 1]!, c[i + 2]!];
  const b = [c[i + 3]!, c[i + 4]!, c[i + 5]!];
  const e = [c[i + 6]!, c[i + 7]!, c[i + 8]!];
  const dot = (u: readonly number[], v: readonly number[]): number => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
  const sub = (u: readonly number[], v: readonly number[]): number[] => [u[0]! - v[0]!, u[1]! - v[1]!, u[2]! - v[2]!];
  const along = (u: readonly number[], v: readonly number[], s: number): number[] => [u[0]! + v[0]! * s, u[1]! + v[1]! * s, u[2]! + v[2]! * s];
  const [ab, ac, ap] = [sub(b, a), sub(e, a), sub(p, a)];
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return { q: a, part: 0 };
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return { q: b, part: 1 };
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return { q: along(a, ab, d1 / (d1 - d3)), part: 3 };
  const cp = sub(p, e);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return { q: e, part: 2 };
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return { q: along(a, ac, d2 / (d2 - d6)), part: 5 };
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return { q: along(b, sub(e, b), (d4 - d3) / (d4 - d3 + d5 - d6)), part: 4 };
  const w = 1 / (va + vb + vc);
  return { q: along(along(a, ab, vb * w), ac, vc * w), part: 6 };
};
