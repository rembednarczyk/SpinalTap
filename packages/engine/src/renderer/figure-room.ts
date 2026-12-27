import type { Transform } from "@seki/core";
import type { Skeleton } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { fightWeight } from "./clips/fist-clips";
import { setRoom, skeletonsOf } from "./pose-room";

/** Seconds a figure keeps the wide room after the last move that took it: by then the pose has eased back into its stand or its walk. */
const EASE_BACK = 2;
/** Under this a blend or a hit no longer moves a limb (0..1). */
const FADED = 0.01;

/**
 * Whether the figure does no more than stand, walk or run: a gun carried low is as good as empty hands, and what people do
 * all day, sitting and smoking too, keeps within the same room. Knocked down by a blow it staggers for as long, landing it
 * has just been in the air, and one on a shoulder is knocked out.
 */
const isEasy = (rig: CharacterRig, t: Transform): boolean =>
  !t.car && !t.struck && !t.grab && !t.moves?.dodge && !((t.crouch ?? 0) > 0) &&
  !rig.swing && rig.stagger <= 0 && !rig.handsBusy && rig.roll === null && rig.ladderOut === null && rig.cover === null &&
  !(rig.aiming && (rig.aim > FADED || rig.reload > 0)) &&
  Math.max(rig.flinch, rig.guard, fightWeight(rig), rig.airBlend, rig.climbBlend, rig.knockout, rig.hurt ?? 0) < FADED;

interface State {
  /** Seconds it keeps the wide room yet. */
  left: number;
  /** The skeletons of the figure built of parts. */
  readonly own: readonly Skeleton[];
}
const states = new WeakMap<CharacterRig, State>();

/**
 * Gives a posed figure's meshes the room its pose takes (G-2131), from the state the pose is made of: at once what a move
 * needs, back once it is over. Of a street's figures nearly all stand or walk; with room for a car's throw on each of them
 * those just off the screen were drawn too. `t` is null for a dead one the deaths pose; `model`, the skeletons of the
 * model over the rig, if it is there.
 */
export const stepRoom = (rig: CharacterRig, t: Transform | null, model: readonly Skeleton[] | undefined, dt: number): void => {
  let s = states.get(rig);
  if (!s) states.set(rig, (s = { left: 0, own: skeletonsOf(rig.meshes) }));
  s.left = t && isEasy(rig, t) ? Math.max(0, s.left - dt) : EASE_BACK;
  for (const own of s.own) setRoom(own, s.left <= 0);
  if (model) for (const worn of model) setRoom(worn, s.left <= 0);
};
