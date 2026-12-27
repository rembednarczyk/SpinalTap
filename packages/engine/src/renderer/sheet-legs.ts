import { HELD, type SheetSpec } from "./sheet-file";
import { length } from "./sheet-skin";

/** Bones as 12 numbers each: three columns of the turn, then the place. */
type Bones = Float64Array;

/** Air between a leg and the cloth it comes at (m), and the share of their way towards each other it takes up right at the leg in a sixtieth of a second. */
const AIR = 0.09;
const CUSHION = 0.4;
/** How much of that is not the cloth's own speed after it: with none it flew on before the leg, with all of it it trailed 2 cm behind the simulated cloth. */
const SOAK = 0.5;
/** How square both thighs stand to the hips when he begins to sit and when he sits, and how far under its place the seat is at first (m). */
const SITS = [0.45, 0.8] as const;
const RISES = 0.25;
/** The same of one thigh that is raised alone, when the flap begins to lie on it and when it lies: a runner's comes up to the first. */
const RAISED = [0.7, 0.95] as const;
/** The most the seat lifts a point in a pass (m), and how far ahead of the hips it leaves it. */
const UP = 0.02;
const UNDER_THIGH = 0;
/** How much faster than up his weight draws the tail forward: slack, it stood off behind him in a bag. */
const DRAWN = 2;
/** How far over the seat (m) the thighs' cones let the cloth be. */
const PRESSED = 0.04;

/**
 * The legs a loose sheet lies on (ADR-0132 E3f): a cone about each thigh and shin, as thick as the trousers there, and flatter when it is bent.
 * They put out what sinks into them, and what lies on them goes with them.
 */
export class SheetLegs {
  readonly count: number;
  /** The bones now and a step ago, within a picture. */
  readonly bones: Bones;
  readonly was: Bones;
  /** Six numbers a leg, its ends now, and how thick it is at either. */
  private readonly ends: Float64Array;
  private readonly thick: Float64Array;
  /** How far each leg stands out from the bone it hangs on, 0..1. */
  private readonly bend: Float64Array;
  /** Which of the legs are the thighs; what is under them (`sit`): the middle of the hips, the ways down and ahead, the level; how much he sits, 0..1. */
  private readonly thighs: readonly number[];
  readonly shins: readonly number[];
  private readonly seat = new Float64Array(10);
  seated = 0;
  /** How hard the legs hold what is pressed on them, a share of the press. */
  grip: number;
  /** The way from a leg to a place, as `measure` left it. */
  private readonly off = new Float64Array(3);

  /** `numbers`: of each leg's own bone in `Bones`, and of the one it hangs on. */
  constructor(
    private readonly spec: Pick<SheetSpec, "legs" | "room" | "grip" | "loose">,
    private readonly numbers: readonly (readonly [own: number, over: number])[],
    bones: number,
  ) {
    this.count = spec.legs.length;
    this.grip = spec.grip;
    this.bones = new Float64Array(bones * 12);
    this.was = new Float64Array(bones * 12);
    this.ends = new Float64Array(this.count * 6);
    this.thick = new Float64Array(this.count * 2);
    this.bend = new Float64Array(this.count);
    this.shins = spec.legs.flatMap((l, n) => (l.bone.endsWith("LowerLeg") ? [n] : []));
    this.thighs = spec.legs.flatMap((l, n) => (l.bone.endsWith("UpperLeg") ? [n] : []));
  }

  /** Finds the seat under him where the bones are now: only one whose both thighs are raised sits. */
  sit(down: ArrayLike<number>): void {
    this.seated = 0;
    const loose = this.spec.loose;
    if (!loose || this.thighs.length !== 2) return;
    const { bones, seat, ends } = this;
    const [i, j] = this.thighs as [number, number];
    const share = Math.min(1, (Math.min(this.bend[i]!, this.bend[j]!) - SITS[0]) / (SITS[1] - SITS[0]));
    if (share <= 0) return;
    this.seated = share;
    const [a, b] = [this.numbers[i]![0] * 12 + 9, this.numbers[j]![0] * 12 + 9];
    let level = 0;
    let along = 0;
    for (let k = 0; k < 3; k++) {
      const mid = (bones[a + k]! + bones[b + k]!) / 2;
      const way = ends[i * 6 + 3 + k]! - ends[i * 6 + k]! + ends[j * 6 + 3 + k]! - ends[j * 6 + k]!;
      seat[k] = mid;
      seat[3 + k] = down[k]!;
      seat[6 + k] = way;
      level += mid * down[k]!;
      along += way * down[k]!;
    }
    seat[9] = level + loose.seat + (1 - share) * RISES;
    let long = 0;
    for (let k = 0; k < 3; k++) {
      seat[6 + k]! -= along * down[k]!;
      long += seat[6 + k]! * seat[6 + k]!;
    }
    for (let k = 0; k < 3; k++) seat[6 + k]! /= Math.sqrt(long) || 1;
  }

  /** How much the thigh on the sheet's own side is raised without the other one, 0..1: a crouch, not a stride nor a seat. */
  alone(): number {
    const [own, other] = this.thighs;
    if (own === undefined || other === undefined) return 0;
    const share = Math.min(1, Math.max(0, (this.bend[own]! - RAISED[0]) / (RAISED[1] - RAISED[0])));
    return share * share * (3 - 2 * share) * (1 - this.seated);
  }

  /** How far the thigh on the sheet's own side goes up for each metre of it; `up`: the number of the way up in `bones`. */
  rise(up: number): number {
    const { ends, bones } = this;
    const e = (this.thighs[0] ?? 0) * 6;
    const way = [ends[e + 3]! - ends[e]!, ends[e + 4]! - ends[e + 1]!, ends[e + 5]! - ends[e + 2]!];
    return Math.max(0, (way[0]! * bones[up]! + way[1]! * bones[up + 1]! + way[2]! * bones[up + 2]!) / (length(way[0]!, way[1]!, way[2]!) || 1));
  }

  /** How much a thigh's cone holds a place of the tail out, 0..1: near the seat his weight, not the thigh's round, says how the cloth lies. */
  over(x: number, y: number, z: number): number {
    const { seat } = this;
    return Math.min(1, Math.max(0, (seat[9]! - x * seat[3]! - y * seat[4]! - z * seat[5]!) / PRESSED - 1));
  }

  /**
   * One who sits has the tail of his coat under him: what hangs behind him, from the number `tail` on, is taken up onto the seat and forward under the
   * thighs. What he sits on is not known, and a tail that hung on went through a chair or a bench.
   */
  carry(points: Float64Array, before: Float64Array, side: number, tail: number): void {
    if (this.seated === 0) return;
    const { seat } = this;
    for (let i = tail; i < points.length; i += 3) {
      if (i % side < HELD * 3) continue;
      let deep = -seat[9]!;
      let ahead = 0;
      for (let k = 0; k < 3; k++) {
        deep += points[i + k]! * seat[3 + k]!;
        ahead += (points[i + k]! - seat[k]!) * seat[6 + k]!;
      }
      if (deep <= 0) continue;
      const on = Math.min(deep, UP) * this.seated;
      const forth = Math.min(on * DRAWN, Math.max(0, UNDER_THIGH - ahead));
      for (let k = 0; k < 3; k++) {
        const by = seat[6 + k]! * forth - seat[3 + k]! * on;
        points[i + k]! += by;
        before[i + k]! += by;
      }
    }
  }

  /** Puts the legs where the bones are now. */
  place(): void {
    const { bones, ends, thick } = this;
    this.spec.legs.forEach(({ from, to, radius, bent }, l) => {
      const [own, over] = this.numbers[l]!;
      const [b, o] = [own * 12, over * 12];
      const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      let straight = 0;
      for (let k = 0; k < 3; k++) straight += (bones[b + k]! * x + bones[b + 3 + k]! * y + bones[b + 6 + k]! * z) * (bones[o + k]! * x + bones[o + 3 + k]! * y + bones[o + 6 + k]! * z);
      // How far it stands out from the bone it hangs on: 0 as in the file's own pose, 1 square to it.
      const bend = Math.min(1, 1 - straight / (x * x + y * y + z * z));
      for (const e of [0, 1] as const) {
        const [p, q] = e === 0 ? [from, bent.from] : [to, bent.to];
        const at = (k: 0 | 1 | 2): number => p[k] + (q[k] - p[k]) * bend;
        for (let k = 0; k < 3; k++) ends[l * 6 + e * 3 + k] = bones[b + k]! * at(0) + bones[b + 3 + k]! * at(1) + bones[b + 6 + k]! * at(2) + bones[b + 9 + k]!;
        this.bend[l] = bend;
        thick[l * 2 + e] = radius[e] + (bent.radius[e] - radius[e]) * bend;
      }
    });
  }

  /** Writes to `off` the way from leg `l` to a place, square to its bone, and gives how thick the leg is there. */
  private measure(l: number, x: number, y: number, z: number, whole = 1): number {
    const { ends, thick, off, bend } = this;
    const e = l * 6;
    const ax = ends[e]!;
    const ay = ends[e + 1]!;
    const az = ends[e + 2]!;
    const dx = ends[e + 3]! - ax;
    const dy = ends[e + 4]! - ay;
    const dz = ends[e + 5]! - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    off[0] = x - ax - dx * t;
    off[1] = y - ay - dy * t;
    off[2] = z - az - dz * t;
    return (thick[l * 2]! + (thick[l * 2 + 1]! - thick[l * 2]!) * t) * (1 + (whole - 1) * bend[l]!) + this.spec.room;
  }

  /** Writes to `out` the way out of a leg for a place, and says whether it was inside; `whole`: how many times thicker the leg is when it is bent square. */
  pushOut(l: number, x: number, y: number, z: number, out: Float64Array, whole = 1): boolean {
    const reach = this.measure(l, x, y, z, whole);
    const ox = this.off[0]!;
    const oy = this.off[1]!;
    const oz = this.off[2]!;
    const d2 = ox * ox + oy * oy + oz * oz;
    if (d2 >= reach * reach || d2 < 1e-12) return false;
    const by = reach / Math.sqrt(d2) - 1;
    out[0] = ox * by;
    out[1] = oy * by;
    out[2] = oz * by;
    return true;
  }

  /** Writes to `out` how far the bone of leg `l` took a place at (x, y, z) in this step. */
  private carried(l: number, x: number, y: number, z: number, out: Float64Array): void {
    const { bones: now, was } = this;
    const b = this.numbers[l]![0] * 12;
    const px = x - now[b + 9]!;
    const py = y - now[b + 10]!;
    const pz = z - now[b + 11]!;
    // The place in the bone's frame.
    const u = now[b]! * px + now[b + 1]! * py + now[b + 2]! * pz;
    const v = now[b + 3]! * px + now[b + 4]! * py + now[b + 5]! * pz;
    const w = now[b + 6]! * px + now[b + 7]! * py + now[b + 8]! * pz;
    for (let k = 0; k < 3; k++) out[k] = (now[b + k]! - was[b + k]!) * u + (now[b + 3 + k]! - was[b + 3 + k]!) * v + (now[b + 6 + k]! - was[b + 6 + k]!) * w + now[b + 9 + k]! - was[b + 9 + k]!;
  }

  /**
   * The air between the legs and the points that hang gives way slowly: the nearer the two come to each other, the more of that way, up to `CUSHION`, a
   * point goes ahead of the leg. Without it a running thigh hit the hanging sheet and threw it on in one step. `side`: numbers a chain.
   */
  cushion(points: Float64Array, before: Float64Array, side: number): void {
    for (let l = 0; l < this.count; l++) for (let i = 0; i < points.length; i += 3) if (i % side >= HELD * 3) this.ahead(l, points, before, i);
  }

  private ahead(l: number, points: Float64Array, before: Float64Array, i: number): void {
    const x = points[i]!;
    const y = points[i + 1]!;
    const z = points[i + 2]!;
    const reach = this.measure(l, x, y, z);
    const ox = this.off[0]!;
    const oy = this.off[1]!;
    const oz = this.off[2]!;
    const far = length(ox, oy, oz) || 1;
    const gap = Math.max(0, far - reach);
    if (gap >= AIR) return;
    this.carried(l, x, y, z, WENT);
    const near = ((WENT[0]! - x + before[i]!) * ox + (WENT[1]! - y + before[i + 1]!) * oy + (WENT[2]! - z + before[i + 2]!) * oz) / far;
    if (near <= 0) return;
    const by = (near * CUSHION * (1 - gap / AIR)) / far;
    for (let k = 0; k < 3; k++) {
      points[i + k]! += this.off[k]! * by;
      before[i + k]! += this.off[k]! * by * SOAK;
    }
  }

  /**
   * A place at (x, y, z) that came the way `came` in this step goes the way `out` out of leg `l`: takes from `out` its slide over the leg, as much of it as
   * the cloth's friction holds where it is pressed on so hard.
   */
  hold(l: number, x: number, y: number, z: number, came: Float64Array, out: Float64Array): void {
    const ox = out[0]!;
    const oy = out[1]!;
    const oz = out[2]!;
    const press = length(ox, oy, oz) || 1;
    this.carried(l, x + ox, y + oy, z + oz, WENT);
    const sx = came[0]! + ox - WENT[0]!;
    const sy = came[1]! + oy - WENT[1]!;
    const sz = came[2]! + oz - WENT[2]!;
    const off = (sx * ox + sy * oy + sz * oz) / (press * press);
    const tx = sx - ox * off;
    const ty = sy - oy * off;
    const tz = sz - oz * off;
    const share = Math.min(1, (this.grip * press) / (length(tx, ty, tz) || 1));
    out[0] = ox - tx * share;
    out[1] = oy - ty * share;
    out[2] = oz - tz * share;
  }
}

const WENT = new Float64Array(3);
