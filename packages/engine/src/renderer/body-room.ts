import { Quaternion, Vector3 } from "../babylon";

/*
 * Where a dressed figure's body and clothes are, for its arms to keep out of (G-2097). The clips and the poses are
 * another figure's: a hand laid at a belly, folded arms or an elbow at rest go into a wide skirt or a loose hoodie by
 * centimetres. Read once per file (`readArmsOut`), the body is a table of distances round its trunk; each frame a few
 * points of each arm are looked up in it and an arm inside turns out about its shoulder, the way that is the nearest.
 */

/** The columns the body is told in: across y and z this wide (m), each as wide in x as the body there. */
const CELL = 0.02;
/** From so far over the shoulders down to under the fingertips, and so far ahead and behind (cells). */
const [ROWS, OVER, DEEP] = [46, 4, 16];
/** How high a gap in the body may be to be closed (cells). */
const HOLE = 4;
/** The knots of the distances (m): `NX` from the middle aside, down and ahead as the columns. */
const KNOT = 0.03;
const [NX, NY, NZ] = [14, 31, 23];
const [Y0, Z0] = [-OVER * CELL, (-KNOT * (NZ - 1)) / 2];
/** Distances are told no further than this (m). */
const FAR = 0.12;

/** One file's trunk with its clothes, mirrored onto one side: x aside from the middle, y down from the shoulders, z ahead of them. */
export class BodyRoom {
  private constructor(
    private readonly at: Float32Array,
    /** Half the shoulders' span, and how long the upper arm, the forearm and the hand are (m). */
    readonly shoulder: number,
    readonly upper: number,
    readonly fore: number,
    readonly hand: number,
  ) {}

  static of(columns: BodyColumns, arm: { readonly shoulder: number; readonly upper: number; readonly fore: number; readonly hand: number }): BodyRoom {
    return new BodyRoom(columns.distances(), arm.shoulder, arm.upper, arm.fore, arm.hand);
  }

  /** How far (m) the point is from the body, negative inside it; `out` gets the way straight out of it. */
  distance(x: number, y: number, z: number, out: Vector3): number {
    const [px, py, pz] = [Math.abs(x) / KNOT, (y - Y0) / KNOT, (z - Z0) / KNOT];
    if (px >= NX - 1 || py < 0 || py >= NY - 1 || pz < 0 || pz >= NZ - 1) return FAR;
    const [i, j, k] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
    const [fx, fy, fz] = [px - i, py - j, pz - k];
    const { at } = this;
    const v = (i * NY + j) * NZ + k;
    const [a, b, c, d] = [at[v]!, at[v + 1]!, at[v + NZ]!, at[v + NZ + 1]!];
    const w = v + NY * NZ;
    const [e, f, g, h] = [at[w]!, at[w + 1]!, at[w + NZ]!, at[w + NZ + 1]!];
    // Along x first, then y, then z.
    const [ae, bf, cg, dh] = [a + (e - a) * fx, b + (f - b) * fx, c + (g - c) * fx, d + (h - d) * fx];
    const [near, far] = [ae + (cg - ae) * fy, bf + (dh - bf) * fy];
    const gx = ((e - a) * (1 - fy) + (g - c) * fy) * (1 - fz) + ((f - b) * (1 - fy) + (h - d) * fy) * fz;
    const gy = (cg - ae) * (1 - fz) + (dh - bf) * fz;
    out.set(x < 0 ? -gx : gx, gy, far - near);
    return near + (far - near) * fz;
  }
}

/** The body told as columns, filled a triangle at a time. */
export class BodyColumns {
  private readonly half = new Float32Array(ROWS * (2 * DEEP + 1));

  private add(x: number, y: number, z: number): void {
    const [row, col] = [Math.round(y / CELL) + OVER, Math.round(z / CELL) + DEEP];
    if (row < 0 || row >= ROWS || col < 0 || col > 2 * DEEP) return;
    const at = row * (2 * DEEP + 1) + col;
    this.half[at] = Math.max(this.half[at]!, Math.abs(x));
  }

  /** A triangle by its corner and its two edges from there. */
  triangle(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
    const n = Math.ceil(Math.max(Math.abs(ay), Math.abs(az), Math.abs(by), Math.abs(bz), Math.abs(ay - by), Math.abs(az - bz)) / CELL) || 1;
    for (let i = 0; i <= n; i++) for (let k = 0; k <= n - i; k++) this.add(x + (ax * i + bx * k) / n, y + (ay * i + by * k) / n, z + (az * i + bz * k) / n);
  }

  /** Each column at least as wide as the narrower of the widest ones within `reach` before it and behind it, along z and then along y: the gaps left by the arm-holes and the open hems. */
  private close(): void {
    const long = 2 * DEEP + 1;
    for (const [step, count, other, across, reach] of [[1, long, long, ROWS, long], [long, ROWS, 1, long, HOLE]] as const)
      for (let line = 0; line < across; line++) {
        const was = Array.from({ length: count }, (_, i) => this.half[line * other + i * step]!);
        const most = (from: number, to: number): number => Math.max(0, ...was.slice(Math.max(0, from), to));
        for (let i = 0; i < count; i++) this.half[line * other + i * step] = Math.max(was[i]!, Math.min(most(i - reach, i), most(i + 1, i + 1 + reach)));
      }
  }

  /** The signed distances at the knots: a column is inside as far aside as it is wide. */
  distances(): Float32Array {
    this.close();
    (globalThis as any).__half = this.half;
    const out = new Float32Array(NX * NY * NZ);
    const round = Math.ceil(FAR / CELL);
    for (let j = 0; j < NY; j++)
      for (let k = 0; k < NZ; k++) {
        const [y, z] = [Y0 + j * KNOT, Z0 + k * KNOT];
        const [row, col] = [Math.round(y / CELL) + OVER, Math.round(z / CELL) + DEEP];
        for (let i = 0; i < NX; i++) {
          const x = i * KNOT;
          let [away, deep] = [FAR * FAR, FAR * FAR];
          for (let r = row - round; r <= row + round; r++)
            for (let c = col - round; c <= col + round; c++) {
              const half = r < 0 || r >= ROWS || c < 0 || c > 2 * DEEP ? 0 : this.half[r * (2 * DEEP + 1) + c]!;
              const dy = Math.max(0, Math.abs((r - OVER) * CELL - y) - CELL / 2);
              const dz = Math.max(0, Math.abs((c - DEEP) * CELL - z) - CELL / 2);
              const aside = x - half;
              const across = dy * dy + dz * dz;
              if (half > 0) away = Math.min(away, across + Math.max(0, aside) ** 2);
              deep = Math.min(deep, across + Math.min(0, aside) ** 2);
            }
          // A knot may lie on the edge between two columns.
          out[(i * NY + j) * NZ + k] = away > 1e-9 ? Math.sqrt(away) : -Math.sqrt(deep);
        }
      }
    return out;
  }
}
