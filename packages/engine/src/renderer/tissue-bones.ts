import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { TissueBone, TissuePlace, TissueSpec } from "./tissue-file";

/** The step of the springs (s): always this long, whatever the pictures a second. */
const STEP = 1 / 240;
/** A picture longer than this (s), or a change of speed in one picture over this (m/s), is a cut and not a movement: the tissue starts anew, still. */
const LONGEST = 0.1;
const JUMP = 25;
/**
 * How closely the body's way is followed (rad/s): smoothed so before it pushes the tissue, for between two pictures only a straight line is known of it. Pushed by
 * the pictures' own differences, the tissue went up to 9 mm elsewhere at 30 pictures a second than at 60.
 */
const FOLLOW = 35;
/** How long the movement takes to come and to go at the edge of its reach (s), and how much farther than there it goes away: at the very edge it would come and go. */
const FADE = 0.35;
const LEAVE = 1.15;

interface Joint {
  readonly node: TransformNode;
  readonly spec: TissueBone;
  readonly tip: Vector3;
  readonly axis: Vector3;
  /** Where the tip would be if it were firm: now and a picture ago (world), and its mean speed over that picture. */
  readonly now: Vector3;
  readonly was: Vector3;
  readonly speed: Vector3;
  /** That way smoothed, and its speed: `FOLLOW`. */
  readonly smooth: Vector3;
  readonly pace: Vector3;
  /** How far the mass is from there, and how fast it goes from there (world). */
  readonly off: Vector3;
  readonly drift: Vector3;
}

const [mean, seen] = [new Vector3(), new Vector3()];
const back = new Matrix();

/**
 * The soft tissue of a grown figure in movement (ADR-0132 E3d): each layer is a mass on a damped spring at its bone's tip, which the body's own speeding up and slowing
 * down leaves a few millimetres behind. A steady walk of the whole figure moves nothing, nor does standing. Only what is seen: nothing of the simulation asks for it.
 */
export class TissueBones {
  private readonly joints: Joint[];
  /** The bones the layers hang on and all over them, from the root down, so that each picture works each out once. */
  private readonly chain: TransformNode[] = [];
  private readonly support: Record<TissuePlace, number>;
  /** Pictures since the start; the speed is known from the second on. */
  private pictures = 0;
  /** Time gathered under a step (s). */
  private left = 0;
  private near = false;
  private share = 0;

  private constructor(root: TransformNode, spec: TissueSpec, nodes: readonly TransformNode[]) {
    this.support = { ...spec.support };
    this.joints = spec.bones.map((b, i) => {
      const tip = new Vector3(...b.tip);
      return { node: nodes[i]!, spec: b, tip, axis: tip.normalizeToNew(), now: new Vector3(), was: new Vector3(), speed: new Vector3(), smooth: new Vector3(), pace: new Vector3(), off: new Vector3(), drift: new Vector3() };
    });
    const add = (n: TransformNode | null): void => {
      if (!n || this.chain.includes(n)) return;
      if (n !== root) add(n.parent as TransformNode | null);
      this.chain.push(n);
    };
    for (const j of this.joints) add(j.node.parent as TransformNode);
  }

  /** Null for a file without soft tissue, and for a body that stays still, a child's or Seki's (`hasStillBody`), whatever its file has. */
  static create(root: TransformNode, spec: TissueSpec | null, options: { readonly prefix?: string; readonly stillBody?: boolean } = {}): TissueBones | null {
    if (!spec || options.stillBody) return null;
    const named = new Map((root.getDescendants(false) as TransformNode[]).map((n) => [n.name, n]));
    const nodes = spec.bones.map((b) => named.get(`${options.prefix ?? ""}${b.bone}`));
    return nodes.every((n): n is TransformNode => n?.parent != null) ? new TissueBones(root, spec, nodes) : null;
  }

  /** What is worn over a place from now on: 0 nothing, near 1 a vest with plates. The next picture already moves so. */
  wear(at: TissuePlace, support: number): void {
    this.support[at] = Math.min(0.99, Math.max(0, support));
  }

  /** How far each layer's outermost point is from its place (m), for the measures. */
  get swings(): readonly number[] {
    return this.joints.map((j) => this.shown(j).length() * this.eased);
  }

  /** After the figure's pose is final: `away`: metres from the camera; `reach`: metres within which the tissue moves, 0 for never. A picture without time (a pause) leaves it as it is. */
  update(dt: number, away: number, reach: number): void {
    const wanted = away < reach * (this.near ? LEAVE : 1);
    this.near = wanted;
    if (!wanted && this.share === 0) return;
    if (dt <= 0) return;
    if (this.share === 0) this.pictures = 0;
    this.share = Math.min(1, Math.max(0, this.share + ((wanted ? 1 : -1) * dt) / FADE));
    if (this.share === 0) {
      this.rest();
      return;
    }
    for (const n of this.chain) n.computeWorldMatrix(true);
    for (const j of this.joints) Vector3.TransformCoordinatesToRef(j.tip.addToRef(j.node.position, seen), (j.node.parent as TransformNode).getWorldMatrix(), j.now);
    if (dt > LONGEST || (this.pictures > 0 && this.joints.some((j) => this.isCut(j, dt)))) this.pictures = 0;
    if (this.pictures === 0) this.start();
    else this.goOn(dt);
    this.pictures++;
    for (const j of this.joints) j.was.copyFrom(j.now);
    this.show();
  }

  private get eased(): number {
    return this.share * this.share * (3 - 2 * this.share);
  }

  private isCut(j: Joint, dt: number): boolean {
    j.now.subtractToRef(j.was, mean).scaleInPlace(1 / dt);
    return this.pictures > 1 && Vector3.Distance(mean, j.speed) > JUMP;
  }

  private start(): void {
    this.left = 0;
    for (const j of this.joints) {
      for (const v of [j.off, j.drift, j.speed, j.pace]) v.setAll(0);
      j.smooth.copyFrom(j.now);
    }
  }

  /** A picture of `dt` seconds on, in steps that are always as long. */
  private goOn(dt: number): void {
    const before = this.left;
    const steps = Math.floor((before + dt) / STEP);
    this.left = before + dt - steps * STEP;
    for (const j of this.joints) {
      j.now.subtractToRef(j.was, mean).scaleInPlace(1 / dt);
      j.speed.copyFrom(mean);
      if (this.pictures === 1) {
        // Come upon in the middle of a run: it goes on from there, as if it had run so before.
        j.pace.copyFrom(mean);
        addScaled(j.smooth.copyFrom(j.now), mean, -2 / FOLLOW - this.left);
        continue;
      }
      const free = 1 - this.support[j.spec.at];
      const w2 = j.spec.stiffness / j.spec.mass / free;
      const c = j.spec.damping / j.spec.mass / Math.sqrt(free);
      for (let i = 1; i <= steps; i++) for (const k of AXES) stepOn(j, k, i * STEP - before, w2, c);
    }
  }

  /** How far the tip is from its firm place, in the frame of the bone's parent: across the bone only, and easing into the farthest its clothes let it go. */
  private shown(j: Joint): Vector3 {
    addScaled(seen.copyFrom(j.off), j.drift, this.left);
    Vector3.TransformNormalToRef(seen, (j.node.parent as TransformNode).getWorldMatrix().invertToRef(back), seen);
    addScaled(seen, j.axis, -Vector3.Dot(seen, j.axis));
    const most = j.spec.limit * (1 - this.support[j.spec.at]);
    return seen.scaleInPlace(1 / Math.hypot(1, seen.length() / most));
  }

  private show(): void {
    for (const j of this.joints) {
      const to = this.shown(j).scaleInPlace(this.eased).addInPlace(j.tip).normalize();
      j.node.rotationQuaternion ??= new Quaternion();
      Quaternion.FromUnitVectorsToRef(j.axis, to, j.node.rotationQuaternion);
    }
  }

  private rest(): void {
    for (const j of this.joints) j.node.rotationQuaternion?.copyFromFloats(0, 0, 0, 1);
  }
}

const addScaled = (to: Vector3, v: Vector3, by: number): Vector3 => to.set(to.x + v.x * by, to.y + v.y * by, to.z + v.z * by);

const AXES = ["x", "y", "z"] as const;

/** One step along one axis, `t` seconds after the last picture: the smoothed body goes on, and the mass, left behind by its speeding up, is pulled back and slowed. */
const stepOn = (j: Joint, k: (typeof AXES)[number], t: number, w2: number, c: number): void => {
  const pull = FOLLOW * (FOLLOW * (j.was[k] + mean[k] * t - j.smooth[k]) - 2 * j.pace[k]);
  j.pace[k] += STEP * pull;
  j.smooth[k] += STEP * j.pace[k];
  j.drift[k] = (j.drift[k] - STEP * (pull + w2 * j.off[k])) / (1 + STEP * c);
  j.off[k] += STEP * j.drift[k];
};
