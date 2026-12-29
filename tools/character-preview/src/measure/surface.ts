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

/** What holds of a surface whichever way it is posed: which corners and which edges are one. */
interface Net {
  /** The corner and the edge (from corner k to k + 1) of each triangle's corner k, counted from 0. */
  readonly corner: Uint32Array;
  readonly edge: Uint32Array;
  readonly corners: number;
  readonly edges: number;
}

const netOf = ({ positions, indices }: Triangles): Net => {
  const same = weld(positions);
  const corner = new Uint32Array(indices.length);
  const edge = new Uint32Array(indices.length);
  const corners = new Map<number, number>();
  const edges = new Map<number, number>();
  const idOf = (of: Map<number, number>, key: number): number => {
    const known = of.get(key);
    if (known !== undefined) return known;
    of.set(key, of.size);
    return of.size - 1;
  };
  for (let i = 0; i < indices.length; i++) {
    const [a, b] = [same[indices[i]!]!, same[indices[i % 3 === 2 ? i - 2 : i + 1]!]!];
    corner[i] = idOf(corners, a);
    edge[i] = idOf(edges, Math.min(a, b) * same.length + Math.max(a, b));
  }
  return { corner, edge, corners: corners.size, edges: edges.size };
};

export class Surface {
  readonly count: number;
  /** Corners of the triangles, nine numbers each. */
  private readonly corners: Float64Array;
  /** Unit normals of the triangles. */
  private readonly faces: Float64Array;
  /** Normal of each corner and of each edge of the net, three numbers. */
  private readonly atCorner: Float64Array;
  private readonly atEdge: Float64Array;
  /** Is the net's corner on an open edge, and is the net's edge open. */
  private readonly rimCorner: Uint8Array;
  private readonly openEdge: Uint8Array;
  private readonly net: Net;
  private readonly order: Uint32Array;
  /** Six numbers a box, then its children (or the range of `order`). */
  private readonly boxes: number[] = [];
  private readonly nodes: { readonly from: number; readonly to: number; left: number; right: number }[];

  /** `posed`: the same triangles as they stood before (a figure measured frame after frame): what a pose leaves alone is taken from it, not worked out again. */
  constructor({ positions, indices }: Triangles, posed?: Surface) {
    this.count = indices.length / 3;
    this.corners = new Float64Array(indices.length * 3);
    for (let i = 0; i < indices.length; i++) for (let k = 0; k < 3; k++) this.corners[i * 3 + k] = positions[indices[i]! * 3 + k]!;
    this.net = posed?.net ?? netOf({ positions, indices });
    this.faces = new Float64Array(this.count * 3);
    this.atCorner = new Float64Array(this.net.corners * 3);
    this.atEdge = new Float64Array(this.net.edges * 3);
    this.rimCorner = new Uint8Array(this.net.corners);
    this.openEdge = new Uint8Array(this.net.edges);
    this.normals();
    this.order = posed?.order ?? Uint32Array.from({ length: this.count }, (_, i) => i);
    this.nodes = posed?.nodes ?? [];
    if (posed) this.refit();
    else if (this.count > 0) this.split(0, this.count);
  }

  private normals(): void {
    const { corner, edge } = this.net;
    const c = this.corners;
    const sides = new Uint32Array(this.net.edges);
    for (let t = 0; t < this.count; t++) {
      const o = t * 9;
      const [ux, uy, uz] = [c[o + 3]! - c[o]!, c[o + 4]! - c[o + 1]!, c[o + 5]! - c[o + 2]!];
      const [vx, vy, vz] = [c[o + 6]! - c[o]!, c[o + 7]! - c[o + 1]!, c[o + 8]! - c[o + 2]!];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len < EPS) continue; // a triangle without an area has no side
      this.faces[t * 3] = nx / len;
      this.faces[t * 3 + 1] = ny / len;
      this.faces[t * 3 + 2] = nz / len;
      for (let k = 0; k < 3; k++) {
        const angle = this.angleAt(t, k);
        const [at, e] = [corner[t * 3 + k]!, edge[t * 3 + k]!];
        for (let x = 0; x < 3; x++) {
          this.atCorner[at * 3 + x]! += this.faces[t * 3 + x]! * angle;
          this.atEdge[e * 3 + x]! += this.faces[t * 3 + x]!;
        }
        sides[e]!++;
      }
    }
    for (let i = 0; i < edge.length; i++) {
      if (sides[edge[i]!] !== 1) continue;
      this.openEdge[edge[i]!] = 1;
      this.rimCorner[corner[i]!] = this.rimCorner[corner[i % 3 === 2 ? i - 2 : i + 1]!] = 1;
    }
  }

  private angleAt(t: number, k: number): number {
    const c = this.corners;
    const [p, q, r] = [t * 9 + k * 3, t * 9 + ((k + 1) % 3) * 3, t * 9 + ((k + 2) % 3) * 3];
    const [ux, uy, uz] = [c[q]! - c[p]!, c[q + 1]! - c[p + 1]!, c[q + 2]! - c[p + 2]!];
    const [vx, vy, vz] = [c[r]! - c[p]!, c[r + 1]! - c[p + 1]!, c[r + 2]! - c[p + 2]!];
    const d = (ux * vx + uy * vy + uz * vz) / (Math.sqrt(ux * ux + uy * uy + uz * uz) * Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    return Math.acos(Math.max(-1, Math.min(1, d)));
  }

  private split(from: number, to: number): number {
    const id = this.nodes.length;
    const node = { from, to, left: -1, right: -1 };
    this.nodes.push(node);
    const [lo, hi] = this.boxOf(from, to);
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

  private boxOf(from: number, to: number): readonly [number[], number[]] {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++)
      for (let k = 0; k < 9; k++) {
        const x = this.corners[this.order[i]! * 9 + k]!;
        if (x < lo[k % 3]!) lo[k % 3] = x;
        if (x > hi[k % 3]!) hi[k % 3] = x;
      }
    return [lo, hi];
  }

  /** The boxes of a tree taken over, the leaves' first: a child comes after its parent. */
  private refit(): void {
    this.boxes.length = this.nodes.length * 6;
    for (let id = this.nodes.length - 1; id >= 0; id--) {
      const { from, to, left, right } = this.nodes[id]!;
      if (left < 0) {
        const [lo, hi] = this.boxOf(from, to);
        for (let k = 0; k < 3; k++) [this.boxes[id * 6 + k], this.boxes[id * 6 + 3 + k]] = [lo[k]!, hi[k]!];
      } else
        for (let k = 0; k < 3; k++) {
          this.boxes[id * 6 + k] = Math.min(this.boxes[left * 6 + k]!, this.boxes[right * 6 + k]!);
          this.boxes[id * 6 + 3 + k] = Math.max(this.boxes[left * 6 + 3 + k]!, this.boxes[right * 6 + 3 + k]!);
        }
    }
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
    const near = { x: 0, y: 0, z: 0, part: 0 };
    const at = { t: -1, x: 0, y: 0, z: 0, part: 0 };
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
        closest(this.corners, t * 9, x, y, z, near);
        const d = (near.x - x) * (near.x - x) + (near.y - y) * (near.y - y) + (near.z - z) * (near.z - z);
        if (d < best) {
          best = d;
          [at.t, at.x, at.y, at.z, at.part] = [t, near.x, near.y, near.z, near.part];
        }
      }
    }
    if (at.t < 0) return null;
    // 0-2 the corner, 3-5 the edge from corner k, 6 the face.
    const { t, part } = at;
    const c = part < 3 ? this.net.corner[t * 3 + part]! : part < 6 ? this.net.edge[t * 3 + part - 3]! : t;
    const table = part < 3 ? this.atCorner : part < 6 ? this.atEdge : this.faces;
    const side = (x - at.x) * table[c * 3]! + (y - at.y) * table[c * 3 + 1]! + (z - at.z) * table[c * 3 + 2]!;
    const rim = part < 3 ? this.rimCorner[c] === 1 : part < 6 && this.openEdge[c] === 1;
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

/** The point of a triangle nearest to (x, y, z) and the part it lies on, into `out` (Ericson, Real-Time Collision Detection, 5.1.5). */
const closest = (c: Float64Array, i: number, x: number, y: number, z: number, out: { x: number; y: number; z: number; part: number }): void => {
  const ax = c[i]!, ay = c[i + 1]!, az = c[i + 2]!;
  const bx = c[i + 3]!, by = c[i + 4]!, bz = c[i + 5]!;
  const ex = c[i + 6]!, ey = c[i + 7]!, ez = c[i + 8]!;
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = ex - ax, acy = ey - ay, acz = ez - az;
  const to = (px: number, py: number, pz: number, part: number): void => {
    out.x = px;
    out.y = py;
    out.z = pz;
    out.part = part;
  };
  const apx = x - ax, apy = y - ay, apz = z - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return to(ax, ay, az, 0);
  const bpx = x - bx, bpy = y - by, bpz = z - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return to(bx, by, bz, 1);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const s = d1 / (d1 - d3);
    return to(ax + abx * s, ay + aby * s, az + abz * s, 3);
  }
  const cpx = x - ex, cpy = y - ey, cpz = z - ez;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return to(ex, ey, ez, 2);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const s = d2 / (d2 - d6);
    return to(ax + acx * s, ay + acy * s, az + acz * s, 5);
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const s = (d4 - d3) / (d4 - d3 + d5 - d6);
    return to(bx + (ex - bx) * s, by + (ey - by) * s, bz + (ez - bz) * s, 4);
  }
  const w = 1 / (va + vb + vc);
  to(ax + abx * vb * w + acx * vc * w, ay + aby * vb * w + acy * vc * w, az + abz * vb * w + acz * vc * w, 6);
};
