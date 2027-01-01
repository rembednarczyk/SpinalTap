import { Quaternion, type Scene, TransformNode, Vector3 } from "../babylon";
import type { Gear, HungOn } from "./carry-gear";
import type { CharacterRig } from "./characters";

/**
 * The blade is carried on the back (the baton hangs in the left hip holster): its holder sits
 * on the sling, turned against the long gun's diagonal so the two cross, the handle over the
 * right shoulder for the right hand, the blade flat on the back and a little off it, clear of the
 * gun. It rides `lift` metres up its own line, so the handle stands over the shoulder and the
 * tip ends at the hip, not at the knee.
 */
const BLADE_ON_BACK = { z: -0.035, turn: -1.4, lift: 0.12 } as const;

/**
 * Where weapons put away hang: on the rig's body at its own proportions, or in the belts and
 * holsters of a dressed model (ADR-0132 E14i), each on the bone its holster goes with.
 */
export class Stowage {
  readonly holsterR: TransformNode;
  readonly holsterL: TransformNode;
  readonly blade: TransformNode;
  readonly back: TransformNode;
  private readonly sling: TransformNode;
  /** Each node as it hangs on the rig, before fitting it to a model's size. */
  private readonly onRig: readonly { readonly node: TransformNode; readonly parent: TransformNode; readonly at: Vector3; readonly turn: Quaternion; readonly sized: boolean }[];

  constructor(rig: CharacterRig, name: string, scene: Scene) {
    const node = (n: string, parent: TransformNode, x: number, y: number, z: number) => {
      const t = new TransformNode(`${name}-${n}`, scene);
      t.parent = parent;
      t.position.set(x, y, z);
      return t;
    };
    // Holsters on their own nodes: the rig's gunHip bone is folded to zero while drawn.
    const hip = rig.gunHip?.position ?? { x: 0.165, y: rig.head.position.y * 0.56, z: 0.025 };
    this.holsterR = node("holsterR", rig.body, hip.x, hip.y, hip.z);
    this.holsterR.rotationQuaternion = Quaternion.FromEulerAngles(0, Math.PI, 0);
    this.holsterL = node("holsterL", rig.body, -hip.x, hip.y + 0.05, -0.02);
    this.holsterL.rotationQuaternion = Quaternion.FromEulerAngles(0.15, 0, 0.12);
    // Across the back, muzzle down to the left, like a sling.
    this.sling = node("sling", rig.body, 0, rig.head.position.y * 0.8, -0.15);
    this.sling.rotation.set(0, 0, 0.7);
    // A hand mount puts the gun's top towards +Z; turned about the barrel, the gun lies flat on the back.
    const flat = Quaternion.RotationAxis(Vector3.Up(), Math.PI / 2);
    this.back = node("back", this.sling, 0, 0, 0);
    this.back.rotationQuaternion = flat;
    const turn = Quaternion.RotationAxis(new Vector3(0, 0, 1), BLADE_ON_BACK.turn);
    // Up its own line (the handle is +Y of a hand mount), then off the back.
    const up = new Vector3(0, BLADE_ON_BACK.lift, 0).applyRotationQuaternion(turn);
    this.blade = node("bladeBack", this.sling, up.x, up.y, BLADE_ON_BACK.z);
    // Turned on the back first, then laid flat about its own length.
    this.blade.rotationQuaternion = turn.multiply(flat);
    this.onRig = [this.holsterR, this.holsterL, this.sling, this.back, this.blade].map((n) => ({
      node: n, parent: n.parent as TransformNode, at: n.position.clone(), turn: n.rotationQuaternion?.clone() ?? Quaternion.FromEulerVector(n.rotation), sized: n.parent === rig.body,
    }));
  }

  /**
   * On the rig's body, moved by `fit`, a model's head height against the rig's, so the gun stays at
   * its hip; what `gear` carries hangs in it instead.
   */
  hang(fit: number, gear: Gear | null): void {
    for (const { node, parent, at, turn, sized } of this.onRig) put(node, { bone: parent, position: sized ? at.scale(fit) : at, turn, scaling: Vector3.One() });
    for (const [node, on] of [[this.holsterR, gear?.hip], [this.holsterL, gear?.melee], [this.blade, gear?.melee], [this.back, gear?.back]] as const) if (on) put(node, on);
  }

  dispose(): void {
    for (const { node } of this.onRig) node.dispose();
  }
}

const put = (node: TransformNode, { bone, position, turn, scaling }: HungOn): void => {
  node.parent = bone;
  node.position.copyFrom(position);
  node.rotationQuaternion = turn.clone();
  node.scaling.copyFrom(scaling);
};
