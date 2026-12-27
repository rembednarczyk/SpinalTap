import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Bone, Matrix, MeshBuilder, Quaternion, Scene, Skeleton, TransformNode, Vector3 } from "../src/babylon";
import { SheetChains } from "../src/renderer/sheet-chains";
import type { SheetSpec } from "../src/renderer/sheet-file";
import coat from "./coat-sheets.json";

/**
 * Legs in the trial coat (ADR-0132 E3f): `coat-sheets.json` has the two flaps and the places of the bones as `garmentbuild.py` wrote them into Kurosawa's file
 * (`tools/blender/garments/test/test_coat.py` says so when they part); the figure is turned about as the loader turns a VRM.
 */

type P = readonly [number, number, number];
export const FLAPS = coat.sheets as unknown as readonly [SheetSpec, SheetSpec];
export const PLACES = coat.bones as unknown as Readonly<Record<string, P>>;
const PARENT: Record<string, string> = { J_Bip_L_UpperLeg: "J_Bip_C_Hips", J_Bip_R_UpperLeg: "J_Bip_C_Hips", J_Bip_L_LowerLeg: "J_Bip_L_UpperLeg", J_Bip_R_LowerLeg: "J_Bip_R_UpperLeg" };
const minus = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export interface CoatFigure {
  readonly root: TransformNode;
  readonly sheets: readonly SheetChains[];
  /** Lifts the thighs, bends the knees (radians) and sinks the hips by `down` (m). */
  pose(left: number, right: number, kneeL?: number, kneeR?: number, down?: number): void;
  turn(angle: number): void;
  /** A picture; `each` before each of `seconds` of them. */
  run(seconds: number, each?: (t: number) => void, fps?: number): void;
  /** Where joint `r` of chain `c` of the left (0) or the right flap (1) is drawn, in the figure's own frame: across to the left is -x, ahead is -z. */
  at(flap: 0 | 1, c: number, r: number): Vector3;
  node(name: string): TransformNode;
  /** The joints' bones, in the order of the sheets, on which a mesh under the root hangs. */
  readonly skeleton: Skeleton;
}

export const coatFigure = (flaps: readonly SheetSpec[] = FLAPS): CoatFigure => {
  const scene = new Scene(new NullEngine());
  const root = new TransformNode("__root__", scene);
  const turn = (angle: number): void => void (root.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), angle).multiply(new Quaternion(0, 1, 0, 0)));
  turn(0);
  root.scaling.set(1, 1, -1);
  const made = new Map<string, TransformNode>();
  const add = (name: string, parent: TransformNode, at: P): void => {
    const n = new TransformNode(`c-${name}`, scene);
    n.parent = parent;
    n.position.set(...at);
    n.rotationQuaternion = Quaternion.Identity();
    made.set(name, n);
  };
  for (const [name, at] of Object.entries(PLACES).sort(([a], [b]) => (PARENT[a] ? (PARENT[PARENT[a]!] ? 2 : 1) : 0) - (PARENT[b] ? (PARENT[PARENT[b]!] ? 2 : 1) : 0)))
    add(name, made.get(PARENT[name] ?? "") ?? root, PARENT[name] ? minus(at, PLACES[PARENT[name]!]!) : at);
  for (const s of flaps) {
    for (const [name, bone] of s.copies) add(name, root, PLACES[bone]!);
    s.joints.forEach((chain, c) => chain.forEach((name, r) => add(name, root, s.rest[c]![r + 1]!)));
  }
  const skeleton = new Skeleton("coat", "coat", scene);
  for (const name of flaps.flatMap((s) => s.joints.flat())) new Bone(name, skeleton, null, Matrix.Identity()).linkTransformNode(made.get(name)!);
  const cloth = MeshBuilder.CreateBox("cloth", {}, scene);
  cloth.parent = root;
  cloth.skeleton = skeleton;
  const sheets = SheetChains.allOf(root, flaps, "c-");
  const lift = (name: string, angle: number): void => void (made.get(name)!.rotationQuaternion = Quaternion.RotationAxis(Vector3.Right(), angle));
  return {
    root,
    sheets,
    skeleton,
    turn,
    pose: (left, right, kneeL = 0, kneeR = 0, down = 0) => {
      lift("J_Bip_L_UpperLeg", left);
      lift("J_Bip_R_UpperLeg", right);
      lift("J_Bip_L_LowerLeg", -kneeL);
      lift("J_Bip_R_LowerLeg", -kneeR);
      made.get("J_Bip_C_Hips")!.position.y = PLACES.J_Bip_C_Hips![1] - down;
    },
    run: (seconds, each = () => undefined, fps = 60) => {
      for (let i = 1; i <= Math.round(seconds * fps); i++) {
        each(i / fps);
        for (const s of sheets) s.update(1 / fps, 0, 12);
      }
    },
    at: (flap, c, r) => {
      const n = made.get(flaps[flap]!.joints[c]![r]!)!;
      return n.position.scale(0.5); // drawn with half the weight, so twice as large
    },
    node: (name) => made.get(name)!,
  };
};

/** A runner's legs at the time `t` (s), three steps a second. */
export const running = (f: CoatFigure, t: number): void => {
  const a = Math.sin(t * Math.PI * 3);
  f.pose(0.75 * a + 0.15, -0.75 * a + 0.15, 0.5 + 1.1 * Math.max(0, -a), 0.5 + 1.1 * Math.max(0, a));
};
/** Down on the right knee by the share `much`, the left thigh raised, as in the game's crouch. */
export const crouch = (f: CoatFigure, much: number): void => f.pose(1.45 * much, 0.1 * much, 1.5 * much, 1.7 * much, 0.45 * much);
/** On a seat by the share `much`. */
export const seated = (f: CoatFigure, much: number): void => f.pose(1.5 * much, 1.5 * much, 1.5 * much, 1.5 * much, 0.42 * much);
