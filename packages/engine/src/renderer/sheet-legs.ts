import type { SheetSpec } from "./sheet-file";

/** Bones as 12 numbers each: three columns of the turn, then the place. */
type Bones = Float64Array;

/**
 * The legs a loose sheet lies on (ADR-0132 E3f): a cone about each thigh and shin, as thick as the trousers there, and thinner over the bone when it is bent.
 * They put out what sinks into them, and what lies on them goes with them.
 */
export class SheetLegs {
  readonly count: number;
  /** How much further one thigh stands out from the hips than the other: 0 on a stand and in a seat, near 1 on one knee. */
  apart = 0;
  /** The bones now and a step ago, within a picture. */
  readonly bones: Bones;
  readonly was: Bones;
  /** Six numbers a leg, its ends now, and how thick it is at either. */
  private readonly ends: Float64Array;
  private readonly thick: Float64Array;

  /** `numbers`: of each leg's own bone in `Bones`, and of the one it hangs on. */
  constructor(
    private readonly spec: Pick<SheetSpec, "legs" | "room" | "grip">,
    private readonly numbers: readonly (readonly [own: number, over: number])[],
    bones: number,
  ) {
    this.count = spec.legs.length;
    this.bones = new Float64Array(bones * 12);
    this.was = new Float64Array(bones * 12);
    this.ends = new Float64Array(this.count * 6);
    this.thick = new Float64Array(this.count * 2);
  }

  /** Where the numbers of the bone leg `l` hangs on begin. */
  over(l: number): number {
    return this.numbers[l]![1] * 12;
  }

  /** Puts the legs where the bones are now. */
  place(): void {
    const { bones, ends, thick } = this;
    let [most, least] = [0, 1];
    this.spec.legs.forEach(({ from, to, radius, bent }, l) => {
      const [own, over] = this.numbers[l]!;
      const [b, o] = [own * 12, over * 12];
      const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      let straight = 0;
      for (let k = 0; k < 3; k++) {
        const way = bones[b + k]! * x + bones[b + 3 + k]! * y + bones[b + 6 + k]! * z;
        straight += way * (bones[o + k]! * x + bones[o + 3 + k]! * y + bones[o + 6 + k]! * z);
        const at = bones[b + k]! * from[0] + bones[b + 3 + k]! * from[1] + bones[b + 6 + k]! * from[2] + bones[b + 9 + k]!;
        ends[l * 6 + k] = at;
        ends[l * 6 + 3 + k] = at + way;
      }
      // How far it stands out from the bone it hangs on: 0 as in the file's own pose, 1 square to it.
      const bend = Math.min(1, 1 - straight / (x * x + y * y + z * z));
      if (over === this.numbers[0]![1]) [most, least] = [Math.max(most, bend), Math.min(least, bend)];
      for (const e of [0, 1] as const) thick[l * 2 + e] = radius[e] + (bent[e] - radius[e]) * bend;
    });
    this.apart = most - least;
  }

  /** Writes to `out` the way out of a leg for a place, and says whether it was inside. */
  pushOut(l: number, x: number, y: number, z: number, out: Float64Array): boolean {
    const { ends, thick } = this;
    const e = l * 6;
    const [ax, ay, az] = [ends[e]!, ends[e + 1]!, ends[e + 2]!];
    const [dx, dy, dz] = [ends[e + 3]! - ax, ends[e + 4]! - ay, ends[e + 5]! - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    const [ox, oy, oz] = [x - ax - dx * t, y - ay - dy * t, z - az - dz * t];
    const reach = thick[l * 2]! + (thick[l * 2 + 1]! - thick[l * 2]!) * t + this.spec.room;
    const d2 = ox * ox + oy * oy + oz * oz;
    if (d2 >= reach * reach || d2 < 1e-12) return false;
    const by = reach / Math.sqrt(d2) - 1;
    out[0] = ox * by;
    out[1] = oy * by;
    out[2] = oz * by;
    return true;
  }

  /**
   * A place at (x, y, z) that came the way `came` in this step goes the way `out` out of leg `l`: takes from `out` its slide over the leg, as much of it as
   * the cloth's friction holds where it is pressed on so hard.
   */
  hold(l: number, x: number, y: number, z: number, came: Float64Array, out: Float64Array): void {
    const { bones: now, was } = this;
    const b = this.numbers[l]![0] * 12;
    const [ox, oy, oz] = [out[0]!, out[1]!, out[2]!];
    const press = Math.hypot(ox, oy, oz) || 1;
    const [px, py, pz] = [x + ox - now[b + 9]!, y + oy - now[b + 10]!, z + oz - now[b + 11]!];
    // The place in the bone's frame, and how far the bone took it in this step.
    const u = now[b]! * px + now[b + 1]! * py + now[b + 2]! * pz;
    const v = now[b + 3]! * px + now[b + 4]! * py + now[b + 5]! * pz;
    const w = now[b + 6]! * px + now[b + 7]! * py + now[b + 8]! * pz;
    const went = (k: number): number => (now[b + k]! - was[b + k]!) * u + (now[b + 3 + k]! - was[b + 3 + k]!) * v + (now[b + 6 + k]! - was[b + 6 + k]!) * w + now[b + 9 + k]! - was[b + 9 + k]!;
    const [sx, sy, sz] = [came[0]! + ox - went(0), came[1]! + oy - went(1), came[2]! + oz - went(2)];
    const off = (sx * ox + sy * oy + sz * oz) / (press * press);
    const [tx, ty, tz] = [sx - ox * off, sy - oy * off, sz - oz * off];
    const share = Math.min(1, (this.spec.grip * press) / (Math.hypot(tx, ty, tz) || 1));
    out[0] = ox - tx * share;
    out[1] = oy - ty * share;
    out[2] = oz - tz * share;
  }
}
