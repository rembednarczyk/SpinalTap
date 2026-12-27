import { type AbstractMesh, type Mesh, Quaternion, TransformNode, Vector3 } from "../babylon";
import { outBy } from "./arm-out";
import { readArmsOut } from "./arm-room";
import { away, distanceNow, readBody } from "./body-now";
import type { ArmSpot, BodyRoom } from "./body-room";
import type { CharacterRig } from "./character-rig";
import { legWeights, poseLeg, runOf, sampleLegs } from "./clips/leg-pose";
import { armTurns, rotationOf } from "./clips/pose-lay";
import { leanOf, sampleUpper, upperShown } from "./clips/upper-clips";
import { HAND_SPOTS, HAND_THICK, handSpots } from "./hand-spots";
import { type HumanoidRetarget, armBoneOf, isHeadBone } from "./model-rig";
import { toonSourceOf } from "./model-library";
import { hideSkinUnder } from "./skin-under";
import { DentRows, foreThick, readClothRoom } from "./cloth-room";
import type { DentArm, UpperFit } from "./upper-rig";

/*
 * What a figure's body asks of the arms of a gait's clip (G-2110, a trial). The clip has them fitted to its own
 * figure's hips; this one's shoulders and hips are another's, so its arms are held out by one turn for the walk and one
 * for the run, worked out once when the model is put on, from its body without the clothes. Each frame a hand is only
 * kept from going into the body, which that one turn should leave next to nothing of; the clothes give way to it.
 */

/** The hand's least room to the body itself over the whole gait (m): bare thighs are not brushed. */
const GAP = 0.008;
/** The arms are held in by no more than the first and out by no more than the second (radians). */
const [LEAST, MOST, STEP] = [-0.12, 0.45, 0.01];
/** Phases of a gait looked at. */
const PHASES = 16;
/** The pace the game runs at most, between the two clips. */
const JOG = runOf(3.5);
/** How fast a hand comes out of the body and goes back (per second). */
const [OUT, BACK] = [16, 4];

const [upper, fore, held, undo] = [new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion()];
const [shoulder, elbow, wrist, p, middle] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const hand: ArmSpot[] = [];
const IDENTITY = Quaternion.Identity();

/** The body as the legs have it now, to ask `lackOf` about. */
interface Now {
  readonly rig: CharacterRig;
  readonly room: BodyRoom;
  readonly spine: UpperFit["spine"];
  /** The file's metres in one of the rig's, and the hips under the shoulders in the file's. */
  readonly size: number;
  readonly hipY: number;
}
const nowOf = (rig: CharacterRig, room: BodyRoom, spine: UpperFit["spine"]): Now => {
  const size = room.arm.upper / rig.reach!.upper;
  const hipY = (rig.reach!.shoulderL.y - (rig.hips ?? rig.legL.position.y)) * size;
  readBody(rig, room, size, hipY, true);
  Vector3.CenterToRef(rig.reach!.shoulderL, rig.reach!.shoulderR, middle);
  return { rig, room, spine, size, hipY };
};

/** How much deeper the hand or the forearm is than it may be (m) and how far under the shoulder: the worst of its spots, as the arm turns that way. */
interface Lack {
  turn: number;
  /** How far the hand is off the body itself (m), negative inside. */
  gap: number;
}

/** Puts the arm's joints and turns (`shoulder`, `elbow`, `wrist`; `upper`, `fore`, `held`) where they are in the body's frame, from the middle of the shoulders at rest, in the file's metres. */
const placeArm = ({ rig, room, spine, size }: Now, side: 0 | 1, chest: Quaternion, own: Quaternion, bent: Quaternion, wristTurn: Quaternion): void => {
  chest.multiplyToRef(own, upper);
  upper.multiplyToRef(bent, fore);
  fore.multiplyToRef(wristTurn, held);
  spine.carry(side === 0 ? rig.reach!.shoulderL : rig.reach!.shoulderR, chest, shoulder).subtractInPlace(middle).scaleInPlace(size);
  elbow.set(0, -room.arm.upper, 0).applyRotationQuaternionInPlace(upper).addInPlace(shoulder);
  const { fore: along } = room.arm;
  wrist.set(along.out * (side === 0 ? -1 : 1), -along.down, along.ahead).applyRotationQuaternionInPlace(fore).addInPlace(elbow);
};

/** The turn out the arm lacks to have `gap` to the body, the chest turned by `chest`. */
const lackOf = (now: Now, side: 0 | 1, chest: Quaternion, own: Quaternion, bent: Quaternion, wristTurn: Quaternion, gap: number): Lack => {
  const { rig, room, hipY } = now;
  const sign = side === 0 ? -1 : 1;
  placeArm(now, side, chest, own, bent, wristTurn);
  handSpots(rig, side, room.arm.hand, hand);
  const lack: Lack = { turn: -Infinity, gap: Infinity };
  const look = (spot: ArmSpot, from: Vector3, turn: Quaternion, thick: number, ofHand: boolean): void => {
    p.set(spot.out * sign, -spot.down, spot.ahead).applyRotationQuaternionInPlace(turn).addInPlace(from);
    const under = Math.max(0.1, shoulder.y - p.y);
    // Over the hips the body is bent with the back: the spot is looked up where it was in the file.
    const up = Math.max(0, Math.min(1, (p.y + hipY) / hipY));
    if (up > 0) {
      Quaternion.SlerpToRef(IDENTITY, chest, up, undo).conjugateInPlace();
      p.y += hipY;
      p.applyRotationQuaternionInPlace(undo);
      p.y -= hipY;
    }
    const off = distanceNow(side, p.x, -p.y, p.z) - thick;
    if (ofHand) lack.gap = Math.min(lack.gap, off);
    const across = Math.max(0.35, (sign * away[0]!) / (Math.hypot(away[0]!, away[1]!, away[2]!) || 1));
    lack.turn = Math.max(lack.turn, ((ofHand ? gap : 0) - off) / (across * under));
  };
  for (let i = 0; i < HAND_SPOTS; i++) look(hand[i]!, wrist, held, HAND_THICK, true);
  for (const spot of room.foreSpots) look(spot, elbow, fore, spot.thick, false);
  return lack;
};

/** The one turn out for a gait, `run` of the way from the walk to the run: the least that keeps both arms off the body at every phase of it. */
const fitOf = (rig: CharacterRig, room: BodyRoom, spine: UpperFit["spine"], run: number): number => {
  const mix = legWeights(0, run, 0, rig.masculine ?? false);
  const joints = [rig.legL, rig.kneeL, rig.legR, rig.kneeR];
  const was = joints.map((n) => rotationOf(n).clone());
  let out: number = LEAST;
  for (let i = 0; i < PHASES; i++) {
    const j = sampleLegs(mix, i / PHASES);
    poseLeg(rig.legL, rig.kneeL, j, 0, 1, IDENTITY, 1);
    poseLeg(rig.legR, rig.kneeR, j, 12, 1, IDENTITY, 1);
    const now = nowOf(rig, room, spine);
    const f = sampleUpper(mix, i / PHASES);
    const chest = Quaternion.RotationAxis(Vector3.Right(), leanOf(rig, run)).multiply(f.chest);
    for (const side of [0, 1] as const) {
      const t = armTurns(f.arms, side * 9);
      const heldOut = (): Quaternion => Quaternion.RotationAxis(Vector3.Forward(), outBy(side, out)).multiply(t.upper);
      while (out < MOST && lackOf(now, side, chest, heldOut(), t.lower, t.hand, GAP).turn > 0) out += STEP;
    }
  }
  joints.forEach((n, i) => (n.rotationQuaternion ? n.rotationQuaternion.copyFrom(was[i]!) : n.rotation.copyFrom(was[i]!.toEulerAngles())));
  return out;
};

/** Gives the rig a chest to bend the model's back by; before `HumanoidRetarget.create`. */
export const giveChest = (rig: CharacterRig): void => {
  rig.chest ??= new TransformNode(`${rig.root.name}-chest`, rig.root.getScene());
  rig.chest.parent = rig.body;
  rig.chest.rotationQuaternion = Quaternion.Identity();
};

/** The bodies read, by their file's own skin. */
const bodies = new WeakMap<object, BodyRoom>();

/** Reads the body of the model just put on and holds its arms out for it; takes the chest back where the file has no body to read. */
export const fitUpper = (rig: CharacterRig, meshes: readonly AbstractMesh[], retarget: HumanoidRetarget, gives: boolean): void => {
  const skin = meshes.filter((m) => toonSourceOf(m)?.source.part === "skin");
  // Read before any of the skin is left out.
  const file = (skin[0] as Mesh | undefined)?.geometry ?? skin;
  const bare = bodies.get(file) ?? readArmsOut(skin, { armBoneOf, isHeadBone }, true)?.room;
  if (!bare || !retarget.spine || !rig.reach) return;
  const { spine } = retarget;
  bodies.set(file, bare);
  if (gives) readClothRoom(meshes);
  hideSkinUnder(meshes);
  rig.upper = { bare, spine, ...(gives ? { cloth: { rows: new DentRows(meshes), fore: foreThick(meshes) } } : {}), out: { walk: fitOf(rig, bare, spine, 0), run: Math.max(fitOf(rig, bare, spine, JOG), fitOf(rig, bare, spine, 1)) } };
};

/** What the hands were kept from: how far each arm is turned out more than its one turn (radians), and how far the hand is off the body (m). */
interface Kept {
  readonly turn: [number, number];
  readonly gap: [number, number];
}
const states = new WeakMap<CharacterRig, Kept>();
export const keptOff = (rig: CharacterRig): Kept | undefined => states.get(rig);

/** Keeps the hands of a gait's clip out of the body, once the whole pose is laid. */
export const keepOffBody = (rig: CharacterRig, dt: number): void => {
  const w = upperShown(rig);
  const { upper: fit, chest } = rig;
  if (!fit || !chest || w <= 0 || !rig.reach || rig.dying !== null) return;
  let kept = states.get(rig);
  if (!kept) states.set(rig, (kept = { turn: [0, 0], gap: [0, 0] }));
  const now = nowOf(rig, fit.bare, fit.spine);
  for (const side of [0, 1] as const) {
    const [arm, low, end] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
    const own = rotationOf(arm).clone();
    const lack = lackOf(now, side, chest.rotationQuaternion!, own, rotationOf(low), rotationOf(end), 0);
    kept.gap[side] = lack.gap;
    const to = Math.max(0, lack.turn) * w;
    kept.turn[side] += (to - kept.turn[side]) * Math.min(1, dt * (to > kept.turn[side] ? OUT : BACK));
    if (kept.turn[side] < 1e-4) continue;
    const q = Quaternion.RotationAxis(Vector3.Forward(), outBy(side, kept.turn[side])).multiply(own);
    if (arm.rotationQuaternion) arm.rotationQuaternion.copyFrom(q);
    else arm.rotation.copyFrom(q.toEulerAngles());
  }
};

/** Half as thick as the palm is wide, about; and how far down the hand and off its line to the palm's side its middle ends (its lengths, m), and on along the fingers (m). */
const PALM = { thick: 0.03, down: 0.75, fingers: 0.03, in: 0.012 } as const;
const arms = [new Float32Array(9), new Float32Array(9)] as const;
/** The clothes give way to the arms of a gait's clip as they are now; `toBody`: the model's space to the rig body's (`HumanoidRetarget`). */
export const pressCloth = (rig: CharacterRig, retarget: HumanoidRetarget): void => {
  const cloth = rig.upper?.cloth;
  if (!cloth || !rig.reach) return;
  const w = upperShown(rig);
  const { bare: room, spine } = rig.upper!;
  const size = room.arm.upper / rig.reach.upper;
  Vector3.CenterToRef(rig.reach.shoulderL, rig.reach.shoulderR, middle);
  if (w > 0)
    for (const side of [0, 1] as const) {
      const joints = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
      const [own, bent, end] = joints.map(rotationOf) as [Quaternion, Quaternion, Quaternion];
      placeArm({ rig, room, spine, size, hipY: 0 }, side, rig.chest!.rotationQuaternion!, own, bent, end);
      p.set(side === 0 ? PALM.in : -PALM.in, -PALM.down * room.arm.hand - PALM.fingers, 0).applyRotationQuaternionInPlace(held).addInPlace(wrist);
      [elbow, wrist, p].forEach((at, i) => retarget.toModel(at.addInPlace(middle.scale(size)), at).toArray(arms[side], i * 3));
    }
  const arm = (side: 0 | 1): DentArm => ({ points: arms[side], fore: cloth.fore, hand: PALM.thick });
  cloth.rows.set([arm(0), arm(1)], w);
};
