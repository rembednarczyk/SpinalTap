import { Quaternion, Vector3 } from "../babylon";
import { jogShown, limpPace } from "./arm-room";
import { away, distanceNow, eased, foldsOf, readBody } from "./body-now";
import type { ArmSpot, BodyRoom } from "./body-room";
import { BAG, hasBag } from "./carried-load";
import type { CharacterRig } from "./character-rig";
import { calmLeft } from "./clips/cut-blow";
import { limpOf } from "./clips/leg-pose";
import { upperShown } from "./clips/upper-clips";
import { HAND_SPOTS, HAND_THICK, handSpots } from "./hand-spots";
import { type OnThigh, onThigh, reachThigh, restingOf, spotOnThigh } from "./hands-on-thighs";
import { fullClears } from "./clips/full-share";

/*
 * The last word on a free arm's pose. One that hangs is held by the body as people hold theirs (G-2104): no further
 * out than its elbow, its forearm and its hand need where they are in the stride now, the forearm back in to the
 * thigh. Then what a clip, an activity, a wound or a blow left of an arm inside the body or the clothes comes out of
 * them (G-2097): one of its few spots (`ArmSpot`) nearer to the body (`body-room.ts`) than the arm is thick turns
 * the whole arm about its shoulder until it is not.
 */

/** Turning one point out may turn another in: the arm is gone over this often. */
const SWEEPS = 3;
/** A hand keeps this much more room at least (m), and so does a forearm that does not hang: a loose sleeve on it lies any way round. */
const TOUCH = { hand: 0.01, fore: 0.018 } as const;
/** An arm turns out by no more at a time (radians). */
const MOST_TURN = 0.5;
/** It goes there by so much a second (radians) and by such a share of the way: faster, a wrist went 12 cm in a frame or twitched as a thigh came up, and slower a hand was in the hip going into a walk. */
const [FASTEST, SHARE] = [1.5, 3];
/** Slower than this (m/s) it stands, more so the slower. */
const STANDING = 0.6;
/** How fast an arm that comes free or is taken goes over (per second). */
const EASE = 8;
/** How fast an arm turns out of the body and back in (per second). */
const [OUT, BACK] = [40, 4];

/** A hanging arm's room to the clothes (m): the forearm's sleeve lies on them, the hand passes a finger off, a little more beside trouser legs, which bend under it, and in a walk, less in a jog, where it goes over the thigh, and more limping as fast (`rush`), when the skirt comes up round the right one and a long one past both; the forearm, beside a chest bent over a wound. */
const ROOM = { fore: 0.003, hurt: 0.002, hand: 0.014, legs: 0.003, walk: 0.005, jog: -0.005, rush: 0.015 } as const;
/** A hanging upper arm is out by no less and no more than this (radians), and its forearm comes back in by no more. */
const [LEAST_OUT, MOST_OUT, MOST_BACK] = [0.05, 0.4, 0.25];
/** Steps towards where an arm first seen hangs; later it takes one a frame. */
const FIRST_STEPS = 12;
/** An arm hangs from here to here on: how far down its way from the shoulder to the fingertips goes. */
const HANGS = { from: 0.6, full: 0.85 } as const;

const [own, bent, held, turn, whole, folded] = [new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion()];
const ORIGIN = Vector3.Zero();
const [elbow, wrist, tip, way, axis, outward] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const SPOTS = HAND_SPOTS + 4;
const spots: ArmSpot[] = [];
/** The arm's spots from its shoulder: as posed, and as it would hang straight down. */
const [points, plumb] = [Array.from({ length: SPOTS }, () => new Vector3()), Array.from({ length: SPOTS }, () => new Vector3())];

/** The hand's come first. */
const thickOf = ({ room, gives, hurt }: Side, i: number): number => (i < HAND_SPOTS ? HAND_THICK - gives : room.foreSpots[i - HAND_SPOTS]!.thick - gives * hurt);

const readTurn = (n: CharacterRig["armL"], out: Quaternion): Quaternion =>
  n.rotationQuaternion ? out.copyFrom(n.rotationQuaternion) : Quaternion.FromEulerAnglesToRef(n.rotation.x, n.rotation.y, n.rotation.z, out);

export const setTurn = (n: CharacterRig["armL"], q: Quaternion): void => {
  if (n.rotationQuaternion) n.rotationQuaternion.copyFrom(q);
  else q.toEulerAnglesToRef(n.rotation);
};

/** What the arms show: how far each is free, how it is turned out of the body, how far out it hangs and its forearm back in (radians). */
interface Shown {
  readonly free: [number, number];
  readonly turn: readonly [Quaternion, Quaternion];
  readonly fold: readonly [Quaternion, Quaternion];
  readonly out: [number, number];
  readonly back: [number, number];
  /** How far it stands still, eased (`SETTLES`). */
  still: number;
  /** How far each arm hangs, eased (`HUNG`). */
  readonly hung: [number, number];
  /** How far out from the upper arm each forearm was turned back from (radians). */
  readonly flare: [number, number];
  /** How far each hand rests on its thigh, eased (`RESTS`). */
  readonly rests: [number, number];
  /** How far off the middle of its thigh a hand resting on it is held (the rig's metres). */
  readonly lift: [number, number];
  /** How far down its thigh it is (the rig's metres). */
  readonly at: [number, number];
  fresh: boolean;
}

/** How far an arm limps along (0..1): out from the body, there and back. */
interface DragOf {
  readonly out: number;
  readonly opens: number;
  readonly closes: number;
}

/** One arm to pose: its side as the rig has it, the left's -1. */
interface Side {
  readonly rig: CharacterRig;
  readonly room: BodyRoom;
  /** The hips under the shoulders, in the file's metres. */
  readonly hipY: number;
  readonly side: 0 | 1;
  readonly sign: -1 | 1;
  /** What the look made of the body (`ArmsOut.figure`), in the file's metres. */
  readonly build: number;
  readonly down: number;
  readonly ahead: number;
  /** How much room the cloth takes that a thigh lifted high folds and pushes out (m). */
  readonly folds: number;
  /** The room its hand has to the clothes, hanging (m). */
  readonly off: number;
  /** It comes out of the body to its own side, not the nearest way. */
  readonly aside?: boolean;
  /** How far its clothes give way to it (m). */
  readonly gives: number;
  /** The room a forearm that does not hang has to the clothes (m). */
  readonly pad: number;
  /** How far it is hurt (0..1). */
  readonly hurt: number;
  /** How far it limps along (0..1), less as fast as a jog. */
  readonly limp: number;
  /** The same for how far and how fast it goes out, and for how fast it comes back in: as fast as a jog, some arms limp on (`dragOf`). */
  readonly drags: DragOf;
  /** A bag hangs from its hand. */
  readonly bag: boolean;
  /** Its hand's spots as the fingers are now. */
  readonly hand: readonly ArmSpot[];
}

const onSide = (v: ArmSpot, sign: number, q: Quaternion, from: Vector3, out: Vector3): Vector3 => out.set(v.out * sign, -v.down, v.ahead).rotateByQuaternionToRef(q, out).addInPlace(from);

/** Where the spots of an arm are from its shoulder, by the turns of its upper arm (`own`), forearm (`bent`) and hand (`held`) in the chest's frame. */
const placeSpots = ({ room, sign, hand }: Side, to: readonly Vector3[]): void => {
  elbow.set(0, -room.arm.upper, 0).rotateByQuaternionToRef(own, elbow);
  onSide(room.arm.fore, sign, bent, elbow, wrist);
  hand.forEach((p, i) => onSide(p, sign, held, wrist, to[i]!));
  room.foreSpots.forEach((p, i) => onSide(p, sign, bent, elbow, to[HAND_SPOTS + i]!));
};

const readArm = ({ rig, side }: Side): void => {
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  readTurn(arm, own).multiplyToRef(readTurn(fore, bent), bent);
  bent.multiplyToRef(readTurn(hand, held), held);
};

/** How much further out a spot of the thickness `thick`, so far from the shoulder, has to be (m); the way there goes to `away`. */
const lackAt = ({ room, hipY, side, sign, build, down, ahead }: Side, x: number, y: number, z: number, thick: number): number => {
  // A bent back took the shoulders off the hips, not off the chest.
  const bent = Math.min(1, Math.max(0, -y / hipY));
  return thick - distanceNow(side, room.arm.shoulder * sign + x / build, down * bent - y, ahead * bent + z / build) * build;
};
/** The turn that moves a spot so far out that lacks `lack`, held `lever` under the joint. Aside only: past the edge of the body before it or behind it, by more. */
const turnFor = (lack: number, sign: number, lever: number): number => {
  const across = Math.max(0.35, (sign * away[0]!) / (Math.sqrt(away[0]! ** 2 + away[1]! ** 2 + away[2]! ** 2) || 1));
  return lack / (across * Math.max(0.1, lever));
};

/** The bag under the fist: spots of its side to the leg, down from the fist and ahead, and half its thickness with room for its swing (m). */
const BAG_SPOTS = [0.14, 0.26, 0.38].flatMap((down) => [-0.1, 0, 0.1].map((ahead) => ({ down, ahead })));
const BAG_ROOM = BAG.w / 2 + 0.012;
/** Where the fist is among the hand's spots. */
const FIST = 4;

/** As `lacking`, for the bag in the hand: it hangs straight down whichever way the arm leans. */
const bagLacks = (s: Side, ex: number, ey: number, cf: number, nf: number, aboutElbow: boolean): number => {
  const p = plumb[FIST]!;
  const [x, y] = [p.x - elbow.x, p.y - elbow.y];
  const [fx, fy] = [ex + x * cf - y * nf, ey + x * nf + y * cf];
  let most = -Infinity;
  for (const { down, ahead } of BAG_SPOTS) {
    most = Math.max(most, turnFor(lackAt(s, fx, fy - down, p.z + ahead, BAG_ROOM), s.sign, (aboutElbow ? ey : 0) - fy));
  }
  return most;
};

/** The turn the spots `from` .. `to` of the arm hung plumb still lack, held `out` and its forearm `inward` again: about the shoulder, or about the elbow. */
const lacking = (s: Side, out: number, inward: number, from: number, to: number, aboutElbow: boolean): number => {
  const { room, sign } = s;
  const [c, n, cf, nf] = [Math.cos(out), Math.sin(out) * sign, Math.cos(out - inward), Math.sin(out - inward) * sign];
  const [ex, ey] = [elbow.x * c - elbow.y * n, elbow.x * n + elbow.y * c];
  let most = -Infinity;
  for (let i = from; i < to; i++) {
    const p = plumb[i]!;
    const [x, y] = [p.x - elbow.x, p.y - elbow.y];
    const wy = ey + x * nf + y * cf;
    const lack = lackAt(s, ex + x * cf - y * nf, wy, p.z, thickOf(s, i) + (i < HAND_SPOTS ? s.off + s.folds : ROOM.fore + ROOM.hurt * s.hurt));
    most = Math.max(most, turnFor(lack, sign, (aboutElbow ? ey : 0) - wy));
  }
  if (s.bag) most = Math.max(most, bagLacks(s, ex, ey, cf, nf, aboutElbow));
  return most;
};

/** Standing in a wide skirt an arm hangs a little before the hip, where the body is narrower, its elbow softer (radians). */
const [AHEAD, SOFT] = [6 / 57.3, 9 / 57.3];
/** How fast it goes there and back (per second): she stops and starts within a frame, and a hand would jump 8 cm with her. */
const SETTLES = 3;
/** How fast an arm goes over into hanging and out of it (per second): a swing's or a clip's arm may be up within a frame. */
const HUNG = 4;
/** How fast the flare taken out of its forearm follows a clip's (radians a second). */
const FLARE = 2;

/** Radians a second: an arm opens as it must and closes slowly, or a hand would dart round the thigh at each step. */
const [OPENS, CLOSES, BACK_IN, BACK_OUT] = [0.6, 0.25, 0.3, 0.6];
/** An arm with a bag in the hand comes back this much slower: it stays out over the stride. */
const LADEN = 0.1;
/** A run (m/s): from so fast, all told so much faster. */
const RUNS = { from: 1.6, over: 1.4 } as const;
/**
 * Limping, an arm goes round the thigh of the bad leg, the left, and back in so many times faster, and further out by
 * so much (radians): held out of its way for the whole stride, the arms stood off the body (G-2104). Beside
 * that leg it leaves less room for the folds of the hip by such a share, and none for a skirt's, which lies nearer to
 * the thigh than the table has it, by so much (m); wide trousers with no skin under them by `wide`.
 */
const LIMPS = { opens: 3, closes: 8, out: 0.1, folds: 0.5, skirt: 0.01, wide: 0.01 } as const;
/** Wide clothes with no skin under them (Seki's, ADR-0132 E8s) give way so far (m) to a hand on a thigh or beside one that stands still and does nothing else, and to the forearm of one bent over a wound, its belt being stiff, so far to a hand passing by, whose forearm goes past the stiff belt, and so many times more to one beside the bad leg. */
const GIVES = { still: 0.012, moving: 0.004, bad: 2 } as const;
/**
 * How far an arm limps along when its figure does so far (`drags`), and so far as fast as a jog (`limp`). The right one,
 * a limping one's at any pace (`pacedArm`), comes in to a short skirt or trousers at once; beside a long skirt both make
 * way for it as fast and as far, and come back slowly.
 */
const dragOf = (side: 0 | 1, long: number, drags: number, limp: number): DragOf => {
  const [more, less] = [limp + (drags - limp) * long, drags + (limp - drags) * long];
  return side === 0 ? { out: more, opens: more, closes: limp } : { out: drags, opens: limp, closes: less };
};
const follow = (from: number, to: number, up: number, down: number): number => Math.max(from - down, Math.min(from + up, to));

/** Hangs an arm by the body, as far as it hangs and `w` of the way. */
const hangArm = (s: Side, shown: Shown, w: number, speed: number, dt: number): number => {
  const { rig, room, side, sign } = s;
  readArm(s);
  placeSpots(s, plumb);
  tip.copyFrom(wrist).addInPlace(way.set(0, -room.arm.hand, 0).rotateByQuaternionToRef(held, way));
  const hangs = eased((-tip.y / tip.length() - HANGS.from) / (HANGS.full - HANGS.from));
  shown.hung[side] = shown.fresh ? hangs : follow(shown.hung[side], hangs, dt * HUNG, dt * HUNG);
  const h = w * shown.hung[side];
  if (h <= 0) return 0;
  // Straight down as seen from the front, the forearm as far as it goes down.
  const lean = Math.atan2(sign * elbow.x, -elbow.y);
  way.copyFrom(wrist).subtractInPlace(elbow);
  const long = way.length();
  Quaternion.RotationAxisToRef(Vector3.Forward(), -sign * lean, turn);
  way.rotateByQuaternionToRef(turn, way);
  const flares = Math.atan2(sign * way.x, -way.y) * eased((-way.y / long - 0.3) / 0.4);
  const flare = (shown.flare[side] = shown.fresh ? flares : follow(shown.flare[side], flares, dt * FLARE, dt * FLARE));
  turn.multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Forward(), -sign * (lean + flare), turn);
  turn.multiplyToRef(bent, bent);
  turn.multiplyToRef(held, held);
  // A little before the hip, the elbow softer.
  const before = room.flare * shown.still;
  const [ahead, soft] = [before * AHEAD, before * SOFT];
  Quaternion.RotationAxisToRef(Vector3.Right(), -ahead, turn).multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Right(), -ahead - soft, turn);
  turn.multiplyToRef(bent, bent);
  turn.multiplyToRef(held, held);
  placeSpots(s, plumb);
  let [out, inward] = [shown.out[side], shown.back[side]];
  for (let k = shown.fresh ? FIRST_STEPS : 1; k > 0; k--) {
    // Out as far as it needs with the forearm straight on, then the forearm in as far as it may.
    out = Math.min(MOST_OUT + LIMPS.out * s.drags.out, Math.max(LEAST_OUT, out + lacking(s, out, 0, 0, points.length, false)));
    inward = Math.min(MOST_BACK, Math.max(0, inward - lacking(s, out, inward, 0, HAND_SPOTS + 1, true)));
  }
  if (!shown.fresh) {
    // Sprinting, the legs come round before the arm would be back.
    const slack = dt * (1 - 0.7 * eased((speed - RUNS.from) / RUNS.over) * (1 - eased(jogShown(rig)))) * (s.bag ? LADEN : 1);
    out = follow(shown.out[side], out, dt * OPENS * (1 + (LIMPS.opens - 1) * s.drags.opens), slack * CLOSES * (1 + (LIMPS.closes - 1) * s.drags.closes));
    inward = follow(shown.back[side], inward, slack * BACK_IN, dt * BACK_OUT);
  }
  [shown.out[side], shown.back[side]] = [out, inward];
  Quaternion.RotationAxisToRef(Vector3.Forward(), sign * out, turn).multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Forward(), sign * (out - inward), turn).multiplyToRef(bent, bent);
  own.conjugateToRef(turn);
  turn.multiplyToRef(bent, bent);
  const [arm, fore] = side === 0 ? [rig.armL, rig.elbowL] : [rig.armR, rig.elbowR];
  setTurn(arm, Quaternion.SlerpToRef(readTurn(arm, turn), own, h, own));
  setTurn(fore, Quaternion.SlerpToRef(readTurn(fore, turn), bent, h, bent));
  return h;
};

/** The turn about `pivot` that gets the spots before `to` out of the body, gone over `sweeps` times; `points` turn with it. Whether it did. */
const turnOut = (s: Side, to: number, pivot: Vector3, sweeps: number, hung: number, out: Quaternion): boolean => {
  out.set(0, 0, 0, 1);
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let clear = true;
    for (let i = 0; i < to; i++) {
      const p = points[i]!;
      const lacks = lackAt(s, p.x, p.y, p.z, thickOf(s, i) + (i < HAND_SPOTS ? TOUCH.hand + s.folds : (1 - hung) * s.pad));
      if (lacks <= 0) continue;
      clear = false;
      // The least turn that moves the spot that far that way.
      outward.set(away[0]!, away[1]!, away[2]!).normalize();
      if (s.aside) outward.set(s.sign, 0, 0);
      Vector3.CrossToRef(p.subtractToRef(pivot, way), outward, axis);
      const lever = axis.length();
      if (lever < 0.05) continue;
      Quaternion.RotationAxisToRef(axis, Math.min(MOST_TURN, lacks / lever), turn);
      for (const q of points) q.subtractInPlace(pivot).rotateByQuaternionToRef(turn, q).addInPlace(pivot);
      turn.multiplyToRef(out, out);
    }
    if (clear) return true;
  }
  return false;
};

/** Eases a turn shown to the one wanted: out of the body at once, back slowly. */
const easeTurn = (shown: Quaternion, to: Quaternion, dt: number): Quaternion => {
  const share = Math.min(1, dt * (to.w < shown.w ? OUT : BACK));
  const apart = 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(shown, to))));
  return Quaternion.SlerpToRef(shown, to, apart > 0 ? Math.min(share, dt * (FASTEST / apart + SHARE)) : 1, shown);
};

/** How far an arm is to be turned out of the body, `w` of the way: about the shoulder (`whole`), and what that cannot do, about the elbow (`folded`). `hung`: how far it hangs by the body already. */
const readTurns = (s: Side, w: number, hung: number): void => {
  readArm(s);
  placeSpots(s, points);
  const free = turnOut(s, points.length, ORIGIN, SWEEPS, hung, whole);
  elbow.rotateByQuaternionToRef(whole, elbow);
  if (free || !turnOut(s, points.length - 1, elbow, SWEEPS, hung, folded)) folded.set(0, 0, 0, 1);
  // The elbow's in the frame of the arm the shoulder has turned.
  whole.conjugateToRef(turn);
  turn.multiplyToRef(folded, folded).multiplyToRef(whole, folded);
  if (w < 1) for (const q of [whole, folded]) Quaternion.SlerpToRef(Quaternion.Identity(), q, w, q);
};
/** Turns the arm read by `readTurns` so far about the shoulder and the elbow. */
const layTurns = ({ rig, side }: Side, about: Quaternion, fold: Quaternion): void => {
  if (about.w > 1 - 1e-8 && fold.w > 1 - 1e-8) return;
  const [arm, fore] = side === 0 ? [rig.armL, rig.elbowL] : [rig.armR, rig.elbowR];
  // The forearm's turn on the upper arm, with the fold before it in the chest's frame.
  own.conjugateToRef(turn);
  fold.multiplyToRef(bent, bent);
  turn.multiplyToRef(bent, bent);
  setTurn(fore, bent);
  about.multiplyToRef(own, own);
  setTurn(arm, own);
};
/** Turns an arm out of the body, `w` of the way, eased. */
const clearArm = (s: Side, shown: Shown, w: number, hung: number, dt: number): void => {
  readTurns(s, w, hung);
  layTurns(s, easeTurn(shown.turn[s.side], whole, dt), easeTurn(shown.fold[s.side], folded, dt));
};

/** A resting hand comes up no higher than this off the middle of its thigh and no lower (m), and goes back down with the cloth so fast (m a second). */
const LIFT = { least: 0.05, most: 0.24, down: 0.15 } as const;
/** It goes down the thigh and back up it so fast (m a second), as the body bends over it. */
const SLIDE = 1;
/** How fast a hand goes to its thigh and off it at most (per second): a blow lets it go within a frame. */
const RESTS = 6;
/** How much further off the thigh a hand resting on it (`at`) has to be (the rig's metres). What is before it on the way to the knee, a belly bent over it, does not lift it. */
const liftLacking = (s: Side, at: OnThigh, size: number): number => {
  // On trousers the palm lies, a wide skirt is off the thigh and swings.
  const thick = s.room.flare < 0.5 ? (s.rig.armsOut.noSkirt ? -GIVES.still : 0) : HAND_THICK;
  let most = -Infinity;
  for (const spot of s.hand) {
    const p = spotOnThigh(at, s.side, spot, size, tip);
    const lacks = lackAt(s, p.x, p.y, p.z, thick) / size;
    const upward = Vector3.Dot(way.set(away[0]!, away[1]!, away[2]!).normalize(), at.up);
    if (upward > 0) most = Math.max(most, lacks / Math.max(0.5, upward));
  }
  return most === -Infinity ? 0 : most;
};

/** Lays a hand on its thigh, `w` of the way: on the cloth as it lies there now. */
const restArm = (s: Side, shown: Shown, w: number, size: number, dt: number): void => {
  const { rig, side } = s;
  const first = shown.fresh || w < 0.05;
  let [lift, at] = [shown.lift[side], shown.at[side]];
  for (let k = first ? FIRST_STEPS : 1; k > 0; k--) {
    const on = onThigh(rig, side, lift);
    const to = Math.min(LIFT.most, Math.max(LIFT.least, lift + liftLacking(s, on, size)));
    lift = first ? to : Math.max(to, lift - dt * LIFT.down);
    at = first ? on.at : follow(at, on.at, dt * SLIDE, dt * SLIDE);
  }
  [shown.lift[side], shown.at[side]] = [lift, at];
  const to = reachThigh(rig, side, onThigh(rig, side, lift, at));
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  [arm, fore, hand].forEach((n, i) => setTurn(n, Quaternion.SlerpToRef(readTurn(n, turn), to[i]!, w, turn)));
};

/** How far each arm is no weapon's, no one's and no ladder's. */
const freeOf = (rig: CharacterRig, side: 0 | 1): number => {
  if (rig.handsBusy || rig.doing?.includes("carry_box") || rig.swing || rig.roll !== null || rig.ladderOut || (side === 0 && rig.leftHold)) return 0;
  const free = (1 - rig.climbBlend) * (1 - rig.knockout);
  if (!rig.aiming) return free;
  const pistol = !rig.grip && !rig.melee;
  return free * (1 - rig.drawn * (side === 0 && pistol ? Math.min(1, rig.aim * 2) : pistol ? rig.aim : 1));
};

const states = new WeakMap<CharacterRig, Shown>();

/** Reads how the figure stands now (`readBody`) and tells its size in the file's metres, its hips under its shoulders and what the look made of it. */
const readFigure = (rig: CharacterRig, room: BodyRoom, reach: NonNullable<CharacterRig["reach"]>) => {
  const { figure } = rig.armsOut;
  const size = room.arm.upper / reach.upper;
  const hipY = (reach.shoulderL.y - (rig.hips ?? rig.legL.position.y)) * size;
  readBody(rig, room, size, hipY);
  return { size, hipY, build: figure?.build ?? 1, down: (figure?.down ?? 0) * size, ahead: (figure?.ahead ?? 0) * size };
};

/** So much more room has a hand of one falling (m): beside a thigh in mid stride the table has the cloth up to 3 cm too thin. */
const FALLS = 0.03;
/** An arm it let go of comes back by so much a second (radians): past the edge of a skirt all at once, a hand went 19 cm in a frame. */
const LETS_BACK = 6;
/** ... and so fast from a walk with every bone of its clip, which has the hips lower and the knee further ahead: it is held longer. */
const LETS_BACK_FULL = 10;
/** The turns out of the body the arms of the falling have: about the shoulders, left and right, and the elbows. */
const falling = new WeakMap<CharacterRig, readonly Quaternion[]>();
const letBack = (shown: Quaternion, to: Quaternion, dt: number, fast: number): Quaternion => {
  const apart = to.w < shown.w ? 0 : 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(shown, to))));
  return Quaternion.SlerpToRef(shown, to, Math.min(1, (dt * fast) / Math.max(1e-6, apart)), shown);
};
const NO_DRAG: DragOf = { out: 0, opens: 0, closes: 0 };
/**
 * Turns the arms of one falling dead out of its body and clothes, `w` of the way and at once: between the pose it
 * died in and its fall a hand swinging back went through the thigh coming ahead, up to 8 cm for a frame or three (G-2160).
 * Aside only: out the nearest way it stayed before the thigh and was behind it a frame later, 13 cm on.
 */
export const clearFallingArms = (rig: CharacterRig, w: number, dt: number): void => {
  const { room } = rig.armsOut;
  if (!room || !rig.reach) return;
  const { hipY, build, down, ahead } = readFigure(rig, room, rig.reach);
  let shown = falling.get(rig);
  if (!shown) falling.set(rig, (shown = Array.from({ length: 4 }, () => Quaternion.Identity())));
  for (const side of [0, 1] as const) {
    const s: Side = { rig, room, hipY, side, sign: side === 0 ? -1 : 1, build, down, ahead, folds: foldsOf(side) + FALLS, off: 0, gives: 0, aside: true, pad: TOUCH.fore * room.arm.loose, hurt: 0, limp: 0, drags: NO_DRAG, bag: false, hand: handSpots(rig, side, room.arm.hand, spots) };
    readTurns(s, w, 0);
    const fast = fullClears(rig) ? LETS_BACK_FULL : LETS_BACK;
    layTurns(s, letBack(shown[side]!, whole, dt, fast), letBack(shown[side + 2]!, folded, dt, fast));
  }
};

/** The same for one whose roll or cover gives way to another pose, as far as it still shows: from the one to the other a forearm went 4 cm through the body (G-2273). A drawn gun's arms are the gun's; head down there is no aside to turn them to. */
export const clearCutArms = (rig: CharacterRig, dt: number): void => {
  const w = calmLeft(rig) * (1 - rig.drawn) * Math.max(0, Math.min(1, 2 * Vector3.Up().applyRotationQuaternion(readTurn(rig.body, turn)).y));
  if (w > 0) clearFallingArms(rig, w, dt);
};

/** Hangs the free arms by the body and turns them out of it and the clothes. `speed`: how fast it goes (m/s). Call once the whole pose is laid, before the retarget. */
export const clearArms = (rig: CharacterRig, speed: number, dt: number): void => {
  const { room, skirt, noSkirt } = rig.armsOut;
  if (!room || !rig.reach || rig.dying !== null) return;
  // A gait's own clip has the arms: they are its, and the clothes give way (`upper-clips.ts`).
  const left = 1 - upperShown(rig);
  if (left <= 0) return;
  const { size, hipY, build, down, ahead } = readFigure(rig, room, rig.reach);
  // A runner's forearm goes past the clothes, it does not lie on them.
  const pad = (TOUCH.fore * room.arm.loose - (noSkirt ? GIVES.still : 0)) * (1 - eased((speed - RUNS.from) / RUNS.over));
  const still = Math.max(0, 1 - speed / STANDING);
  let shown = states.get(rig);
  if (!shown) states.set(rig, (shown = { free: [freeOf(rig, 0), freeOf(rig, 1)], turn: [new Quaternion(), new Quaternion()], fold: [new Quaternion(), new Quaternion()], out: [0.15, 0.15], back: [0, 0], still, hung: [0, 0], flare: [0, 0], rests: [0, 0], lift: [LIFT.least, LIFT.least], at: [0, 0], fresh: true }));
  shown.still = follow(shown.still, still, dt * SETTLES, dt * SETTLES);
  const gives = noSkirt && !rig.doing?.length ? GIVES.still * shown.still : 0;
  const [jog, hurt] = [eased(jogShown(rig)), limpOf(rig.hurt ?? 0)];
  const drags = hurt * (1 - shown.still);
  // Running hurt, the thighs come too fast for it, and the left arm is not a jogger's.
  const limp = drags * (1 - jog);
  const off = ROOM.hand + (skirt ? 0 : ROOM.legs) + ROOM.walk * Math.min(1, speed / STANDING) * (1 - Math.max(limp, jog * (1 - hurt))) + ROOM.jog * jog * (1 - hurt);
  const nearer = noSkirt ? GIVES.moving * (1 - shown.still) : 0;
  const rush = ROOM.rush * drags * limpPace(jog);
  for (const side of [0, 1] as const) {
    shown.free[side] += (freeOf(rig, side) - shown.free[side]) * Math.min(1, dt * EASE);
    // Beside the bad leg.
    const bad = side === 0 ? limp : 0;
    const s: Side = { rig, room, hipY, side, sign: side === 0 ? -1 : 1, build, down, ahead, folds: foldsOf(side) * (1 - bad * Math.max(LIMPS.folds, noSkirt ? 1 : room.flare)) - bad * (noSkirt ? LIMPS.wide : LIMPS.skirt * room.flare), off: off - nearer * (side === 0 ? 1 + GIVES.bad * drags : 1 - drags * limpPace(jog)) + rush * (side === 0 ? room.long : 1), gives, pad, hurt: rig.hurt ?? 0, limp, drags: dragOf(side, room.long, drags, limp), bag: side === 1 && hasBag(rig), hand: handSpots(rig, side, room.arm.hand, spots) };
    shown.rests[side] = follow(shown.rests[side], restingOf(rig).hands[side], dt * RESTS, dt * RESTS);
    const rests = shown.rests[side] * shown.free[side];
    const hung = hangArm(s, shown, (shown.free[side] - rests) * left, speed, dt);
    if (rests > 0) restArm(s, shown, rests * left, size, dt);
    // On its way to the thigh it goes round it, not through.
    clearArm(s, shown, left * shown.free[side] * (1 - shown.rests[side] ** 4), hung, dt);
  }
  shown.fresh = false;
};
