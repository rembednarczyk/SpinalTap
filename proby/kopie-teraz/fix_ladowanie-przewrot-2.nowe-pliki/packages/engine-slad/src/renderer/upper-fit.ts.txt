import { type AbstractMesh, type Mesh, Quaternion, TransformNode, Vector3 } from "../babylon";
import { outBy } from "./arm-out";
import { clad, readArmsOut } from "./arm-room";
import { away, distanceNow, readBody } from "./body-now";
import type { ArmSpot, BodyRoom } from "./body-room";
import type { CharacterRig } from "./character-rig";
import { type FullBody, fullBodyOf, shoulderJoint, trunkTurns } from "./clips/full-body";
import { aside, backShown, fullLeg } from "./clips/full-pose";
import { fullClears, holdShoulders } from "./clips/full-share";
import { gaitFull } from "./clips/gait-uppers";
import { legWeights, poseLeg, runOf, sampleLegs } from "./clips/leg-pose";
import { rotationOf } from "./clips/pose-lay";
import { gaitArm, layGaitBack, leanOf, sampleUpper, upperShown } from "./clips/upper-clips";
import { keepFiled } from "./filed-mesh";
import { HAND_SPOTS, HAND_THICK, handSpots } from "./hand-spots";
import { type HumanoidRetarget, armBoneOf, isHeadBone } from "./model-rig";
import { npcBlowEase } from "./melee-timing";
import { toonSourceOf } from "./model-library";
import type { ModelVariant } from "./model-variant";
import { hideSkinOfBack, hideSkinOfLegs, hideSkinUnder } from "./skin-under";
import { SkirtCloth } from "./skirt-cloth";
import { wearSkirtLegs } from "./skirt-legs";
import { hideSkinUnderTucked, tuckUnderTop } from "./cloth-under";
import { DentRows, type Skin, clothSkeletons, foreThick, middleOf, readClothRoom, skinOf, topOf } from "./cloth-room";
import type { DentArm, UpperFit } from "./upper-rig";

/*
 * What a figure's body asks of the arms of a gait's clip (G-2110). The clip has them fitted to its own
 * figure's hips; this one's shoulders and hips are another's, so its arms are held out by one turn for the walk and one
 * for the run, worked out once when the model is put on, from its body without the clothes. Each frame a hand is only
 * kept from going into the body, which that one turn should leave next to nothing of; the clothes give way to it.
 */

/** The hand's least room to the body itself over the whole gait (m): bare thighs are not brushed; a man's with every bone of the clip, whose trousers stand off the thigh and give way no more than the legs leave room. */
const [GAP, TROUSERS] = [0.008, 0.022];
/** A woman running with a pack has her arms so much further out (radians): forward, the sleeves came into the straps. A man's straps are clear of his. */
const STRAPS = 0.15;
/** The arms are held in by no more than the first and out by no more than the second (radians). */
const [LEAST, MOST, STEP] = [-0.12, 0.45, 0.01];
/**
 * Half as thick as the palm is wide and a centimetre over it, or a pleat's edge lay over the fingers; and how far down
 * the hand and off its line to the palm's side its middle ends (its lengths, m), and on along the fingers (m).
 */
const PALM = { thick: 0.04, down: 0.75, fingers: 0.03, in: 0.012 } as const;
/** Phases of a gait looked at. */
const PHASES = 16;
/** The pace the game runs at most, between the two clips. */
const JOG = runOf(3.5);
/** How fast a hand comes out of the body and goes back (per second). */
const [OUT, BACK] = [16, 4];

const [upper, fore, held, undo] = [new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion()];
const [shoulder, elbow, wrist, p, middle, spot, seat] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const hand: ArmSpot[] = [];
const IDENTITY = Quaternion.Identity();

/** The body as the legs have it now, to ask `lackOf` about. */
interface Now {
  readonly rig: CharacterRig;
  readonly room: BodyRoom;
  readonly spine: UpperFit["spine"];
  readonly look: UpperFit["look"];
  /** The file's metres in one of the rig's, and the hips under the shoulders in the file's. */
  readonly size: number;
  readonly hipY: number;
  /** Its joints, where its clip has the back and the shoulders too (G-2252), and those turns; null: the back goes with the chest alone. */
  readonly whole: FullBody | null;
  readonly trunk: ReturnType<typeof trunkTurns> | null;
}
type Body = Pick<UpperFit, "bare" | "spine" | "look">;
const wholeOf = (rig: CharacterRig): FullBody | null => (backShown(rig) && fullBodyOf(rig)) || null;
const nowOf = (rig: CharacterRig, { bare: room, spine, look }: Body, chest: Quaternion): Now => {
  const size = room.arm.upper / rig.reach!.upper;
  const hipY = (rig.reach!.shoulderL.y - (rig.hips ?? rig.legL.position.y)) * size;
  const whole = wholeOf(rig);
  const trunk = whole && trunkTurns(rig, chest);
  readBody(rig, room, size, hipY, true, trunk?.pelvis);
  Vector3.CenterToRef(rig.reach!.shoulderL, rig.reach!.shoulderR, middle);
  return { rig, room, spine, look, size, hipY, whole, trunk };
};

/** How much deeper the hand or the forearm is than it may be (m) and how far under the shoulder: the worst of its spots, as the arm turns that way. */
interface Lack {
  turn: number;
  /** How far the hand is off the body itself (m), negative inside. */
  gap: number;
}

/** Puts the arm's joints and turns (`shoulder`, `elbow`, `wrist`; `upper`, `fore`, `held`) where they are in the body's frame, from the middle of the shoulders at rest, in the file's metres. */
const placeArm = ({ rig, room, spine, look, size, whole }: Pick<Now, "rig" | "room" | "spine" | "look" | "size" | "whole">, side: 0 | 1, chest: Quaternion, own: Quaternion, bent: Quaternion, wristTurn: Quaternion): void => {
  chest.multiplyToRef(own, upper);
  upper.multiplyToRef(bent, fore);
  fore.multiplyToRef(wristTurn, held);
  if (whole) shoulder.copyFrom(shoulderJoint(rig, whole, side, chest));
  else spine.carry(side === 0 ? rig.reach!.shoulderL : rig.reach!.shoulderR, chest, shoulder);
  shoulder.subtractInPlace(middle).scaleInPlace(size);
  // The joints of `whole` are read off the bent back of the look, which is put to the arms after (`look.down`, `look.ahead`): not twice.
  if (whole) shoulder.addInPlaceFromFloats(0, look.down, -look.ahead);
  elbow.set(0, -room.arm.upper, 0).applyRotationQuaternionInPlace(upper).addInPlace(shoulder);
  const { fore: along } = room.arm;
  wrist.set(along.out * (side === 0 ? -1 : 1), -along.down, along.ahead).applyRotationQuaternionInPlace(fore).addInPlace(elbow);
};

/** The turn out the arm lacks to have `gap` to the body, the chest turned by `chest`. */
const lackOf = (now: Now, side: 0 | 1, chest: Quaternion, own: Quaternion, bent: Quaternion, wristTurn: Quaternion, gap: number, pad = 0): Lack => {
  const { rig, room, size, hipY, whole, trunk, look: { build, down, ahead } } = now;
  if (whole) whole.hips.subtractToRef(middle, seat).scaleInPlace(size);
  const sign = side === 0 ? -1 : 1;
  placeArm(now, side, chest, own, bent, wristTurn);
  handSpots(rig, side, room.arm.hand, hand);
  const lack: Lack = { turn: -Infinity, gap: Infinity };
  const check = (spot: ArmSpot, from: Vector3, turn: Quaternion, thick: number, ofHand: boolean): void => {
    p.set(spot.out * sign, -spot.down, spot.ahead).applyRotationQuaternionInPlace(turn).addInPlace(from);
    const under = Math.max(0.1, shoulder.y - p.y);
    // Over the hips the body is bent with the back: the spot is looked up where it was in the file.
    if (trunk) p.subtractInPlace(seat).applyRotationQuaternionInPlace(Quaternion.InverseToRef(trunk.pelvis, undo)).addInPlace(seat);
    const up = Math.max(0, Math.min(1, (p.y + hipY) / hipY));
    if (up > 0) {
      Quaternion.SlerpToRef(IDENTITY, trunk?.chest ?? chest, up, undo).conjugateInPlace();
      p.y += hipY;
      p.applyRotationQuaternionInPlace(undo);
      p.y -= hipY;
    }
    // What the look made of the body: the arms are as the file's, further apart on a heavier one, and hang from a bent back.
    const bend = Math.max(0, Math.min(1, -p.y / hipY));
    const wide = room.arm.shoulder * sign;
    const off = distanceNow(side, wide + (p.x - wide) / build, down * bend - p.y, ahead * bend + p.z / build) * build - thick - pad;
    if (ofHand) lack.gap = Math.min(lack.gap, off);
    const across = Math.max(0.35, (sign * away[0]!) / (Math.hypot(away[0]!, away[1]!, away[2]!) || 1));
    lack.turn = Math.max(lack.turn, ((ofHand ? gap : 0) - off) / (across * under));
  };
  for (let i = 0; i < HAND_SPOTS; i++) check(hand[i]!, wrist, held, HAND_THICK, true);
  for (const spot of room.foreSpots) check(spot, elbow, fore, spot.thick, false);
  return lack;
};

/** The room a hand has (m), and whose gait it is told by: with every bone of the clip the one the figure goes by, a man's hand came 5 mm into him by a woman's. */
interface Fit {
  readonly gap: number;
  readonly masculine: boolean;
}
/** The one turn out for a gait, `run` of the way from the walk to the run: the least that keeps both arms, thicker by `pad` (m), off the body at every phase of it. */
const fitOf = (rig: CharacterRig, body: Body, run: number, pad: number, { gap, masculine }: Fit): number => {
  const mix = legWeights(0, run, 0, masculine);
  const joints = [rig.legL, rig.kneeL, rig.legR, rig.kneeR];
  const was = joints.map((n) => rotationOf(n).clone());
  let out: number = LEAST;
  for (let i = 0; i < PHASES; i++) {
    const j = sampleLegs(mix, i / PHASES);
    const whole = rig.full ? gaitFull(mix, i / PHASES) : null;
    for (const side of [0, 1] as const) poseLeg(side ? rig.legR : rig.legL, side ? rig.kneeR : rig.kneeL, j, side * 12, 1, IDENTITY, 1, whole ? (along) => fullLeg(whole.turns, side, whole.chest, along) : undefined);
    const f = sampleUpper(mix, i / PHASES);
    const lean = Quaternion.RotationAxis(Vector3.Right(), leanOf(rig, body.look.stoop, run));
    const chest = lean.multiply(f.chest);
    layGaitBack(rig, whole, lean, 1, IDENTITY);
    const arms = ([0, 1] as const).map((side) => gaitArm(rig, side, f.arms, whole?.turns ?? null, 1, chest));
    const now = nowOf(rig, body, chest);
    for (const side of [0, 1] as const) {
      const t = arms[side]!;
      const heldOut = (): Quaternion => Quaternion.RotationAxis(Vector3.Forward(), outBy(side, out)).multiply(t.upper);
      while (out < MOST && lackOf(now, side, chest, heldOut(), t.lower, t.hand, gap, pad).turn > 0) out += STEP;
    }
  }
  joints.forEach((n, i) => (n.rotationQuaternion ? n.rotationQuaternion.copyFrom(was[i]!) : n.rotation.copyFrom(was[i]!.toEulerAngles())));
  return out;
};
const outOf = (rig: CharacterRig, body: Body, pad = 0, fit: Fit = { gap: GAP, masculine: rig.masculine ?? false }): UpperFit["out"] => aside(rig, () => ({ walk: fitOf(rig, body, 0, pad, fit), run: Math.max(fitOf(rig, body, JOG, pad, fit), fitOf(rig, body, 1, pad, fit)) }));

/** Gives the rig a chest to bend the model's back by; before `HumanoidRetarget.create`. */
export const giveChest = (rig: CharacterRig): void => {
  rig.chest ??= new TransformNode(`${rig.root.name}-chest`, rig.root.getScene());
  rig.chest.parent = rig.body;
  rig.chest.rotationQuaternion = Quaternion.Identity();
};

/** What a file's figure is under its clothes. */
export interface BareFigure {
  readonly room: BodyRoom;
  readonly skin: Skin;
  /** How thick its forearm is with its sleeve (m). */
  readonly fore: number;
  /** It has no skin under its clothes: they give way to its arms in every pose. */
  readonly clad: boolean;
}
/** The bodies read, by their file's own skin. */
const bodies = new WeakMap<object, BareFigure>();

/** The body of a model whose clothes are ready to give way already (`readFigure`); null for any other. */
export const knownFigure = (meshes: readonly AbstractMesh[]): BareFigure | null => bodies.get((meshes.find((m) => toonSourceOf(m)?.source.part === "skin") as Mesh | undefined)?.geometry ?? {}) ?? null;

/** How far inside her clothes a figure without skin under them is (m). */
const CLOTH = 0.012;
/** Reads the file's body once and makes its clothes ready to give way to the arms; null where it has no body to read. */
export const readFigure = (meshes: readonly AbstractMesh[]): BareFigure | null => {
  const own = meshes.filter((m) => toonSourceOf(m)?.source.part === "skin");
  const dressed = meshes.filter((m) => ["skin", "torso", "legs"].includes(toonSourceOf(m)?.source.part ?? ""));
  const file = (own[0] as Mesh | undefined)?.geometry;
  if (!file) return null;
  const known = bodies.get(file);
  if (known) return known;
  // Seki of the generator has no skin under her clothes (ADR-0132 E8s): her body there is what they are, less their own room.
  const inside = clad(meshes, own);
  const room = readArmsOut(inside ? dressed : own, { armBoneOf, isHeadBone }, true, inside ? CLOTH : 0)?.room;
  if (!room) return null;
  keepFiled(dressed);
  const read: BareFigure = { room, skin: skinOf(meshes), fore: foreThick(meshes), clad: inside };
  bodies.set(file, read);
  readClothRoom(meshes, read.skin, tuckUnderTop(meshes));
  // Last: what is under a sleeve or a belt is not drawn, but it is there.
  hideSkinUnderTucked(meshes);
  hideSkinUnder(meshes);
  hideSkinOfBack(meshes);
  hideSkinOfLegs(meshes);
  return read;
};

/** A model just put on a rig. */
interface PutOn {
  readonly bare: BareFigure;
  readonly meshes: readonly AbstractMesh[];
  readonly retarget: HumanoidRetarget;
  readonly look: ModelVariant;
  /** The long skirt of the look (`buildSkirt`). */
  readonly skirt: Mesh | null;
  /** What of the look is cut of the file's top and worn over it: a vest. */
  readonly shells: readonly Mesh[];
}

const loose = new WeakMap<CharacterRig, UpperFit>();
/** What a rig keeps (`rig.upper`) where its clothes give way to whatever has the arms, not to a gait's clip alone: wide ones with no skin under them (Seki's, ADR-0132 E8s). */
export const givesAlways = (rig: CharacterRig): UpperFit | undefined => loose.get(rig);

/** The model is off the rig. */
export const unfitUpper = (rig: CharacterRig): void => {
  delete rig.upper;
  loose.delete(rig);
};

/** Holds the arms of the model just put on out for its body, and has its clothes give way to them. */
export const fitUpper = (rig: CharacterRig, { bare, meshes, retarget, look, skirt, shells }: PutOn): void => {
  const { spine } = retarget;
  if (!spine || !rig.reach) return;
  if (rig.full) retarget.readWhole();
  const size = bare.room.arm.upper / rig.reach.upper;
  const { down, ahead } = retarget.shouldersMoved();
  const body: Body = { bare: bare.room, spine, look: { stoop: look.figure.stoop, build: look.figure.build, down: down * size, ahead: ahead * size } };
  const skeletons = clothSkeletons(meshes);
  const middle = skeletons[0] ? middleOf(skeletons[0]) : ([0, 0] as const);
  const over = { skin: bare.skin, middle, size, hips: (rig.hips ?? rig.legL.position.y) * size, toModel: (q: Vector3, out: Vector3) => retarget.toModel(q, out) };
  wearSkirtLegs(rig, skirt ?? null);
  const wears = (id: string): boolean => look.accessories.some((a) => a.id === id);
  const straps = fullClears(rig) && wears("bag");
  holdShoulders(rig, straps);
  const out = outOf(rig, body, 0, fullClears(rig) ? { gap: retarget.masculine ? TROUSERS : GAP, masculine: retarget.masculine } : undefined);
  rig.upper = {
    ...body,
    cane: wears("cane"),
    out: straps ? { walk: out.walk, run: out.run + (retarget.masculine ? 0 : STRAPS) } : out,
    cloth: { rows: new DentRows(skeletons, middle), skirt: skirt ? new SkirtCloth(rig.root.getScene(), skirt, { ...over, top: topOf(meshes, shells) }) : null, fore: bare.fore, hand: PALM.thick },
  };
  if (bare.clad) loose.set(rig, rig.upper);
};

/** A garment put on over the file's clothes, or taken off (G-2098): its sleeves are thicker, the clothes give way to them, and the arms are held out for as much more. */
export const wearOver = (rig: CharacterRig, garments: readonly AbstractMesh[]): void => {
  const own = rig.upper?.under ?? rig.upper;
  if (!own) return;
  const fore = garments.length > 0 ? foreThick(garments, true) : 0;
  const pad = fore - own.cloth.fore;
  const wears = (fit: UpperFit): void => {
    rig.upper = fit;
    if (loose.has(rig)) loose.set(rig, fit);
  };
  if (pad <= 0) return wears(own);
  // Told from the turns it has: they may have been worked out by another gait's clip than the figure goes by now (`rig.masculine`).
  const [bare, wide] = [outOf(rig, own), outOf(rig, own, pad)];
  const out = { walk: own.out.walk + wide.walk - bare.walk, run: own.out.run + wide.run - bare.run };
  wears({ ...own, out, cloth: { ...own.cloth, fore, hand: Math.max(own.cloth.hand, fore) }, under: own });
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
  const now = nowOf(rig, fit, chest.rotationQuaternion!);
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

const [arms, own] = [
  [new Float32Array(9), new Float32Array(9)],
  [new Float32Array(9), new Float32Array(9)],
] as const;

/** The dent goes over so much of the way to where there is none any more. */
const FADES = 0.25;
/** How far the clothes give way so far from the camera (m), 0..1. */
export const givesAt = (off: number, reach: number): number => (reach <= 0 ? 0 : Math.max(0, Math.min(1, (reach - off) / (reach * FADES))));

const pressed = new WeakMap<CharacterRig, number>();
/** The clothes give way to the arms of a gait's clip as they are now, those of `givesAlways` to any but a falling one's, `gives` of the way (`givesAt`), and are told of a kick. */
export const pressCloth = (rig: CharacterRig, retarget: HumanoidRetarget, gives: number): void => {
  const fit = rig.upper ?? loose.get(rig);
  if (!fit || !rig.reach) return;
  const turned = upperShown(rig);
  const { bare: room, spine, look, cloth } = fit;
  const w = (loose.has(rig) && rig.dying === null && rig.roll === null ? 1 : turned) * gives;
  const kicked = rig.swing?.move === "kick" ? npcBlowEase(rig.swing.elapsed, rig.swing.windup, rig.swing.recovery) : 0;
  const written = Math.max(turned, kicked, w);
  const arm = (points: readonly [Float32Array, Float32Array], size: number): [DentArm, DentArm] => [
    { points: points[0], fore: cloth.fore * size, hand: cloth.hand * size },
    { points: points[1], fore: cloth.fore * size, hand: cloth.hand * size },
  ];
  // Still and written so already.
  if (written <= 0 && pressed.get(rig) === 0) return;
  pressed.set(rig, written);
  const size = room.arm.upper / rig.reach.upper;
  Vector3.CenterToRef(rig.reach.shoulderL, rig.reach.shoulderR, middle);
  const whole = wholeOf(rig);
  if (w > 0)
    for (const side of [0, 1] as const) {
      const joints = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
      const [turn, bent, end] = joints.map(rotationOf) as [Quaternion, Quaternion, Quaternion];
      placeArm({ rig, room, spine, look, size, whole }, side, rig.chest!.rotationQuaternion!, turn, bent, end);
      p.set(side === 0 ? PALM.in : -PALM.in, -PALM.down * room.arm.hand - PALM.fingers, 0).applyRotationQuaternionInPlace(held).addInPlace(wrist);
      const wide = room.arm.shoulder * (side === 0 ? -1 : 1) * (look.build - 1);
      [elbow, wrist, p].forEach((at, i) => {
        // From the rig body's origin, off the shoulders as the look has them.
        at.set(at.x + wide + middle.x * size, at.y - look.down + middle.y * size, at.z + look.ahead + middle.z * size);
        at.scaleToRef(1 / size, spot).toArray(own[side], i * 3);
        // The build widens the whole model, its skeleton is the file's.
        retarget.toModel(at.set(at.x / look.build, at.y, at.z / look.build), at).toArray(arms[side], i * 3);
      });
    }
  cloth.rows.set(arm(arms, 1), w, turned, kicked);
  cloth.skirt?.set(arm(own, 1 / size), w, turned);
};
