import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { TissueBones } from "../src/renderer/tissue-bones";
import type { TissueSpec } from "../src/renderer/tissue-file";

/** The body with soft tissue as `garmentbuild.py --tkanki` writes it into a file (ADR-0132 E3d: `tlum-tega`, a woman of 45), for the tests of its movement. */

export const TISSUE: TissueSpec = {
  support: { tors: 0.2, nogi: 0.6 },
  bones: [
    { bone: "J_Tk_C_brzuch", tip: [0, 0, -0.109667], at: "tors", mass: 1.6741, stiffness: 2198.4, damping: 48.533, limit: 0.014 },
    { bone: "J_Tk_L_posladki", tip: [0, 0, 0.106542], at: "nogi", mass: 0.9962, stiffness: 1456.86, damping: 30.478, limit: 0.014 },
  ],
};
const HANGS: Readonly<Record<string, string>> = { J_Tk_C_brzuch: "J_Bip_C_Spine", J_Tk_L_posladki: "J_Bip_C_Hips" };

export interface TissueFigure {
  readonly root: TransformNode;
  readonly tissue: TissueBones;
  node(name: string): TransformNode;
}

export const tissueRoot = (spec: TissueSpec = TISSUE): { root: TransformNode; made: Map<string, TransformNode> } => {
  const scene = new Scene(new NullEngine());
  const root = new TransformNode("__root__", scene);
  root.rotationQuaternion = new Quaternion(0, 1, 0, 0);
  root.scaling.set(1, 1, -1);
  const made = new Map<string, TransformNode>();
  const add = (name: string, parent: TransformNode, at: readonly [number, number, number]): void => {
    const n = new TransformNode(`t-${name}`, scene);
    n.parent = parent;
    n.position.set(...at);
    n.rotationQuaternion = Quaternion.Identity();
    made.set(name, n);
  };
  add("J_Bip_C_Hips", root, [0, 0.95, 0]);
  add("J_Bip_C_Spine", made.get("J_Bip_C_Hips")!, [0, 0.1, 0]);
  for (const b of spec.bones) add(b.bone, made.get(HANGS[b.bone]!)!, [0, 0, 0.01]);
  return { root, made };
};

export const tissueFigure = (spec: TissueSpec = TISSUE): TissueFigure => {
  const { root, made } = tissueRoot(spec);
  return { root, tissue: TissueBones.create(root, spec, { prefix: "t-" })!, node: (name) => made.get(name)! };
};

/** The engine's run as `tkanka.py` has it: the hips go up and down at 17.6 rad/s, at most 14 m/s^2, while the figure goes on at 5 m/s. */
export const running = (f: TissueFigure, t: number): void => void f.root.position.set(0, (-14 / 17.6 ** 2) * Math.sin(17.6 * t), 5 * t);

/** Pictures of `seconds`, each after `each` put the figure where it is then; gives each layer's farthest way (mm) after the first `after` seconds. */
export const go = (f: TissueFigure, seconds: number, fps: number, each: (t: number) => void, { after = 0, away = 0, reach = 12, from = 0 } = {}): number[] => {
  const most = f.tissue.swings.map(() => 0);
  for (let i = 1; i <= Math.round(seconds * fps); i++) {
    each(from + i / fps);
    f.tissue.update(1 / fps, away, reach);
    if (i / fps > after) f.tissue.swings.forEach((s, k) => (most[k] = Math.max(most[k]!, s * 1000)));
  }
  return most;
};

/** Where a layer's outermost point is drawn beside its firm place, in the frame of its bone's parent (mm). */
export const drawn = (f: TissueFigure, i = 0, spec: TissueSpec = TISSUE): Vector3 => {
  const tip = new Vector3(...spec.bones[i]!.tip);
  return tip.applyRotationQuaternion(f.node(spec.bones[i]!.bone).rotationQuaternion!).subtract(tip).scale(1000);
};
