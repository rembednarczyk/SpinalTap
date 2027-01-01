import { WALL_DETAIL } from "../../../npr/detail-layers";
import { INSERT_MARK, WORN_MARK } from "../../../npr/worn-mark";
import type { MeshSink, Rgba } from "../../mesh-sink";
import { type FacadeFrame, type Wall, frameWallMeta, trimMeta, wallMeta } from "../facade-frame";
import { type Uv, face } from "../sink-ops";
import { groundGlass } from "../door-slots";
import type { Taken } from "./taken";
import { type UpperGlass, upperGlass } from "./window-grid";

/**
 * A front of 2077 being built (ADR-0143, P3a): writes blocks and faces in the wall's own metres, along it from its
 * start (left to right as seen from the street), over the ground floor and out from its face, and keeps what it wrote
 * for what comes after (the clutter that keeps off it) and for the glitch scan (`boxes.ts`).
 */

/** What was built: its bounds on the wall. */
export interface Block {
  readonly part: string;
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
  readonly from: number;
  readonly to: number;
  /** Self-lit. */
  readonly lit?: true;
}

/** A corner: metres along the wall, over the ground floor, out from the wall. */
export type Corner = readonly [number, number, number];

export interface BoxOptions {
  /** How far from the wall it starts (0: on it, with no back). */
  readonly from?: number;
  /** Its faces but the front: l and r at its ends, t and b on top and under it (all four by default), k its back, for what stands over the roof. */
  readonly faces?: string;
  /** How far the front's ends reach past the wall's, round a corner to the next wall's (`mitre` in `trim.ts`). */
  readonly ends?: readonly [number, number];
  /** Another surface than the smooth one. */
  readonly meta?: Uv;
}

/** How much of its colour an underside keeps: its own shade, for the day burns the stucco white and the night has no lamp to draw a slab's step with. */
export const UNDER = 0.55;
export const shaded = (c: Rgba): Rgba => [c[0] * UNDER, c[1] * UNDER, c[2] * UNDER, c[3]];

export class Front {
  readonly blocks: Block[] = [];
  /** The windows of the storeys, and the ground floor's panes that begin on the wall, cut where it ends. */
  readonly upper: readonly UpperGlass[];
  readonly ground: readonly { readonly u0: number; readonly u1: number; readonly y0: number; readonly y1: number; readonly gate: boolean; readonly cut: boolean }[];
  private readonly dx: number;
  private readonly dz: number;
  /** The surface of all that is built: smooth, stucco and metal told apart by their colour. Corrugated iron on a narrow piece read as old boards. */
  private readonly smooth: Uv;
  /** Gilding: its own colour on whatever house, no stucco on it (`INSERT_MARK.gilt`). */
  readonly gilded: Uv;
  /** The same with so much of its light by night. */
  readonly dusky: (k: number) => Uv;
  /** Stucco no rain has run down: what is round or small, which its streaks tore to shreds (`INSERT_MARK.clean`). */
  readonly clean: Uv;
  /** The grooves of sheet metal, for the big plates (`face`'s `paint`). */
  readonly grooved: Uv;
  /** The wall's own, for a stretch of it drawn again. */
  readonly wallMeta: Uv;

  constructor(
    private readonly sink: MeshSink,
    readonly f: FacadeFrame,
    readonly w: Wall,
    readonly taken: Taken,
  ) {
    this.dx = (w.b.x - w.a.x) / w.length;
    this.dz = (w.b.z - w.a.z) / w.length;
    this.smooth = trimMeta(f.style.seed);
    this.gilded = [this.smooth[0], this.smooth[1] + WORN_MARK * INSERT_MARK.gilt];
    this.dusky = (k) => [(1 - k) / 10, this.gilded[1]];
    this.clean = [this.smooth[0], this.smooth[1] + WORN_MARK * INSERT_MARK.clean];
    this.grooved = wallMeta(0, 0, 0, f.style.seed, WALL_DETAIL.metal);
    this.wallMeta = frameWallMeta(f, w);
    this.upper = upperGlass(f, w);
    this.ground = groundGlass(f, w).flatMap((g) => (g.u0 < w.length - 0.1 ? [{ u0: g.u0, u1: Math.min(g.u1, w.length), y0: g.y0, y1: g.y1, gate: g.gate === true, cut: g.u1 > w.length }] : []));
  }

  /** A quad from its corners in order (a triangle where the last two are one), facing `n` (along, up, out); `paint` for what the facade shader paints on it (its `uv` in metres, as below, without one). */
  face(corners: readonly [Corner, Corner, Corner, Corner], n: Corner, color: Rgba, paint?: { readonly uv?: readonly [Uv, Uv, Uv, Uv]; readonly meta: Uv }): void {
    const { w, sink: s, dx, dz } = this;
    const [ax, ay, az, nx, nz] = [w.a.x, this.f.b.base, w.a.z, w.nx, w.nz];
    const [a, b, c, d] = corners;
    const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
    const [x, y, z] = [(dx * n[0] + nx * n[2]) / l, n[1] / l, (dz * n[0] + nz * n[2]) / l];
    const [m0, m1] = paint?.meta ?? this.smooth;
    // Straight into the sink's arrays, a face at a time: the fronts are half the vertices of their cell, planned in the frame it comes near.
    const i = s.vertexCount;
    const quad = c[0] !== d[0] || c[1] !== d[1] || c[2] !== d[2];
    s.positions.push(
      ax + dx * a[0] + nx * a[2], ay + a[1], az + dz * a[0] + nz * a[2],
      ax + dx * b[0] + nx * b[2], ay + b[1], az + dz * b[0] + nz * b[2],
      ax + dx * c[0] + nx * c[2], ay + c[1], az + dz * c[0] + nz * c[2],
    );
    s.normals.push(x, y, z, x, y, z, x, y, z);
    const [red, green, blue, flag] = color;
    s.colors.push(red, green, blue, flag, red, green, blue, flag, red, green, blue, flag);
    // Metres along (or out, on a side) and up: the surface's grain, and the street's grime at the foot, run on from the wall's.
    const k = Math.abs(n[0]) > 0.7 ? 2 : 0;
    const [p, q, r, t] = paint?.uv ?? [[a[k], a[1]], [b[k], b[1]], [c[k], c[1]], [d[k], d[1]]];
    s.uvs.push(p[0], p[1], q[0], q[1], r[0], r[1]);
    s.uvs2.push(m0, m1, m0, m1, m0, m1);
    const normal = { x, y, z };
    face(s, i, i + 1, i + 2, normal);
    if (!quad) return;
    s.positions.push(ax + dx * d[0] + nx * d[2], ay + d[1], az + dz * d[0] + nz * d[2]);
    s.normals.push(x, y, z);
    s.colors.push(red, green, blue, flag);
    s.uvs.push(t[0], t[1]);
    s.uvs2.push(m0, m1);
    face(s, i, i + 2, i + 3, normal);
  }

  /** A flat ribbon facing the street through its pairs of corners; the pieces on both sides of a pair share its vertices. `closed`: back to the first. */
  ribbon(pairs: readonly (readonly [Corner, Corner])[], color: Rgba, closed = false, meta: Uv = this.smooth): void {
    const { w, sink: s, dx, dz } = this;
    const [first, n] = [s.vertexCount, { x: w.nx, y: 0, z: w.nz }];
    for (const pair of pairs) for (const [u, y, out] of pair) {
      s.positions.push(w.a.x + dx * u + w.nx * out, this.f.b.base + y, w.a.z + dz * u + w.nz * out);
      s.normals.push(n.x, n.y, n.z);
      s.colors.push(...color);
      s.uvs.push(u, y);
      s.uvs2.push(...meta);
    }
    for (let k = closed ? 0 : 1; k < pairs.length; k++) {
      const [a, b] = [first + 2 * ((k + pairs.length - 1) % pairs.length), first + 2 * k];
      face(s, a, b, b + 1, n);
      face(s, a, b + 1, a + 1, n);
    }
  }

  /** A rounded sheet through its rows of corners, as many in each; its normals are its own at every corner, so the light turns on it. `closed`: each row back to its first. `meta`: another surface than the smooth one. `turned`: it goes on round to its back, so all of it faces the way the middle of its first row does. */
  shell(rows: readonly (readonly Corner[])[], color: Rgba, closed = false, meta: Uv = this.smooth, turned = false): void {
    const { w, sink: s, dx, dz } = this;
    const [first, m, last] = [s.vertexCount, rows[0]!.length, rows.length - 1];
    const normals: { x: number; y: number; z: number }[] = [];
    const mid = m >> 1;
    const way = turned && (rows[0]![mid + 1]![0] - rows[0]![mid - 1]![0]) * (rows[last]![0]![1] - rows[0]![0]![1]) < 0 ? -1 : 1;
    for (const [j, row] of rows.entries()) for (const [i, [u, y, out]] of row.entries()) {
      const [a, b] = closed ? [row[(i + m - 1) % m]!, row[(i + 1) % m]!] : [row[Math.max(i - 1, 0)]!, row[Math.min(i + 1, m - 1)]!];
      const [c, d] = [rows[Math.max(j - 1, 0)]![i]!, rows[Math.min(j + 1, last)]![i]!];
      const [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]] as const;
      const k = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]] as const;
      const l = (turned ? way : k[2] < 0 ? -1 : 1) * (Math.hypot(...k) || Infinity);
      const [nu, ny, no] = l === Infinity || l === -Infinity ? [0, 0, 1] : [k[0] / l, k[1] / l, k[2] / l];
      const n = { x: dx * nu + w.nx * no, y: ny, z: dz * nu + w.nz * no };
      normals.push(n);
      s.positions.push(w.a.x + dx * u + w.nx * out, this.f.b.base + y, w.a.z + dz * u + w.nz * out);
      s.normals.push(n.x, n.y, n.z);
      s.colors.push(...color);
      s.uvs.push(u, y);
      s.uvs2.push(...meta);
    }
    for (let j = 0; j < last; j++) for (let i = 0; i < (closed ? m : m - 1); i++) {
      const e = (i + 1) % m;
      const [a, b, c, d] = [j * m + i, j * m + e, (j + 1) * m + e, (j + 1) * m + i];
      const n = { x: normals[a]!.x + normals[c]!.x, y: normals[a]!.y + normals[c]!.y, z: normals[a]!.z + normals[c]!.z };
      face(s, first + a, first + b, first + c, n);
      // A last row drawn together into a point needs one.
      if (Math.hypot(...[0, 1, 2].map((k) => rows[j + 1]![e]![k]! - rows[j + 1]![i]![k]!)) > 1e-6) face(s, first + a, first + c, first + d, n);
    }
  }

  /** A block on the wall out to `to`, its back left out; kept under `part`. */
  box(part: string, u0: number, u1: number, y0: number, y1: number, to: number, color: Rgba, { from = 0, faces = "lrtb", ends = [0, 0], meta }: BoxOptions = {}): void {
    const [v0, v1] = [u0 - ends[0], u1 + ends[1]];
    const paint = meta && { meta };
    this.face([[v0, y0, to], [v1, y0, to], [v1, y1, to], [v0, y1, to]], [0, 0, 1], color, paint);
    if (faces.includes("l")) this.face([[u0, y0, from], [v0, y0, to], [v0, y1, to], [u0, y1, from]], [-1, 0, 0], color, paint);
    if (faces.includes("r")) this.face([[u1, y0, from], [v1, y0, to], [v1, y1, to], [u1, y1, from]], [1, 0, 0], color, paint);
    if (faces.includes("t")) this.face([[u0, y1, from], [u1, y1, from], [v1, y1, to], [v0, y1, to]], [0, 1, 0], color, paint);
    if (faces.includes("b")) this.face([[u0, y0, from], [u1, y0, from], [v1, y0, to], [v0, y0, to]], [0, -1, 0], color[3] === 0 ? color : shaded(color), paint);
    if (faces.includes("k")) this.face([[u0, y0, from], [u1, y0, from], [u1, y1, from], [u0, y1, from]], [0, 0, -1], color, paint);
    this.keep(part, u0, u1, y0, y1, from, to, color[3] === 0);
  }

  /** Keeps the bounds of what was drawn with `face`. */
  keep(part: string, u0: number, u1: number, y0: number, y1: number, from: number, to: number, lit = false): void {
    this.blocks.push({ part, u0, u1, y0, y1, from, to, ...(lit ? { lit: true as const } : {}) });
  }

  /** Is the stretch clear of every pane, and of what is held there out to `out`? */
  open(u0: number, u1: number, y0: number, y1: number, out: number): boolean {
    return this.offGlass(u0, u1, y0, y1) && this.taken.free(u0, u1, y0, y1, out);
  }

  offGlass(u0: number, u1: number, y0: number, y1: number): boolean {
    const over = (g: { u0: number; u1: number; y0: number; y1: number }) => g.u0 < u1 && g.u1 > u0 && g.y0 < y1 && g.y1 > y0;
    return !this.upper.some(over) && !this.ground.some(over);
  }
}
