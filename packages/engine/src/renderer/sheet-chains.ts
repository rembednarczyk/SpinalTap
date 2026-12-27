import { Matrix, Quaternion, type TransformNode } from "../babylon";
import { leanBones, leanLight } from "./sheet-crease";
import { HELD, type SheetSpec } from "./sheet-file";
import { SheetNet, Way } from "./sheet-net";
import { FRAME } from "./sheet-skin";

/** How long the sheet takes from the still shape to the moving one and back (s). */
const FADE = 0.35;
/** A camera this many times the reach away stills the sheet again: at the very edge it would come and go. */
const LEAVE = 1.15;
/** The share of the figure's own turn the sheet stays behind. With twice as much a turn on the spot shook it by a third more, no nearer to the simulated cloth. */
const TURN_LAG = 0.05;
/** A turn (radians) or a way of a belt's or a hem's point (m) in one picture that is a cut, not a movement: the sheet starts anew. */
const CUT_TURN = 0.7;
const CUT_WAY = 0.35;
/** Tenths of a second the cloth falls before a figure is seen that has just come or was put into another pose, and before the still sheet gives way to it again; for the first five the legs hold it hard. */
const HANGS = 14;
const BACK = 5;
/**
 * The cloth goes on for good once this much time (s) has gathered, two pictures at 60 a second and one at 30; a picture before that shows it a way on from
 * the last such moment, worked out anew each time. Worked on from every picture, it lay up to 77 mm elsewhere at 30 pictures a second than at 60: where it slides
 * off a thigh hangs on millimetres of the way between two pictures.
 */
const GATHER = 0.03;

/** One bone's way down from the model's root: its place in `Skeleton.at`, and its parent's. */
interface Link {
  readonly node: TransformNode;
  readonly parent: number;
}

/** The turns and places of a few bones in the model's own frame, worked out from their nodes alone: no world matrix is asked. */
class Skeleton {
  private readonly links: Link[] = [];
  private readonly numbers = new Map<TransformNode, number>();
  private readonly turn = new Matrix();
  at = new Float64Array(0);

  constructor(private readonly root: TransformNode) {}

  /** The bone's number in `at`; its parents get theirs before it. */
  add(node: TransformNode): number {
    const known = this.numbers.get(node);
    if (known !== undefined) return known;
    const parent = node.parent && node.parent !== this.root ? this.add(node.parent as TransformNode) : -1;
    this.links.push({ node, parent });
    this.numbers.set(node, this.links.length - 1);
    this.at = new Float64Array(this.links.length * 12);
    return this.links.length - 1;
  }

  get size(): number {
    return this.links.length;
  }

  read(): void {
    const { at, turn } = this;
    this.links.forEach(({ node, parent }, n) => {
      const q = node.rotationQuaternion;
      if (q) q.toRotationMatrix(turn);
      else Matrix.RotationYawPitchRollToRef(node.rotation.y, node.rotation.x, node.rotation.z, turn);
      const m = turn.m;
      const p = node.position;
      const o = n * 12;
      if (parent < 0) {
        for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) at[o + c * 3 + k] = m[c * 4 + k]!;
        [at[o + 9], at[o + 10], at[o + 11]] = [p.x, p.y, p.z];
        return;
      }
      const f = parent * 12;
      for (let k = 0; k < 3; k++) {
        const [x, y, z] = [at[f + k]!, at[f + 3 + k]!, at[f + 6 + k]!];
        for (let c = 0; c < 3; c++) at[o + c * 3 + k] = x * m[c * 4]! + y * m[c * 4 + 1]! + z * m[c * 4 + 2]!;
        at[o + 9 + k] = x * p.x + y * p.y + z * p.z + at[f + 9 + k]!;
      }
    });
  }
}

/** The time that has passed since the cloth last went on for good, and how the world has turned under the figure in it. */
class Gathered {
  seconds = 0;
  private readonly turned = Matrix.Identity();
  /** The turn as the columns of a 3 x 3 matrix. */
  readonly turn = new Float64Array(9);

  add(dt: number, turn: Matrix): void {
    this.seconds += dt;
    this.turned.multiplyToRef(turn, this.turned);
    for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) this.turn[c * 3 + k] = this.turned.m[c * 4 + k]!;
  }

  clear(): void {
    this.seconds = 0;
    Matrix.IdentityToRef(this.turned);
  }
}

/** The part of a bone in a point: number, share, the point in the bone's frame. */
interface Part {
  readonly bone: number;
  readonly share: number;
  readonly at: readonly [number, number, number];
}

const quaternionOf = (m: ArrayLike<number>, o: number, scratch: Matrix, out: Quaternion): Quaternion => {
  Matrix.FromValuesToRef(m[o]!, m[o + 1]!, m[o + 2]!, 0, m[o + 3]!, m[o + 4]!, m[o + 5]!, 0, m[o + 6]!, m[o + 7]!, m[o + 8]!, 0, 0, 0, 0, 1, scratch);
  return Quaternion.FromRotationMatrixToRef(scratch, out);
};

/**
 * A garment's loose sheet on its bones (ADR-0132 E3f). Its points hang twice in the file: on copies of the hips' and the
 * legs' bones, as the still sheet has learnt to move with them, and on the chains' joints, which `SheetNet` moves as cloth.
 * Half of each point's weight is on either, so a copy twice its size alone gives the still sheet, a joint twice its size alone
 * the cloth, and anything between them a sheet on the way from one to the other: near the camera the cloth, further off and on
 * a phone the still one, and never a jump.
 */
export class SheetChains {
  private readonly skeleton: Skeleton;
  private readonly net: SheetNet;
  private readonly joints: readonly (readonly TransformNode[])[];
  private readonly copies: readonly { readonly node: TransformNode; readonly bone: number }[];
  /** The still sheet's place of every point of the chains. */
  private readonly hold: readonly (readonly Part[])[];
  private readonly rest: Float64Array;
  private readonly still: Float64Array;
  private readonly lastStill: Float64Array;
  private readonly way: Way;
  private readonly toModel = new Matrix();
  private readonly world = new Matrix();
  private readonly lastWorld = new Matrix();
  private readonly scratch = new Matrix();
  private readonly since = new Gathered();
  private readonly down = new Float64Array(3);
  private primed = false;
  /** 0 the still sheet, 1 the moving one. */
  private share = 0;
  private near = false;
  private readonly lag: number;
  /** The sheet that laps over this one, moved after it. */
  private above: SheetChains | null = null;

  private constructor(
    private readonly root: TransformNode,
    spec: SheetSpec,
    named: ReadonlyMap<string, TransformNode>,
  ) {
    this.skeleton = new Skeleton(root);
    const bone = (name: string): number => this.skeleton.add(named.get(name)!);
    this.copies = spec.copies.map(([node, of]) => ({ node: named.get(node)!, bone: bone(of) }));
    this.hold = spec.hold.flat().map((parts) => parts.map((p) => ({ bone: bone(p.bone), share: p.share, at: p.at })));
    const legs = spec.legs.map((l) => [bone(l.bone), bone(l.over)] as const);
    this.joints = spec.joints.map((chain) => chain.map((n) => named.get(n)!));
    this.lag = spec.loose?.turn ?? TURN_LAG;
    this.net = new SheetNet(spec, legs, this.skeleton.size);
    if (spec.loose) {
      this.net.skin.hips = bone(spec.legs[0]!.over) * 12;
      leanBones(root, new Set(this.joints.flat()));
    }
    this.rest = Float64Array.from(spec.rest.flat(2));
    this.still = new Float64Array(this.rest.length);
    this.lastStill = new Float64Array(this.rest.length);
    this.way = new Way(this.skeleton.size, this.net.chains);
  }

  /** The sheet of a figure under `root`, its nodes named with the instance's `prefix`; null when one of them is missing. */
  static create(root: TransformNode, spec: SheetSpec, prefix = ""): SheetChains | null {
    const named = new Map((root.getDescendants(false) as TransformNode[]).filter((n) => n.name.startsWith(prefix)).map((n) => [n.name.slice(prefix.length), n]));
    const asked = [...spec.joints.flat(), ...spec.copies.flat(), ...spec.hold.flat(2).map((h) => h.bone), ...spec.legs.flatMap((l) => [l.bone, l.over])];
    return asked.every((n) => named.has(n)) ? new SheetChains(root, spec, named) : null;
  }

  /** The sheets of a figure, each over the one it says it laps. */
  static allOf(root: TransformNode, specs: readonly SheetSpec[], prefix = ""): SheetChains[] {
    const made = specs.map((s) => SheetChains.create(root, s, prefix));
    specs.forEach((s, n) => {
      const low = s.loose?.over && s.loose.over.sheet < n ? made[s.loose.over.sheet] : null;
      if (low) made[n]?.layOver(low);
    });
    return made.filter((s): s is SheetChains => s !== null);
  }

  /** Hangs this sheet's last chain over that of `low`, which is moved first. */
  private layOver(low: SheetChains): void {
    this.net.under = low.net;
    this.net.beside = low.net;
    low.net.beside = this.net;
    low.above = this;
  }

  /** How much of what is seen moves as cloth, 0..1. */
  get moving(): number {
    return this.share;
  }

  /**
   * After the figure's pose is final: `away`: metres from the camera; `reach`: metres within which the sheet moves as cloth,
   * 0 for never. A picture without time (a pause) leaves the cloth where it is.
   */
  update(dt: number, away: number, reach: number): void {
    this.skeleton.read();
    this.placeStill();
    this.root.computeWorldMatrix(true).invertToRef(this.toModel);
    this.world.copyFrom(this.root.getWorldMatrix());
    const wanted = away < reach * (this.near ? LEAVE : 1);
    const cut = !this.primed || this.isCut();
    if (!this.primed) this.share = wanted ? 1 : 0;
    this.near = wanted;
    if (wanted || this.share > 0) {
      if (cut || this.share === 0) this.hang(cut ? HANGS : BACK);
      else if (dt > 0) this.goOn(dt);
    } else this.stay(dt);
    this.share = Math.min(1, Math.max(0, this.share + ((wanted ? 1 : -1) * Math.max(0, dt)) / FADE));
    this.primed = true;
    this.lastStill.set(this.still);
    this.lastWorld.copyFrom(this.world);
    this.show();
  }

  /** The cloth falls from where the still sheet has it into its folds before it is seen, `tenths` of a second at once. */
  private hang(tenths: number): void {
    this.net.settle(this.still);
    this.way.start();
    for (let i = 0; i < tenths; i++) {
      this.net.laid = i < BACK;
      this.advance(0.1, 0);
    }
    this.net.laid = false;
    this.net.stay();
    this.stay(0);
  }

  /** A picture of `dt` seconds on, from the last moment the cloth went on for good. */
  private goOn(dt: number): void {
    this.since.add(dt, this.scratch);
    this.net.back();
    // This one goes beside the other as that was at the same moment, not a picture later: or the two lay elsewhere at 60 pictures a second than at 30.
    this.above?.net.back();
    this.advance(this.since.seconds, this.lag);
    if (this.since.seconds < GATHER) return;
    this.net.stay();
    this.stay(this.since.seconds);
  }

  /** The next pictures go on from this one, the way to which took `took` seconds. */
  private stay(took: number): void {
    this.way.keep(took);
    this.since.clear();
  }

  private advance(dt: number, lag: number): void {
    const m = this.toModel.m;
    for (let k = 0; k < 3; k++) this.down[k] = -m[4 + k]!;
    this.net.advance(dt, this.way, this.down, this.since.turn, lag);
  }

  /** Writes to `scratch` how the world turned under the figure since the last picture; true when it or the pose jumped. */
  private isCut(): boolean {
    this.lastWorld.multiplyToRef(this.toModel, this.scratch);
    const m = this.scratch.m;
    if ((m[0]! + m[5]! + m[10]! - 1) / 2 < Math.cos(CUT_TURN)) return true;
    const { still, lastStill } = this;
    for (let i = 0; i < still.length; i += 3) if (Math.hypot(still[i]! - lastStill[i]!, still[i + 1]! - lastStill[i + 1]!, still[i + 2]! - lastStill[i + 2]!) > CUT_WAY) return true;
    return false;
  }

  private placeStill(): void {
    const { still, way } = this;
    const bones = this.skeleton.at;
    this.hold.forEach((parts, i) => {
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (const { bone, share, at } of parts) {
          const o = bone * 12 + k;
          sum += share * (bones[o]! * at[0] + bones[o + 3]! * at[1] + bones[o + 6]! * at[2] + bones[o + 9]!);
        }
        still[i * 3 + k] = sum;
      }
    });
    way.now.set(bones);
    const { chains, rows } = this.net;
    for (let c = 0; c < chains; c++) for (let k = 0; k < HELD * 3; k++) way.now[bones.length + c * HELD * 3 + k] = still[c * rows * 3 + k]!;
  }

  /** The nodes' turns, places and sizes: half the weight on each of the two sheets, so twice their shares. */
  private show(): void {
    const smooth = this.share * this.share * (3 - 2 * this.share);
    const bones = this.skeleton.at;
    for (const { node, bone } of this.copies) this.put(node, bones, bone * 12, bones, bone * 12 + 9, 2 * (1 - smooth));
    if (smooth > 0) this.net.show();
    const { shown: points, rows, skin } = this.net;
    if (smooth > 0) skin.lay(points);
    const folded = this.net.folded * smooth;
    this.joints.forEach((chain, c) =>
      chain.forEach((node, r) => {
        const i = c * rows + r + HELD - 1;
        const o = i * FRAME;
        if (skin.hips < 0) this.put(node, skin.frames, o, points, i * 3, 2 * smooth);
        else this.put(node, skin.faced(i, bones), 0, points, i * 3, 2 * smooth);
        node.scaling.set(node.scaling.x * skin.frames[o + 9]!, node.scaling.y * skin.frames[o + 10]!, node.scaling.z * skin.frames[o + 11]!);
        if (skin.hips >= 0) leanLight(node, r, folded > 0 ? skin.folded(i, bones) * folded : 0);
      }),
    );
  }

  private put(node: TransformNode, turn: ArrayLike<number>, o: number, place: ArrayLike<number>, i: number, size: number): void {
    node.scaling.setAll(size);
    node.position.set(place[i]! * size, place[i + 1]! * size, place[i + 2]! * size);
    if (size === 0) return;
    node.rotationQuaternion = quaternionOf(turn, o, this.scratch, node.rotationQuaternion ?? new Quaternion());
  }
}
