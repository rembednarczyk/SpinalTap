import { Quaternion } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { onToes, putOnToes } from "../toes-up";

/*
 * A figure's pose in plain numbers: kept every frame, laid back on it and asked where its joints were, without a
 * matrix or an object made. A transition (`cut-blow.ts`) asks that some ten times a frame.
 */

type Node = CharacterRig["body"];
export interface Shown {
  /** Per node its turn: three angles or a quaternion. */
  readonly turns: Float64Array;
  /** Where the body and the long gun's hold are, then what the hands do and how far the boot behind stands on its toes. */
  readonly rest: Float64Array;
}
/** The nodes, the parents first, and which of them each hangs on (-1: the root). */
export interface Skeleton {
  readonly nodes: readonly Node[];
  readonly on: readonly number[];
}
/** The body's place in the nodes, the long gun's hold and the knees: the ankles hang on these. */
const [BODY, GUN, KNEES] = [0, 12, [4, 5]] as const;
/** The rig's shin (m, `humanoid.ts`): the ankle hangs that far under the knee. */
const SHIN = 0.42;

export const skeletonOf = (nodes: readonly Node[]): Skeleton => ({ nodes, on: nodes.map((n) => nodes.indexOf(n.parent as Node)) });
export const blankShown = (nodes: number): Shown => ({ turns: new Float64Array(nodes * 4), rest: new Float64Array(11) });

/** Writes the figure's pose into `to`. */
export const keep = (rig: CharacterRig, { nodes }: Skeleton, { turns, rest }: Shown): void => {
  for (let i = 0, at = 0; i < nodes.length; i++, at += 4) {
    const n = nodes[i]!;
    const q = n.rotationQuaternion;
    turns[at] = q ? q.x : n.rotation.x;
    turns[at + 1] = q ? q.y : n.rotation.y;
    turns[at + 2] = q ? q.z : n.rotation.z;
    turns[at + 3] = q ? q.w : NaN;
  }
  const [b, g] = [rig.body.position, rig.gunHold.position];
  rest[0] = b.x;
  rest[1] = b.y;
  rest[2] = b.z;
  rest[3] = g.x;
  rest[4] = g.y;
  rest[5] = g.z;
  for (let side = 0; side < 2; side++) {
    rest[6 + side] = rig.hands.fist[side]!;
    rest[8 + side] = rig.hands.hold[side]!;
  }
  rest[10] = onToes(rig);
};

/** The turn read last (`readTurn`). */
const turn = { x: 0, y: 0, z: 0, w: 1 };
const readTurn = (turns: Float64Array, at: number): void => {
  const x = turns[at]!;
  const y = turns[at + 1]!;
  const z = turns[at + 2]!;
  const w = turns[at + 3]!;
  if (!Number.isNaN(w)) {
    turn.x = x;
    turn.y = y;
    turn.z = z;
    turn.w = w;
    return;
  }
  // Yaw, pitch, roll, as the engine has them.
  const sr = Math.sin(z / 2);
  const cr = Math.cos(z / 2);
  const sp = Math.sin(x / 2);
  const cp = Math.cos(x / 2);
  const sy = Math.sin(y / 2);
  const cy = Math.cos(y / 2);
  turn.x = cy * sp * cr + sy * cp * sr;
  turn.y = sy * cp * cr - cy * sp * sr;
  turn.z = cy * cp * sr - sy * sp * cr;
  turn.w = cy * cp * cr + sy * sp * sr;
};

/** Lays `shown` on the figure. */
export const layShown = (rig: CharacterRig, { nodes }: Skeleton, { turns, rest }: Shown): void => {
  for (let i = 0, at = 0; i < nodes.length; i++, at += 4) {
    const n = nodes[i]!;
    if (n.rotationQuaternion) {
      readTurn(turns, at);
      n.rotationQuaternion.set(turn.x, turn.y, turn.z, turn.w);
    } else if (Number.isNaN(turns[at + 3]!)) n.rotation.set(turns[at]!, turns[at + 1]!, turns[at + 2]!);
    // Still told by its angles: whoever poses it next writes those.
    else n.rotation.copyFrom(new Quaternion(turns[at], turns[at + 1], turns[at + 2], turns[at + 3]).toEulerAngles());
  }
  rig.body.position.set(rest[0]!, rest[1]!, rest[2]!);
  rig.gunHold.position.set(rest[3]!, rest[4]!, rest[5]!);
  for (const side of [0, 1] as const) {
    rig.hands.fist[side] = rest[6 + side]!;
    rig.hands.hold[side] = rest[8 + side]!;
  }
  putOnToes(rig, rest[10]!);
};

/** The turns of the nodes against the root, for the chain down them. */
const down = new Float64Array(13 * 4);
/** Where the joints of `shown` and its ankles are in the figure's frame (m; x, y and z each), into `into`. */
export const jointsIn = ({ nodes, on }: Skeleton, { turns, rest }: Shown, into: Float64Array): Float64Array => {
  /** The point at `x`, `y` and `z` from node `p`, as the `to`th. */
  const put = (p: number, x: number, y: number, z: number, to: number): void => {
    const qx = down[p * 4]!;
    const qy = down[p * 4 + 1]!;
    const qz = down[p * 4 + 2]!;
    const qw = down[p * 4 + 3]!;
    const tx = 2 * (qy * z - qz * y);
    const ty = 2 * (qz * x - qx * z);
    const tz = 2 * (qx * y - qy * x);
    into[to * 3] = into[p * 3]! + x + qw * tx + qy * tz - qz * ty;
    into[to * 3 + 1] = into[p * 3 + 1]! + y + qw * ty + qz * tx - qx * tz;
    into[to * 3 + 2] = into[p * 3 + 2]! + z + qw * tz + qx * ty - qy * tx;
  };
  for (let i = 0; i < nodes.length; i++) {
    const p = on[i]!;
    const at = i === BODY ? 0 : i === GUN ? 3 : -1;
    const local = nodes[i]!.position;
    const x = at < 0 ? local.x : rest[at]!;
    const y = at < 0 ? local.y : rest[at + 1]!;
    const z = at < 0 ? local.z : rest[at + 2]!;
    readTurn(turns, i * 4);
    const bx = turn.x;
    const by = turn.y;
    const bz = turn.z;
    const bw = turn.w;
    if (p < 0) {
      into[i * 3] = x;
      into[i * 3 + 1] = y;
      into[i * 3 + 2] = z;
      down[i * 4] = bx;
      down[i * 4 + 1] = by;
      down[i * 4 + 2] = bz;
      down[i * 4 + 3] = bw;
      continue;
    }
    put(p, x, y, z, i);
    const ax = down[p * 4]!;
    const ay = down[p * 4 + 1]!;
    const az = down[p * 4 + 2]!;
    const aw = down[p * 4 + 3]!;
    down[i * 4] = ax * bw + ay * bz - az * by + aw * bx;
    down[i * 4 + 1] = -ax * bz + ay * bw + az * bx + aw * by;
    down[i * 4 + 2] = ax * by - ay * bx + az * bw + aw * bz;
    down[i * 4 + 3] = -ax * bx - ay * by - az * bz + aw * bw;
  }
  for (let side = 0; side < 2; side++) put(KNEES[side]!, 0, -SHIN, 0, nodes.length + side);
  return into;
};
export const blankJoints = (nodes: number): Float64Array => new Float64Array((nodes + 2) * 3);
/** How far joint `i` is between two of `jointsIn` (m). */
export const apart = (a: Float64Array, b: Float64Array, i: number): number => Math.hypot(a[i * 3]! - b[i * 3]!, a[i * 3 + 1]! - b[i * 3 + 1]!, a[i * 3 + 2]! - b[i * 3 + 2]!);
