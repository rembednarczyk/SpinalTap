import { handWay } from "./hand-way";
import { type Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import { setTurn } from "./arm-clear";
import type { CharacterRig } from "./character-rig";
import { DRAW_CLIPS, type DrawKnot } from "./clips/draw-clips.generated";
import { overThigh, thighAhead } from "./over-thigh";
import { type ShoulderOut, shoulderBetween, shoulderPart } from "./shoulder-out";
import type { TwoHandGrip } from "./two-hand-grip";
import { CLIMB_SLING, type GunPose, type HandFrame, gunPoint, leftArmTo, rightHand, solveArm, wristFor } from "./two-hand-hold";

/*
 * The right hand goes to a weapon where it hangs on this figure and brings it up (ADR-0132 E14j). The way is the
 * clips' (`draw-clips.generated.ts`), its end is the grip itself: read off the figure as it stands this frame, in
 * its clothes and its stride. All of it is a function of `rig.drawn`, so putting away is the same way back, and
 * turning round half way goes on from where the hand is.
 */

/** Which clip has the way to a weapon, by where it hangs. */
export type DrawWay = keyof typeof DRAW_CLIPS;

/** What the hand goes for: the weapon's holder where it hangs and in the hand, both the grip at the origin, the barrel along -Y, the top along +Z. */
export interface DrawnWeapon {
  readonly way: DrawWay;
  readonly stowed: TransformNode;
  readonly held: TransformNode;
  /** A long gun's grip; null for one held in the fist alone. */
  readonly grip: TwoHandGrip | null;
  /** The middle of the fist in the hand's frame, where a one-handed weapon's grip sits. */
  readonly fist: Vector3;
}

/** The model's arms now, in the rig body's frame (`armsNow`). */
export interface ArmsNow {
  readonly shoulderR: Vector3;
  readonly elbowR: Vector3;
  readonly wristR: Vector3;
  readonly shoulderL: Vector3;
  /** Where the right collar bone turns; null for a file without one. */
  readonly collarR: Vector3 | null;
  readonly upper: number;
  readonly fore: number;
  readonly palm: Vector3;
}

/** The hand is on the grip from so much before the half of the draw, where the weapon changes its place, to so much after it. */
const ON_GRIP = 0.02;
/** How much of the pace is even; the rest sets off and comes to rest softly. All soft, a hand made 20 cm in the middle frames. */
const STEADY = 0.5;
/** The left hand comes to the fore-end from this share of the way up on: sooner, it went before the muzzle as the gun came round (and as late off it, putting away). */
const LEFT_FROM = 0.4;
/** Changing weapons, the hand turns from the one's place to the other's this far into a draw, and is on the other's way after so long (s). */
const [NEXT_FROM, SWITCH] = [0.34, 0.1];
/** A hand turns against its forearm by so much: bent, and rolled about it (radians). What the grip asks over that, the weapon turns in the fist. */
const WRIST = { bend: 1.05, roll: 1.4 } as const;
/** An elbow folds no further than this (the least angle between the two, radians). */
const ELBOW_LEAST = (35 * Math.PI) / 180;
/** An arm taken by something else leaves the way, or comes back to it, so fast (shares per second). */
const LETS_GO = 4.5;
/** A baton still turns in the fist as the way has it until the arm has gone over by 1 less this: struck with just out of its loop, it went through the thigh. */
const TURNS_BY = 0.7;
/** A handle stands so far from along the forearm towards the thumb in a fist that closes on it (radians). */
const HANDLE_TURN = 1.35;

/** From which share of the way to which. */
type Over = readonly [from: number, to: number];
/** Half of a draw: over which shares of it the clip's end goes over to this figure's grip (right, up, ahead), and how much further out the way bows in its middle (the arm's lengths). */
interface Half {
  readonly to: readonly [Over, Over, Over];
  readonly bow: Vec;
  /** Which ways the elbow points from the shoulder between the pose and the grip, in the order of the hand's way; the clip's own without them. */
  readonly elbow?: readonly Vec[];
}
/** The elbow with the hand on the grip, and for a grip across the body how the shoulder comes along (`ShoulderOut`) and how far off the grip's middle the fist closes (m). */
interface AtGrip {
  readonly elbow: Vec;
  readonly shoulder?: { readonly ahead: number; readonly slide: Vec };
  readonly off?: Vec;
  /** How far the chest turns to the left for it (radians). */
  readonly chest?: number;
}
const EVEN: Half["to"] = [[0, 1], [0, 1], [0, 1]];

/**
 * What the clips' ways need on the game's figures, whose weapons hang elsewhere than the clips' do. `off`: by this share
 * of the way there the hand has left the pose it had; `into`: from this share of the way up it goes over to the pose the
 * weapon is held in. `slides`: over this share of the way up it comes straight out of its sheath before it turns.
 * `steady`: as `STEADY`, for a short way. `turns`: how the barrel and the top point between the place a weapon hangs and
 * that pose. `thigh`: over a left thigh that is raised the hand goes so much higher beside it (the arm's length) and the
 * weapon turns so much later (share of the way), the whole of it for one straight ahead. `ahead` -1: the clip's way before the body instead of behind it.
 * Out of the holster along it; a long gun round the right side, behind the body before in over the back, muzzle down; a
 * blade round the outside of the right shoulder, its tip round behind; a baton from the left hip, before the belly before over to it.
 */
const WAYS: Readonly<Record<DrawWay, { readonly off: number; readonly into: number; readonly ahead: 1 | -1; readonly reach: Half; readonly grip?: AtGrip; readonly carry: Half; readonly slides?: number; readonly steady?: number; readonly thigh?: { readonly up: number; readonly late: number }; readonly turns: readonly (readonly [barrel: Vec, top: Vec])[] }>> = {
  hip: {
    off: 0.45, into: 0.3, ahead: 1, steady: 0.9,
    reach: { to: EVEN, bow: [0, 0, 0], elbow: [[0.52, -0.73, -0.44]] },
    grip: { elbow: [0.65, -0.46, -0.61] },
    carry: { to: EVEN, bow: [0, -0.12, 0], elbow: [[0.66, -0.73, -0.16]] },
    turns: [[[0.28, -0.95, 0.12], [0.1, 0.12, 0.98]]],
  },
  back: {
    off: 0.22, into: 0.42, ahead: 1,
    reach: { to: [[0.04, 0.62], [0, 0.99], [0.01, 1]], bow: [0.5, -0.07, -0.48], elbow: [[0.87, -0.49, 0.07]] },
    grip: { elbow: [0.42, -0.82, -0.39] },
    carry: { to: [[0, 0.75], [0, 0.3], [0.22, 0.59]], bow: [0.6, 0, -0.36], elbow: [[0.46, -0.84, -0.28]] },
    turns: [[[0.76, -0.45, 0.47], [-0.93, 0.33, -0.18]]],
  },
  shoulder: {
    off: 0.96, into: 0.2, ahead: 1, slides: 0.11,
    reach: { to: [[0.63, 0.93], [0, 0.75], [0.41, 0.74]], bow: [0.52, -0.19, -0.6], elbow: [[0.71, -0.22, 0.67]] },
    grip: { elbow: [0.94, 0.35, 0.02], off: [0.032, 0.008, 0.002] },
    carry: { to: [[0.08, 0.38], [0.28, 1], [0.29, 0.91]], bow: [0.49, 0.29, -0.47], elbow: [[-0.89, -0.45, 0.09]] },
    turns: [[[0.23, 0.28, -0.93], [-0.86, -0.51, -0.06]], [[0.2, -0.84, -0.51], [0.52, -0.65, 0.56]]],
  },
  belt: {
    off: 0.93, into: 0.01, ahead: -1, thigh: { up: 0.2, late: 0.2 },
    reach: { to: [[0.04, 1], [0.02, 0.99], [0, 1]], bow: [-0.25, 0.17, 0.56], elbow: [[0.98, 0.11, 0.16]] },
    grip: { elbow: [-0.47, -0.7, 0.54], shoulder: { ahead: 0.8, slide: [-0.035, -0.035, 0.055] }, chest: 0.34, off: [-0.009, 0.014, 0.022] },
    carry: { to: [[0.67, 1], [0.14, 0.98], [0.27, 0.85]], bow: [-0.31, -0.11, 0.53], elbow: [[0.86, 0.5, 0.13]] },
    turns: [[[0.32, 0.95, 0.07], [-0.64, 0.56, -0.53]]],
  },
};
type Vec = readonly [number, number, number];

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const smooth = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const v3 = (a: Vec): Vector3 => new Vector3(a[0], a[1], a[2]);

/** The wrist and the elbow of a clip `t` of the way, in metres from the shoulder; `ahead` -1: the same way before the body instead of behind it. */
const knotAt = (knots: readonly DrawKnot[], t: number, long: number, ahead: 1 | -1): { wrist: Vector3; elbow: Vector3 } => {
  const at = clamp01(t) * (knots.length - 1);
  const i = Math.min(knots.length - 2, Math.floor(at));
  const k = [-1, 0, 1, 2].map((n) => knots[Math.min(knots.length - 1, Math.max(0, i + n))]!);
  const f = at - i;
  const [f2, f3] = [f * f, f * f * f];
  // Catmull-Rom: no corner at a knot.
  const w = [(-f3 + 2 * f2 - f) / 2, (3 * f3 - 5 * f2 + 2) / 2, (-3 * f3 + 4 * f2 + f) / 2, (f3 - f2) / 2];
  const axis = (n: number): number => k.reduce((sum, knot, j) => sum + knot[n]! * w[j]!, 0) * long;
  return { wrist: new Vector3(axis(0), axis(1), ahead * axis(2)), elbow: new Vector3(axis(3), axis(4), ahead * axis(5)) };
};

const frameOf = (q: Quaternion): HandFrame => ({
  x: new Vector3(1, 0, 0).applyRotationQuaternion(q),
  y: new Vector3(0, 1, 0).applyRotationQuaternion(q),
  z: new Vector3(0, 0, 1).applyRotationQuaternion(q),
});
const turnOf = ({ x, y, z }: HandFrame): Quaternion => Quaternion.RotationQuaternionFromAxis(x, y, z);

/** The mount's turn with the barrel and, as near as it goes, the top those ways. */
const mountTurn = ([barrel, top]: readonly [Vec, Vec]): Quaternion => {
  const y = v3(barrel).normalize().negate();
  const z = v3(top);
  z.subtractInPlace(y.scale(Vector3.Dot(z, y))).normalize();
  return turnOf({ x: Vector3.Cross(y, z), y, z });
};
const VIA = Object.fromEntries(Object.entries(WAYS).map(([way, { turns }]) => [way, turns.map(mountTurn)])) as unknown as Record<DrawWay, readonly Quaternion[]>;

/** From the first turn to the last past the ones between, as a Bezier curve goes. */
const alongTurns = (turns: readonly Quaternion[], t: number): Quaternion => {
  let now = [...turns];
  while (now.length > 1) now = now.slice(1).map((q, i) => Quaternion.Slerp(now[i]!, q, t));
  return now[0]!;
};

/** A hand's turn against its forearm no further than a wrist goes (`WRIST`). */
const withinWrist = (q: Quaternion): Quaternion => {
  const n = Math.hypot(q.y, q.w);
  const sign = q.w < 0 ? -1 : 1;
  const roll = n < 1e-6 ? Quaternion.Identity() : new Quaternion(0, (sign * q.y) / n, 0, (sign * q.w) / n);
  const bend = q.multiply(Quaternion.Inverse(roll));
  const less = (turn: Quaternion, most: number): Quaternion => {
    const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)));
    return angle <= most ? turn : Quaternion.Slerp(Quaternion.Identity(), turn, most / angle);
  };
  return less(bend, WRIST.bend).multiply(less(roll, WRIST.roll));
};

const shoulderAt = (way: DrawWay, much: number): ShoulderOut | null => {
  const s = WAYS[way].grip?.shoulder;
  return s && much > 0 ? { turn: Quaternion.RotationAxis(Vector3.Up(), -s.ahead * much), slide: v3(s.slide).scale(much) } : null;
};

/** Where that has the shoulder. */
const shoulderNow = (arms: ArmsNow, out: ShoulderOut | null): Vector3 =>
  out && arms.collarR ? arms.shoulderR.subtract(arms.collarR).applyRotationQuaternion(out.turn).add(arms.collarR).add(out.slide) : arms.shoulderR;
/** The way from the first direction to the last past the ones between, as a Bezier curve goes: an elbow led so never changes sides. */
const pastWays = (ways: readonly Vector3[], t: number): Vector3 => {
  let now = ways.map((w) => w.normalizeToNew());
  while (now.length > 1) now = now.slice(1).map((b, i) => Vector3.Lerp(now[i]!, b, t).normalize());
  return now[0]!;
};

const poseOf = (origin: Vector3, turn: Quaternion): GunPose => {
  const { y, z } = frameOf(turn);
  return { origin, barrel: y.negate(), top: z };
};

/** The hand that holds a weapon turned so, its fingers the way `fingers` points where the weapon leaves it that freedom. */
const handOn = (w: DrawnWeapon, turn: Quaternion, fingers: Vector3): Quaternion => {
  const pose = poseOf(Vector3.Zero(), turn);
  if (w.grip) return turnOf(rightHand(pose, w.grip));
  if (w.way === "hip") return turn;
  // A handle: the thumb towards the tip, the fingers round it any way.
  const along = pose.barrel;
  const across = fingers.subtract(along.scale(Vector3.Dot(fingers, along)));
  if (across.lengthSquared() < 1e-6) return turn;
  across.normalize();
  const tip = Quaternion.RotationAxis(Vector3.Right(), -(Math.PI / 2 - HANDLE_TURN));
  return turnOf({ x: Vector3.Cross(across.negate(), along), y: across.negate(), z: along }).multiply(tip);
};

/** The wrist for the middle of the fist on `centre`. */
const wristOn = (w: DrawnWeapon, arms: ArmsNow, centre: Vector3, hand: Quaternion): Vector3 =>
  w.grip ? wristFor(centre, frameOf(hand), arms.palm, -1) : centre.subtract(w.fist.applyRotationQuaternion(hand));

/** Where the hand closes on a weapon whose holder is there. */
const centreOf = (w: DrawnWeapon, origin: Vector3, turn: Quaternion): Vector3 => (w.grip ? gunPoint(poseOf(origin, turn), w.grip, w.grip.fist) : origin);

interface Shown {
  /** How far the arm is on the way (1) and not something else's (0). */
  share: number;
  /** The arm where another weapon took over, and how much of that still shows. */
  from?: { readonly joints: readonly Quaternion[]; readonly shoulder: ShoulderOut | null; readonly chest: number };
  fades: number;
  /** The arms and the weapon as they were when something else took them: that fades, the way is over for this draw. */
  left?: { readonly joints: readonly Quaternion[]; readonly shoulder: ShoulderOut | null; readonly chest: number; place: Place | undefined; turns: (Quaternion | undefined)[] };
  /** A ladder took the left arm (as it was then, and how much of that still shows), and the right one takes the weapon back first. */
  back?: { readonly joints: readonly Quaternion[]; turns: (Quaternion | undefined)[]; share: number };
  /** The pose the way goes from and to, as the arm had it last of its own. */
  pose?: OwnPose;
  /** The joints as the way left them last frame, and where it had the weapon: a long gun in the body's frame, another in the fist. */
  last?: readonly Quaternion[];
  place?: Place | undefined;
  /** How the shoulder and the chest went along last frame. */
  shoulder?: ShoulderOut | null;
  chest?: number;
  /** How much of that one dying still shows. */
  falls?: number;
}
/** The right arm and the weapon in hand as the figure's own pose has them: the joints, the hand's turn in the body's frame, the elbow and the wrist from the shoulder. */
interface OwnPose {
  readonly joints: readonly [Quaternion, Quaternion, Quaternion];
  readonly hand: Quaternion;
  readonly elbow: Vector3;
  readonly wrist: Vector3;
  readonly ready: { readonly at: Vector3; readonly turn: Quaternion };
}
type Place = { readonly origin: Vector3; readonly turn: Quaternion };
const states = new WeakMap<CharacterRig, Shown>();

const onLadder = (rig: CharacterRig): boolean => !!rig.ladderOut || rig.climbBlend >= CLIMB_SLING;
/** Nothing else has the arm. */
const armFree = (rig: CharacterRig): boolean => rig.dying === null && !rig.swing && !rig.fists && rig.roll === null && !onLadder(rig) && rig.knockout <= 0 && rig.stagger <= 0;

/** Where a node is in the body's frame, and how it is turned. */
const placeOf = (node: TransformNode, toBody: Matrix, fresh: (n: TransformNode) => Matrix): { at: Vector3; turn: Quaternion } => {
  const m = fresh(node).multiply(toBody);
  const axis = (v: Vector3): Vector3 => Vector3.TransformNormal(v, m).normalize();
  const y = axis(Vector3.Up());
  const z = axis(new Vector3(0, 0, 1));
  return { at: m.getTranslation(), turn: turnOf({ x: Vector3.Cross(y, z), y, z }) };
};

const jointsOf = (rig: CharacterRig): TransformNode[] => [rig.armR, rig.elbowR, rig.wristR, rig.armL, rig.elbowL, rig.wristL];

/**
 * From `a` towards `b` by `share`, round the side it went last frame: the shorter way would change sides as
 * the two turn past a half turn from each other, and the arm jump.
 */
const partWay = (turns: (Quaternion | undefined)[], i: number, a: Quaternion, b: Quaternion, share: number): Quaternion => {
  const turn = Quaternion.Inverse(a).multiply(b);
  const last = turns[i];
  if (last ? Quaternion.Dot(last, turn) < 0 : turn.w < 0) turn.scaleInPlace(-1);
  turns[i] = turn;
  const axis = new Vector3(turn.x, turn.y, turn.z);
  const sin = axis.length();
  return sin < 1e-6 ? a : a.multiply(Quaternion.RotationAxis(axis.scale(1 / sin), 2 * Math.atan2(sin, turn.w) * share));
};

const readTurn = (n: TransformNode): Quaternion => n.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);

/** Whether this frame needs the way; it also lets an arm go that something took. The dead let go by themselves, from where the hand is. */
export const reachesForWeapon = (rig: CharacterRig, dt: number): boolean => {
  let s = states.get(rig);
  const under = rig.drawn > 0 && rig.drawn < 1;
  handWay(rig).reaching = undefined;
  if (rig.dying !== null) return false;
  if (!(under || (s?.left && s.share > 0))) {
    states.delete(rig);
    return false;
  }
  const free = armFree(rig);
  if (!s) states.set(rig, (s = { share: free ? 1 : 0, fades: 0 }));
  if (free && !s.left) s.back = undefined;
  if (s.last && !free && !s.left) {
    if (onLadder(rig)) s.back ??= { joints: s.last, turns: [], share: 1 };
    if (!s.back || rig.drawn < 0.5) s.left = { joints: s.last, shoulder: s.shoulder ?? null, chest: s.chest ?? 0, place: s.back ? undefined : s.place, turns: [] };
  }
  const to = !s.left && (free || s.back) ? 1 : 0;
  s.share += Math.sign(to - s.share) * Math.min(Math.abs(to - s.share), dt * LETS_GO);
  s.fades = Math.max(0, s.fades - dt / SWITCH);
  if (s.back) s.back.share = Math.max(0, s.back.share - dt * LETS_GO);
  if (s.back && (rig.drawn >= 0.5 || rig.climbBlend < 0.5)) handWay(rig).reaching = "back";
  else if (!s.left && s.share >= 1) handWay(rig).reaching = "way";
  return s.share > 0;
};

/** How the shoulder and the chest of one dying go back from where its hand had them; null for none. */
export const fallsBack = (rig: CharacterRig, dt: number): { readonly shoulder: ShoulderOut | null; readonly chest: number } | null => {
  const s = states.get(rig);
  if (!s || rig.dying === null) return null;
  s.falls = Math.max(0, (s.falls ?? 1) - dt * LETS_GO);
  if (s.falls <= 0 || !(s.shoulder || s.chest)) {
    states.delete(rig);
    return null;
  }
  return { shoulder: shoulderPart(s.shoulder ?? null, smooth(s.falls)), chest: (s.chest ?? 0) * smooth(s.falls) };
};

/** The weapon in hand may go back to its place now for another: the arm is its own and has the time. */
export const putsAwayFirst = (rig: CharacterRig): boolean => armFree(rig) && rig.drawTarget && !rig.snapDraw && !rig.handsBusy && rig.drawn >= 0.5;

/** The one put away is in its place and the hand off it, or something has cut that short: now the other. */
export const mayTakeNext = (rig: CharacterRig): boolean => rig.drawn <= NEXT_FROM || rig.aimHold > 0 || rig.snapDraw === true || !rig.drawTarget || !armFree(rig);

/** Call as the other weapon becomes the active one: the hand goes on from where it is. */
export const takeNext = (rig: CharacterRig): void => {
  handWay(rig).putsAway = false;
  const s = states.get(rig);
  if (s?.left) s.left.place = undefined;
  else if (s) [s.from, s.fades] = [{ joints: [rig.armR, rig.elbowR, rig.wristR].map(readTurn), shoulder: s.shoulder ?? null, chest: s.chest ?? 0 }, 1];
};

/** How far along a draw is: on the way there or up, by the time and by the way's own pace. */
const paceOf = (rig: CharacterRig, way: DrawWay): { readonly going: boolean; readonly linear: number; readonly t: number } => {
  const going = rig.drawn < 0.5;
  const linear = clamp01((going ? rig.drawn : rig.drawn - 0.5 - ON_GRIP) / (0.5 - ON_GRIP));
  return { going, linear, t: smooth(linear) + (linear - smooth(linear)) * (WAYS[way].steady ?? STEADY) };
};

/** How far the chest turns to the left with the hand this frame (radians). Ask after `reachesForWeapon`. */
export const chestWithHand = (rig: CharacterRig, way: DrawWay): number => {
  const s = states.get(rig);
  const share = smooth(s?.share ?? 0);
  if (s?.left) return s.left.chest * share;
  const { going, t } = paceOf(rig, way);
  const own = (WAYS[way].grip?.chest ?? 0) * (going ? smooth(t) : 1 - smooth(t)) * share;
  const now = s?.from ? own + (s.from.chest - own) * smooth(s.fades) : own;
  if (s) s.chest = now;
  return now;
};

/**
 * Turns the right arm (a long gun's left one too) for this frame of a draw and puts the weapon in the hand where the
 * hand has it; returns how the shoulder goes along. Call after the model follows the rig and the weapons are in their places; the model is to follow the rig again after it.
 */
export const reachForWeapon = (rig: CharacterRig, w: DrawnWeapon, arms: ArmsNow, fresh: (n: TransformNode) => Matrix): ShoulderOut | null => {
  const state = states.get(rig);
  const share = state?.share ?? 0;
  const toBody = fresh(rig.body).clone().invert();
  if (state?.left) {
    letGo(rig, w, state.left, smooth(share), placeOf(w.held, toBody, fresh), state.back);
    return shoulderPart(state.left.shoulder, smooth(share));
  }
  const stowed = placeOf(w.stowed, toBody, fresh);
  if (state?.back && !state.pose) return null;
  const clip = DRAW_CLIPS[w.way];
  const { off, into, ahead, grip: atGrip, slides = 0, thigh, ...halves } = WAYS[w.way];
  const long = arms.upper + arms.fore;
  const chest = rig.chest?.rotationQuaternion ?? Quaternion.Identity();
  // On a ladder the pose is the ladder's: back it goes from the one before.
  const own = state?.back ? state.pose! : ownPose(rig, arms, chest, placeOf(w.held, toBody, fresh));
  if (state) state.pose = own;
  const { joints, hand: handNow, elbow: elbowNow, wrist: wristNow, ready } = own;
  const { going, linear, t } = paceOf(rig, w.way);
  // How far it is the pose's, before and after the way: 0 on it.
  const pose = going ? 1 - smooth(linear / off) : smooth((linear - into) / (1 - into));
  const raised = thigh ? thighAhead(rig, toBody, fresh) : 0;
  const late = slides + (thigh?.late ?? 0) * raised;
  const turn = going ? stowed.turn : alongTurns([stowed.turn, ...VIA[w.way], ready.turn], clamp01((t - late) / (1 - late)));
  const shoulder = shoulderAt(w.way, going ? smooth(t) : 1 - smooth(t));
  const shoulderR = shoulderNow(arms, shoulder);
  const short = atGrip?.off ? v3(atGrip.off) : Vector3.Zero();
  const grip = centreOf(w, stowed.at, stowed.turn).add(short);
  const { wrist, elbow } = knotAt(going ? clip.reach : clip.carry, t, long, ahead);
  const end = knotAt(going ? clip.reach : clip.carry, going ? 1 : 0, long, ahead).wrist;
  const { to, bow, elbow: past } = going ? halves.reach : halves.carry;
  const [hx, hy, hz] = to.map(([a, b]) => (going ? smooth((t - a) / (b - a)) : 1 - smooth((t - a) / (b - a)))) as [number, number, number];
  wrist.addInPlace(v3(bow).scale(long * Math.sin(Math.PI * t)));
  wrist.y += long * (thigh?.up ?? 0) * raised * overThigh(going ? 1 - t : t);
  const pole = !past || !atGrip ? Vector3.Lerp(elbow, elbowNow, pose) : pastWays(going ? [elbowNow, ...past.map(v3), v3(atGrip.elbow)] : [v3(atGrip.elbow), ...past.map(v3), elbowNow], t);

  let fingers = wrist.subtract(elbow).normalize();
  let hand = handNow;
  let at = wristNow;
  /** How far an arm too short or too folded stays from there. */
  let lack = Vector3.Zero();
  let solved = null as ReturnType<typeof solveArm> | null;
  // The wrist's limits go by the forearm, which goes by the hand: twice more and it settles.
  for (let i = 0; i < 3; i++) {
    const wanted = Quaternion.Slerp(handOn(w, turn, fingers), handNow, pose);
    if (solved) {
      const fore = Quaternion.FromEulerAngles(solved.arm.x, solved.arm.y, solved.arm.z).multiply(Quaternion.RotationAxis(Vector3.Right(), solved.elbow));
      hand = fore.multiply(withinWrist(Quaternion.Inverse(fore).multiply(wanted)));
    } else hand = wanted;
    const onGrip = wristOn(w, arms, grip, hand).subtract(shoulderR);
    const way = wrist.add(onGrip.subtract(end).multiplyByFloats(hx, hy, hz));
    at = Vector3.Lerp(way, wristNow.add(arms.shoulderR).subtract(shoulderR), pose);
    lack = at;
    const least = Math.sqrt(arms.upper ** 2 + arms.fore ** 2 - 2 * arms.upper * arms.fore * Math.cos(ELBOW_LEAST));
    if (at.length() < least) at = at.normalizeToNew().scale(least);
    if (at.length() > long * 0.995) at = at.normalizeToNew().scale(long * 0.995);
    lack = lack.subtract(at);
    solved = solveArm(Vector3.Zero(), arms.upper, arms.fore, at, pole, frameOf(hand));
    fingers = at.subtract(elbowOf(solved, arms)).normalize();
  }
  const s = solved!;
  const upper = Quaternion.Inverse(chest).multiply(Quaternion.FromEulerAngles(s.arm.x, s.arm.y, s.arm.z));
  const solvedJoints = [upper, Quaternion.RotationAxis(Vector3.Right(), s.elbow), s.wrist] as const;
  [rig.armR, rig.elbowR, rig.wristR].forEach((n, i) => {
    const q = Quaternion.Slerp(joints[i]!, solvedJoints[i]!, share);
    setTurn(n, state?.from && state.fades > 0 ? Quaternion.Slerp(q, state.from.joints[i]!, smooth(state.fades)) : q);
  });
  const shown = state?.from && state.fades > 0 ? shoulderBetween(shoulderPart(shoulder, share), state.from.shoulder, smooth(state.fades)) : shoulderPart(shoulder, share);
  if (state?.back) leftLets(rig, w, state.back);
  if (state) [state.last, state.place, state.shoulder] = [jointsOf(rig).map(readTurn), undefined, shown];
  if (going) return shown;

  // The weapon as the way has it, in the fist; what the arm lacks to the grip it makes up on the way.
  const fist = at.add(shoulderR).add(centreInHand(w, arms, hand));
  const origin = fist.add(lack.subtract(short).scale(1 - smooth(t * 2))).subtract(centreOf(w, Vector3.Zero(), turn));
  const [origin1, turn1] = [Vector3.Lerp(ready.at, origin, share), Quaternion.Slerp(ready.turn, turn, share)];
  drawnPlaces.set(rig, { origin: origin1, turn: turn1 });
  if (state) state.place = { origin: origin1, turn: turn1 };
  if (w.grip) {
    rig.gunHold.position.copyFrom(origin1);
    rig.gunHold.rotationQuaternion = turn1;
    const lw = smooth((linear - LEFT_FROM) / (1 - LEFT_FROM)) * share;
    if (lw > 0 && !rig.leftHold && !state?.back) leftArmTo(rig, poseOf(origin1, turn1), w.grip, arms.shoulderL, chest, lw);
    if (state) state.last = jointsOf(rig).map(readTurn);
  }
  return shown;
};

const ownPose = (rig: CharacterRig, arms: ArmsNow, chest: Quaternion, ready: OwnPose["ready"]): OwnPose => {
  const joints = [readTurn(rig.armR), readTurn(rig.elbowR), readTurn(rig.wristR)] as const;
  return { joints, hand: chest.multiply(joints[0]).multiply(joints[1]).multiply(joints[2]), elbow: arms.elbowR.subtract(arms.shoulderR), wrist: arms.wristR.subtract(arms.shoulderR), ready };
};

/** The ladder has the left arm by `1 - back.share`. */
const leftLets = (rig: CharacterRig, w: DrawnWeapon, back: NonNullable<Shown["back"]>): void => {
  if (!w.grip || rig.leftHold) return;
  jointsOf(rig).forEach((n, i) => void (i >= 3 && setTurn(n, partWay(back.turns, i, readTurn(n), back.joints[i]!, smooth(back.share)))));
};

/** What took the arm has it by `1 - share`, and the weapon in it. */
const letGo = (rig: CharacterRig, w: DrawnWeapon, left: NonNullable<Shown["left"]>, share: number, ready: { at: Vector3; turn: Quaternion }, back?: Shown["back"]): void => {
  jointsOf(rig).forEach((n, i) => {
    if (i < 3 || (w.grip && !rig.leftHold && !back)) setTurn(n, partWay(left.turns, i, readTurn(n), left.joints[i]!, share));
  });
  if (back) leftLets(rig, w, back);
  // One held in the fist goes with the hand (`layInFist`).
  if (!left.place || !w.grip || rig.drawn < 0.5) return;
  const [origin, turn] = [Vector3.Lerp(ready.at, left.place.origin, share), partWay(left.turns, 6, ready.turn, left.place.turn, share)];
  rig.gunHold.position.copyFrom(origin);
  rig.gunHold.rotationQuaternion = turn;
};

const elbowOf = (s: ReturnType<typeof solveArm>, arms: ArmsNow): Vector3 => new Vector3(0, -arms.upper, 0).applyRotationQuaternion(Quaternion.FromEulerAngles(s.arm.x, s.arm.y, s.arm.z));

/** The middle of the fist from the wrist, for a hand turned so. */
const centreInHand = (w: DrawnWeapon, arms: ArmsNow, hand: Quaternion): Vector3 => wristOn(w, arms, Vector3.Zero(), hand).negate();

/** Where the way has a weapon held in the fist, in the body's frame, until `layInFist` has put it there. */
const drawnPlaces = new WeakMap<CharacterRig, Place>();

/** Puts a weapon held in the fist where its way has it, once the model's hand is where the rig's is; when something else took the arm, it turns in the fist to how that holds it. */
export const layInFist = (rig: CharacterRig, w: DrawnWeapon, fresh: (n: TransformNode) => Matrix): void => {
  const place = drawnPlaces.get(rig);
  drawnPlaces.delete(rig);
  const parent = w.held.parent;
  const s = states.get(rig);
  if (w.grip || rig.drawn < 0.5) return;
  if (s?.left?.place) {
    const share = smooth(s.share);
    w.held.position.copyFrom(s.left.place.origin).scaleInPlace(share);
    w.held.rotationQuaternion = partWay(s.left.turns, 6, readTurn(w.held), s.left.place.turn, w.way === "belt" ? smooth(s.share / TURNS_BY) : share);
    return;
  }
  if (!place || !(parent && "getWorldMatrix" in parent)) return;
  const fist = placeOf(parent as TransformNode, fresh(rig.body).clone().invert(), fresh);
  const back = Quaternion.Inverse(fist.turn);
  w.held.rotationQuaternion = back.multiply(place.turn);
  w.held.position.copyFrom(place.origin.subtract(fist.at).applyRotationQuaternion(back));
  if (s) s.place = { origin: w.held.position.clone(), turn: w.held.rotationQuaternion.clone() };
};
