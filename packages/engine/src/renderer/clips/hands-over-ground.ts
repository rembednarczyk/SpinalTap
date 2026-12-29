import { Quaternion, Vector3 } from "../../babylon";
import { setTurn } from "../arm-clear";
import type { ArmSpot } from "../body-room";
import type { CharacterRig } from "../character-rig";
import { HAND_THICK, handSpots } from "../hand-spots";
import { downAgain, poseKnockdown } from "./knockdown-clips";
import { smooth } from "./lay-frame";
import { rotationOf } from "./pose-lay";

/*
 * The hands of one knocked out, of one getting up again and of one knocked down anew on the way (G-2193): the poses lay the
 * arms of a slight figure, so a broad one's went by the thumb up to 9 cm into the ground. An arm whose hand is in it comes
 * up as little as gets the hand out. So do the arms of the dead who go down the knockout's way: killed knocked out, as they
 * woke or in a grab, whose fall had them 33 cm in it. The rest of the dead keep the arms their fall gives them, and one on
 * its feet, knocked down the first time or getting up from that its own.
 */

/** The lowest of the hand comes to lie so high over the ground (m). */
const OVER = 0.005;
/** The whole arm turns up about the shoulder with the hand further off to the side of it than the second (m); right under it no turn lifts the hand and the elbow bends alone. */
const [UNDER, ASIDE] = [0.1, 0.3];
/** The hand turns with its arm, and another of its spots is the lowest then: gone over this often. */
const STEPS = 4;
/** A straight arm begins to bend the way elbows do, one bent goes on as it was: so much of the first for a radian. */
const FLEX = 0.3;
/** Seconds over which one up again has its arms back as they are. */
const EASE = 0.3;

/** How much of it each figure's arms have (0..1). */
const shown = new WeakMap<CharacterRig, number>();
/** Dead by a fall of their own: picked up and put down again, they lie as if knocked out, but with their arms left as they are. */
const fell = new WeakSet<CharacterRig>();
/** The body of one who fell dead by himself is picked up. */
export const keepHands = (rig: CharacterRig): void => void fell.add(rig);

const turned = (v: Vector3, q: Quaternion): Vector3 => v.applyRotationQuaternion(q);
/** The least turn that brings `from` the way of `to`. */
const between = (from: Vector3, to: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(from.normalizeToNew(), to.normalizeToNew(), new Quaternion());

/** An arm from its shoulder: its elbow, its wrist, the way its elbow bends and the way up, all in one frame. */
interface Arm {
  readonly elbow: Vector3;
  readonly wrist: Vector3;
  readonly flex: Vector3;
  readonly up: Vector3;
}
/** The turns of the whole arm and of its forearm before that, that lift the wrist by `by`: about the shoulder as far as it is off to the side, the rest in the elbow. */
export const liftWrist = ({ elbow, wrist, flex, up }: Arm, by: number): { readonly arm: Quaternion; readonly fore: Quaternion } => {
  const [far, high] = [wrist.length(), Vector3.Dot(wrist, up)];
  const aside = wrist.subtract(up.scale(high));
  const out = aside.length();
  const swung = Math.sqrt(Math.max(0, far * far - (high + by) ** 2));
  const to = aside.scale(1 + (swung / Math.max(1e-6, out) - 1) * smooth((out - UNDER) / (ASIDE - UNDER))).addInPlace(up.scale(high + by));
  // The elbow, bent as far as brings the wrist so near: never straighter.
  const [along, fore] = [elbow.normalizeToNew(), wrist.subtract(elbow)];
  const [a, b] = [elbow.length(), fore.length()];
  const bendAt = (d: number): number => Math.acos(Math.min(1, Math.max(-1, (d * d - a * a - b * b) / (2 * a * b))));
  const was = bendAt(far);
  const bend = bendAt(Math.min(far, to.length()));
  const side = fore.scale(1 / b).addInPlace(flex.scale(FLEX * (bend - was)));
  side.subtractInPlace(along.scale(Vector3.Dot(side, along))).normalize();
  const bent = along.scale(b * Math.cos(bend)).addInPlace(side.scale(b * Math.sin(bend)));
  return { arm: between(elbow.add(bent), to), fore: between(fore, bent) };
};

/** Brings the hand of `side` up out of the ground, `w` of the way. */
const raiseHand = (rig: CharacterRig, side: 0 | 1, w: number): void => {
  const { room, figure } = rig.armsOut;
  const { reach, body } = rig;
  if (!room || !reach) return;
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const sign = side === 0 ? -1 : 1;
  const { build = 1, down = 0, ahead = 0 } = figure ?? {};
  // Up in the body's frame, on the model as wide as its look made it; the room's lengths are the file's.
  const size = room.arm.upper / reach.upper;
  const up = turned(Vector3.Up(), rotationOf(body).conjugate()).multiplyByFloats(build, 1, build);
  const at = side === 0 ? reach.shoulderL : reach.shoulderR;
  const shoulder = body.position.y + up.x * at.x + up.y * (at.y - down) + up.z * (at.z + ahead);
  const steep = up.length() / size;
  up.normalize();

  const own = rotationOf(arm).clone();
  const bent = own.multiply(rotationOf(fore));
  const held = bent.multiply(rotationOf(hand));
  const spot = (v: ArmSpot, q: Quaternion): Vector3 => turned(new Vector3(v.out * sign, -v.down, v.ahead), q);
  const elbow = turned(new Vector3(0, -room.arm.upper, 0), own);
  const wrist = elbow.add(spot(room.arm.fore, bent));
  const points = handSpots(rig, side, room.arm.hand, []).map((v) => spot(v, held));
  // Forward, as the elbow bends about its x.
  const of = { elbow, wrist, flex: turned(Vector3.Forward(), own), up };
  /** How far the hand is in the ground, its wrist and its spots there. */
  const lacks = (to: Vector3, by: Quaternion): number => OVER + HAND_THICK - shoulder - steep * (Vector3.Dot(to, up) + Math.min(...points.map((p) => Vector3.Dot(turned(p, by), up))));
  let lack = lacks(wrist, Quaternion.Identity());
  if (lack <= 0) return;
  let by = 0;
  let turns = liftWrist(of, by);
  for (let step = 0; step < STEPS; step++) {
    by = Math.max(0, by + lack / steep);
    turns = liftWrist(of, by);
    const whole = turns.arm.multiply(turns.fore);
    lack = lacks(turned(elbow, turns.arm).add(turned(wrist.subtract(elbow), whole)), whole);
  }
  if (w < 1) turns = liftWrist(of, by * w);
  // The forearm's turn is on the upper arm.
  setTurn(fore, own.conjugate().multiply(turns.fore).multiply(bent));
  setTurn(arm, turns.arm.multiply(own));
};

/** Lays the hands of one knocked out, killed so or getting up over the ground, after all its poses. */
export const handsOverGround = (rig: CharacterRig, dt: number): void => {
  const on = !fell.has(rig) && (rig.knockout > 0 || downAgain(rig));
  const was = shown.get(rig) ?? (on ? 1 : 0);
  const w = on ? Math.min(1, was + dt / EASE) : was - dt / EASE;
  if (w <= 0) return void shown.delete(rig);
  shown.set(rig, w);
  if (rig.carried < 1) for (const side of [0, 1] as const) raiseHand(rig, side, w * (1 - rig.carried));
};

/** Knocked down by a blow (ADR-0125 etap 3b): the fall and the getting up over all of its poses, and the hands over the ground after them. */
export const poseDown = (rig: CharacterRig, dt: number): void => {
  poseKnockdown(rig);
  handsOverGround(rig, dt);
};
