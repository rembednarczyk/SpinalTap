import { Quaternion, Vector3 } from "../babylon";
import type { BodyRoom } from "./body-room";
import type { CharacterRig } from "./character-rig";

/*
 * The last word on a free arm's pose (G-2097): what a clip, an activity, a wound or a blow left of it inside the
 * body or the clothes comes out of them. Each arm is a few points down the forearm to the fingertips; one nearer to
 * the body (`body-room.ts`) than the arm is thick turns the whole arm about its shoulder until it is not. An arm
 * clear of the body, as at a walk and a stand (`armsOut`), is left as it is.
 */

/** The points: which part of the arm they are on, how far down it, and how thick the arm is there from its middle (m). */
const POINTS = [
  { of: "hand", at: 1, thumb: 0, thick: 0.007 },
  { of: "hand", at: 0.85, thumb: 0, palm: 0.04, thick: -0.008 },
  { of: "hand", at: 0.6, thumb: 0.05, palm: 0.03, thick: 0.01 },
  { of: "hand", at: 0.5, thumb: 0, thick: 0.03 },
  { of: "fore", at: 0.95, thumb: 0, thick: 0.03 },
  { of: "fore", at: 0.6, thumb: 0, thick: 0.034 },
  { of: "fore", at: 0.25, thumb: 0, thick: 0.036 },
  { of: "fore", at: 0, thumb: 0, thick: 0.022 },
] as readonly { of: "hand" | "fore"; at: number; thumb: number; palm?: number; thick: number }[];
/** Turning one point out may turn another in: the arm is gone over this often. */
const SWEEPS = 3;
/** How fast an arm that comes free or is taken goes over (per second). */
const EASE = 8;

const [own, bent, held, turn] = [new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion()];
const [upper, fore, hand, thumbs, palms, at, away, axis] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const points = POINTS.map(() => new Vector3());

/** Under the hips the body goes with the legs: from so far over the joint to so far under it (m). */
const [LEG_FROM, LEG_FULL] = [-0.03, 0.08];
/** A thigh's own way out counts from its joint down; over it, less by this much for each metre. */
const OVER_JOINT = 3;
/** Each thigh's turn undone, and the mean of the two undone: a skirt goes with both, trousers each with its own. */
const [left, right, both] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [leg, other] = [new Vector3(), new Vector3()];

export const readLegs = (rig: CharacterRig): void => {
  readTurn(rig.legL, left).conjugateInPlace();
  readTurn(rig.legR, right).conjugateInPlace();
  both.set(left.x + right.x, left.y + right.y, left.z + right.z, left.w + right.w).normalize();
};

/** How far a point is from what goes with a thigh whose turn `back` undoes about its joint `hipX` aside and `hipY` down, `t` of the way. */
const byLeg = (room: BodyRoom, p: Vector3, hipX: number, hipY: number, back: Quaternion, t: number, out: Vector3): number => {
  leg.set(p.x - hipX, hipY - p.y, p.z).rotateByQuaternionToRef(back, leg);
  const y = p.y + (hipY - leg.y - p.y) * t;
  const d = room.distance(p.x + (leg.x + hipX - p.x) * t, y, p.z + (leg.z - p.z) * t, out);
  out.y = -out.y;
  turn.copyFrom(back).conjugateInPlace();
  out.rotateByQuaternionToRef(turn, leg);
  Vector3.LerpToRef(out, leg, t, out);
  return d + OVER_JOINT * Math.max(0, hipY - y) * (hipX === 0 ? 0 : 1);
};

/** How far a point of the arm (from the shoulders' middle: aside, down, ahead) is from the body as it stands now, and the way out of it (up is up). */
export const distanceOf = (room: BodyRoom, rig: CharacterRig, hipY: number, side: 0 | 1, p: Vector3, out: Vector3): number => {
  // Of the trunk; under the hips, of the skirt.
  const trunk = byLeg(room, p, 0, hipY, both, Math.min(1, Math.max(0, (p.y - hipY - LEG_FROM) / (LEG_FULL - LEG_FROM))), out);
  const thigh = side === 0 ? rig.legL : rig.legR;
  const own = byLeg(room, p, thigh.position.x, hipY, side === 0 ? left : right, 1, other);
  if (own >= trunk) return trunk;
  out.copyFrom(other);
  return own;
};

const readTurn = (n: CharacterRig["armL"], out: Quaternion): Quaternion =>
  n.rotationQuaternion ? out.copyFrom(n.rotationQuaternion) : Quaternion.FromEulerAnglesToRef(n.rotation.x, n.rotation.y, n.rotation.z, out);

/** Down the limb a turn holds: where its -Y points. */
const downOf = (q: Quaternion, out: Vector3): void => {
  out.set(-2 * (q.x * q.y - q.w * q.z), -(1 - 2 * (q.x * q.x + q.z * q.z)), -2 * (q.y * q.z + q.w * q.x));
};

/** How fast an arm turns out of the body and back in (per second). */
const [OUT, BACK] = [+(process.env.ATAK ?? 18), +(process.env.WROC ?? 4)];
const REST = Quaternion.Identity();
/** What the arms show: how far each is free, and how it is turned out now. */
interface Shown {
  readonly free: [number, number];
  readonly turn: readonly [Quaternion, Quaternion];
  /** How far out each hanging arm is held, and how far in its forearm comes back (radians). */
  readonly out: [number, number];
  readonly back: [number, number];
  fresh: boolean;
}

const E = (k: string, d: number): number => +(process.env[k] ?? d);
/** Room left between a hanging arm and the clothes (m). */
const ROOM_ARM = E("ROOMA", 0);
const ROOM_HAND = E("ROOMH", 0.008);
/** A hanging arm is out by no more, and its forearm in by no more (radians). */
const MOST_OUT = 0.42;
const LEAST_OUT = E("LEAST", 0.05);
const MOST_BACK = E("MOSTB", 0.22);
const Z = new Vector3(0, 0, 1);
const [seenU, seenF, seenH] = [new Quaternion(), new Quaternion(), new Quaternion()];
const lie = points.map(() => new Vector3());

/** The points of an arm from its shoulder, by its three turns in the chest's frame. */
const place = (room: BodyRoom, side: 0 | 1, u: Quaternion, f: Quaternion, h: Quaternion, to: readonly Vector3[]): void => {
  downOf(u, upper);
  downOf(f, fore);
  downOf(h, hand);
  palms.set(1 - 2 * (h.y * h.y + h.z * h.z), 2 * (h.x * h.y + h.w * h.z), 2 * (h.x * h.z - h.w * h.y));
  thumbs.set(2 * (h.x * h.z + h.w * h.y), 2 * (h.y * h.z - h.w * h.x), 1 - 2 * (h.x * h.x + h.y * h.y));
  for (let i = 0; i < POINTS.length; i++) {
    const { of, at: down, thumb, palm = 0 } = POINTS[i]!;
    const p = to[i]!;
    upper.scaleToRef(room.upper, p);
    fore.scaleAndAddToRef(of === "hand" ? room.fore : room.fore * down, p);
    if (of === "hand") hand.scaleAndAddToRef(room.hand * down, p);
    if (thumb !== 0) thumbs.scaleAndAddToRef(thumb, p);
    if (palm !== 0) palms.scaleAndAddToRef(side === 0 ? palm : -palm, p);
  }
};

const smoothed = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Hangs one arm by the body: no further out than its elbow, forearm and hand need where they are now, the forearm back in to it. */
const hangArm = (rig: CharacterRig, room: BodyRoom, hipY: number, side: 0 | 1, w: number, s: Shown): void => {
  const [arm, elbow, wrist] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const sg = side === 0 ? -1 : 1;
  readTurn(arm, seenU);
  seenU.multiplyToRef(readTurn(elbow, bent), seenF);
  seenF.multiplyToRef(readTurn(wrist, held), seenH);
  downOf(seenU, upper);
  downOf(seenF, fore);
  downOf(seenH, hand);
  const y = upper.y * room.upper + fore.y * room.fore + hand.y * room.hand;
  const h = w * smoothed((-y / (room.upper + room.fore + room.hand) - 0.6) / 0.25);
  if (h <= 0) return;
  // Straight down as seen from the front, the forearm too.
  const flat = Math.atan2(sg * upper.x, -upper.y);
  Quaternion.RotationAxisToRef(Z, -sg * flat, turn);
  for (const q of [seenU, seenF, seenH]) turn.multiplyToRef(q, q);
  downOf(seenF, fore);
  const flatF = Math.atan2(sg * fore.x, -fore.y) * smoothed((-fore.y - 0.3) / 0.4);
  Quaternion.RotationAxisToRef(Z, -sg * flatF, turn);
  for (const q of [seenF, seenH]) turn.multiplyToRef(q, q);
  const shoulder = room.shoulder * sg;
  const evalAt = (out: number, back: number, from: number, to: number, spare: number): [number, number] => {
    Quaternion.RotationAxisToRef(Z, sg * out, turn);
    turn.multiplyToRef(seenU, own);
    Quaternion.RotationAxisToRef(Z, sg * (out - back), turn);
    turn.multiplyToRef(seenF, bent);
    turn.multiplyToRef(seenH, held);
    place(room, side, own, bent, held, lie);
    // The most any point still lacks, told as a turn about the shoulder and about the elbow.
    let [most, mostE] = [-Infinity, -Infinity];
    const ey = room.upper * Math.cos(out);
    for (let i = from; i < to; i++) {
      const p = lie[i]!;
      const lack = POINTS[i]!.thick + spare - distanceOf(room, rig, hipY, side, at.set(shoulder + p.x, -p.y, p.z), away);
      const across = Math.max(0.35, (sg * away.x) / (away.length() || 1));
      most = Math.max(most, lack / (across * Math.max(0.12, -p.y)));
      mostE = Math.max(mostE, lack / (across * Math.max(0.1, -p.y - ey)));
    }
    return [most, mostE];
  };
  const steps = s.fresh ? 12 : E("STEPS", 2);
  let [out, back] = [s.out[side], s.back[side]];
  for (let k = 0; k < steps; k++) {
    // As far as the elbow and the forearm need, and the hand with the forearm straight on.
    const need = Math.max(evalAt(out, 0, 5, 8, ROOM_ARM)[0], evalAt(out, 0, 0, 5, ROOM_HAND)[0]);
    out = Math.min(MOST_OUT, Math.max(LEAST_OUT, out + need));
    back = Math.min(MOST_BACK, Math.max(0, back - evalAt(out, back, 0, 5, ROOM_HAND)[1]));
  }
  [s.out[side], s.back[side]] = [out, back];
  // Laid by its share.
  Quaternion.RotationAxisToRef(Z, sg * (out - flat) * h, turn);
  readTurn(arm, own);
  const was = own.clone();
  const wasF = own.multiply(readTurn(elbow, bent));
  turn.multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Z, sg * (out - flat - flatF - back) * h, turn);
  turn.multiplyToRef(wasF, bent);
  own.conjugate().multiplyToRef(bent, bent);
  void was;
  lay(arm, own);
  lay(elbow, bent);
};

const lay = (n: CharacterRig["armL"], q: Quaternion): void => {
  if (n.rotationQuaternion) n.rotationQuaternion.copyFrom(q);
  else q.toEulerAnglesToRef(n.rotation);
};

/** Turns one arm out of the body, `w` of the way. */
const clearArm = (rig: CharacterRig, room: BodyRoom, hipY: number, side: 0 | 1, w: number, s: Shown, dt: number): void => {
  const [arm, elbow, wrist] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  downOf(readTurn(arm, own), upper);
  own.multiplyToRef(readTurn(elbow, bent), bent);
  downOf(bent, fore);
  bent.multiplyToRef(readTurn(wrist, held), held);
  downOf(held, hand);
  palms.set(1 - 2 * (held.y * held.y + held.z * held.z), 2 * (held.x * held.y + held.w * held.z), 2 * (held.x * held.z - held.w * held.y));
  thumbs.set(2 * (held.x * held.z + held.w * held.y), 2 * (held.y * held.z - held.w * held.x), 1 - 2 * (held.x * held.x + held.y * held.y));
  const shoulder = side === 0 ? -room.shoulder : room.shoulder;
  for (let i = 0; i < POINTS.length; i++) {
    const { of, at: down, thumb, palm = 0 } = POINTS[i]!;
    const p = points[i]!;
    upper.scaleToRef(room.upper, p);
    fore.scaleAndAddToRef(of === "hand" ? room.fore : room.fore * down, p);
    if (of === "hand") hand.scaleAndAddToRef(room.hand * down, p);
    if (thumb !== 0) thumbs.scaleAndAddToRef(thumb, p);
    if (palm !== 0) palms.scaleAndAddToRef(side === 0 ? palm : -palm, p);
  }
  let turned = false;
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    let clear = true;
    for (let i = 0; i < POINTS.length; i++) {
      const p = points[i]!;
      const lacks = POINTS[i]!.thick - distanceOf(room, rig, hipY, side, at.set(shoulder + p.x, -p.y, p.z), away);
      if (sweep === 0) { const g = ((globalThis as any).__min ??= [9, 9, 9, 9, 9, 9, 9, 9]); g[i] = Math.min(g[i], POINTS[i]!.thick - lacks); }
      if (lacks <= 0) continue;
      // The least turn about the shoulder that moves the point that far that way.
      Vector3.CrossToRef(p, away.normalize(), axis);
      const lever = axis.length();
      if (lever < 0.05) continue;
      clear = false;
      Quaternion.RotationAxisToRef(axis, lacks / lever, turn);
      for (const q of points) q.applyRotationQuaternionInPlace(turn);
      if (!turned) held.set(0, 0, 0, 1);
      turn.multiplyToRef(held, held);
      turned = true;
    }
    if (clear) break;
  }
  (globalThis as any).__pts ??= [];
  (globalThis as any).__pts[side] = points.map((p, i) => [...[shoulder + p.x, -p.y, p.z, distanceOf(room, rig, hipY, side, at.set(shoulder + p.x, -p.y, p.z), away)].map((v) => +v.toFixed(3)), POINTS[i]!.thick, turned]);
  if (!turned) held.set(0, 0, 0, 1);
  if (w < 1) Quaternion.SlerpToRef(REST, held, w, held);
  // Out of the body at once, back slowly: over a stride the arm keeps out as far as its widest needs.
  const more = held.w < s.turn[side].w;
  Quaternion.SlerpToRef(s.turn[side], held, Math.min(1, dt * (more ? OUT : BACK)), held);
  s.turn[side].copyFrom(held);
  if (held.w > 1 - 1e-8) return;
  held.multiplyToRef(own, own);
  if (arm.rotationQuaternion) arm.rotationQuaternion.copyFrom(own);
  else own.toEulerAnglesToRef(arm.rotation);
};

/** How far each arm is no weapon's, no one's and no ladder's. */
const freeOf = (rig: CharacterRig, side: 0 | 1): number => {
  if (rig.handsBusy || rig.swing || rig.roll !== null || rig.ladderOut || (side === 0 && rig.leftHold)) return 0;
  const free = (1 - rig.climbBlend) * (1 - rig.knockout);
  if (!rig.aiming) return free;
  const pistol = !rig.grip && !rig.melee;
  return free * (1 - rig.drawn * (side === 0 && pistol ? Math.min(1, rig.aim * 2) : pistol ? rig.aim : 1));
};

const shown = new WeakMap<CharacterRig, Shown>();

/** Turns the free arms out of the body and the clothes. Call once the whole pose is laid, before the retarget. */
export const clearArms = (rig: CharacterRig, dt: number): void => {
  const { room } = rig.armsOut;
  if (!room || !rig.reach || rig.dying !== null) return;
  readLegs(rig);
  // The model's hips under its shoulders, in the file's metres.
  const hipY = ((rig.reach.shoulderL.y - (rig.hips ?? rig.legL.position.y)) * room.upper) / rig.reach.upper;
  let s = shown.get(rig);
  if (!s) shown.set(rig, (s = { free: [freeOf(rig, 0), freeOf(rig, 1)], turn: [new Quaternion(), new Quaternion()], out: [0.15, 0.15], back: [0, 0], fresh: true }));
  for (const side of [0, 1] as const) {
    s.free[side] += (freeOf(rig, side) - s.free[side]) * Math.min(1, dt * EASE);
    if (!process.env.BEZH) hangArm(rig, room, hipY, side, s.free[side], s);
    clearArm(rig, room, hipY, side, s.free[side], s, dt);
  }
  s.fresh = false;
};
