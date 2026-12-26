import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { SheetChains } from "../src/renderer/sheet-chains";
import type { SheetHold, SheetSpec } from "../src/renderer/sheet-file";

/** A pair of legs with an apron's sheet before them, as the generator writes them into a file (ADR-0132 E3f), for the tests of its movement. */

type P = readonly [number, number, number];
const HIPS: P = [0, 1, 0];
const BONES: Record<string, P> = { J_Bip_C_Hips: HIPS, J_Bip_L_UpperLeg: [-0.09, 0.96, 0], J_Bip_L_LowerLeg: [-0.08, 0.57, 0], J_Bip_R_UpperLeg: [0.09, 0.96, 0], J_Bip_R_LowerLeg: [0.08, 0.57, 0] };
const PARENT: Record<string, string> = { J_Bip_L_UpperLeg: "J_Bip_C_Hips", J_Bip_R_UpperLeg: "J_Bip_C_Hips", J_Bip_L_LowerLeg: "J_Bip_L_UpperLeg", J_Bip_R_LowerLeg: "J_Bip_R_UpperLeg" };
const COLUMNS = [0.14, 0, -0.14];
const HEIGHTS = [1.14, 1.04, 0.94, 0.84, 0.74, 0.64];
const minus = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const rest: P[][] = COLUMNS.map((x) => HEIGHTS.map((y) => [x, y, x === 0 ? -0.16 : -0.13]));
const holdOf = ([x, y, z]: P): SheetHold[] => {
  const down = Math.min(1, Math.max(0, (1.0 - y) / 0.2));
  const left = 0.5 - x / 0.28;
  return ([["J_Bip_C_Hips", 1 - down], ["J_Bip_L_UpperLeg", down * left], ["J_Bip_R_UpperLeg", down * (1 - left)]] as const).filter(([, share]) => share > 0).map(([bone, share]) => ({ bone, share, at: minus([x, y, z], BONES[bone]!) }));
};
const legs = (["L", "R"] as const).flatMap((s) => {
  const [hip, knee] = [BONES[`J_Bip_${s}_UpperLeg`]!, BONES[`J_Bip_${s}_LowerLeg`]!];
  return [
    { bone: `J_Bip_${s}_UpperLeg`, from: [0, 0, 0] as P, to: minus(knee, hip), radius: [0.095, 0.085] as const, over: "J_Bip_C_Hips", bent: [0.07, 0.08] as const },
    { bone: `J_Bip_${s}_LowerLeg`, from: [0, 0, 0] as P, to: [0, -0.45, 0] as P, radius: [0.085, 0.08] as const, over: `J_Bip_${s}_UpperLeg`, bent: [0.085, 0.08] as const },
  ];
});

export const SHEET: SheetSpec = {
  joints: COLUMNS.map((_, c) => [0, 1, 2, 3].map((r) => `J_Sheet_${c}_${r}`)),
  rest,
  hold: rest.map((chain) => chain.map(holdOf)),
  bulge: [0, 1].map(() => HEIGHTS.map(() => [0, 0, -0.01] as P)),
  legs,
  copies: Object.keys(BONES).map((b) => [`J_Sheet_${b}`, b] as const),
  room: 0.018,
  grip: 0.3,
  fold: 0.8,
};

export interface SheetFigure {
  readonly root: TransformNode;
  readonly sheet: SheetChains;
  /** Lifts the thighs and bends the knees (radians). */
  pose(left: number, right: number, kneeL?: number, kneeR?: number): void;
  /** The chains' points under the belt as the joints show them, in the figure's own frame (across and down a joint draws the cloth together, z is its bare size); the last chain's hem is the last point. */
  points(): Vector3[];
  node(name: string): TransformNode;
  /** Where a bone stands in the file's own pose. */
  bind(bone: string): readonly [number, number, number];
}

export const sheetFigure = (spec: SheetSpec = SHEET, scale = 1): SheetFigure => {
  const scene = new Scene(new NullEngine());
  const root = new TransformNode("__root__", scene);
  root.rotationQuaternion = new Quaternion(0, 1, 0, 0);
  root.scaling.set(scale, scale, -scale);
  const made = new Map<string, TransformNode>();
  const add = (name: string, parent: TransformNode, at: P): void => {
    const n = new TransformNode(`f-${name}`, scene);
    n.parent = parent;
    n.position.set(...at);
    n.rotationQuaternion = Quaternion.Identity();
    made.set(name, n);
  };
  for (const [name, at] of Object.entries(BONES)) add(name, made.get(PARENT[name] ?? "") ?? root, PARENT[name] ? minus(at, BONES[PARENT[name]]!) : at);
  for (const [name, bone] of spec.copies) add(name, root, BONES[bone]!);
  spec.joints.forEach((chain, c) => chain.forEach((name, r) => add(name, root, spec.rest[c]![r + 1]!)));
  const sheet = SheetChains.create(root, spec, "f-")!;
  const turn = (name: string, angle: number): void => void (made.get(name)!.rotationQuaternion = Quaternion.RotationAxis(Vector3.Right(), angle));
  return {
    root,
    sheet,
    pose: (left, right, kneeL = 0, kneeR = 0) => {
      turn("J_Bip_L_UpperLeg", left);
      turn("J_Bip_R_UpperLeg", right);
      turn("J_Bip_L_LowerLeg", -kneeL);
      turn("J_Bip_R_LowerLeg", -kneeR);
    },
    points: () =>
      spec.joints.flatMap((chain, c) =>
        chain.map((name, r) => {
          const n = made.get(name)!;
          const to = spec.rest[c]![r + 2]!;
          const own = new Vector3(...minus(to, spec.rest[c]![r + 1]!));
          return own.multiply(n.scaling).applyRotationQuaternion(n.rotationQuaternion!).add(n.position).scale(1 / n.scaling.z);
        }),
      ),
    node: (name) => made.get(name)!,
    bind: (bone) => BONES[bone]!,
  };
};

/** The legs of a walk at the time `t` (s): a stride a second. */
export const stride = (f: SheetFigure, t: number, high = 0.55): void => {
  const a = Math.sin(t * Math.PI * 2);
  f.pose(high * a, -high * a, 0.6 * Math.max(0, -a) ** 2, 0.6 * Math.max(0, a) ** 2);
};
