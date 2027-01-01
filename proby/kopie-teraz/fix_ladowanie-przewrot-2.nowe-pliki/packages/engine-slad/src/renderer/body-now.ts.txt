import type { Quaternion, TransformNode } from "../babylon";
import type { BodyRoom, SkirtPanel, SkirtSide } from "./body-room";
import type { CharacterRig } from "./character-rig";

/*
 * How far a point beside a figure is from its body and clothes as it stands this frame (`arm-clear.ts`): its file's
 * table of distances (`body-room.ts`) looked up with the legs' turns undone, those of the skirt's panels too. Plain
 * numbers over the shared arrays: it is asked some twenty times for every figure every frame.
 */

/** A turn as rows, then a shift: undoes a leg's or a panel's turn about the hip joint. */
type Undo = Float64Array;
const fresh = (): Undo => new Float64Array(12);

/** Under the hips the body goes with the legs: from so far over the joint to so far under it (m). */
const [LEG_FROM, LEG_FULL] = [-0.03, 0.08];
/** A thigh's own way out counts from its joint down; over it, less by this much for each metre. */
const OVER_JOINT = 3;
/** A thigh under the cloth, this thick at its upper end and at its lower (m); the knee so far down the leg. */
const [THIGH_TOP, THIGH_END, KNEE] = [0.08, 0.06, 0.5];
/** A thigh this little turned (the cosine) does not come up to the arm. */
const LIFTED = Math.cos(0.15);
const HIGH = Math.cos(1);
/** The cloth in the folds of the hip: from a thigh lifted so far (radians), so much more all told, takes so much room (m). */
const FOLDS = { from: 0.8, over: 0.4, by: 0.024 } as const;

/** A joint's turn as a quaternion, undone (x y z w). */
const turn = new Float64Array(4);
const readUndone = (n: TransformNode): Float64Array => {
  const q = n.rotationQuaternion;
  if (q) {
    turn[0] = -q.x;
    turn[1] = -q.y;
    turn[2] = -q.z;
    turn[3] = q.w;
    return turn;
  }
  // As `Quaternion.FromEulerAngles`.
  const { x, y, z } = n.rotation;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(x / 2), Math.cos(x / 2), Math.sin(y / 2), Math.cos(y / 2), Math.sin(z / 2), Math.cos(z / 2)];
  turn[0] = -(cy * sx * cz + sy * cx * sz);
  turn[1] = -(sy * cx * cz - cy * sx * sz);
  turn[2] = -(cy * cx * sz - sy * sx * cz);
  turn[3] = cy * cx * cz + sy * sx * sz;
  return turn;
};

const setTurn = (m: Undo, x: number, y: number, z: number, w: number): void => {
  m[0] = 1 - 2 * (y * y + z * z);
  m[1] = 2 * (x * y - z * w);
  m[2] = 2 * (x * z + y * w);
  m[3] = 2 * (x * y + z * w);
  m[4] = 1 - 2 * (x * x + z * z);
  m[5] = 2 * (y * z - x * w);
  m[6] = 2 * (x * z - y * w);
  m[7] = 2 * (y * z + x * w);
  m[8] = 1 - 2 * (x * x + y * y);
};

/** One side's leg, undone. */
interface Leg {
  readonly q: Float64Array;
  readonly thigh: Undo;
  /** The skirt's panels, behind, beside and before the leg. */
  readonly panels: readonly [Undo, Undo, Undo];
  readonly hems: Float64Array;
  hipX: number;
  /** From the hip down to the knee (m). */
  long: number;
  lifted: boolean;
  /** Up so far that the table, which has it standing, tells less of it than a limb does. */
  high: boolean;
  folds: number;
}
const freshLeg = (): Leg => ({ q: new Float64Array(4), thigh: fresh(), panels: [fresh(), fresh(), fresh()], hems: new Float64Array(3), hipX: 0, long: 0, lifted: false, high: false, folds: 0 });

const legs = [freshLeg(), freshLeg()] as const;
/** Trousers over the crotch, and a skirt without bones of its own, go with both thighs. */
const both = fresh();
let room: BodyRoom;
let hipY = 0;
let skirted = false;

/** The way out of the body at the point last asked for: aside, up and ahead. */
export const away = new Float64Array(3);
/** Where the last `into` put its point. */
const at = new Float64Array(3);
const [near, next, spare] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];

const into = (m: Undo, x: number, y: number, z: number, out: Float64Array): void => {
  out[0] = m[0]! * x + m[1]! * y + m[2]! * z + m[9]!;
  out[1] = m[3]! * x + m[4]! * y + m[5]! * z + m[10]!;
  out[2] = m[6]! * x + m[7]! * y + m[8]! * z + m[11]!;
};
/** The turn alone, done again: a way of the file as it points now. */
const backOut = (m: Undo, v: Float64Array, out: Float64Array): void => {
  const [x, y, z] = v as unknown as [number, number, number];
  out[0] = m[0]! * x + m[3]! * y + m[6]! * z;
  out[1] = m[1]! * x + m[4]! * y + m[7]! * z;
  out[2] = m[2]! * x + m[5]! * y + m[8]! * z;
};

const readPanel = ({ from, onThigh, undo: u, hem }: SkirtPanel, leg: Leg, k: 0 | 1 | 2, size: number): void => {
  const { q } = leg;
  const m = leg.panels[k];
  const [x, y, z, w] = [q[0]!, q[1]!, q[2]!, q[3]!];
  // The thigh undone, then the panel.
  if (onThigh) setTurn(m, u.w * x + u.x * w + u.y * z - u.z * y, u.w * y - u.x * z + u.y * w + u.z * x, u.w * z + u.x * y - u.y * x + u.z * w, u.w * w - u.x * x - u.y * y - u.z * z);
  else setTurn(m, u.x, u.y, u.z, u.w);
  // The panel turns about its own joint.
  const [jx, jy, jz] = [from.x * size, from.y * size, from.z * size];
  const [c0, c1, c2] = [1 - 2 * (u.y * u.y + u.z * u.z), 1 - 2 * (u.x * u.x + u.z * u.z), 1 - 2 * (u.x * u.x + u.y * u.y)];
  m[9] = jx - (c0 * jx + 2 * (u.x * u.y - u.z * u.w) * jy + 2 * (u.x * u.z + u.y * u.w) * jz);
  m[10] = jy - (2 * (u.x * u.y + u.z * u.w) * jx + c1 * jy + 2 * (u.y * u.z - u.x * u.w) * jz);
  m[11] = jz - (2 * (u.x * u.z - u.y * u.w) * jx + 2 * (u.y * u.z + u.x * u.w) * jy + c2 * jz);
  leg.hems[k] = hem * size;
};

/** Takes a tipped pelvis out of a thigh's turn undone (`q`): the thigh as the pelvis has it. */
const underPelvis = (q: Float64Array, p: Quaternion): void => {
  const [x, y, z, w] = [q[0]!, q[1]!, q[2]!, q[3]!];
  q[0] = w * p.x + x * p.w + y * p.z - z * p.y;
  q[1] = w * p.y - x * p.z + y * p.w + z * p.x;
  q[2] = w * p.z + x * p.y - y * p.x + z * p.w;
  q[3] = w * p.w - x * p.x - y * p.y - z * p.z;
};

const readLeg = (leg: Leg, thigh: TransformNode, skirt: SkirtSide | undefined, long: number, size: number, pelvis: Quaternion | null): void => {
  leg.hipX = thigh.position.x;
  leg.long = long;
  leg.q.set(readUndone(thigh));
  if (pelvis) underPelvis(leg.q, pelvis);
  const [x, y, z, w] = [leg.q[0]!, leg.q[1]!, leg.q[2]!, leg.q[3]!];
  setTurn(leg.thigh, x, y, z, w);
  const upright = leg.thigh[4]!;
  leg.lifted = upright < LIFTED;
  leg.high = upright < HIGH;
  leg.folds = upright < Math.cos(FOLDS.from) ? FOLDS.by * eased((Math.acos(Math.max(-1, upright)) - FOLDS.from) / FOLDS.over) : 0;
  if (skirt) for (const i of [0, 1, 2] as const) readPanel(skirt[i], leg, i, size);
};

export const eased = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Reads how a figure stands: ask `distanceNow` after it. `size`: the file's metres in one of the rig's; `down`: its hips under its shoulders in the file's; `bare`: the body alone, no skirt; `pelvis`: how it is tipped (`clips/full-body.ts`), the points asked for are then told as it has them. */
export const readBody = (rig: CharacterRig, of: BodyRoom, size: number, down: number, bare = false, pelvis: Quaternion | null = null): void => {
  room = of;
  hipY = down;
  const skirt = bare ? undefined : rig.armsOut.skirt;
  skirted = skirt !== undefined;
  const long = (rig.hips ?? rig.legL.position.y) * size * KNEE;
  readLeg(legs[0], rig.legL, skirt?.[0], long, size, pelvis);
  readLeg(legs[1], rig.legR, skirt?.[1], long, size, pelvis);
  const [l, r] = [legs[0].q, legs[1].q];
  const [x, y, z, w] = [l[0]! + r[0]!, l[1]! + r[1]!, l[2]! + r[2]!, l[3]! + r[3]!];
  const n = Math.hypot(x, y, z, w) || 1;
  setTurn(both, x / n, y / n, z / n, w / n);
};

/** How much room the cloth takes that the side's thigh, lifted high, folds and pushes out (m). */
export const foldsOf = (side: 0 | 1): number => legs[side].folds;

/** The table where the point was in the file, `t` of the way there from where it is; the way out of it as it points now goes to `out`. */
const byTurn = (m: Undo, hipX: number, x: number, y: number, z: number, t: number, overJoint: boolean, out: Float64Array): number => {
  into(m, x - hipX, hipY - y, z, at);
  const down = y + (hipY - at[1]! - y) * t;
  const d = room.distance(x + (at[0]! + hipX - x) * t, down, z + (at[2]! - z) * t, out);
  out[1] = -out[1]!;
  mix(out, m, null, 0, t);
  return overJoint ? d + OVER_JOINT * Math.max(0, hipY - down) : d;
};

/** Points a way of the file as the turn `m` (and `n`, `w` of it) has it, `t` of the way. */
const mix = (out: Float64Array, m: Undo, n: Undo | null, w: number, t: number): void => {
  backOut(m, out, near);
  if (n) backOut(n, out, next);
  for (let i = 0; i < 3; i++) out[i] = out[i]! + (near[i]! + (n ? (next[i]! - near[i]!) * w : 0) - out[i]!) * t;
};

/** `byTurn` for a skirt whose own bones say how it hangs: from the panel beside the leg and the one before or behind it, mixed as the cloth between them is. */
const bySkirt = (leg: Leg, x: number, y: number, z: number, t: number, overJoint: boolean, out: Float64Array): number => {
  const { hipX, panels, hems } = leg;
  into(panels[1], x - hipX, hipY - y, z, at);
  const beside = hems[1]!;
  const k = at[2]! > beside ? 2 : 0;
  const w = Math.min(1, (at[2]! - beside) / (hems[k]! - beside));
  if (w > 0) {
    into(panels[k], x - hipX, hipY - y, z, next);
    for (let i = 0; i < 3; i++) at[i] = at[i]! + (next[i]! - at[i]!) * w;
  }
  const down = y + (hipY - at[1]! - y) * t;
  const d = room.distance(x + (at[0]! + hipX - x) * t, down, z + (at[2]! - z) * t, out);
  out[1] = -out[1]!;
  if (t > 0) mix(out, panels[1], w > 0 ? panels[k] : null, w, t);
  return overJoint ? d + OVER_JOINT * Math.max(0, hipY - down) : d;
};

const byCloth = (side: 0 | 1, x: number, y: number, z: number): number => {
  // Of the trunk; under the hips, of the skirt or the thighs.
  const t = Math.min(1, Math.max(0, (y - hipY - LEG_FROM) / (LEG_FULL - LEG_FROM)));
  const leg = legs[side];
  let d: number;
  let other: number;
  if (skirted) {
    d = bySkirt(leg, x, y, z, t, false, away);
    if (t === 1) return d;
    // Lifted knees take the cloth up over the hips.
    other = bySkirt(leg, x, y, z, 1, true, spare);
  } else {
    d = byTurn(both, 0, x, y, z, t, false, away);
    // A thigh does not reach out to a wide skirt.
    if (room.flare > 0.5) return d;
    other = byTurn(leg.thigh, leg.hipX, x, y, z, 1, true, spare);
  }
  if (other < d) away.set(spare);
  return Math.min(d, other);
};

/** How far the point `at` (up is up, from the limb's joint) is from a limb down from there; what is left of it to `at`. */
const offLimb = (top: number, end: number, long: number): number => {
  const down = Math.min(1, Math.max(0, -at[1]! / long));
  at[1] = at[1]! + down * long;
  return Math.sqrt(at[0]! ** 2 + at[1]! ** 2 + at[2]! ** 2) - (top + (end - top) * down);
};

/** The nearer of `best` and the side's own thigh, lifted to the arm in a skirt or high in anything. */
const byThigh = (leg: Leg, x: number, y: number, z: number, best: number): number => {
  if (!skirted && !leg.high) return best;
  into(leg.thigh, x - leg.hipX, hipY - y, z, at);
  const d = offLimb(THIGH_TOP, THIGH_END, leg.long);
  if (d >= best) return best;
  backOut(leg.thigh, at, away);
  return d;
};

/** How far (m, the file's) a point beside the figure of the last `readBody` is from its body, negative inside: aside from the shoulders' middle, down and ahead. The way out goes to `away`. */
export const distanceNow = (side: 0 | 1, x: number, y: number, z: number): number => {
  const d = byCloth(side, x, y, z);
  const leg = legs[side];
  return leg.lifted ? byThigh(leg, x, y, z, d) : d;
};
