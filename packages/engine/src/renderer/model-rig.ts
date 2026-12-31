import { Matrix, Quaternion, TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { normaliseBoneName } from "./bone-names";
import { CHEST, DRIVEN, type Driven, findHumanoidBones, FOOT, HAND, RIGHT_MIDDLE_KNUCKLE, skeletonProblem } from "./humanoid-bones";
import { FingerCurl } from "./finger-curl";
import { BENDS_OF_HAND } from "./clips/finger-table";
import { FingersShown } from "./finger-pose";
import { wearFullBody } from "./clips/full-body";
import { EXTRA, fullShown } from "./clips/full-pose";
import { rotationOf } from "./clips/pose-lay";
import { FullBones } from "./full-bones";
import { type FileSoles, type Sole, type Soles, withBlade } from "./soles";
import { SpineBend } from "./spine-bend";
import { toesUp } from "./toes-up";
import type { ArmReach } from "./two-hand-grip";

/** Shoulders this many times as broad as the hips and more: a man's build. */
const MASCULINE_RATIO = 1.58;
const IDENTITY = Matrix.Identity();

export { isHeadBone, normaliseBoneName } from "./bone-names";
export { armBoneOf, findHumanoidBones, isFootBone, MIN_LIMB, skeletonProblem } from "./humanoid-bones";

/** Bones that carry garment add-ons (ADR-0015 E7): the head and the upper chest. */
export type AnchorBone = "head" | "chest";

/** An arm hangs from the chest, where the figure's bends over its hips. */
const armOf = (rig: CharacterRig, ...joints: TransformNode[]): TransformNode[] => (rig.chest ? [rig.chest, ...joints] : joints);

/** Rig joint (relative to the rig body) that drives each bone. */
const jointsOf = (rig: CharacterRig): Record<Driven, TransformNode[]> => ({
  head: [rig.head],
  upperLegL: [rig.legL],
  lowerLegL: [rig.legL, rig.kneeL],
  upperLegR: [rig.legR],
  lowerLegR: [rig.legR, rig.kneeR],
  upperArmL: armOf(rig, rig.armL),
  lowerArmL: armOf(rig, rig.armL, rig.elbowL),
  upperArmR: armOf(rig, rig.armR),
  lowerArmR: armOf(rig, rig.armR, rig.elbowR),
});

const localRotation = (node: TransformNode, out: Matrix): Matrix => {
  const q = node.rotationQuaternion ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
  Matrix.FromQuaternionToRef(q, out);
  return out;
};

/** What `update` works in, every figure every frame. */
const scratch = { joint: new Matrix(), tmp: new Matrix(), delta: new Matrix(), local: new Matrix(), back: new Matrix(), toModel: new Matrix(), q: new Quaternion() };

interface DrivenBone {
  readonly node: TransformNode;
  readonly joints: TransformNode[];
  /** Bind rotation in model (glTF) space, already turned from T/A-pose to arms and legs down. */
  readonly rest: Matrix;
  /** The turn that hangs an arm bound with a bent elbow straight, and its side. */
  readonly straight?: Quaternion;
  readonly side?: 0 | 1;
}

/** A foot: at its bind turn on the shin (`bind`) but for the rig's turn of its toes, about `axis` of its own frame. */
interface DrivenFoot {
  readonly node: TransformNode;
  readonly side: 0 | 1;
  readonly bind: Quaternion;
  readonly axis: Vector3;
  /** Its bind rotation, as `DrivenBone.rest`. */
  readonly rest: Matrix;
  /** The same lying flat, as the file has it. */
  readonly flat: Matrix;
  /** The leg over it in the rig body's frame, before the model's scale (`Sole`). */
  readonly leg: Pick<Sole, "hip" | "thigh" | "shin" | "flat">;
}

/** An elbow bent further than this as bound is straightened for the clips that have every bone (radians): Mori's file has 26 degrees, the others' about 3 (G-2254). */
const BENT = (10 * Math.PI) / 180;
/** The way from the wrist to the middle knuckle goes so far out from the forearm's in the files (radians). */
const HAND_OUT = (10 * Math.PI) / 180;
const MIDDLE_KNUCKLE = { L: "lmiddle1", R: "rmiddle1" } as const;
const COLLARS = EXTRA.indexOf("clavicleL");
const NONE = Quaternion.Identity();

/**
 * Poses an imported humanoid from the procedural rig: every frame the rotation of each rig
 * joint (walk, aim, flinch, death fall) is moved into model space and applied on top of the
 * bone's bind rotation. Works on the model's own bone frames, so VRoid, Mixamo and Blender
 * skeletons need no per-model setup. The model is parented to the rig body.
 */
export class HumanoidRetarget {
  private readonly bones: DrivenBone[] = [];
  private readonly feet: DrivenFoot[] = [];
  /** Model space -> body space (rotation, possibly mirrored by the glTF handedness flip). */
  private readonly toBody = new Matrix();
  private readonly memo = new Map<TransformNode, Matrix>();
  private readonly held: { node: TransformNode; hand: TransformNode; joints: TransformNode[]; offset: Vector3 }[] = [];
  private rightHand: TransformNode | null = null;
  /** Per arm, whether its elbow is bent as bound (`straighten`). */
  private readonly bent: [boolean, boolean] = [false, false];
  private rightForearm: TransformNode[] = [];
  private readonly fingers: { side: 0 | 1; curl: FingerCurl }[] = [];
  private readonly shown = new FingersShown();
  private armReach: ArmReach | null = null;
  /** The model's scale the reach was measured at. */
  private measuredAt = 1;
  private shoulders: readonly TransformNode[] = [];
  /** Head and chest bones with their model-space rotation at rest (rig joint at identity). */
  private readonly anchors = new Map<AnchorBone, { bone: TransformNode; rest: Matrix }>();
  /** Height of the head bone over the rig body's origin (the feet), in metres. */
  private readonly heights = { head: 0, hip: 0 };
  private broad = false;
  /** The back, where the rig has a chest of its own to bend it by. */
  spine: SpineBend | null = null;
  /** The bones the rig has no joint for, once a clip turns them (`CharacterRig.full`). */
  private full: FullBones | null = null;

  private constructor(
    private readonly root: TransformNode,
    private readonly rig: CharacterRig,
    private readonly prefix: string,
  ) {}

  /** Returns null when the model has no recognisable legs and arms, or they have no length (`skeletonProblem`). */
  static create(rig: CharacterRig, root: TransformNode, prefix = ""): HumanoidRetarget | null {
    if (skeletonProblem(root, prefix) !== null) return null;
    const found = findHumanoidBones(root.getDescendants(false).filter((n): n is TransformNode => "rotation" in n), prefix);
    const self = new HumanoidRetarget(root, rig, prefix);
    const handOf = (side: "L" | "R") =>
      found[`lowerArm${side}`]!.getChildren((n): n is TransformNode => (HAND[side] as readonly string[]).includes(normaliseBoneName(n.name, prefix)), true)[0] ?? null;
    const hands = { L: handOf("L"), R: handOf("R") };
    self.rightHand = hands.R;
    self.rightForearm = armOf(rig, rig.armR, rig.elbowR, rig.wristR);
    root.parent = rig.body;
    root.position.setAll(0);
    self.updateFrame();
    // Rig convention: the character faces +Z, its left side is -X. Turn models that face the other way (VRM 0.x).
    if (self.bodyPosition(found.upperLegL!).x > self.bodyPosition(found.upperLegR!).x) {
      if (root.rotationQuaternion) root.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), Math.PI).multiply(root.rotationQuaternion);
      else root.rotation.y += Math.PI;
      self.updateFrame();
    }
    const down = Vector3.TransformNormal(new Vector3(0, -1, 0), self.toBody.transpose()).normalize();
    const joints = jointsOf(rig);
    const restOf = new Map<Driven, Matrix>();
    for (const key of DRIVEN) {
      const node = found[key]!;
      const bind = self.modelRotation(node).clone();
      let rest: Matrix;
      if (key.startsWith("upper")) {
        // Turn the limb so it points down like the procedural rig's bind pose.
        const child = found[key.replace("upper", "lower") as Driven]!;
        const dir = Vector3.TransformNormal(child.position, bind).normalize();
        const turn = new Quaternion();
        Quaternion.FromUnitVectorsToRef(dir, down, turn);
        rest = bind.multiply(Matrix.FromQuaternionToRef(turn, new Matrix()));
      } else if (key.startsWith("lower")) {
        // The lower limb keeps its bind rotation relative to the upper one.
        const upper = found[key.replace("lower", "upper") as Driven]!;
        const upperBind = self.modelRotation(upper);
        rest = bind.multiply(upperBind.transpose()).multiply(restOf.get(key.replace("lower", "upper") as Driven)!);
      } else {
        rest = bind;
      }
      restOf.set(key, rest);
      self.bones.push({ node, joints: joints[key], rest, ...(key.startsWith("lowerArm") ? self.straighten(key.endsWith("L") ? 0 : 1, hands[key.endsWith("L") ? "L" : "R"], rest, down) : {}) });
    }
    // Hands turn at the rig's wrists (a long gun's grip, G-282) and keep their bind turn against the forearm.
    for (const side of ["L", "R"] as const) {
      const hand = hands[side];
      if (!hand) continue;
      const lower = found[`lowerArm${side}`]!;
      const rest = self.modelRotation(hand).multiply(self.modelRotation(lower).transpose()).multiply(restOf.get(`lowerArm${side}`)!);
      const wrist = side === "L" ? armOf(rig, rig.armL, rig.elbowL, rig.wristL) : self.rightForearm;
      self.bones.push({ node: hand, joints: wrist, rest, ...self.straightHand(side, hand, rest, prefix) });
      const curl = FingerCurl.create(hand, side === "L" ? "l" : "r", (n) => self.modelRotation(n), down, (name) => normaliseBoneName(name, prefix));
      if (curl) self.fingers.push({ side: side === "L" ? 0 : 1, curl });
    }
    for (const side of ["L", "R"] as const) {
      const lower = found[`lowerLeg${side}`]!;
      const node = lower.getChildren((n): n is TransformNode => (FOOT[side] as readonly string[]).includes(normaliseBoneName(n.name, prefix)), true)[0];
      if (!node) continue;
      const turn = self.modelRotation(node);
      const rest = turn.multiply(self.modelRotation(lower).transpose()).multiply(restOf.get(`lowerLeg${side}`)!);
      const inBody = (v: Vector3, at: Matrix): Vector3 => Vector3.TransformNormal(Vector3.TransformNormal(v, at), self.toBody);
      // The boot lies flat as the file has it: its up there, in the foot's frame, as it hangs at rest.
      const up = inBody(Vector3.TransformNormal(Vector3.TransformNormal(Vector3.Up(), self.toBody.transpose()), turn.transpose()), rest);
      const leg = { hip: self.bodyPosition(found[`upperLeg${side}`]!), thigh: lower.position.length(), shin: inBody(node.position, restOf.get(`lowerLeg${side}`)!), flat: Math.atan2(up.z, up.y) };
      // The rig's x in the foot's frame; mirrored with it, the turn goes the other way.
      const axis = Vector3.TransformNormal(Vector3.TransformNormal(Vector3.Right(), self.toBody.transpose()), rest.transpose()).scale(Math.sign(self.toBody.determinant()));
      self.feet.push({ node, rest, flat: turn.clone(), axis, side: side === "L" ? 0 : 1, bind: Quaternion.FromRotationMatrix(localRotation(node, new Matrix())), leg });
    }
    const scale = Math.abs(root.scaling.x) || 1;
    const length = (n: TransformNode | null | undefined) => (n ? n.position.length() * scale : 0);
    const upper = length(found.lowerArmR);
    const knuckle = hands.R?.getChildren((n): n is TransformNode => RIGHT_MIDDLE_KNUCKLE.includes(normaliseBoneName(n.name, prefix)), true)[0];
    // The hand's middle, a little short of the knuckles, in the rig wrist's frame: at rest the
    // hand bone turns from the model's frame by its rest rotation, then into the body's.
    const handRest = hands.R ? self.bones.find((b) => b.node === hands.R)?.rest : undefined;
    const palm =
      knuckle && handRest
        ? Vector3.TransformNormal(Vector3.TransformNormal(knuckle.position, handRest), self.toBody).scale(0.85 * scale)
        : new Vector3(0, -0.07 * scale, 0);
    self.measuredAt = scale;
    self.armReach = {
      shoulderL: self.bodyPosition(found.upperArmL!).scale(scale),
      shoulderR: self.bodyPosition(found.upperArmR!).scale(scale),
      upper,
      fore: length(hands.R) || upper,
      palm,
    };
    self.shoulders = [found.upperArmL!, found.upperArmR!];
    self.anchors.set("head", { bone: found.head!, rest: restOf.get("head")! });
    const nodes = root.getDescendants(false).filter((n): n is TransformNode => "rotation" in n);
    const chest = CHEST.map((alias) => nodes.find((n) => normaliseBoneName(n.name, prefix) === alias)).find((n) => n !== undefined);
    if (chest) self.anchors.set("chest", { bone: chest, rest: self.modelRotation(chest).clone() });
    self.heights.head = self.bodyPosition(found.head!).y * (Math.abs(root.scaling.y) || 1);
    self.heights.hip = ((self.bodyPosition(found.upperLegL!).y + self.bodyPosition(found.upperLegR!).y) / 2) * (Math.abs(root.scaling.y) || 1);
    // Shoulders against hips: the game's men 1.74, its women 1.41 (VRoid figures, 18.11).
    const span = (a: TransformNode, b: TransformNode) => Vector3.Distance(self.bodyPosition(a), self.bodyPosition(b));
    self.broad = span(found.upperArmL!, found.upperArmR!) / (span(found.upperLegL!, found.upperLegR!) || 1) > MASCULINE_RATIO;
    if (rig.chest) self.spine = new SpineBend(nodes, (n) => normaliseBoneName(n.name, prefix), { toBody: self.toBody, turnOf: (n) => self.modelRotation(n), forget: (n) => self.memo.delete(n), at: (n) => self.bodyPosition(n).scale(scale) });
    self.update();
    return self;
  }

  /** What takes the bend a file's elbow has as bound out of a forearm that hangs, while a clip that has every bone has the arms on the ground: it is told from a straight arm (under way the bent ones hang clear of the hips). Nothing for the few degrees most have. */
  private straighten(side: 0 | 1, hand: TransformNode | null, rest: Matrix, down: Vector3): Pick<DrivenBone, "straight" | "side"> {
    if (!hand) return {};
    const along = Vector3.TransformNormal(hand.position, rest).normalize();
    if (Vector3.Dot(along, down) > Math.cos(BENT)) return {};
    const straight = new Quaternion();
    Quaternion.FromUnitVectorsToRef(along, down, straight);
    this.bent[side] = true;
    return { straight, side };
  }

  /** ... and the hand of such an arm hangs from it as the others' do: turned with the forearm alone, Mori's fingertips went 4 cm into the ground under a palm laid flat. */
  private straightHand(of: "L" | "R", hand: TransformNode, rest: Matrix, prefix: string): Pick<DrivenBone, "straight" | "side"> {
    const side = of === "L" ? 0 : 1;
    const knuckle = this.bent[side] ? hand.getChildren((n): n is TransformNode => normaliseBoneName(n.name, prefix) === MIDDLE_KNUCKLE[of], true)[0] : undefined;
    if (!knuckle) return {};
    const hangs = Vector3.TransformNormal(new Vector3((side ? 1 : -1) * Math.sin(HAND_OUT), -Math.cos(HAND_OUT), 0), this.toBody.transpose()).normalize();
    return { straight: Quaternion.FromUnitVectorsToRef(Vector3.TransformNormal(knuckle.position, rest).normalize(), hangs, new Quaternion()), side };
  }

  /**
   * Applies the rig's current joint rotations. Call after `animateRig`. The fingers follow the
   * rig's as fast as fingers do over `dt` seconds (0: they stay as shown), at once without it.
   */
  update(dt = Infinity): void {
    this.updateFrame();
    this.memo.clear();
    const { joint, tmp, delta, local, back, q } = scratch;
    const toModel = this.toBody.transposeToRef(scratch.toModel);
    const full = fullShown(this.rig);
    this.full?.release();
    if (this.spine) this.spine.bend(this.rig.chest!.rotationQuaternion!);
    if (full) {
      this.memo.clear();
      this.readWhole().layBack(full);
      this.memo.clear();
    }
    for (const b of this.bones) {
      // Joint rotation relative to the body: child local first, then its parents.
      Matrix.IdentityToRef(delta);
      for (let i = b.joints.length - 1; i >= 0; i--) delta.multiplyToRef(localRotation(b.joints[i]!, joint), delta);
      // Body space -> model space: conjugate by the model frame.
      this.toBody.multiplyToRef(delta, tmp);
      tmp.multiplyToRef(toModel, delta);
      const parent = b.node.parent ? this.modelRotation(b.node.parent as TransformNode) : IDENTITY;
      const bare = b.straight && full ? full.straight * full.w[COLLARS + b.side!]! : 0;
      if (bare > 0) b.rest.multiplyToRef(Matrix.FromQuaternionToRef(Quaternion.SlerpToRef(NONE, b.straight!, bare, q), local), back).multiplyToRef(delta, tmp);
      else b.rest.multiplyToRef(delta, tmp);
      tmp.multiplyToRef(parent.transposeToRef(back), local);
      Quaternion.FromRotationMatrixToRef(local, q);
      if (b.node.rotationQuaternion) b.node.rotationQuaternion.copyFrom(q);
      else b.node.rotationQuaternion = q.clone();
      this.memo.delete(b.node);
    }
    const toes = toesUp(this.rig);
    for (const f of this.feet) {
      const { x, y, z } = f.axis;
      const s = Math.sin(toes[f.side] / 2);
      f.bind.multiplyToRef(q.set(x * s, y * s, z * s, Math.cos(toes[f.side] / 2)), (f.node.rotationQuaternion ??= new Quaternion()));
      this.memo.delete(f.node);
    }
    if (full) this.full!.layFeet(full, [rotationOf(this.rig.legL).multiply(rotationOf(this.rig.kneeL)), rotationOf(this.rig.legR).multiply(rotationOf(this.rig.kneeR))]);
    if (dt > 0) this.poseFingers(dt);
    for (const h of this.held) {
      // The prop follows the rig's forearm (gun along the aim) and sits at the model's hand:
      // world = D (forearm turn in body space) = S * R * handRot * toBody, where S undoes the
      // model's scale and glTF mirror so that R stays a proper rotation.
      Matrix.IdentityToRef(delta);
      for (let i = h.joints.length - 1; i >= 0; i--) delta.multiplyToRef(localRotation(h.joints[i]!, joint), delta);
      delta.multiplyToRef(toModel, tmp);
      const hand = this.modelRotation(h.hand).transpose();
      const rs = this.root.scaling;
      const scale = Math.abs(rs.x) || 1;
      const flip = Matrix.Scaling(Math.sign(rs.x) || 1, Math.sign(rs.y) || 1, Math.sign(rs.z) || 1);
      flip.multiply(tmp).multiplyToRef(hand, local);
      Quaternion.FromRotationMatrixToRef(local, q);
      if (h.node.rotationQuaternion) h.node.rotationQuaternion.copyFrom(q);
      else h.node.rotationQuaternion = q.clone();
      Vector3.TransformNormalToRef(Vector3.TransformNormal(h.offset, tmp), hand, h.node.position);
      h.node.position.scaleInPlace(1 / scale);
      h.node.scaling.set((Math.sign(rs.x) || 1) / scale, (Math.sign(rs.y) || 1) / scale, (Math.sign(rs.z) || 1) / scale);
    }
  }

  /** The bones a clip may turn beside the rig's, read once as the model stands on its own, the back bent by nothing: at the first clip laid, or as she is dressed, for how a gait has the shoulders (`upper-fit.ts`). */
  readWhole(): FullBones {
    if (this.full) return this.full;
    const bent = this.rig.chest?.rotationQuaternion;
    if (bent) this.spine?.bend(Quaternion.Identity());
    this.memo.clear();
    const nodes = this.root.getDescendants(false).filter((n): n is TransformNode => "rotation" in n);
    const out = new FullBones(nodes, this.prefix, Math.abs(this.root.scaling.y) || 1, { toBody: this.toBody, turnOf: (n) => this.modelRotation(n), forget: (n) => this.memo.delete(n), at: (n) => this.bodyPosition(n) }, new Map(this.feet.map((f) => [f.node, f.flat])));
    if (bent) this.spine?.bend(bent);
    if (out.body) wearFullBody(this.rig, out.body);
    return (this.full = out);
  }

  /** The fingers alone, as `update` lays them. */
  private poseFingers(dt: number): void {
    if (this.fingers.length === 0) return;
    this.shown.follow(this.rig, dt);
    const spread = fullShown(this.rig)?.spread;
    for (const f of this.fingers) f.curl.bend(this.shown.values, f.side * BENDS_OF_HAND.length, spread?.[f.side]);
  }

  /**
   * Puts a prop (the heroine's gun) in the model's right hand. The prop's axes are the rig
   * forearm's: -Y runs from the elbow to the fingers, so along the aim. `offset` is in them. Returns false if the model has no hand bone.
   */
  holdInRightHand(node: TransformNode, offset: Vector3): boolean {
    if (!this.rightHand) return false;
    node.parent = this.rightHand;
    this.held.push({ node, hand: this.rightHand, joints: this.rightForearm, offset });
    this.update(0);
    return true;
  }

  /**
   * Puts a prop at the model's right wrist turned with the forearm only, not with the hand: the
   * rig's forearm axes (-Y from the elbow to the fingers), whatever the wrist's grip does (a long
   * gun's, G-282). The arm implant's rings sit here. Returns false if the model has no hand bone.
   */
  holdOnRightForearm(node: TransformNode): boolean {
    if (!this.rightHand) return false;
    node.parent = this.rightHand;
    this.held.push({ node, hand: this.rightHand, joints: this.rightForearm.slice(0, -1), offset: Vector3.Zero() });
    this.update(0);
    return true;
  }

  /** The model's shoulders and arm lengths in the rig body's frame, for a hold the rig solves for them (G-282). */
  get reach(): ArmReach {
    return this.armReach!;
  }

  /**
   * The length of `reach.palm` on the figure as built: `wearFigure` widens a model after the retarget measured it, and what hangs in the
   * hand (`held`) is stretched with it, so this one goes with the hand however it is turned.
   */
  get palmLength(): number {
    return (this.reach.palm.length() * Math.abs(this.root.scaling.x)) / this.measuredAt;
  }

  /** How far the shoulders have gone down and ahead from where the file has them: a bent back's (`wearFigure`), in the rig body's metres. */
  shouldersMoved(): { readonly down: number; readonly ahead: number } {
    this.updateFrame();
    this.memo.clear();
    const [l, r] = this.shoulders.map((n) => this.bodyPosition(n).scale(Math.abs(this.root.scaling.y) || 1));
    const middle = Vector3.Center(l!, r!);
    const { shoulderL, shoulderR } = this.reach;
    return { down: (shoulderL.y + shoulderR.y) / 2 - middle.y, ahead: middle.z - (shoulderL.z + shoulderR.z) / 2 };
  }

  /** A man's build (shoulders broad against the hips): the walk and the idle are a man's (ADR-0090). */
  get masculine(): boolean {
    return this.broad;
  }

  /** The model's legs and its file's boots (`readSoles`) as the rig stands on them, at the model's size and build now; null without feet. */
  soles(file: FileSoles | null): Soles | null {
    const scale = Math.abs(this.root.scaling.y) || 1;
    const [left, right] = ([0, 1] as const).map((side): Sole | null => {
      const f = this.feet.find((x) => x.side === side);
      if (!file || !f) return null;
      const points = file[side].slice();
      const p = new Vector3();
      let [toe, heel, ankle] = [0, 0, 0];
      const [c, n] = [Math.cos(f.leg.flat), Math.sin(f.leg.flat)];
      for (let i = 0; i < points.length; i += 3) {
        Vector3.TransformNormalFromFloatsToRef(points[i]!, points[i + 1]!, points[i + 2]!, f.rest, p);
        Vector3.TransformNormalToRef(p, this.toBody, p);
        [points[i], points[i + 1], points[i + 2]] = [p.x * scale, p.y * scale, p.z * scale];
        [toe, heel, ankle] = [Math.max(toe, p.z * scale), Math.max(heel, -p.z * scale), Math.max(ankle, -(p.y * c + p.z * n) * scale)];
      }
      return { hip: f.leg.hip.scale(scale), thigh: f.leg.thigh * scale, shin: f.leg.shin.scale(scale), flat: f.leg.flat, points, toe, heel, ankle, boot: null };
    }) as [Sole | null, Sole | null];
    return left && right ? { feet: withBlade([left, right], file?.blade), wide: Math.abs(this.root.scaling.x) / scale } : null;
  }

  /** A point of the rig body's frame in the model's own (the skeleton's), both in the file's metres. */
  toModel(p: Vector3, out: Vector3): Vector3 {
    return Vector3.TransformNormalToRef(p, this.toBody.transposeToRef(scratch.toModel), out);
  }

  /** The model's head or chest bone itself, to look at (`character-inspect.ts`). */
  anchorBone(name: AnchorBone): TransformNode | null {
    return this.anchors.get(name)?.bone ?? null;
  }

  /** Height of the model's head bone over its feet, in metres (to fit add-ons to the model's size). */
  get headHeight(): number {
    return this.heights.head;
  }

  /** Height of the model's hip joints over its feet, in metres (to seat it: its hips, not the rig's, on a seat). */
  get hipHeight(): number {
    return this.heights.hip;
  }

  /**
   * A node on the model's head or chest bone whose frame is the rig's: at rest its axes are
   * the rig body's (+Y up, +Z forward, the character's left at -X) and its unit is a metre, so
   * a garment add-on authored for the rig only needs its offset from the bone. The head node
   * turns with the head, the chest one with the torso. The caller owns and disposes the node.
   * Null when the model has no such bone.
   */
  anchor(bone: AnchorBone, name: string): TransformNode | null {
    const a = this.anchors.get(bone);
    if (!a) return null;
    // Wanted: anchor -> body = the rig joint's turn. The bone -> body is rest * toBody * turn, so
    // anchor -> bone = (rest * toBody)^-1, split into the model's scale and mirror and a rotation.
    const rs = this.root.scaling;
    const sx = Math.sign(rs.x) || 1;
    const sy = Math.sign(rs.y) || 1;
    const sz = Math.sign(rs.z) || 1;
    const scale = Math.abs(rs.x) || 1;
    const local = Matrix.Scaling(sx, sy, sz).multiply(this.toBody.transpose()).multiply(a.rest.transpose());
    const node = new TransformNode(name, this.root.getScene());
    node.parent = a.bone;
    node.rotationQuaternion = Quaternion.FromRotationMatrix(local);
    node.scaling.set(sx / scale, sy / scale, sz / scale);
    return node;
  }

  /** Stops driving a prop given to `holdInRightHand`, e.g. before it is disposed. */
  release(node: TransformNode): void {
    const i = this.held.findIndex((h) => h.node === node);
    if (i >= 0) this.held.splice(i, 1);
  }

  private updateFrame(): void {
    const r = this.root;
    const s = r.scaling;
    const rot = localRotation(r, new Matrix());
    Matrix.ScalingToRef(Math.sign(s.x) || 1, Math.sign(s.y) || 1, Math.sign(s.z) || 1, this.toBody);
    this.toBody.multiplyToRef(rot, this.toBody);
  }

  /** Rotation of a node in model space (relative to the model root). */
  private modelRotation(node: TransformNode): Matrix {
    if (node === this.root) return IDENTITY;
    const cached = this.memo.get(node);
    if (cached) return cached;
    const own = localRotation(node, new Matrix());
    const parent = node.parent ? this.modelRotation(node.parent as TransformNode) : IDENTITY;
    const out = own.multiply(parent);
    this.memo.set(node, out);
    return out;
  }

  /** Bind position of a node in body space (direction only matters, scale is ignored). */
  private bodyPosition(node: TransformNode): Vector3 {
    let p = Vector3.Zero();
    for (let n: TransformNode | null = node; n && n !== this.root; n = n.parent as TransformNode | null) {
      const parent = n.parent && n.parent !== this.root ? this.modelRotation(n.parent as TransformNode) : IDENTITY;
      p = p.add(Vector3.TransformNormal(n.position, parent));
    }
    return Vector3.TransformNormal(p, this.toBody);
  }
}
