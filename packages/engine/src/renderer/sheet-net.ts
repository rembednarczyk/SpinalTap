import { HELD, type SheetSpec } from "./sheet-file";
import { SheetLegs } from "./sheet-legs";
import { SheetSkin } from "./sheet-skin";

/**
 * The movement of a garment's loose sheet (ADR-0132 E3f), numbers only: the points of its chains fall, keep the length of
 * their threads along, across and aslant, and are put out of the thighs and shins, which carry what lies on them. A chain
 * on its own, as the hair's, slid off between the thighs: the threads to its neighbours hold it.
 */

/** The longest step (s): a longer way takes several. */
const STEP = 1 / 60;
/** Steps a picture at most: after a longer stop the sheet goes on from there. */
const STEPS = 6;
/** Passes over the threads and the legs in a step. */
const PASSES = 4;
/** How near a point of a chain comes to the one two below it, a share of their distance at rest: over a lap the cloth folds at the belt. */
const DOWN = 0.4;
/** How near two points of a chain come, a share of the thread between them: what is over lies in a crease. */
const CREASED = 0.4;
/**
 * How much of a thread's shortening is given back in a pass of a step of `STEP`: cloth is a little stiff. With none a slack sheet has many places to rest in,
 * and a tenth of a millimetre in the legs' way decided between two of them 20 mm apart.
 */
const SOFT = 0.05;
/** Speed lost in a second (1/s, exponential): the air and the cloth's own friction. */
const DRAG = 6.3;
const GRAVITY = 9.81;
/** How much of the push of a leg is not the cloth's own speed after it: with none a running thigh threw the sheet up before it. */
const SOAK = 0.6;
/** The share of its way sideways to the still sheet's place that the cloth goes in a step of `STEP`, and how much of it one thigh raised square to the hips takes off: little on a step. */
const SPREAD = 0.35;
const LAP = 0.85;
const APART = 3;
/** A way in one step of `STEP` (m) under which a point all but stays: threads and legs that pull against each other would shake a sheet at rest. */
const STILL = 0.001;

/** How many steps a picture of `dt` seconds takes. */
export const stepsIn = (dt: number): number => Math.min(STEPS, Math.max(0, Math.ceil(dt / STEP - 1e-6)));

/** Bones as 12 numbers each: three columns of the turn, then the place. */
export type Bones = Float64Array;

/**
 * The way of the bones, and of the points the figure holds, from the last picture kept to this one. Between the two they go in a curve that
 * comes from the picture before: on a straight line the steps of a slow picture cut the corners of a running leg.
 */
export class Way {
  /** The bones, 12 numbers each, then `HELD` points a chain: written anew for each picture. */
  readonly now: Float64Array;
  private readonly last: Float64Array;
  private readonly before: Float64Array;
  /** Seconds the last picture took. */
  private took = 0;
  private readonly heads: number;

  constructor(bones: number, chains: number) {
    this.heads = bones * 12;
    this.now = new Float64Array(this.heads + chains * HELD * 3);
    this.last = new Float64Array(this.now.length);
    this.before = new Float64Array(this.now.length);
  }

  /** A picture of `dt` seconds is over. */
  keep(dt: number): void {
    if (dt > 0) this.before.set(this.last);
    if (dt > 0) this.took = dt;
    this.last.set(this.now);
  }

  /** The figure stands in this pose and came from nowhere. */
  start(): void {
    this.last.set(this.now);
    this.before.set(this.now);
    this.took = 0;
  }

  /** Writes the bones `share` of a picture of `dt` seconds after the last one, and the points held to the first of each chain's `side` numbers. */
  at(share: number, dt: number, bones: Float64Array, points: Float64Array, side: number): void {
    for (let i = 0; i < this.heads; i++) bones[i] = this.place(i, share, dt);
    for (let i = this.heads, c = 0; i < this.now.length; c += side) for (let k = 0; k < HELD * 3; k++, i++) points[c + k] = this.place(i, share, dt);
  }

  private place(i: number, share: number, dt: number): number {
    const a = this.last[i]!;
    const step = this.now[i]! - a;
    const line = a + step * share;
    if (this.took === 0) return line;
    const r = this.took / dt;
    return line + ((step - (a - this.before[i]!) / r) / (1 + r)) * share * (share - 1);
  }
}

interface Thread {
  readonly a: number;
  readonly b: number;
  readonly long: number;
  readonly least: number;
}

const dist = (p: ArrayLike<number>, a: number, b: number): number => Math.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!);

const moved = (p: ArrayLike<number>, q: ArrayLike<number>, i: number): number => Math.hypot(p[i]! - q[i]!, p[i + 1]! - q[i + 1]!, p[i + 2]! - q[i + 2]!);

export class SheetNet {
  readonly chains: number;
  readonly rows: number;
  /** x, y, z of the points, chain by chain from the belt down. */
  readonly points: Float64Array;
  private readonly before: Float64Array;
  private readonly rest: Float64Array;
  private readonly threads: Thread[] = [];
  /** Length from each point to the one below it in its chain. */
  private readonly along: Float64Array;
  private readonly legs: SheetLegs;
  readonly skin: SheetSkin;
  /** The points, their places a step before and `took`, at the last `stay`. */
  private readonly stayed: Float64Array;
  /** Seconds the last step took: in slowed time the points go on at their speed, not by the same way. */
  private took = STEP;
  /** `SOFT` for the step that runs. */
  private soft = SOFT;

  /** `legBones`: the numbers of each leg's bone, and of the one it hangs on, in the `Way`. */
  constructor(
    private readonly spec: Pick<SheetSpec, "rest" | "bulge" | "legs" | "room" | "grip" | "fold">,
    legBones: readonly (readonly [own: number, over: number])[],
    bones: number,
  ) {
    this.chains = spec.rest.length;
    this.rows = spec.rest[0]!.length;
    this.rest = Float64Array.from(spec.rest.flat(2));
    this.points = Float64Array.from(this.rest);
    this.before = Float64Array.from(this.rest);
    this.stayed = new Float64Array(this.rest.length * 2 + 1);
    this.legs = new SheetLegs(spec, legBones, bones);
    this.skin = new SheetSkin(spec);
    this.along = new Float64Array(this.chains * this.rows);
    const at = (c: number, r: number): number => (c * this.rows + r) * 3;
    const thread = (a: number, b: number, fold = spec.fold): void => {
      const long = dist(this.rest, a, b);
      this.threads.push({ a, b, long, least: long * fold });
    };
    for (let c = 0; c < this.chains; c++) for (let r = 0; r + 1 < this.rows; r++) this.along[c * this.rows + r] = dist(this.rest, at(c, r), at(c, r + 1));
    for (let c = 0; c + 1 < this.chains; c++)
      for (let r = 0; r < this.rows; r++) {
        thread(at(c, r), at(c + 1, r));
        if (r + 1 === this.rows) continue;
        thread(at(c, r), at(c + 1, r + 1));
        thread(at(c, r + 1), at(c + 1, r));
      }
    // Over one point to the next: the cloth folds no tighter along the chain either, nor over its belt.
    for (let c = 0; c < this.chains; c++) for (let r = 0; r + 2 < this.rows; r++) thread(at(c, r), at(c, r + 2), DOWN);
  }

  /** Lays the points where the still sheet has them, at rest. */
  settle(still: ArrayLike<number>): void {
    this.points.set(still);
    this.before.set(still);
    this.stay();
  }

  /** Remembers the cloth as it is, for `back`. */
  stay(): void {
    const { points, before, stayed } = this;
    stayed.set(points);
    stayed.set(before, points.length);
    stayed[points.length * 2] = this.took;
  }

  back(): void {
    const { points, before, stayed } = this;
    for (let i = 0; i < points.length; i++) [points[i], before[i]] = [stayed[i]!, stayed[points.length + i]!];
    this.took = stayed[points.length * 2]!;
  }

  private lag(m: ArrayLike<number>, by: number): void {
    for (const p of [this.points, this.before])
      for (let i = 0; i < p.length; i += 3) {
        const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!];
        p[i] = x + (m[0]! * x + m[3]! * y + m[6]! * z - x) * by;
        p[i + 1] = y + (m[1]! * x + m[4]! * y + m[7]! * z - y) * by;
        p[i + 2] = z + (m[2]! * x + m[5]! * y + m[8]! * z - z) * by;
      }
  }

  /**
   * `dt` seconds on, through the poses `way`; `still`: where the still sheet has the points; `down`: the way down, 1 long times the figure's size; `turn`: how
   * the world turned under the figure meanwhile (3 x 3, columns), of which the points stay behind by the share `behind`.
   */
  advance(dt: number, way: Way, still: ArrayLike<number>, down: ArrayLike<number>, turn: ArrayLike<number>, behind: number): void {
    const steps = stepsIn(dt);
    const h = Math.min(dt / steps, STEP);
    const { points, before, legs } = this;
    const { bones, was } = legs;
    for (let s = 1; s <= steps; s++) {
      if (s > 1) was.set(bones);
      else way.at(0, dt, was, points, this.rows * 3);
      if (behind > 0) this.lag(turn, behind / steps);
      const keep = (Math.exp(-DRAG * h) * h) / this.took;
      this.took = h;
      this.soft = (SOFT * h) / STEP;
      for (let i = 0; i < points.length; i++) {
        const x = points[i]!;
        points[i] = x + (x - before[i]!) * keep + GRAVITY * down[i % 3]! * h * h;
        before[i] = x;
      }
      way.at(s / steps, dt, bones, points, this.rows * 3);
      legs.place();
      this.skin.lay(points);
      this.spread(still, ((SPREAD * h) / STEP) * (1 - LAP * legs.apart ** APART));
      for (let pass = 0; pass < PASSES; pass++) {
        this.pullAcross(pass % 2 === 0);
        this.pullAlong();
        for (let l = 0; l < legs.count; l++) this.clear(l);
      }
      this.keepLength();
      this.calm((STILL * h) / STEP);
    }
  }

  private calm(still: number): void {
    const { points, before } = this;
    for (let i = 0; i < points.length; i += 3) {
      const share = moved(points, before, i) / still;
      if (share < 1) for (let k = 0; k < 3; k++) points[i + k] = before[i + k]! + (points[i + k]! - before[i + k]!) * share;
    }
  }

  /** Threads across, aslant and over a point: no longer than at rest, no shorter than the cloth folds. */
  private pullAcross(down: boolean): void {
    const { points, threads, rows } = this;
    for (let n = 0; n < threads.length; n++) {
      const { a, b, long, least } = threads[down ? n : threads.length - 1 - n]!;
      const d = dist(points, a, b);
      const off = d > long ? d - long : Math.min((d - long) * this.soft, d - least);
      if (off === 0 || d < 1e-9) continue;
      const [heldA, heldB] = [a % (rows * 3) < HELD * 3, b % (rows * 3) < HELD * 3];
      if (heldA && heldB) continue;
      const [ga, gb] = heldA ? [0, 1] : heldB ? [1, 0] : [0.5, 0.5];
      for (let k = 0; k < 3; k++) {
        const e = ((points[b + k]! - points[a + k]!) / d) * off;
        points[a + k]! += e * ga;
        points[b + k]! -= e * gb;
      }
    }
  }

  private pullAlong(): void {
    const { points, along, rows } = this;
    for (let c = 0; c < this.chains; c++)
      for (let r = HELD; r < rows; r++) {
        const b = (c * rows + r) * 3;
        const d = dist(points, b - 3, b);
        if (d < 1e-9) continue;
        const long = along[c * rows + r - 1]!;
        const off = (d > long ? d - long : Math.min((d - long) * this.soft, d - long * CREASED)) / d;
        if (off === 0) continue;
        const upper = r === HELD ? 0 : 0.5;
        for (let k = 0; k < 3; k++) {
          const e = (points[b + k]! - points[b - 3 + k]!) * off;
          points[b + k]! -= e * (1 - upper);
          points[b - 3 + k]! += e * upper;
        }
      }
  }

  /** From the belt down no thread longer than at rest, to the bit. */
  private keepLength(): void {
    const { points, along, rows } = this;
    for (let c = 0; c < this.chains; c++)
      for (let r = HELD; r < rows; r++) {
        const b = (c * rows + r) * 3;
        const d = dist(points, b - 3, b) || 1;
        const by = along[c * rows + r - 1]! / d;
        if (by >= 1) continue;
        for (let k = 0; k < 3; k++) points[b + k] = points[b - 3 + k]! + (points[b + k]! - points[b - 3 + k]!) * by;
      }
  }

  /**
   * Draws the cloth sideways to where the still sheet has it, without giving it speed. Its own friction alone does not hold it: it slid off a raised thigh within
   * a second and hung in a strip between the legs, and in a turn its edge stayed behind the thigh. On one raised thigh it goes more gently:
   * drawn as hard as in a turn, its free side stood out in the air like a board.
   */
  private spread(still: ArrayLike<number>, by: number): void {
    const { points, before, legs, rows } = this;
    // Sideways: the own x of the hips, which the first thigh hangs on.
    const h = legs.over(0);
    const [ux, uy, uz] = [legs.bones[h]!, legs.bones[h + 1]!, legs.bones[h + 2]!];
    for (let i = 0; i < points.length; i += 3) {
      if ((i / 3) % rows < HELD) continue;
      const way = ((still[i]! - points[i]!) * ux + (still[i + 1]! - points[i + 1]!) * uy + (still[i + 2]! - points[i + 2]!) * uz) * by;
      for (let k = 0; k < 3; k++) {
        const own = way * legs.bones[h + k]!;
        points[i + k]! += own;
        before[i + k]! += own;
      }
    }
  }

  /** Puts the sheet, asked in its spots, out of a leg, which carries what lies on it. */
  private clear(l: number): void {
    const { points, before, legs } = this;
    const { spots, off } = this.skin;
    for (let i = 0; i < spots.length; i++) {
      const { points: own, shares, pull } = spots[i]!;
      let [x, y, z] = [off[i * 3]!, off[i * 3 + 1]!, off[i * 3 + 2]!];
      CAME.fill(0);
      for (let k = 0; k < own.length; k++) {
        const [p, share] = [own[k]!, shares[k]!];
        x += points[p]! * share;
        y += points[p + 1]! * share;
        z += points[p + 2]! * share;
        for (let n = 0; n < 3; n++) CAME[n]! += (points[p + n]! - before[p + n]!) * share;
      }
      if (!legs.pushOut(l, x, y, z, OUT)) continue;
      legs.hold(l, x, y, z, CAME, OUT);
      for (let k = 0; k < own.length; k++)
        for (let n = 0; n < 3; n++) {
          const way = OUT[n]! * shares[k]! * pull;
          points[own[k]! + n]! += way;
          before[own[k]! + n]! += way * SOAK;
        }
    }
  }
}

const OUT = new Float64Array(3);
const CAME = new Float64Array(3);
