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
  /** The triangles' corners (3 t + k) at each corner of the net and at each edge, the lowest first: `at[from[c]]` to `at[from[c + 1]]`. */
  readonly atCorner: Groups;
  readonly atEdge: Groups;
}

interface Groups { readonly from: Uint32Array; readonly at: Uint32Array }

const groupsOf = (of: Uint32Array, count: number): Groups => {
  const from = new Uint32Array(count + 1);
  for (const c of of) from[c + 1]!++;
  for (let c = 0; c < count; c++) from[c + 1]! += from[c]!;
  const [next, at] = [from.slice(), new Uint32Array(of.length)];
  for (let i = 0; i < of.length; i++) at[next[of[i]!]!++] = i;
  return { from, at };
};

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
  return { corner, edge, atCorner: groupsOf(corner, corners.size), atEdge: groupsOf(edge, edges.size) };
};

/** What `closest` found: the point and the part of the triangle it is on. */
const found = { x: 0, y: 0, z: 0, part: 0 };
/** Sets it. */
const to = (x: number, y: number, z: number, part: number): void => {
  found.x = x;
  found.y = y;
  found.z = z;
  found.part = part;
};

/** The boxes still to look into and how far each is, one list for every search: a search ends before the next begins. */
const stack = new Int32Array(256);
const off = new Float64Array(256);

export class Surface {
  readonly count: number;
  /** The triangle the last `nearest` found, to start the next from. */
  triangle = -1;
  /** Corners of the triangles, nine numbers each. */
  private readonly corners: Float64Array;
  private readonly net: Net;
  private readonly order: Uint32Array;
  /** Six numbers a box, then its children (or the range of `order`), four numbers a node. */
  private readonly boxes: Float64Array;
  private readonly nodes: Int32Array;

  /** `posed`: the same triangles as they stood before (a figure measured frame after frame): what a pose leaves alone is taken from it, not worked out again. */
  constructor({ positions, indices }: Triangles, posed?: Surface) {
    this.count = indices.length / 3;
    const c = new Float64Array(indices.length * 3);
    for (let i = 0, o = 0; i < indices.length; i++) {
      const v = indices[i]! * 3;
      c[o++] = positions[v]!;
      c[o++] = positions[v + 1]!;
      c[o++] = positions[v + 2]!;
    }
    this.corners = c;
    this.net = posed?.net ?? netOf({ positions, indices });
    this.order = posed?.order ?? Uint32Array.from({ length: this.count }, (_, i) => i);
    if (posed) this.nodes = posed.nodes;
    else {
      const nodes: number[] = [];
      if (this.count > 0) this.split(0, this.count, nodes);
      this.nodes = Int32Array.from(nodes);
    }
    this.boxes = new Float64Array((this.nodes.length / 4) * 6);
    this.fit();
  }

  /** The unit normal of a triangle into `out`; false for one without an area, which has no side. */
  private face(t: number, out: number[]): boolean {
    const [c, o] = [this.corners, t * 9];
    const ux = c[o + 3]! - c[o]!, uy = c[o + 4]! - c[o + 1]!, uz = c[o + 5]! - c[o + 2]!;
    const vx = c[o + 6]! - c[o]!, vy = c[o + 7]! - c[o + 1]!, vz = c[o + 8]! - c[o + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const none = len < EPS;
    out[0] = none ? 0 : nx / len;
    out[1] = none ? 0 : ny / len;
    out[2] = none ? 0 : nz / len;
    return !none;
  }

  /**
   * The normal of a corner (its triangles', by their angles there) or of an edge of the net, and is it on an open edge.
   * Worked out where a search ends, not for the whole surface in every pose: a search asks for one of thousands.
   */
  private side(groups: Groups, id: number, byAngle: boolean): { readonly n: readonly number[]; readonly rim: boolean } {
    const [n, f] = [[0, 0, 0], [0, 0, 0]];
    let rim = false;
    for (let g = groups.from[id]!; g < groups.from[id + 1]!; g++) {
      const i = groups.at[g]!;
      const t = Math.floor(i / 3);
      // Both edges of the triangle's at a corner.
      if (byAngle) rim ||= this.open(this.net.edge[i]!) || this.open(this.net.edge[i % 3 === 0 ? i + 2 : i - 1]!);
      if (!this.face(t, f)) continue;
      const by = byAngle ? this.angleAt(t, i % 3) : 1;
      for (let x = 0; x < 3; x++) n[x]! += f[x]! * by;
    }
    return { n, rim: byAngle ? rim : this.open(id) };
  }

  /** Is an edge of the net of one triangle alone (of those with an area). */
  private open(edge: number): boolean {
    const { from, at } = this.net.atEdge;
    const f = [0, 0, 0];
    let sides = 0;
    for (let g = from[edge]!; g < from[edge + 1]!; g++) if (this.face(Math.floor(at[g]! / 3), f)) sides++;
    return sides === 1;
  }

  private angleAt(t: number, k: number): number {
    const c = this.corners;
    const p = t * 9 + k * 3, q = t * 9 + ((k + 1) % 3) * 3, r = t * 9 + ((k + 2) % 3) * 3;
    const ux = c[q]! - c[p]!, uy = c[q + 1]! - c[p + 1]!, uz = c[q + 2]! - c[p + 2]!;
    const vx = c[r]! - c[p]!, vy = c[r + 1]! - c[p + 1]!, vz = c[r + 2]! - c[p + 2]!;
    const d = (ux * vx + uy * vy + uz * vz) / (Math.sqrt(ux * ux + uy * uy + uz * uz) * Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    return Math.acos(Math.max(-1, Math.min(1, d)));
  }

  private split(from: number, to: number, nodes: number[]): number {
    const id = nodes.length;
    nodes.push(from, to, -1, -1);
    if (to - from <= LEAF) return id / 4;
    const box = new Float64Array(6);
    this.boxOf(from, to, box, 0);
    const size = [0, 1, 2].map((k) => box[3 + k]! - box[k]!);
    const axis = size.indexOf(Math.max(...size));
    const middle = (t: number): number => this.corners[t * 9 + axis]! + this.corners[t * 9 + 3 + axis]! + this.corners[t * 9 + 6 + axis]!;
    this.order.subarray(from, to).sort((a, b) => middle(a) - middle(b) || a - b);
    const half = (from + to) >> 1;
    nodes[id + 2] = this.split(from, half, nodes);
    nodes[id + 3] = this.split(half, to, nodes);
    return id / 4;
  }

  /** The box of a range of `order` into `out` at `o`. */
  private boxOf(from: number, to: number, out: Float64Array, o: number): void {
    const c = this.corners;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = from; i < to; i++)
      for (let v = this.order[i]! * 9, end = v + 9; v < end; v += 3) {
        const x = c[v]!, y = c[v + 1]!, z = c[v + 2]!;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
    out[o] = x0;
    out[o + 1] = y0;
    out[o + 2] = z0;
    out[o + 3] = x1;
    out[o + 4] = y1;
    out[o + 5] = z1;
  }

  /** The boxes of the tree, the leaves' first: a child comes after its parent. */
  private fit(): void {
    const [b, nodes] = [this.boxes, this.nodes];
    for (let id = nodes.length / 4 - 1; id >= 0; id--) {
      const l = nodes[id * 4 + 2]! * 6, r = nodes[id * 4 + 3]! * 6;
      if (l < 0) this.boxOf(nodes[id * 4]!, nodes[id * 4 + 1]!, b, id * 6);
      else
        for (let k = 0; k < 3; k++) {
          b[id * 6 + k] = Math.min(b[l + k]!, b[r + k]!);
          b[id * 6 + 3 + k] = Math.max(b[l + 3 + k]!, b[r + 3 + k]!);
        }
    }
  }

  /** How far a point is from a box, squared. */
  private boxDistance(id: number, x: number, y: number, z: number): number {
    const [b, o] = [this.boxes, id * 6];
    const dx = Math.max(b[o]! - x, 0, x - b[o + 3]!);
    const dy = Math.max(b[o + 1]! - y, 0, y - b[o + 4]!);
    const dz = Math.max(b[o + 2]! - z, 0, z - b[o + 5]!);
    return dx * dx + dy * dy + dz * dz;
  }

  /** Low and high corner of the whole surface. */
  get bounds(): readonly number[] {
    return [...this.boxes.subarray(0, 6)];
  }

  /**
   * The nearest point of the surface; null when it is empty. `near`: a triangle thought to be near it (the last answer's, the same point a frame
   * ago), which only tells where not to look: what is found is the same.
   */
  nearest(x: number, y: number, z: number, near = -1): Nearest | null {
    if (this.count === 0) return null;
    const { corners, nodes, order } = this;
    let best = Infinity;
    if (near >= 0) {
      closest(corners, near * 9, x, y, z);
      // A hair over it: the first of the nearest triangles in the tree's order is still found below, this one or another.
      best = ((found.x - x) * (found.x - x) + (found.y - y) * (found.y - y) + (found.z - z) * (found.z - z)) * (1 + 1e-9) + 1e-18;
    }
    let t = -1, ax = 0, ay = 0, az = 0, part = 0;
    let top = 1;
    stack[0] = 0;
    off[0] = this.boxDistance(0, x, y, z);
    while (top > 0) {
      const id = stack[--top]!;
      if (off[top]! >= best) continue;
      const left = nodes[id * 4 + 2]!;
      if (left >= 0) {
        const right = nodes[id * 4 + 3]!;
        const l = this.boxDistance(left, x, y, z), r = this.boxDistance(right, x, y, z);
        // The nearer one on top.
        const first = l < r;
        stack[top] = first ? right : left;
        off[top++] = first ? r : l;
        stack[top] = first ? left : right;
        off[top++] = first ? l : r;
        continue;
      }
      for (let i = nodes[id * 4]!, to = nodes[id * 4 + 1]!; i < to; i++) {
        const at = order[i]!;
        closest(corners, at * 9, x, y, z);
        const d = (found.x - x) * (found.x - x) + (found.y - y) * (found.y - y) + (found.z - z) * (found.z - z);
        if (d < best) {
          best = d;
          t = at;
          ax = found.x;
          ay = found.y;
          az = found.z;
          part = found.part;
        }
      }
    }
    if (t < 0) return null;
    this.triangle = t;
    // 0-2 the corner, 3-5 the edge from corner k, 6 the face.
    const { net } = this;
    let n: readonly number[] = [0, 0, 0];
    let rim = false;
    if (part < 3) ({ n, rim } = this.side(net.atCorner, net.corner[t * 3 + part]!, true));
    else if (part < 6) ({ n, rim } = this.side(net.atEdge, net.edge[t * 3 + part - 3]!, false));
    else this.face(t, n as number[]);
    const side = (x - ax) * n[0]! + (y - ay) * n[1]! + (z - az) * n[2]!;
    return { distance: Math.sqrt(best), outside: side >= 0, rim };
  }

  /** The first triangle on a ray, or null. */
  cast(o: readonly [number, number, number], d: readonly [number, number, number]): Hit | null {
    if (this.count === 0) return null;
    const { nodes, order } = this;
    let [t, triangle] = [Infinity, -1];
    let top = 1;
    stack[0] = 0;
    while (top > 0) {
      const id = stack[--top]!;
      if (!this.crosses(id, o, d, t)) continue;
      const left = nodes[id * 4 + 2]!;
      if (left >= 0) {
        stack[top++] = left;
        stack[top++] = nodes[id * 4 + 3]!;
        continue;
      }
      for (let i = nodes[id * 4]!, to = nodes[id * 4 + 1]!; i < to; i++) {
        const at = meet(this.corners, order[i]! * 9, o, d);
        if (at < t) [t, triangle] = [at, order[i]!];
      }
    }
    if (triangle < 0) return null;
    const f = [0, 0, 0];
    this.face(triangle, f);
    return { t, triangle, front: d[0] * f[0]! + d[1] * f[1]! + d[2] * f[2]! < 0 };
  }

  private crosses(id: number, o: readonly number[], d: readonly number[], max: number): boolean {
    let near = 0, far = max;
    for (let k = 0; k < 3; k++) {
      const lo = this.boxes[id * 6 + k]!, hi = this.boxes[id * 6 + 3 + k]!;
      if (Math.abs(d[k]!) < EPS) {
        if (o[k]! < lo || o[k]! > hi) return false;
        continue;
      }
      const a = (lo - o[k]!) / d[k]!, b = (hi - o[k]!) / d[k]!;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near <= far;
  }
}

/** Möller and Trumbore's meeting of a ray and a triangle; Infinity when they miss. */
const meet = (c: Float64Array, i: number, o: readonly number[], d: readonly number[]): number => {
  const ux = c[i + 3]! - c[i]!, uy = c[i + 4]! - c[i + 1]!, uz = c[i + 5]! - c[i + 2]!;
  const vx = c[i + 6]! - c[i]!, vy = c[i + 7]! - c[i + 1]!, vz = c[i + 8]! - c[i + 2]!;
  const px = d[1]! * vz - d[2]! * vy, py = d[2]! * vx - d[0]! * vz, pz = d[0]! * vy - d[1]! * vx;
  const det = ux * px + uy * py + uz * pz;
  if (Math.abs(det) < EPS) return Infinity;
  const sx = o[0]! - c[i]!, sy = o[1]! - c[i + 1]!, sz = o[2]! - c[i + 2]!;
  const u = (sx * px + sy * py + sz * pz) / det;
  if (u < 0 || u > 1) return Infinity;
  const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux;
  const v = (d[0]! * qx + d[1]! * qy + d[2]! * qz) / det;
  if (v < 0 || u + v > 1) return Infinity;
  const t = (vx * qx + vy * qy + vz * qz) / det;
  return t > 0 ? t : Infinity;
};

/** The point of a triangle nearest to (x, y, z) and the part it lies on, into `found` (Ericson, Real-Time Collision Detection, 5.1.5). */
const closest = (c: Float64Array, i: number, x: number, y: number, z: number): void => {
  const ax = c[i]!, ay = c[i + 1]!, az = c[i + 2]!;
  const bx = c[i + 3]!, by = c[i + 4]!, bz = c[i + 5]!;
  const ex = c[i + 6]!, ey = c[i + 7]!, ez = c[i + 8]!;
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = ex - ax, acy = ey - ay, acz = ez - az;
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
