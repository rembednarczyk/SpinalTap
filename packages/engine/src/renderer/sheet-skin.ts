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
/** How much longer than the cloth between its folds a coat's flap is at rest, a share: from it, by how much deeper they get where it is drawn together, and shallower where it is taut. */
const FULL = 0.12;
const DEEPER = [0.6, 1.7] as const;
/** The middle chain's own share of the cloth it hangs, and that of each beside it (`rounded_over` in `chains.py`). */
const MIDDLE = 0.75;

/** How far a picture's joint turns back round its chain to the way it looked on the hips, a share of the sine between the two (rad). */
const FACES = 0.6;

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
  /** Number of the spot's first coordinate in `off`. */
  readonly spot: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

type Three = readonly [number, number, number];

/** A line of spots down the sheet: the share of each chain in it, and where it is at rest in each row. */
interface Column {
  readonly shares: readonly number[];
  readonly at: (r: number) => Three;
}

export class SheetSkin {
  /** `FRAME` numbers a point, those of the joints written by `lay`. */
  readonly frames: Float64Array;
  readonly spots: readonly Spot[];
  /** How far each spot lies from the mean of its points, three numbers each. */
  readonly off: Float64Array;
  /** Where the turn of a loose sheet's hips is among the numbers of the bones; -1 when it holds itself. */
  hips = -1;
  private readonly parts: readonly Part[];
  /** The two ways of each joint's piece at rest, turned about: nine numbers for each point. */
  private readonly inverse: Float64Array;
  /** The axes of each joint's piece at rest, column by column: nine numbers for each point. */
  private readonly axes: Float64Array;
  /** The two ways themselves: six numbers for each point. */
  private readonly lain: Float64Array;
  private readonly rest: Float64Array;
  private readonly chains: number;
  private readonly rows: number;
  /** Whether the joints lie along the cloth, across, down and square to it, as a coat's round the hips do, not along the file's axes: then its folds go deeper and shallower. */
  private readonly along: boolean;

  constructor(spec: Pick<SheetSpec, "rest" | "bulge" | "loose">) {
    this.along = spec.loose !== undefined;
    this.chains = spec.rest.length;
    this.rows = spec.rest[0]!.length;
    this.rest = Float64Array.from(spec.rest.flat(2));
    this.frames = new Float64Array((this.rest.length / 3) * FRAME);
    this.inverse = new Float64Array(this.rest.length * 3);
    this.axes = new Float64Array(this.rest.length * 3);
    this.lain = new Float64Array(this.rest.length * 2);
    this.eachJoint((c, r) => {
      this.ways(this.rest, c, r);
      this.lain.set(WAYS.subarray(0, 6), (c * this.rows + r) * 6);
      invert(WAYS, this.inverse, (c * this.rows + r) * 9);
      if (this.along) this.lean((c * this.rows + r) * 9);
    });
    const made = this.columns(spec).flatMap(({ shares, at }) => {
      const out: ReturnType<SheetSkin["spot"]>[] = [];
      for (let r = HELD; r <= this.rows - 1; r += 0.5) out.push(this.spot(shares, r, at));
      return out;
    });
    this.spots = made.map((m) => m.spot);
    this.parts = made.flatMap((m, i) => m.parts.map((p) => ({ ...p, spot: i * 3 })));
    this.off = new Float64Array(made.length * 3);
  }

  /** The columns of spots: every chain, the middle between two, and the quarters, where a sheet that folds over the edge of a thigh would touch it unasked. */
  private columns({ rest, bulge }: Pick<SheetSpec, "rest" | "bulge">): Column[] {
    const only = (own: (c: number) => number): number[] => rest.map((_, c) => own(c));
    const chains = rest.map((chain, c): Column => {
      const inner = c > 0 && c + 1 < rest.length;
      return { shares: only((k) => (inner ? (k === c ? MIDDLE : Math.abs(k - c) === 1 ? (1 - MIDDLE) / 2 : 0) : k === c ? 1 : 0)), at: (r) => chain[r]! };
    });
    /** Half way between two columns, `out` of the bulge before the line. */
    const between = (a: Column, b: Column, c: number, out: number): Column => ({
      shares: a.shares.map((v, k) => (v + b.shares[k]!) / 2),
      at: (r) => [0, 1, 2].map((k) => (a.at(r)[k]! + b.at(r)[k]!) / 2 + bulge[c]![r]![k]! * out) as unknown as Three,
    });
    const middles = bulge.map((_, c) => ({ ...between(chains[c]!, chains[c + 1]!, c, 1), shares: only((k) => (k === c || k === c + 1 ? 0.5 : 0)) }));
    return [...chains, ...middles.flatMap((m, c) => [between(chains[c]!, m, c, 0.25), m, between(m, chains[c + 1]!, c, 0.25)])];
  }

  private spot(shares: readonly number[], r: number, at: (r: number) => Three): { spot: Spot; parts: Omit<Part, "spot">[] } {
    const { rows, rest } = this;
    const [low, high] = [Math.floor(r), Math.ceil(r)];
    const [p, q] = [at(low), at(high)];
    const place = [0, 1, 2].map((k) => (p[k]! + q[k]!) / 2);
    const [points, carried]: [number[], number[]] = [[], []];
    const parts: Omit<Part, "spot">[] = [];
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
        const off = [place[0]! - rest[point]!, place[1]! - rest[point + 1]!, place[2]! - rest[point + 2]!];
        const [x, y, z] = this.along ? [0, 3, 6].map((k) => off.reduce((sum, v, j) => sum + v * this.axes[point * 3 + k + j]!, 0)) as [number, number, number] : (off as [number, number, number]);
        parts.push({ share: joints.length === 1 ? share : share / 2, frame: (c * rows + j) * FRAME, point, x, y, z });
      }
    });
    return { spot: { points, shares: carried, pull: 1 / carried.reduce((sum, s) => sum + s * s, 0) }, parts };
  }

  /** Turns the numbers of `inverse` from `o` on to the joint's own axes (`coatchains.axes`), and keeps these. */
  private lean(o: number): void {
    const own = this.inverse.slice(o, o + 9);
    const down = length(WAYS[3]!, WAYS[4]!, WAYS[5]!) || 1;
    const [x, y, z] = [WAYS[3]! / down, WAYS[4]! / down, WAYS[5]! / down];
    const [u, v, w] = [WAYS[6]!, WAYS[7]!, WAYS[8]!];
    this.axes.set([y * w - z * v, z * u - x * w, x * v - y * u, x, y, z, u, v, w], o);
    for (let q = 0; q < 9; q++) this.inverse[o + q] = [0, 1, 2].reduce((sum, j) => sum + this.axes[o + Math.floor(q / 3) * 3 + j]! * own[j * 3 + (q % 3)]!, 0);
  }

  private eachJoint(each: (c: number, r: number) => void): void {
    for (let c = 0; c < this.chains; c++) for (let r = HELD - 1; r + 1 < this.rows; r++) each(c, r);
  }

  /** Writes to `out` the way across the cloth at joint `n` now, a metre long, and gives how far (x, y, z) went that way at rest. */
  across(n: number, x: number, y: number, z: number, out: Float64Array): number {
    const { axes, frames } = this;
    for (let k = 0; k < 3; k++) out[k] = frames[n * FRAME + k]!;
    return axes[n * 9]! * x + axes[n * 9 + 1]! * y + axes[n * 9 + 2]! * z;
  }

  /**
   * The frame of joint `n` as the picture has it: turned back round its chain some of the way to where its cloth looked on the hips, whose turn is at `hips` in `bones`. The chains share the cloth
   * between them evenly, so it stays where it lay and only its light turns: of a flap down the side of a seated man's thigh the light at the outline filled all one sees of it from the front.
   */
  faced(n: number, bones: ArrayLike<number>): Float64Array {
    const { axes, frames: f, hips: o } = this;
    const i = n * FRAME;
    let sine = 0;
    for (let k = 0; k < 3; k++) sine += (bones[o + k]! * axes[n * 9 + 6]! + bones[o + 3 + k]! * axes[n * 9 + 7]! + bones[o + 6 + k]! * axes[n * 9 + 8]!) * f[i + k]!;
    const [cos, sin] = [Math.cos(FACES * sine), Math.sin(FACES * sine)];
    for (let k = 0; k < 3; k++) {
      FACED[k] = f[i + k]! * cos - f[i + 6 + k]! * sin;
      FACED[3 + k] = f[i + 3 + k]!;
      FACED[6 + k] = f[i + 6 + k]! * cos + f[i + k]! * sin;
    }
    return FACED;
  }

  /** The angle by which the cloth of joint `n`, as `faced` left it, is folded out from how it hung on the hips (rad). */
  folded(n: number, bones: ArrayLike<number>): number {
    const { axes, hips: o } = this;
    let [sine, cos] = [0, 0];
    for (let k = 0; k < 3; k++) {
      const out = bones[o + k]! * axes[n * 9 + 6]! + bones[o + 3 + k]! * axes[n * 9 + 7]! + bones[o + 6 + k]! * axes[n * 9 + 8]!;
      sine += out * FACED[3 + k]!;
      cos += out * FACED[6 + k]!;
    }
    return Math.atan2(sine, cos);
  }

  /** Lays the frames and the spots as the chains' `points` lie. */
  lay(points: Float64Array): void {
    this.eachJoint((c, r) => this.frameAt(points, c, r));
    const { frames: f, off, spots, parts } = this;
    off.fill(0);
    for (let n = 0; n < parts.length; n++) {
      const { share, frame: o, point: p, spot: i } = parts[n]!;
      const u = parts[n]!.x * f[o + 9]!;
      const v = parts[n]!.y * f[o + 10]!;
      const w = parts[n]!.z * f[o + 11]!;
      off[i]! += share * (points[p]! + f[o]! * u + f[o + 3]! * v + f[o + 6]! * w);
      off[i + 1]! += share * (points[p + 1]! + f[o + 1]! * u + f[o + 4]! * v + f[o + 7]! * w);
      off[i + 2]! += share * (points[p + 2]! + f[o + 2]! * u + f[o + 5]! * v + f[o + 8]! * w);
    }
    for (let i = 0; i < spots.length; i++) {
      const { points: own, shares } = spots[i]!;
      for (let k = 0; k < own.length; k++) {
        const p = own[k]!;
        const share = shares[k]!;
        off[i * 3]! -= share * points[p]!;
        off[i * 3 + 1]! -= share * points[p + 1]!;
        off[i * 3 + 2]! -= share * points[p + 2]!;
      }
    }
  }

  /** Writes to `WAYS` the piece's own way across and down, and a metre square to both. */
  private ways(p: Float64Array, c: number, r: number): void {
    const side = this.rows * 3;
    const at = c * side + r * 3;
    const i = c > 0 ? at - side : at;
    const j = c + 1 < this.chains ? at + side : at;
    for (let k = 0; k < 3; k++) {
      WAYS[k] = (p[j + k]! - p[i + k]! + p[j + 3 + k]! - p[i + 3 + k]!) / 2;
      WAYS[3 + k] = p[at + 3 + k]! - p[at + k]!;
    }
    square(WAYS);
  }

  /**
   * The cloth's own x and y (of a coat its ways across and down) go where the two ways took them. Where it is drawn aslant the two are no longer square, and a frame is: each gives way by half,
   * so neither the edge of the cloth nor its folds stand off.
   */
  private frameAt(points: Float64Array, c: number, r: number): void {
    const { lain, rows, inverse, frames: f } = this;
    const at = (c * rows + r) * 3;
    const m = at * 3;
    const b = at * 2;
    this.ways(points, c, r);
    turnTo(lain[b + 3]!, lain[b + 4]!, lain[b + 5]!, WAYS[3]!, WAYS[4]!, WAYS[5]!, TURN);
    for (let k = 0; k < 3; k++) WAYS[k] = (WAYS[k]! + SURE * (TURN[k]! * lain[b]! + TURN[k + 3]! * lain[b + 1]! + TURN[k + 6]! * lain[b + 2]!)) / (1 + SURE);
    square(WAYS);
    for (let k = 0; k < 3; k++) {
      X[k] = WAYS[k]! * inverse[m]! + WAYS[3 + k]! * inverse[m + 1]! + WAYS[6 + k]! * inverse[m + 2]!;
      Y[k] = WAYS[k]! * inverse[m + 3]! + WAYS[3 + k]! * inverse[m + 4]! + WAYS[6 + k]! * inverse[m + 5]!;
    }
    const wide = length(X[0]!, X[1]!, X[2]!) || 1;
    const long = length(Y[0]!, Y[1]!, Y[2]!) || 1;
    let cos = 0;
    for (let k = 0; k < 3; k++) cos += (X[k]! / wide) * (Y[k]! / long);
    cos = Math.max(-0.999, Math.min(0.999, cos));
    // The sum and the difference of two directions stand square to each other.
    const sum = 0.5 / Math.sqrt(1 + cos);
    const less = 0.5 / Math.sqrt(1 - cos);
    const o = (c * rows + r) * FRAME;
    for (let k = 0; k < 3; k++) {
      const x = X[k]! / wide;
      const y = Y[k]! / long;
      f[o + k] = (x + y) * sum + (x - y) * less;
      f[o + 3 + k] = (x + y) * sum - (x - y) * less;
    }
    f[o + 6] = f[o + 1]! * f[o + 5]! - f[o + 2]! * f[o + 4]!;
    f[o + 7] = f[o + 2]! * f[o + 3]! - f[o]! * f[o + 5]!;
    f[o + 8] = f[o]! * f[o + 4]! - f[o + 1]! * f[o + 3]!;
    f[o + 9] = wide;
    f[o + 10] = long;
    f[o + 11] = this.along ? Math.min(DEEPER[1], Math.max(DEEPER[0], Math.sqrt(Math.max(0, 1 + (1 - wide) / FULL)))) : 1;
  }
}

/** As `Math.hypot`, which takes several times as long: these are worked out some thousand times a picture. */
export const length = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

const WAYS = new Float64Array(9);
const FACED = new Float64Array(9);
const TURN = new Float64Array(9);
const X = new Float64Array(3);
const Y = new Float64Array(3);

/** The third column of `m`: a metre square to the first two. */
const square = (m: Float64Array): void => {
  const x = m[1]! * m[5]! - m[2]! * m[4]!;
  const y = m[2]! * m[3]! - m[0]! * m[5]!;
  const z = m[0]! * m[4]! - m[1]! * m[3]!;
  const long = length(x, y, z) || 1;
  m[6] = x / long;
  m[7] = y / long;
  m[8] = z / long;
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
  const x = (ay * bz - az * by) / long;
  const y = (az * bx - ax * bz) / long;
  const z = (ax * by - ay * bx) / long;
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
