import { HELD, type SheetSpec } from "./sheet-file";
import { length } from "./sheet-skin";

/** Bones as 12 numbers each: three columns of the turn, then the place. */
type Bones = Float64Array;

/** Air between a leg and the cloth it comes at (m), and the share of their way towards each other it takes up right at the leg in a sixtieth of a second. */
const AIR = 0.09;
const CUSHION = 0.4;
/** How much of that is not the cloth's own speed after it: with none it flew on before the leg, with all of it it trailed 2 cm behind the simulated cloth. */
const SOAK = 0.5;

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
  /** How hard the legs hold what is pressed on them, a share of the press. */
  grip: number;
  /** The way from a leg to a place, as `measure` left it. */
  private readonly off = new Float64Array(3);

  /** `numbers`: of each leg's own bone in `Bones`, and of the one it hangs on. */
  constructor(
    private readonly spec: Pick<SheetSpec, "legs" | "room" | "grip">,
    private readonly numbers: readonly (readonly [own: number, over: number])[],
    bones: number,
  ) {
    this.count = spec.legs.length;
    this.grip = spec.grip;
    this.bones = new Float64Array(bones * 12);
    this.was = new Float64Array(bones * 12);
    this.ends = new Float64Array(this.count * 6);
    this.thick = new Float64Array(this.count * 2);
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
        thick[l * 2 + e] = radius[e] + (bent.radius[e] - radius[e]) * bend;
      }
    });
  }

  /** Writes to `off` the way from leg `l` to a place, square to its bone, and gives how thick the leg is there. */
  private measure(l: number, x: number, y: number, z: number): number {
    const { ends, thick, off } = this;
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
    return thick[l * 2]! + (thick[l * 2 + 1]! - thick[l * 2]!) * t + this.spec.room;
  }

  /** Writes to `out` the way out of a leg for a place, and says whether it was inside. */
  pushOut(l: number, x: number, y: number, z: number, out: Float64Array): boolean {
    const reach = this.measure(l, x, y, z);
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
