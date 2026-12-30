import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";

import { BENDS_OF_HAND, type Finger, FINGERS_OF_HAND, FINGER_BEND, bendOf } from "./clips/finger-table";

/** The finest a finger's bend goes by, of a full fist: some 2 degrees over its three joints. */
const BEND_STEP = 0.01;

interface Joint {
  readonly finger: Finger;
  /** 1 the knuckle .. 3 the last joint. */
  readonly at: number;
  readonly node: TransformNode;
  /** The next joint (or the tip's end bone): where this one points. */
  readonly child: TransformNode;
  /** Bind rotation against the parent. */
  readonly bind: Quaternion;
  /** Axis the joint bends about, in the parent's frame. */
  readonly axis: Vector3;
  readonly bend: number;
  /** A knuckle's axis across the palm and how far it goes about it with the fingers spread (radians). */
  readonly fan: { readonly axis: Vector3; readonly turn: number } | null;
}

/** How far each finger goes aside in a spread hand, away from the middle one or, the ring and the little finger, to the other side (degrees). */
const FAN: Readonly<Partial<Record<Finger, number>>> = { index: 11, ring: 9, little: 19 };

/** Normalised names of a finger joint in VRoid/VRM ("J_Bip_R_Index1") and Mixamo ("RightHandIndex1") exports. */
const namesOf = (side: "l" | "r", finger: string, i: number): string[] => [`${side}${finger}${i}`, `${side === "r" ? "right" : "left"}hand${finger}${i}`];

const fanOf = (finger: Finger, node: TransformNode, middle: TransformNode, along: Vector3, down: Vector3, hand: Matrix): Joint["fan"] => {
  const by = FAN[finger];
  if (!by) return null;
  const aside = Vector3.TransformNormal(node.position.subtract(middle.position), hand);
  const turn = Math.sign(Vector3.Dot(Vector3.Cross(down, along), aside)) * by * (Math.PI / 180);
  return { axis: Vector3.TransformNormal(down, hand.transpose()).normalize(), turn };
};

/**
 * Closes an imported model's fingers into a fist (G-282). Each finger joint bends towards the
 * palm about the axis across the finger, found from the bind pose: VRoid and Mixamo models are
 * bound with the palms down, so the palm faces the model's down. The thumb folds across the
 * palm, towards the middle finger's knuckle, so it wraps a grip instead of sticking up. Models
 * without finger bones keep their open hands.
 */
export class FingerCurl {
  private readonly rotation = new Matrix();
  private readonly turn = new Matrix();
  private readonly parentBack = new Matrix();
  private readonly bending = new Quaternion();
  private last = "";
  /** Each of `BENDS_OF_HAND` as last set by `bend`, in `BEND_STEP`s; -1 after anything else set it. */
  private readonly bent = BENDS_OF_HAND.map(() => -1);

  /** How far the fingers are spread (0..1). */
  private spread = 0;

  private constructor(private readonly joints: readonly Joint[]) {}

  /**
   * `rotationOf` gives a node's bind rotation in model space, `down` the model's down there,
   * `normalise` the exporter-free bone name.
   */
  static create(hand: TransformNode, side: "l" | "r", rotationOf: (n: TransformNode) => Matrix, down: Vector3, normalise: (name: string) => string): FingerCurl | null {
    const nodes = hand.getDescendants(false).filter((n): n is TransformNode => "rotation" in n);
    const joints: Joint[] = [];
    const find = (finger: string, i: number) => nodes.find((n) => namesOf(side, finger, i).includes(normalise(n.name)));
    // Where the thumb folds to: across the palm to the middle knuckle, and down into it.
    const thumb = find("thumb", 1);
    const middle = find("middle", 1);
    const across =
      thumb && middle && thumb.parent === hand && middle.parent === hand ? Vector3.TransformNormal(middle.position.subtract(thumb.position), rotationOf(hand)).normalize() : down;
    const thumbTo = across.add(down.scale(0.6)).normalize();
    for (const finger of FINGERS_OF_HAND) {
      for (let i = 1; i <= 3; i++) {
        const node = find(finger, i);
        const child = node?.getChildren((n): n is TransformNode => "position" in n, true)[0];
        const parent = node?.parent as TransformNode | null | undefined;
        if (!node || !child || !parent || child.position.lengthSquared() < 1e-12) continue;
        const along = Vector3.TransformNormal(child.position, rotationOf(node)).normalize();
        const turn = Vector3.Cross(along, finger === "thumb" ? thumbTo : down);
        if (turn.lengthSquared() < 1e-8) continue;
        const axis = Vector3.TransformNormal(turn.normalize(), rotationOf(parent).transpose());
        const bind = node.rotationQuaternion?.clone().normalize() ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
        joints.push({ finger, at: i, node, child, bind, axis, bend: FINGER_BEND[finger][i - 1]!, fan: i === 1 && middle && parent === hand ? fanOf(finger, node, middle, along, down, rotationOf(hand)) : null });
      }
    }
    return joints.length > 0 ? new FingerCurl(joints) : null;
  }

  /**
   * 0 the bind pose (open) .. 1 a fist. `index` and `thumb` close those two apart (a trigger
   * finger laid along the frame, a thumb along the other side); by default as the rest.
   * `thumbRoot` turns the thumb's root and its first knuckle apart, its last joint as `thumb`
   * has it: a thumb swung round the back of a pistol's grip and laid straight along its other side.
   */
  apply(amount: number, index = amount, thumb = amount, thumbRoot = thumb): void {
    const key = `${amount}|${index}|${thumb}|${thumbRoot}`;
    if (key === this.last) return;
    this.last = key;
    this.spread = 0;
    this.bent.fill(-1);
    for (const j of this.joints) {
      const a = j.finger === "index" ? index : j.finger === "thumb" ? (j.at < 3 ? thumbRoot : thumb) : amount;
      this.turnJoint(j, a);
    }
  }

  /**
   * Each finger its own bend (`finger-pose.ts`): `values` from `at` on, a hand's `BENDS_OF_HAND`,
   * 0 the bind pose .. 1 a fist, all `spread` (0..1) apart. A finger moved by less than a `BEND_STEP` keeps its joints.
   */
  bend(values: readonly number[], at = 0, spread = 0): void {
    this.last = "";
    if (spread !== this.spread) {
      this.spread = spread;
      this.bent.fill(-1);
    }
    let changed = 0;
    for (let i = 0; i < BENDS_OF_HAND.length; i++) {
      const step = Math.round(values[at + i]! / BEND_STEP);
      if (step === this.bent[i]) continue;
      this.bent[i] = step;
      changed |= 1 << i;
    }
    if (changed === 0) return;
    for (const j of this.joints) {
      const i = bendOf(j.finger, j.at);
      if (changed & (1 << i)) this.turnJoint(j, this.bent[i]! * BEND_STEP);
    }
  }

  private turnJoint(j: Joint, share: number): void {
    Quaternion.RotationAxisToRef(j.axis, j.bend * share, this.bending);
    j.node.rotationQuaternion ??= new Quaternion();
    this.bending.multiplyToRef(j.bind, j.node.rotationQuaternion);
    if (j.fan && this.spread > 0) Quaternion.RotationAxisToRef(j.fan.axis, j.fan.turn * this.spread, this.bending).multiplyToRef(j.node.rotationQuaternion, j.node.rotationQuaternion);
  }

  /**
   * Turns the thumb's joints, knuckle to tip, so that each points at its point of `points` (world
   * space: the next joint's, the tip's), after `apply`: a thumb laid along a path round a grip
   * that the curl's one bend per joint cannot follow. The shortest turn from where the joint
   * points; the next `apply` starts again from the bind pose.
   */
  aimThumb(points: readonly Vector3[]): void {
    this.last = "";
    this.bent.fill(-1);
    const thumb = this.joints.filter((j) => j.finger === "thumb").sort((a, b) => a.at - b.at);
    thumb.forEach((j, i) => {
      const to = points[i];
      if (!to) return;
      // In the parent's frame, whatever its scale (the model's root may mirror it).
      (j.node.parent as TransformNode).computeWorldMatrix(true).invertToRef(this.parentBack);
      const from = j.node.position;
      j.node.computeWorldMatrix(true);
      const now = Vector3.TransformCoordinates(j.child.computeWorldMatrix(true).getTranslation(), this.parentBack).subtract(from).normalize();
      const want = Vector3.TransformCoordinates(to, this.parentBack).subtract(from).normalize();
      const axis = Vector3.Cross(now, want);
      if (axis.lengthSquared() < 1e-12) return;
      const angle = Math.atan2(axis.length(), Vector3.Dot(now, want));
      Matrix.RotationAxisToRef(axis.normalize(), angle, this.turn);
      (j.node.rotationQuaternion ?? Quaternion.FromEulerAngles(j.node.rotation.x, j.node.rotation.y, j.node.rotation.z)).toRotationMatrix(this.rotation);
      this.rotation.multiplyToRef(this.turn, this.rotation);
      j.node.rotationQuaternion = Quaternion.FromRotationMatrix(this.rotation);
      j.node.computeWorldMatrix(true);
    });
  }
}
