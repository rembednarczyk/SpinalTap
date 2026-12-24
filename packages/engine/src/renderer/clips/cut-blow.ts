import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { onToes, putOnToes } from "../toes-up";
import { footUnder, standOnToes } from "./ground";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * One pose cut short for another. A stagger ends a swing or a thug's challenge (ADR-0125 4b2b2) at once, and with it went all of its clip in
 * one frame: the fist, the foot and the head jumped up to 1.4 m (G-2052). So did a figure that starts
 * down on its knee (G-2059) or turns back half way out of a cover (G-2062): they ask for it
 * (`easeOver`). The figure goes on from the pose it was last shown in to the new one instead.
 */

/** How soon a cut swing's pose gives way (s), as an NPC's blow does. */
const FADE = 0.1;
/** The fastest it carries a joint (m/s), some 14 cm a frame: a kicking foot, 1.3 m from where it stands staggered, takes longer. */
const FASTEST = 8.4;

const smooth = (t: number): number => t * t * (3 - 2 * t);

const nodesOf = (rig: CharacterRig): CharacterRig["body"][] => [rig.body, rig.head, rig.legL, rig.legR, rig.kneeL, rig.kneeR, rig.armL, rig.armR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR, rig.gunHold];

interface Pose {
  /** The turns of `nodesOf` and the places of those that move: the body and the long gun's hold. */
  readonly turns: readonly Quaternion[];
  readonly body: Vector3;
  readonly gun: Vector3;
  readonly fist: readonly number[];
  readonly hold: readonly number[];
  /** How far the boot behind stands on its toes (`onToes`). */
  readonly toes: number;
  /** How far under the ground the lower foot is (`footUnder`). */
  readonly under: number;
}
const poseOf = (rig: CharacterRig): Pose => ({
  turns: nodesOf(rig).map((n) => rotationOf(n).clone()),
  body: rig.body.position.clone(),
  gun: rig.gunHold.position.clone(),
  fist: [...rig.hands.fist],
  hold: [...rig.hands.hold],
  toes: onToes(rig),
  under: footUnder(rig),
});

/** The pose a figure was last shown in, as its nodes have it: written over every frame, so with no turns worked out. */
interface Shown {
  /** Per node of `nodesOf` its turn: three angles or a quaternion. */
  readonly turns: Float64Array;
  /** Where the body and the long gun's hold are, then what the hands do and how far the boot behind stands on its toes. */
  readonly rest: Float64Array;
}
const keep = (rig: CharacterRig, nodes: readonly CharacterRig["body"][], { turns, rest }: Shown): void => {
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
const poseFrom = ({ turns, rest }: Shown): Pose => ({
  turns: Array.from({ length: turns.length / 4 }, (_, i) => {
    const [x, y, z, w] = turns.subarray(i * 4, i * 4 + 4) as unknown as [number, number, number, number];
    return Number.isNaN(w) ? Quaternion.FromEulerAngles(x, y, z) : new Quaternion(x, y, z, w);
  }),
  body: new Vector3(rest[0], rest[1], rest[2]),
  gun: new Vector3(rest[3], rest[4], rest[5]),
  fist: [rest[6]!, rest[7]!],
  hold: [rest[8]!, rest[9]!],
  toes: rest[10]!,
  under: 0,
});

/** Lays `pose` over the figure's own, `w` of the way. */
const layOver = (rig: CharacterRig, pose: Pose, w: number): void => {
  nodesOf(rig).forEach((n, i) => turnTowards(n, pose.turns[i]!, w));
  rig.body.position.addInPlace(pose.body.subtract(rig.body.position).scale(w));
  rig.gunHold.position.addInPlace(pose.gun.subtract(rig.gunHold.position).scale(w));
  putOnToes(rig, onToes(rig) + (pose.toes - onToes(rig)) * w);
  for (const side of [0, 1] as const) {
    rig.hands.fist[side] += (pose.fist[side]! - rig.hands.fist[side]) * w;
    rig.hands.hold[side] += (pose.hold[side]! - rig.hands.hold[side]) * w;
  }
};

/** The rig's shin (m, `humanoid.ts`): the ankle hangs that far under the knee. */
const ANKLE = new Vector3(0, -0.42, 0);
/** Where the joints and the ankles are in the figure's frame. */
const jointsOf = (rig: CharacterRig): Vector3[] => {
  const home = rig.root.computeWorldMatrix(true).clone().invert();
  rig.body.computeWorldMatrix(true);
  const at = nodesOf(rig).map((n) => n.computeWorldMatrix(true));
  const ankles = [at[4]!, at[5]!].map((m) => Vector3.TransformCoordinates(ANKLE, m));
  return [...at.map((m) => m.getTranslation()), ...ankles].map((p) => Vector3.TransformCoordinates(p, home));
};

interface CutState {
  readonly nodes: readonly CharacterRig["body"][];
  /** The figure as last shown, and whether it was yet. */
  readonly last: Shown;
  seen: boolean;
  /** It was in a swing or a challenge then, or staggered. */
  swinging: boolean;
  staggered: boolean;
  /** Seconds a new pose asked to come in over (`easeOver`), from the next frame posed; null for none. */
  asked: number | null;
  /** The pose that was cut, over how long it goes, how long ago, how much of it still shows and where the joints were last shown. */
  cut: { readonly pose: Pose; readonly fade: number; t: number; w: number; shown: Vector3[] } | null;
}
const states = new WeakMap<CharacterRig, CutState>();
const stateOf = (rig: CharacterRig): CutState => {
  let s = states.get(rig);
  if (!s) {
    const nodes = nodesOf(rig);
    s = { nodes, last: { turns: new Float64Array(nodes.length * 4), rest: new Float64Array(11) }, seen: false, swinging: false, staggered: false, asked: null, cut: null };
    states.set(rig, s);
  }
  return s;
};

/** The pose the figure has now is not a frame's step from the one it was last shown in: it goes over to it in `seconds`. */
export const easeOver = (rig: CharacterRig, seconds: number): void => {
  stateOf(rig).asked = seconds;
};

/** Lays `w` of the cut swing's pose over the figure's own (`own`) and stands it as far off the ground as the two are. */
const layCut = (rig: CharacterRig, own: Pose, pose: Pose, w: number): void => {
  layOver(rig, own, 1);
  layOver(rig, pose, w);
  rig.body.position.y += footUnder(rig) - own.under * (1 - w) - pose.under * w;
  standOnToes(rig);
};

/** Lays the next frame of the cut: as much of the pose gone as its fade wants, but no joint faster than `FASTEST`. */
const stepCut = (rig: CharacterRig, cut: NonNullable<CutState["cut"]>, dt: number): void => {
  const own = poseOf(rig);
  cut.t += dt;
  const gone = Math.min(1, cut.t / cut.fade);
  const wish = Math.min(cut.w, 1 - smooth(gone));
  const tooFar = (w: number): boolean => {
    layCut(rig, own, cut.pose, w);
    return jointsOf(rig).some((p, i) => Vector3.Distance(p, cut.shown[i]!) > FASTEST * dt);
  };
  if (tooFar(wish)) {
    let [fast, slow] = [wish, cut.w];
    for (let i = 0; i < 6; i++) {
      const w = (fast + slow) / 2;
      if (tooFar(w)) fast = w;
      else slow = w;
    }
    cut.w = slow;
    layCut(rig, own, cut.pose, slow);
  } else cut.w = wish;
  cut.shown = jointsOf(rig);
};

/** The figure goes over from the pose it was last shown in to what it does next, as from a cut blow: a man stopped dead from a run. */
export const easeFromHere = (rig: CharacterRig): void => easeOver(rig, FADE);

/**
 * After all of the frame's poses: keeps the figure's pose as shown, and once a stagger cut what it was
 * `busy` with (a swing, a challenge) or a new pose asked for it (`easeOver`) gives way from it. `low`: down on the knee or on the way, whose own
 * going the stagger's throw of the arms comes on top of. Returns how far the body went sideways, for the
 * caller to keep track of.
 */
export const easeCuts = (rig: CharacterRig, dt: number, low: boolean, busy: boolean): number => {
  const s = stateOf(rig);
  if (rig.dying !== null) {
    s.seen = false;
    s.cut = null;
  }
  const x = rig.body.position.x;
  const staggered = rig.stagger > 0;
  const swung = staggered && s.swinging && !busy;
  // A stagger takes free arms out of the idle's or the kneel's at once too, and at its end gives them back (G-2058).
  const edge = staggered !== s.staggered && !busy && !swung && s.asked === null;
  const fade = swung || edge ? FADE : s.asked;
  s.asked = null;
  if (s.seen && fade !== null) {
    const [own, now] = [poseOf(rig), edge ? jointsOf(rig) : []];
    layOver(rig, poseFrom(s.last), 1);
    const shown = jointsOf(rig);
    if (!edge || low || now.some((p, i) => Vector3.Distance(p, shown[i]!) > FASTEST * dt)) s.cut = { pose: poseOf(rig), fade, t: 0, w: 1, shown };
    layOver(rig, own, 1);
  }
  if (s.cut) {
    stepCut(rig, s.cut, dt);
    if (s.cut.w <= 0) s.cut = null;
  }
  keep(rig, s.nodes, s.last);
  s.seen = rig.dying === null;
  s.swinging = busy;
  s.staggered = staggered;
  return rig.body.position.x - x;
};
