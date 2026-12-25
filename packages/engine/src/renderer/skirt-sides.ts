import { type Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { findHumanoidBones } from "./model-rig";

/*
 * Where a file's skirt hangs now (G-2097): its cloth bones (`spring-bones.ts`) trail the thighs, swing out
 * as she turns and fly on when she is pushed, and the arms beside it have to know. Each side is
 * told as three panels, behind, beside and before the leg; a panel is one swing from how the file has it, about its
 * bone's own joint, in the frame of the thigh or of the hips that carry it.
 */

/** One panel of a skirt. */
export interface SkirtPanel {
  /** Its joint from the hip joint of the side's leg: aside as the rig has it, down and ahead (m, the rig body's). */
  readonly from: Vector3;
  /** How far ahead of the hip joint its hem is in the file (m, the rig body's). */
  readonly hem: number;
  /** It goes with the side's thigh, not with the hips. */
  readonly onThigh: boolean;
  /** How it hangs against the file, in the frame of what carries it; undone. */
  readonly undo: Quaternion;
}

/** A side's panels: behind, beside and before the leg. */
export type SkirtSide = readonly [SkirtPanel, SkirtPanel, SkirtPanel];
const PANELS = ["Back", "Side", "Front"] as const;

/** A panel's bones, their parent's frame to the rig body's, the way they hang in the file, and the swing since undone. */
interface Chain {
  readonly bones: readonly TransformNode[];
  readonly toBody: Matrix;
  readonly bind: Vector3;
  /** Where it hung a frame ago. */
  readonly was: Vector3;
  readonly undo: Quaternion;
}

const turnOf = (n: TransformNode): Quaternion => n.rotationQuaternion ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);

/** The bones from `top` down to the last one. */
const chainOf = (top: TransformNode): TransformNode[] => {
  const next = top.getChildTransformNodes(true)[0];
  return next ? [top, ...chainOf(next)] : [top];
};

/** How much of a frame's swing is added to where the cloth is. */
const LEAD = 1;
const [now, tip] = [new Vector3(), new Vector3()];

/** Follows the sides of one dressed model's skirt. Made while its bones are as the file has them. */
export class SkirtSides {
  private constructor(
    readonly sides: readonly [SkirtSide, SkirtSide],
    private readonly chains: readonly Chain[],
  ) {}

  /** Null when the file has no skirt with bones of its own. */
  static create(rig: CharacterRig, root: TransformNode, prefix: string): SkirtSides | null {
    const nodes = root.getChildTransformNodes(false);
    const legs = findHumanoidBones(nodes, prefix);
    const fromBody = rig.body.computeWorldMatrix(true).clone().invert();
    const inBody = (n: TransformNode): Matrix => n.computeWorldMatrix(true).multiply(fromBody);
    const chains: Chain[] = [];
    const panel = (side: "L" | "R", part: string): SkirtPanel | null => {
      const name = new RegExp(`J_Sec_${side}_Skirt${part}1?$`);
      const [top, leg] = [nodes.find((n) => name.test(n.name)), legs[`upperLeg${side}`]];
      if (!top || !leg) return null;
      const bones = chainOf(top);
      for (const n of [...bones].reverse()) n.computeWorldMatrix(true);
      const hip = inBody(leg).getTranslation();
      const at = inBody(top).getTranslation().subtract(hip);
      const toBody = inBody(top.parent as TransformNode);
      const undo = new Quaternion();
      const bind = SkirtSides.way(bones, toBody, new Vector3());
      chains.push({ bones, toBody, bind, was: bind.clone(), undo });
      const hem = inBody(bones[bones.length - 1]!).getTranslation().z - hip.z;
      return { from: at, hem, onThigh: top.parent === leg || top.parent?.parent === leg, undo };
    };
    const sides = (["L", "R"] as const).map((s) => PANELS.map((part) => panel(s, part)));
    if (sides.some((s) => s.some((p) => !p))) return null;
    return new SkirtSides(sides as unknown as readonly [SkirtSide, SkirtSide], chains);
  }

  /** From its joint to its hem, in the rig body's frame as if what carries it had not turned. */
  private static way(bones: readonly TransformNode[], toBody: Matrix, out: Vector3): Vector3 {
    tip.setAll(0);
    for (let i = bones.length - 1; i > 0; i--) tip.addInPlace(bones[i]!.position).rotateByQuaternionToRef(turnOf(bones[i - 1]!), tip);
    return Vector3.TransformNormalToRef(tip, toBody, out).normalize();
  }

  /** Reads the bones, and where they will hang a frame on: the arms are posed before the cloth moves again. */
  update(): void {
    for (const { bones, toBody, bind, was, undo } of this.chains) {
      SkirtSides.way(bones, toBody, now);
      now.scaleToRef(1 + LEAD, tip).subtractInPlace(was.scaleInPlace(LEAD)).normalize();
      was.copyFrom(now);
      Quaternion.FromUnitVectorsToRef(tip, bind, undo);
    }
  }
}
