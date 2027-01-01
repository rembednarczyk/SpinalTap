import type { Vec3 } from "@seki/core";
import { Quaternion, type TransformNode, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { turnTowards } from "../clips/leg-pose";
import { rotationOf } from "../clips/pose-lay";
import { type Build, J, standing } from "./skeleton";
import { torsoAxes } from "./torso";

/*
 * The ragdoll's particles on the rig's bones (ADR-0075 §4: no new meshes, the rig's joints and so the
 * dressed model over them). The root stands upright at the figure's facing under the hips' middle,
 * as the car's clips have it; the torso turns about the hips from its particles' box; each limb's
 * upper bone points from its joint to the next, twisted so its knee or elbow folds the way a body
 * does, and the lower bone folds in that plane, no further than a joint can. A pose can be kept
 * (`capturePose`) and eased into the next one (`easeFrom`, the getting up).
 */

const DOWN = new Vector3(0, -1, 0);
/** A knee or an elbow folds this far at most (rad), and the head turns this far from the neck's line. */
const MOST_FOLD = Math.PI - 0.5;
const MOST_HEAD = 1;

const point = (p: Float64Array, i: number): Vector3 => new Vector3(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);

/** `v` without its part along unit `axis`, unit; null when nothing is left. */
const across = (v: Vector3, axis: Vector3): Vector3 | null => {
  const r = v.subtract(axis.scale(Vector3.Dot(v, axis)));
  const l = r.length();
  return l < 1e-6 ? null : r.scaleInPlace(1 / l);
};

/** The rotation taking x, y, z onto the unit axes given. */
const fromAxes = (x: Vector3, y: Vector3, z: Vector3): Quaternion => Quaternion.RotationQuaternionFromAxis(x.clone(), y.clone(), z.clone());

const xyz = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];
const vec = (a: readonly number[]): Vector3 => new Vector3(a[0]!, a[1]!, a[2]!);

/** The torso's frame from its box (`torsoAxes`) as a rotation; null folded flat. */
const boxFrame = (hipL: Vector3, hipR: Vector3, shL: Vector3, shR: Vector3, neck: Vector3): Quaternion | null => {
  const a = torsoAxes(xyz(hipL), xyz(hipR), xyz(shL), xyz(shR), xyz(neck));
  return a ? fromAxes(vec(a.right), vec(a.up), vec(a.ahead)) : null;
};

/** The standing template's box frame (the neck sits a little ahead): the torso's rotation is the box's against it. */
const restBoxes = new WeakMap<Build, Quaternion>();
const restBox = (b: Build): Quaternion => {
  let q = restBoxes.get(b);
  if (!q) {
    const t = standing(b).map(([x, y, z]) => new Vector3(x, y, z));
    q = boxFrame(t[J.hipL]!, t[J.hipR]!, t[J.shL]!, t[J.shR]!, t[J.neck]!) ?? Quaternion.Identity();
    restBoxes.set(b, q);
  }
  return q;
};

const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/**
 * One limb: the upper bone from `a` to `b`, the lower to `c`, under a parent turned `parent` in the
 * world. `fold` is the way the lower bone folds in the limb's frame: -1 back (a knee), +1 ahead (an
 * elbow). `ahead` is the torso's, the limb's twist where it is straight.
 */
const limb = (parent: Quaternion, a: Vector3, b: Vector3, c: Vector3, ahead: Vector3, fold: 1 | -1, upper: TransformNode, lower: TransformNode): void => {
  const along = b.subtract(a).normalize();
  const y = along.scale(-1);
  const lowerDir = c.subtract(b).normalize();
  const bent = across(lowerDir, along);
  const out = lowerDir.subtract(along.scale(Vector3.Dot(lowerDir, along))).length();
  // Bent, the limb faces away from (a knee) or toward (an elbow) its fold, so the joint bends as a body's does.
  let hint = ahead;
  if (bent) {
    const folded = bent.scale(fold);
    const w = smooth(0.1, 0.4, out) * smooth(-0.5, 0, Vector3.Dot(folded, ahead));
    hint = ahead.scale(1 - w).add(folded.scale(w));
  }
  const z = across(hint, y) ?? across(ahead, y) ?? across(new Vector3(0, 0, 1), y) ?? new Vector3(1, 0, 0);
  const q1 = fromAxes(Vector3.Cross(y, z), y, z);
  turnTowards(upper, Quaternion.Inverse(parent).multiply(q1), 1);
  const s = lowerDir.applyRotationQuaternion(Quaternion.Inverse(q1));
  const phi = Math.min(MOST_FOLD, Math.max(0, Math.atan2(fold * s.z, -s.y)));
  const to = new Vector3(0, -Math.cos(phi), fold * Math.sin(phi));
  const q2 = new Quaternion();
  Quaternion.FromUnitVectorsToRef(DOWN, to, q2);
  turnTowards(lower, q2, 1);
};

/**
 * Lays the rig on the particles `p` of a body of build `b`: the root upright at `yaw` under the
 * hips' middle moved by `lead` (the track run on past the body's last step).
 */
export const poseRig = (rig: CharacterRig, p: Float64Array, b: Build, yaw: number, lead: Vec3): void => {
  const at = (i: number): Vector3 => point(p, i);
  const hipL = at(J.hipL);
  const hipR = at(J.hipR);
  const shL = at(J.shL);
  const shR = at(J.shR);
  const neck = at(J.neck);
  const facing = Quaternion.FromEulerAngles(0, yaw, 0);
  const torso = boxFrame(hipL, hipR, shL, shR, neck)?.multiply(Quaternion.Inverse(restBox(b))) ?? facing;
  const mid = hipL.add(hipR).scale(0.5);
  // A dressed model hangs on the body with its hips its own legs' length over its feet (as `poseAtCar`).
  const hipH = rig.hips ?? rig.legL.position.y;
  rig.root.rotation.set(0, yaw, 0);
  rig.root.position.set(mid.x + lead.x, mid.y + lead.y - hipH, mid.z + lead.z);
  const local = Quaternion.Inverse(facing).multiply(torso);
  turnTowards(rig.body, local, 1);
  const hip = new Vector3(0, hipH, 0);
  rig.body.position.copyFrom(hip.subtract(hip.applyRotationQuaternion(local)));
  const ahead = new Vector3(0, 0, 1).applyRotationQuaternion(torso);
  limb(torso, hipL, at(J.knL), at(J.ftL), ahead, -1, rig.legL, rig.kneeL);
  limb(torso, hipR, at(J.knR), at(J.ftR), ahead, -1, rig.legR, rig.kneeR);
  limb(torso, shL, at(J.elL), at(J.haL), ahead, 1, rig.armL, rig.elbowL);
  limb(torso, shR, at(J.elR), at(J.haR), ahead, 1, rig.armR, rig.elbowR);
  const id = Quaternion.Identity();
  turnTowards(rig.wristL, id, 1);
  turnTowards(rig.wristR, id, 1);
  // The head along the neck's line, turned from its rest over the neck no further than a neck can.
  const t = standing(b);
  const rest = new Vector3(t[J.head]![0] - t[J.neck]![0], t[J.head]![1] - t[J.neck]![1], t[J.head]![2] - t[J.neck]![2]).normalize();
  const now = at(J.head).subtract(neck).normalize().applyRotationQuaternion(Quaternion.Inverse(torso));
  const q = new Quaternion();
  Quaternion.FromUnitVectorsToRef(rest, now, q);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
  turnTowards(rig.head, angle > MOST_HEAD ? Quaternion.Slerp(id, q, MOST_HEAD / angle) : q, 1);
};

const jointsOf = (rig: CharacterRig): TransformNode[] => [rig.root, rig.body, rig.head, rig.legL, rig.kneeL, rig.legR, rig.kneeR, rig.armL, rig.elbowL, rig.wristL, rig.armR, rig.elbowR, rig.wristR];

/** A pose kept: the root's and the body's places and every joint's turn. */
export interface RigPose {
  readonly root: Vector3;
  readonly body: Vector3;
  readonly turns: readonly Quaternion[];
}

export const capturePose = (rig: CharacterRig): RigPose => ({
  root: rig.root.position.clone(),
  body: rig.body.position.clone(),
  turns: jointsOf(rig).map((n) => rotationOf(n).clone()),
});

/** Eases the rig from `from` into the pose laid on it now, `k` of the way (0: `from` whole, 1: the pose now). */
export const easeFrom = (rig: CharacterRig, from: RigPose, k: number): void => {
  if (k >= 1) return;
  jointsOf(rig).forEach((n, i) => turnTowards(n, from.turns[i]!, 1 - k));
  rig.root.position.copyFrom(Vector3.Lerp(from.root, rig.root.position, k));
  rig.body.position.copyFrom(Vector3.Lerp(from.body, rig.body.position, k));
};

/** The rig's hips' middle in the world (the body turns about them). */
const hipsOf = (rig: CharacterRig): Vector3 => {
  rig.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(new Vector3(0, rig.hips ?? rig.legL.position.y, 0), rig.body.computeWorldMatrix(true));
};

/** How far a pose was off another: its hips (m; along the ground from the root, which a throw takes with it) and every joint's turn. */
export interface RigOff {
  readonly hips: Vector3;
  readonly turns: readonly Quaternion[];
}
/** How far `from` is off the pose laid on the rig now. */
export const offOf = (rig: CharacterRig, from: RigPose): RigOff => {
  const now = capturePose(rig);
  const hips = hipsOf(rig);
  easeFrom(rig, from, 0);
  const gone = new Vector3(now.root.x - from.root.x, 0, now.root.z - from.root.z);
  const off = { hips: hipsOf(rig).addInPlace(gone).subtractInPlace(hips), turns: from.turns.map((q, i) => Quaternion.Inverse(now.turns[i]!).multiply(q)) };
  easeFrom(rig, now, 0);
  return off;
};
/** Puts the rig `w` of `off` off the pose laid on it now; the root stays where it is. */
export const layOff = (rig: CharacterRig, off: RigOff, w: number): void => {
  const hips = hipsOf(rig).addInPlace(off.hips.scale(w));
  jointsOf(rig).forEach((n, i) => i > 0 && turnTowards(n, rotationOf(n).multiply(off.turns[i]!), w));
  rig.body.position.addInPlace(hips.subtractInPlace(hipsOf(rig)).applyRotationQuaternionInPlace(Quaternion.Inverse(rotationOf(rig.root))));
};

/** The way along the ground from the rig's hips to its head (0: +Z), null with the head over the hips. */
export const lyingWay = (rig: CharacterRig): number | null => {
  const hips = hipsOf(rig);
  const head = rig.head.computeWorldMatrix(true).getTranslation();
  const dx = head.x - hips.x;
  const dz = head.z - hips.z;
  return Math.hypot(dx, dz) < 0.2 ? null : Math.atan2(dx, dz);
};

/** Turns the whole rig by `a` (rad) about the upright through its hips. */
export const yawAboutHips = (rig: CharacterRig, a: number): void => {
  if (Math.abs(a) < 1e-6) return;
  const pivot = hipsOf(rig);
  const r = rig.root.position;
  const x = r.x - pivot.x;
  const z = r.z - pivot.z;
  r.x = pivot.x + x * Math.cos(a) + z * Math.sin(a);
  r.z = pivot.z - x * Math.sin(a) + z * Math.cos(a);
  rig.root.rotation.y += a;
};
