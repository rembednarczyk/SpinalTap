import { HELD, type SheetSpec } from "./sheet-file";

/**
 * How the cloth between the chains of a loose sheet lies (ADR-0132 E3f), numbers only: a frame at every joint, turned and drawn together as the chain goes down
 * there and as its neighbours lie across, and the places of the sheet that are asked whether a leg is in the way. By the chain's own way alone two neighbours
 * turned each its own way, and the hem between them stood in teeth.
 */

/** The share of the chain's own turn in the way across: two chains that meet leave no way across of their own. */
const SURE = 0.1;
/** Numbers of a frame: three columns of the turn, then how much of its size at rest is left along each. */
export const FRAME = 12;
/** The middle chain's own share of the cloth it hangs, and that of each beside it (`rounded_over` in `chains.py`). */
const MIDDLE = 0.75;

/** A place of the sheet: the shares of the points that carry it. */
export interface Spot {
  /** Numbers of the points' first coordinates, those that hang, and their shares. */
  readonly points: readonly number[];
  readonly shares: readonly number[];
  /** What a way of the whole spot asks of a point, times its share. */
  readonly pull: number;
}

/** A joint's part in a spot: its share, the joint, its point, and the spot from there at rest. */
interface Part {
  readonly share: number;
  readonly frame: number;
  readonly point: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

type Three = readonly [number, number, number];

export class SheetSkin {
  /** `FRAME` numbers a point, those of the joints written by `lay`. */
  readonly frames: Float64Array;
  readonly spots: readonly Spot[];
  /** How far each spot lies from the mean of its points, three numbers each. */
  readonly off: Float64Array;
  private readonly parts: readonly (readonly Part[])[];
  /** The two ways of each joint's piece at rest, turned about: nine numbers for each point. */
  private readonly inverse: Float64Array;
  private readonly rest: Float64Array;
  private readonly chains: number;
  private readonly rows: number;

  constructor(spec: Pick<SheetSpec, "rest" | "bulge">) {
    this.chains = spec.rest.length;
    this.rows = spec.rest[0]!.length;
    this.rest = Float64Array.from(spec.rest.flat(2));
    this.frames = new Float64Array((this.rest.length / 3) * FRAME);
    this.inverse = new Float64Array(this.rest.length * 3);
    this.eachJoint((c, r) => {
      this.ways(this.rest, c, r);
      invert(WAYS, this.inverse, (c * this.rows + r) * 9);
    });
    const made = this.columns(spec).flatMap(({ shares, at }) => {
      const out: { spot: Spot; parts: Part[] }[] = [];
      for (let r = HELD; r <= this.rows - 1; r += 0.5) out.push(this.spot(shares, r, at));
      return out;
    });
    this.spots = made.map((m) => m.spot);
    this.parts = made.map((m) => m.parts);
    this.off = new Float64Array(made.length * 3);
  }

  /** The columns of spots: every chain, and the middle between two. */
  private columns(spec: Pick<SheetSpec, "rest" | "bulge">): { shares: readonly number[]; at: (r: number) => Three }[] {
    const { rest, bulge } = spec;
    const only = (own: (c: number) => number): number[] => rest.map((_, c) => own(c));
    const chains = rest.map((chain, c) => {
      const inner = c > 0 && c + 1 < rest.length;
      return { shares: only((k) => (inner ? (k === c ? MIDDLE : Math.abs(k - c) === 1 ? (1 - MIDDLE) / 2 : 0) : k === c ? 1 : 0)), at: (r: number): Three => chain[r]! };
    });
    const between = bulge.map((out, c) => ({
      shares: only((k) => (k === c || k === c + 1 ? 0.5 : 0)),
      at: (r: number): Three => [0, 1, 2].map((k) => (rest[c]![r]![k]! + rest[c + 1]![r]![k]!) / 2 + out[r]![k]!) as unknown as Three,
    }));
    return [...chains, ...between];
  }

  private spot(shares: readonly number[], r: number, at: (r: number) => Three): { spot: Spot; parts: Part[] } {
    const { rows, rest } = this;
    const [low, high] = [Math.floor(r), Math.ceil(r)];
    const [p, q] = [at(low), at(high)];
    const place = [0, 1, 2].map((k) => (p[k]! + q[k]!) / 2);
    const [points, carried]: [number[], number[]] = [[], []];
    const parts: Part[] = [];
    // A joint carries the cloth from its own point to the next; about a point the two that meet there have it by halves (`shares` in `chains.py`).
    const down = Math.min(rows - 2, Math.max(HELD - 1, r - 0.5));
    const joints = [...new Set([Math.floor(down), Math.ceil(down)])];
    shares.forEach((share, c) => {
      if (share === 0) return;
      for (const row of new Set([low, high])) {
        points.push((c * rows + row) * 3);
        carried.push(low === high ? share : share / 2);
      }
      for (const j of joints) {
        const point = (c * rows + j) * 3;
        const [x, y, z] = [place[0]! - rest[point]!, place[1]! - rest[point + 1]!, place[2]! - rest[point + 2]!];
        parts.push({ share: joints.length === 1 ? share : share / 2, frame: (c * rows + j) * FRAME, point, x, y, z });
      }
    });
    return { spot: { points, shares: carried, pull: 1 / carried.reduce((sum, s) => sum + s * s, 0) }, parts };
  }

  private eachJoint(each: (c: number, r: number) => void): void {
    for (let c = 0; c < this.chains; c++) for (let r = HELD - 1; r + 1 < this.rows; r++) each(c, r);
  }

  /** Lays the frames and the spots as the chains' `points` lie. */
  lay(points: Float64Array): void {
    this.eachJoint((c, r) => this.frameAt(points, c, r));
    const { frames: f, off, spots, parts } = this;
    for (let i = 0; i < spots.length; i++) {
      let [x, y, z] = [0, 0, 0];
      for (const p of parts[i]!) {
        const o = p.frame;
        const [u, v, w] = [p.x * f[o + 9]!, p.y * f[o + 10]!, p.z * f[o + 11]!];
        x += p.share * (points[p.point]! + f[o]! * u + f[o + 3]! * v + f[o + 6]! * w);
        y += p.share * (points[p.point + 1]! + f[o + 1]! * u + f[o + 4]! * v + f[o + 7]! * w);
        z += p.share * (points[p.point + 2]! + f[o + 2]! * u + f[o + 5]! * v + f[o + 8]! * w);
      }
      const { points: own, shares } = spots[i]!;
      for (let k = 0; k < own.length; k++) {
        x -= shares[k]! * points[own[k]!]!;
        y -= shares[k]! * points[own[k]! + 1]!;
        z -= shares[k]! * points[own[k]! + 2]!;
      }
      [off[i * 3], off[i * 3 + 1], off[i * 3 + 2]] = [x, y, z];
    }
  }

  /** Writes to `WAYS` the piece's own way across and down, and a metre square to both. */
  private ways(p: Float64Array, c: number, r: number): void {
    const side = this.rows * 3;
    const at = c * side + r * 3;
    const [i, j] = [c > 0 ? at - side : at, c + 1 < this.chains ? at + side : at];
    for (let k = 0; k < 3; k++) {
      WAYS[k] = (p[j + k]! - p[i + k]! + p[j + 3 + k]! - p[i + 3 + k]!) / 2;
      WAYS[3 + k] = p[at + 3 + k]! - p[at + k]!;
    }
    square(WAYS);
  }

  /**
   * The cloth's own x and y go where the two ways took them. Where it is drawn aslant the two are no longer square, and a frame is: each gives way by half,
   * so neither the edge of the cloth nor its folds stand off.
   */
  private frameAt(points: Float64Array, c: number, r: number): void {
    const { rest, rows, inverse, frames: f } = this;
    const at = (c * rows + r) * 3;
    const m = at * 3;
    this.ways(rest, c, r);
    const [ax, ay, az] = [WAYS[0]!, WAYS[1]!, WAYS[2]!];
    const [bx, by, bz] = [WAYS[3]!, WAYS[4]!, WAYS[5]!];
    this.ways(points, c, r);
    turnTo(bx, by, bz, WAYS[3]!, WAYS[4]!, WAYS[5]!, TURN);
    for (let k = 0; k < 3; k++) WAYS[k] = (WAYS[k]! + SURE * (TURN[k]! * ax + TURN[k + 3]! * ay + TURN[k + 6]! * az)) / (1 + SURE);
    square(WAYS);
    for (let k = 0; k < 3; k++) {
      X[k] = WAYS[k]! * inverse[m]! + WAYS[3 + k]! * inverse[m + 1]! + WAYS[6 + k]! * inverse[m + 2]!;
      Y[k] = WAYS[k]! * inverse[m + 3]! + WAYS[3 + k]! * inverse[m + 4]! + WAYS[6 + k]! * inverse[m + 5]!;
    }
    const [wide, long] = [Math.hypot(X[0]!, X[1]!, X[2]!) || 1, Math.hypot(Y[0]!, Y[1]!, Y[2]!) || 1];
    let cos = 0;
    for (let k = 0; k < 3; k++) cos += (X[k]! / wide) * (Y[k]! / long);
    cos = Math.max(-0.999, Math.min(0.999, cos));
    // The sum and the difference of two directions stand square to each other.
    const [sum, less] = [0.5 / Math.sqrt(1 + cos), 0.5 / Math.sqrt(1 - cos)];
    const o = (c * rows + r) * FRAME;
    for (let k = 0; k < 3; k++) {
      const [x, y] = [X[k]! / wide, Y[k]! / long];
      const [a, b] = [(x + y) * sum, (x - y) * less];
      f[o + k] = a + b;
      f[o + 3 + k] = a - b;
    }
    f[o + 6] = f[o + 1]! * f[o + 5]! - f[o + 2]! * f[o + 4]!;
    f[o + 7] = f[o + 2]! * f[o + 3]! - f[o]! * f[o + 5]!;
    f[o + 8] = f[o]! * f[o + 4]! - f[o + 1]! * f[o + 3]!;
    [f[o + 9], f[o + 10], f[o + 11]] = [wide, long, 1];
  }
}

const WAYS = new Float64Array(9);
const TURN = new Float64Array(9);
const X = new Float64Array(3);
const Y = new Float64Array(3);

/** The third column of `m`: a metre square to the first two. */
const square = (m: Float64Array): void => {
  const [x, y, z] = [m[1]! * m[5]! - m[2]! * m[4]!, m[2]! * m[3]! - m[0]! * m[5]!, m[0]! * m[4]! - m[1]! * m[3]!];
  const long = Math.hypot(x, y, z) || 1;
  [m[6], m[7], m[8]] = [x / long, y / long, z / long];
};

/** The inverse of the matrix with the columns `m`, column by column from `o` on. */
const invert = (m: Float64Array, out: Float64Array, o: number): void => {
  const cross = (i: number, j: number, k: number): number => m[i + ((k + 1) % 3)]! * m[j + ((k + 2) % 3)]! - m[i + ((k + 2) % 3)]! * m[j + ((k + 1) % 3)]!;
  const size = [0, 1, 2].reduce((sum, k) => sum + m[k]! * cross(3, 6, k), 0);
  for (let k = 0; k < 3; k++) {
    out[o + k * 3] = cross(3, 6, k) / size;
    out[o + k * 3 + 1] = cross(6, 0, k) / size;
    out[o + k * 3 + 2] = cross(0, 3, k) / size;
  }
};

/** The shortest turn from one direction to another, as the columns of a 3 x 3 matrix; none for two that face away. */
export const turnTo = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array): void => {
  const long = Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz)) || 1;
  const c = (ax * bx + ay * by + az * bz) / long;
  const [x, y, z] = [(ay * bz - az * by) / long, (az * bx - ax * bz) / long, (ax * by - ay * bx) / long];
  const f = c > -0.9999 ? 1 / (1 + c) : 0;
  out[0] = c + x * x * f;
  out[1] = x * y * f + z;
  out[2] = x * z * f - y;
  out[3] = x * y * f - z;
  out[4] = c + y * y * f;
  out[5] = y * z * f + x;
  out[6] = x * z * f + y;
  out[7] = y * z * f - x;
  out[8] = c + z * z * f;
};
