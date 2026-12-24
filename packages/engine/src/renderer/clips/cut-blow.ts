import { type Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { footUnder } from "./ground";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * A blow, a kick or a thug's challenge (ADR-0125 4b2b2) cut short by a stagger (G-2052). The stagger ends the swing at once, and with it
 * went all of its clip in one frame: the fist, the foot and the head jumped up to 1.4 m. The figure
 * goes on from the pose it was last shown in to the staggered one instead.
 */

/** How soon the cut pose gives way (s), as an NPC's blow does. */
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
  /** How far under the ground the lower foot is (`footUnder`). */
  readonly under: number;
}
const poseOf = (rig: CharacterRig): Pose => ({
  turns: nodesOf(rig).map((n) => rotationOf(n).clone()),
  body: rig.body.position.clone(),
  gun: rig.gunHold.position.clone(),
  fist: [...rig.hands.fist],
  hold: [...rig.hands.hold],
  under: footUnder(rig),
});

/** Lays `pose` over the figure's own, `w` of the way. */
const layOver = (rig: CharacterRig, pose: Pose, w: number): void => {
  nodesOf(rig).forEach((n, i) => turnTowards(n, pose.turns[i]!, w));
  rig.body.position.addInPlace(pose.body.subtract(rig.body.position).scale(w));
  rig.gunHold.position.addInPlace(pose.gun.subtract(rig.gunHold.position).scale(w));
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
  /** The figure as last shown in a swing or a challenge; null without one. */
  swung: Pose | null;
  /** The pose a cut swing left, how long ago, how much of it still shows and where the joints were last shown. */
  cut: { readonly pose: Pose; t: number; w: number; shown: Vector3[] } | null;
}
const states = new WeakMap<CharacterRig, CutState>();

/** Lays `w` of the cut swing's pose over the figure's own (`own`) and stands it as far off the ground as the two are. */
const layCut = (rig: CharacterRig, own: Pose, pose: Pose, w: number): void => {
  layOver(rig, own, 1);
  layOver(rig, pose, w);
  rig.body.position.y += footUnder(rig) - own.under * (1 - w) - pose.under * w;
};

/** Lays the next frame of the cut: as much of the pose gone as `FADE` wants, but no joint faster than `FASTEST`. */
const stepCut = (rig: CharacterRig, cut: NonNullable<CutState["cut"]>, dt: number): void => {
  const own = poseOf(rig);
  cut.t += dt;
  const gone = Math.min(1, cut.t / FADE);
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
export const easeFromHere = (rig: CharacterRig): void => {
  states.set(rig, { swung: null, cut: { pose: poseOf(rig), t: 0, w: 1, shown: jointsOf(rig) } });
};

/**
 * After all of the frame's poses: keeps the figure's pose while it is `busy` (it swings or taunts), and
 * once a stagger cut that it gives way from it. Returns how far the body went sideways, for the caller to keep track of.
 */
export const easeCutBlow = (rig: CharacterRig, dt: number, busy: boolean): number => {
  let s = states.get(rig);
  if (!s) {
    if (!busy) return 0;
    states.set(rig, (s = { swung: null, cut: null }));
  }
  if (rig.dying !== null) s.swung = s.cut = null;
  const x = rig.body.position.x;
  if (s.swung && !busy && rig.stagger > 0) {
    const own = poseOf(rig);
    layCut(rig, own, s.swung, 1);
    s.cut = { pose: s.swung, t: 0, w: 1, shown: jointsOf(rig) };
    layOver(rig, own, 1);
  }
  if (s.cut) {
    stepCut(rig, s.cut, dt);
    if (s.cut.w <= 0) s.cut = null;
  }
  s.swung = busy ? poseOf(rig) : null;
  return rig.body.position.x - x;
};
