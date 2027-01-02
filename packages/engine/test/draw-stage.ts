import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Matrix, Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import { type ArmsNow, type DrawWay, type DrawnWeapon, chestWithHand, layInFist, reachForWeapon, reachesForWeapon } from "../src/renderer/draw-reach";
import { freshWorld } from "../src/renderer/loadout";
import type { ShoulderOut } from "../src/renderer/shoulder-out";
import type { TwoHandGrip } from "../src/renderer/two-hand-grip";

/*
 * Arms alone with Seki's measures, each weapon where it hangs on her and where she holds it (read off her model standing, ADR-0132 E14j):
 * the ways of `draw-reach.ts` without a model's seconds.
 */

const scene = new Scene(new NullEngine());
export const DT = 1 / 60;
type Vec = readonly [number, number, number];
type Turn = readonly [number, number, number, number];
/** A weapon's holder: where, and its own x, y and z in the body's frame. */
type Place = readonly [at: Vec, x: Vec, y: Vec, z: Vec];
/** The pose the weapon is held in: the right arm's joints and the left one's. */
interface Hang {
  readonly stowed: Place;
  readonly held: Place;
  readonly joints: readonly Turn[];
  readonly grip: TwoHandGrip | null;
}
const RIFLE: TwoHandGrip = { grip: { x: -0.115, y: -0.015 }, fist: { x: -0.15, y: -0.045 }, fore: { x: 0.085, y: 0.048 }, mag: { x: 0.01, y: -0.13 }, butt: { x: -0.4, y: 0.03 }, shouldered: true, pitch: 0.2, yaw: 0.3 } as TwoHandGrip;
const MELEE: Pick<Hang, "held" | "joints" | "grip"> = {
  held: [[0.376, 1.01, 0.202], [0.918, 0.385, -0.09], [0.396, -0.894, 0.209], [0, -0.228, -0.974]],
  joints: [[0.095, -0.001, 0.297, 0.95], [-0.414, 0.001, 0.05, 0.909], [-0.297, 0, 0.07, 0.952], [-0.176, -0.004, -0.277, 0.945], [-0.229, 0.004, 0.09, 0.969], [-0.023, 0, -0.058, 0.998]],
  grip: null,
};
/** Her arms hanging, before a long gun is out. */
const DOWN: readonly Turn[] = [[0, 0, 0.095, 0.995], [-0.09, 0.002, -0.023, 0.996], [0, 0, 0, 1], [0, 0, -0.126, 0.992], [-0.09, -0.002, 0.022, 0.996], [0, 0, 0, 1]];
const HANGS: Readonly<Record<DrawWay, Hang>> = {
  hip: {
    stowed: [[0.188, 0.984, -0.008], [0.97, 0.207, -0.13], [-0.208, 0.978, 0], [0.127, 0.027, 0.992]],
    held: [[0.197, 0.948, 0.338], [0.996, 0.07, -0.053], [-0.085, 0.589, -0.804], [-0.025, 0.805, 0.592]],
    joints: [[-0.159, 0.013, 0.087, 0.983], [-0.302, 0.029, -0.04, 0.952], [0, 0, 0, 1], [0.091, -0.006, -0.13, 0.987], [-0.126, 0, 0.02, 0.992], [0.004, 0, 0.085, 0.996]],
    grip: null,
  },
  back: {
    stowed: [[-0.044, 1.125, -0.154], [0.187, -0.141, -0.972], [-0.55, 0.805, -0.223], [0.814, 0.577, 0.073]],
    held: [[-0.06, 1.137, 0.271], [0.501, 0, 0.865], [0.81, 0.351, -0.469], [-0.303, 0.937, 0.176]],
    joints: [[-0.149, -0.323, 0.196, 0.914], [-0.7, 0, 0, 0.714], [0.256, 0.182, -0.365, 0.876], [0, 0, -0.14, 0.99], [-0.09, -0.001, 0.006, 0.996], [0, 0, 0, 1]],
    grip: RIFLE,
  },
  shoulder: { ...MELEE, stowed: [[0.155, 1.346, -0.116], [0.211, -0.209, -0.955], [0.763, 0.645, 0.027], [0.61, -0.735, 0.296]] },
  belt: { ...MELEE, stowed: [[-0.203, 0.95, -0.008], [0.998, -0.065, 0], [0.065, 0.998, 0], [0, 0, 1]] },
};
const [UPPER, FORE] = [0.227, 0.223];
const SHOULDER = new Vector3(0.129, 1.324, -0.007);
const COLLAR = new Vector3(0.026, 1.34, -0.012);

const v3 = (v: Vec): Vector3 => Vector3.FromArray(v as unknown as number[]);
const node = (parent: TransformNode | null, at: Vector3 = Vector3.Zero()): TransformNode => {
  const n = new TransformNode("n", scene);
  n.parent = parent;
  n.position.copyFrom(at);
  n.rotationQuaternion = Quaternion.Identity();
  return n;
};
const put = (n: TransformNode, [at, x, y, z]: Place): void => {
  n.position.copyFrom(v3(at));
  Quaternion.RotationQuaternionFromAxisToRef(v3(x).normalize(), v3(y).normalize(), v3(z).normalize(), n.rotationQuaternion!);
};

/** What one frame of it shows, in the body's frame (m). */
export interface Shown {
  readonly drawn: number;
  readonly fist: Vector3;
  readonly elbow: Vector3;
  readonly left: Vector3;
  /** The weapon where it is drawn: on the body, from the half in the hand. */
  readonly at: Vector3;
  readonly barrel: Vector3;
  /** Where a weapon in the fist points as the hand has it (-Y of the fist along the fingers). */
  readonly inHand: Vector3;
  readonly grip: Vector3;
  readonly stowedGrip: Vector3;
  readonly out: ShoulderOut | null;
  readonly chest: number;
}

/** One figure whose hand goes the way `way`; `frame` sets how far drawn it is, then shows it. */
export const reacher = (way: DrawWay) => {
  let hang = HANGS[way];
  const body = node(null);
  const chest = node(body);
  const shoulders = { R: SHOULDER, L: new Vector3(-SHOULDER.x, SHOULDER.y, SHOULDER.z) };
  const armOf = (side: "R" | "L") => {
    const arm = node(chest, shoulders[side]);
    const elbow = node(arm, new Vector3(0, -UPPER, 0));
    return [arm, elbow, node(elbow, new Vector3(0, -FORE, 0))] as const;
  };
  const [right, left] = [armOf("R"), armOf("L")];
  const fist = node(right[2], new Vector3(-0.007, -0.097, 0.014));
  const [stowed, gunHold, inFist] = [node(body), node(body), node(fist)];
  const legL = node(body, new Vector3(-0.083, 0.905, 0));
  const rig = {
    root: body, body, chest, armR: right[0], elbowR: right[1], wristR: right[2], armL: left[0], elbowL: left[1], wristL: left[2], gunHold, legL, kneeL: node(legL, new Vector3(0, -0.4, 0)),
    drawn: 0, drawTarget: true, aimHold: 0, dying: null, roll: null, climbBlend: 0, knockout: 0, stagger: 0, grip: hang.grip,
  } as unknown as CharacterRig & Record<"drawn" | "dying" | "climbBlend" | "stagger", number>;
  Object.assign(rig, { reach: { shoulderR: SHOULDER, shoulderL: shoulders.L, upper: UPPER, fore: FORE, palm: new Vector3(0.011, -0.062, 0.004) } });
  const at = (n: TransformNode): Vector3 => freshWorld(n).getTranslation();
  let weapon: DrawnWeapon = { way, stowed, held: hang.grip ? gunHold : inFist, grip: hang.grip, fist: fist.position };
  const frame = (drawn: number): Shown => {
    rig.drawn = drawn;
    right[0].position.copyFrom(SHOULDER);
    chest.rotationQuaternion!.copyFromFloats(0, 0, 0, 1);
    // As the rig's own pose sets them, in angles; a long gun's arms hang until it is out.
    const joints = hang.grip && drawn < 0.5 ? DOWN : hang.joints;
    [...right, ...left].forEach((n, i) => {
      n.rotation.copyFrom(new Quaternion(...joints[i]!).toEulerAngles());
      n.rotationQuaternion = null;
    });
    put(stowed, hang.stowed);
    put(gunHold, hang.held);
    // In the fist as the pose holds it.
    inFist.position.setAll(0);
    freshWorld(gunHold).multiply(Matrix.Invert(freshWorld(fist))).decompose(undefined, inFist.rotationQuaternion!);
    let [out, turn] = [null as ShoulderOut | null, 0];
    if (reachesForWeapon(rig, DT)) {
      turn = chestWithHand(rig, way);
      const arms: ArmsNow = { shoulderR: SHOULDER, elbowR: at(right[1]), wristR: at(right[2]), shoulderL: shoulders.L, collarR: COLLAR, upper: UPPER, fore: FORE, palm: new Vector3(0.011, -0.062, 0.004) };
      out = reachForWeapon(rig, weapon, arms, freshWorld);
      if (out) right[0].position.copyFrom(SHOULDER.subtract(COLLAR).applyRotationQuaternion(out.turn).add(COLLAR).add(out.slide));
      layInFist(rig, weapon, freshWorld);
    }
    const shown = drawn >= 0.5 ? weapon.held : stowed;
    const world = freshWorld(shown);
    const gripOf = (m: Matrix): Vector3 => {
      const g = hang.grip;
      return g ? m.getTranslation().add(Vector3.TransformNormal(new Vector3(0, g.grip.x - g.fist.x, g.fist.y - g.grip.y), m)) : m.getTranslation();
    };
    return { drawn, fist: at(fist), elbow: at(right[1]), left: at(left[2]), at: world.getTranslation(), barrel: Vector3.TransformNormal(Vector3.Down(), world), inHand: Vector3.Down().applyRotationQuaternion(inFist.rotationQuaternion!), grip: gripOf(world), stowedGrip: gripOf(freshWorld(stowed)), out, chest: turn };
  };
  return {
    rig,
    frame,
    /** All of a draw and then of putting away, in the game's frames. */
    both: (): { up: Shown[]; down: Shown[] } => {
      const up = Array.from({ length: 25 }, (_, i) => frame(i / 24));
      return { up, down: Array.from({ length: 24 }, (_, i) => frame(1 - (i + 1) / 24)) };
    },
    /** The left thigh straight ahead by so much (0 stands). */
    raise: (ahead: number): void => void legL.rotationQuaternion!.copyFrom(Quaternion.RotationAxis(Vector3.Right(), -Math.asin(ahead))),
    /** Another weapon in its turn: where it hangs and how she holds it. */
    takes: (next: DrawWay): void => {
      hang = HANGS[next];
      way = next;
      Object.assign(rig, { grip: hang.grip });
      weapon = { way: next, stowed, held: hang.grip ? gunHold : inFist, grip: hang.grip, fist: fist.position };
    },
  };
};
