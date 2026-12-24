import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { easeFromHere } from "./cut-blow";
import { UPRIGHT, layFight, fightWeight } from "./fist-clips";
import { footUnder } from "./ground";

/*
 * A thug's challenge (ADR-0125 4b2b2): “Taunt”, the fists lowered with a tilt of the head and up again, over the fight
 * stance of an NPC that speaks with its fists up. The simulation stands it for `TAUNT_TIME` and then
 * walks it on, or sooner when something breaks the challenge off; the figure tells that by itself:
 * it walks, guards, hits, is hit or staggers.
 */

/** Seconds the clip takes to come in over the stance, and to give way at its end or once broken off. */
const EASE_IN = 0.2;
const EASE_OUT = 0.3;
/** A flinch that jumps up by more than this is a hit (`poseHit`). */
const HIT = 0.2;

interface Taunting {
  /** How long it takes, and how far into it the figure is (s). */
  readonly seconds: number;
  t: number;
  /** Where in the clip it is (s): held where it was broken off. */
  at: number;
  /** The most of a stand it came to, 0..1: a step from it ends the challenge. */
  stood: number;
  flinch: number;
  /** How much of the figure it had last, 0..1. */
  w: number;
  /** Broken off: seconds since, and how much of the figure it had then; null while it goes on. */
  broken: { t: number; readonly from: number } | null;
}
const states = new WeakMap<CharacterRig, Taunting>();

/** The figure speaks for `seconds`: with its fists up it is a challenge. 0 breaks one off. */
export const startTaunt = (rig: CharacterRig, seconds: number): void => {
  const now = states.get(rig);
  if (seconds <= 0) {
    if (now) now.broken ??= { t: 0, from: now.w };
  } else if (rig.fists) {
    states.set(rig, { seconds, t: 0, at: 0, stood: 0, flinch: rig.flinch, w: 0, broken: null });
    // The simulation stops him dead on his way to her.
    easeFromHere(rig);
  }
};

/** Gone at once, as a swing the state of the body ends (`takeMoves`). */
export const endTaunt = (rig: CharacterRig): void => void states.delete(rig);

/** Is it taunting, or still coming back from it? */
export const taunting = (rig: CharacterRig): boolean => states.has(rig);

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** Does anything break it off this frame? `still` is 1 standing and 0 on the move (`poseFists`). */
const brokenOff = (rig: CharacterRig, s: Taunting, still: number): boolean => {
  const hit = rig.flinch - s.flinch > HIT;
  s.flinch = rig.flinch;
  const walks = still < s.stood - 1e-3;
  s.stood = Math.max(s.stood, still);
  return hit || walks || rig.guard > 0 || rig.swing !== null;
};

/**
 * The challenge under way over the stance (`poseFists`), its lower foot on the ground. `down` is how
 * far down the crouch has the hips. Returns the hips' sideways shift laid on.
 */
export const poseTaunt = (rig: CharacterRig, still: number, down: number, dt: number): number => {
  const s = states.get(rig);
  if (!s) return 0;
  s.t += dt;
  if (s.broken) s.broken.t += dt;
  else if (brokenOff(rig, s, still)) s.broken = { t: 0, from: s.w };
  // A stagger takes the whole of it at once; `easeCutBlow` brings the figure back from the pose it left.
  const over = s.broken ? s.broken.t >= EASE_OUT : s.t >= s.seconds;
  if (over || rig.stagger > 0 || rig.dying !== null) {
    states.delete(rig);
    return 0;
  }
  s.w = s.broken ? s.broken.from * (1 - smooth(s.broken.t / EASE_OUT)) : smooth(s.t / EASE_IN) * smooth((s.seconds - s.t) / EASE_OUT);
  const clip = BODY_CLIPS.taunt;
  if (!s.broken) s.at = clip.cycle * (s.t / s.seconds);
  const w = fightWeight(rig) * s.w;
  const under = footUnder(rig);
  const x = layFight(rig, clip, s.at, w, still, 1 - Math.min(1, Math.max(0, down)), false, 1, undefined, { over: UPRIGHT });
  rig.body.position.y += footUnder(rig) - under * (1 - w * still);
  return x;
};
