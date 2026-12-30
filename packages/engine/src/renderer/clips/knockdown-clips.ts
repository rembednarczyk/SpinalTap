import { MELEE_KNOCKDOWN } from "@seki/core";
import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import type { BodyFrame } from "./body-sample";
import { legsOnGround, riseOnFeet } from "./death-feet";
import { fightFrame } from "./fist-clips";
import { layFrame, layOver, mixFrames, smooth, wayOf, withKnockout, wrap, yawFor } from "./lay-frame";
import { RIG_LEG } from "./leg-pose";
import { raiseLying } from "./lying-lift";

/*
 * Knocked down (ADR-0125 etap 3b): a blow on a fighter a parry stunned lays him on the ground for
 * `MELEE_KNOCKDOWN` seconds (one long `Staggered`, `rig.knockedAt`). He falls on his back as in
 * Mixamo's “Knocked Out” (from the blow on), lies a moment and gets up as in “Stand Up” (the
 * clinic's waking clip, which also starts on the back; “Getting Up” starts face down), played faster
 * to end with the knockdown. The simulation keeps him where he stood: the clips lay the body round
 * the root, the fall's carry along the ground cut to `CARRY`, and the getting up brings the hips back
 * over the root. Both clips are turned about the vertical: the fall to start facing the blow (+Z),
 * the getting up to lie as the fall ended and to stand facing +Z again.
 */

const KO = BODY_CLIPS.knockedOut;
const UP = BODY_CLIPS.standUp;
/** Seconds of the fall clip (its window) where the blow lands, and from where the getting up starts (still on the back). */
const KO_FROM = 0.2;
const UP_FROM = 1.6;
/** Seconds from the end of the fall over which the getting up takes over (both lie), and of the fade into the stance at the end. */
const MIX = 0.4;
const FADE_IN = 0.12;
const FADE_OUT = 0.3;
/** Seconds past the fade in over which the feet come down to the ground: one killed within the fade falls by the death clip, from as high as he stood. */
const FOOTING = 0.2;
/** Most the fall carries the hips along the ground (m). */
const CARRY = 0.9;
/** The fall in real time, and the getting up's speed to end with the knockdown. */
const FALL = KO.cycle - KO_FROM;
const UP_SPEED = (UP.cycle - UP_FROM) / (MELEE_KNOCKDOWN - FALL - FADE_OUT);

/** The fall faces the blow: the head looks along +Z at the blow. */
const KO_YAW = yawFor(KO, KO_FROM, Vector3.Forward(), 0, true);
const KO_END = fightFrame(KO, KO.cycle, false, KO_YAW);
/** The share of the fall's carry along the ground kept. */
const KO_SHARE = Math.min(1, CARRY / Math.max(1e-6, Math.hypot(KO_END.hips.x, KO_END.hips.z) * RIG_LEG));
/** The getting up lies along the fall's end (the chest's up along the ground), and stands facing +Z. */
const UP_YAW_LIE = yawFor(UP, UP_FROM, Vector3.Up(), wayOf(KO_END, Vector3.Up()));
const UP_YAW_STAND = yawFor(UP, UP.cycle, Vector3.Forward(), 0, true);

const carried = (f: BodyFrame, share: number): BodyFrame => ({ ...f, hips: new Vector3(f.hips.x * share, f.hips.y, f.hips.z * share) });

/** Seconds of the getting up's clip `e` s into the knockdown, once it has begun; null before. */
export const upClipTime = (e: number): number | null => (e > FALL - MIX ? Math.min(UP.cycle, UP_FROM + (e - FALL + MIX) * UP_SPEED) : null);

/** When of the clip she sits leant on a hand (s), and how much of the way back over the root is done by then: the seat and the hand stay where they are on the ground (G-2252). */
const [SITS, LEAVES, SAT] = [2.35, 4.35, 0.45];
const seated = (t: number): number => SAT * smooth((t - UP_FROM) / (SITS - UP_FROM)) + (1 - SAT) * smooth((t - LEAVES) / (UP.cycle - LEAVES));

/** The getting up `rise` seconds in: turned from lying along the fall to standing facing +Z, the hips from the fall's end back over the root, all along or, for a figure that shows every bone of the clip (`full`), not while it sits. */
const riseFrame = (rise: number, full: boolean): BodyFrame => {
  const t = Math.min(UP.cycle, UP_FROM + rise * UP_SPEED);
  const p = full ? seated(t) : smooth((t - UP_FROM) / (UP.cycle - UP_FROM));
  const f = fightFrame(UP, t, false, UP_YAW_LIE + wrap(UP_YAW_STAND - UP_YAW_LIE) * p);
  const start = fightFrame(UP, UP_FROM, false, UP_YAW_LIE);
  const lie = carried(KO_END, KO_SHARE);
  const off = new Vector3(lie.hips.x - start.hips.x, 0, lie.hips.z - start.hips.z).scale(1 - p);
  return { ...f, hips: f.hips.add(off) };
};

interface Down {
  readonly frame: BodyFrame;
  /** How much of it shows. */
  readonly w: number;
  /** How far it has settled for good (not at all: it gets up). */
  readonly lies: number;
  /** How far its feet, as long as they carry it, are down on the ground. */
  readonly footing: number;
}
/** On its back at the fall's end: where a figure killed, knocked out or knocked down again while down settles. */
const LYING = carried(KO_END, KO_SHARE);
/** Seconds it takes to, from where the knockdown had it. */
const SETTLE = 0.8;
/** The knockdown `e` seconds in; null outside one. `was`: knocked down again, how the one before had it then: it goes back down from there, not up onto its feet to fall anew (G-2237). */
export const knockdownFrame = (e: number, was?: Down, full = false): Down | null => {
  if (e < 0 || e >= MELEE_KNOCKDOWN) return null;
  const fall = was ? mixFrames(was.frame, LYING, smooth(e / SETTLE)) : carried(fightFrame(KO, Math.min(KO.cycle, KO_FROM + e), false, KO_YAW), KO_SHARE);
  const k = smooth((e - FALL + MIX) / MIX);
  const frame = k <= 0 ? fall : mixFrames(fall, riseFrame(Math.max(0, e - FALL + MIX), full), k);
  return { frame, w: Math.min(was ? 1 : smooth(e / FADE_IN), smooth((MELEE_KNOCKDOWN - e) / FADE_OUT)), lies: 0, footing: was ? 1 : smooth((e - FADE_IN) / FOOTING) };
};

/** How the figure was last shown alive in the knockdown of `rig.knockedAt` (`from`), `e` seconds into it, and how the one before had it when that began (`was`). */
interface Shown {
  readonly from: number;
  readonly e: number;
  readonly was: Down | undefined;
  readonly down: Down;
}
const shown = new WeakMap<CharacterRig, Shown>();
/** Killed or knocked out while down: how the knockdown had it, when, and the knockout's share last frame. */
const held = new WeakMap<CharacterRig, { readonly down: Down; readonly at: number; k: number; w: number }>();

/** With its hips no lower than this under where they are standing (leg lengths) it is back on its feet: knocked down again, it falls as the first time. */
const ON_FEET = 0.1;
/** How the knockdown before the one of `rig.knockedAt` had the figure when this one began; undefined when it was on its feet. */
const wasDown = (rig: CharacterRig): Down | undefined => {
  const last = shown.get(rig);
  if (!last) return undefined;
  if (last.from === rig.knockedAt) return last.was;
  return last.down.frame.hips.y < -ON_FEET ? last.down : undefined;
};

/**
 * Killed or knocked out while down (`rig.dying`, `rig.knockout`): it does not get up, it settles on
 * its back from the knockdown's pose and lies there (no death clip from standing, `poseDeathFromClip`
 * leaves it). A knockout gives way to the carry and to the getting up when woken. Null: not down.
 */
const heldFrame = (rig: CharacterRig, e: number): Down | null => {
  let h = held.get(rig);
  if (!h) {
    // Killed by the very blow (still fading in when last seen alive, however long the frame since, G-1366): the death clip plays as from standing.
    const last = shown.get(rig);
    if (!last || last.from !== rig.knockedAt || (last.e < FADE_IN && !last.was) || e >= MELEE_KNOCKDOWN) return null;
    held.set(rig, (h = { down: knockdownFrame(e, last.was, rig.full)!, at: rig.time, k: rig.knockout, w: 1 }));
  }
  const lies = smooth((rig.time - h.at) / SETTLE);
  const frame = mixFrames(h.down.frame, LYING, lies);
  const { footing } = h.down;
  if (rig.dying !== null) return { frame, w: 1, lies, footing };
  // Knocked out: all of it while it slumps, then as far as it lies: woken, it rises with the knockout, killed as it does it goes back with it (G-2237).
  h.w = withKnockout(h.w, h.k, rig.knockout);
  h.k = rig.knockout;
  return { frame, w: h.w * (1 - rig.carried), lies, footing };
};

/** The knockdown is over, whatever it was at: a ragdoll has the body (killed on a car's throw, G-1366). */
export const endKnockdown = (rig: CharacterRig): void => {
  rig.knockedAt = undefined;
  shown.delete(rig);
  held.delete(rig);
};

/** Knocked down again on the way up from the knockdown before, alive, and going back down from there (G-2193). */
export const downAgain = (rig: CharacterRig): boolean => {
  const last = shown.get(rig);
  return last?.was !== undefined && last.e < SETTLE;
};

/** Down from a knockdown, on its back (killed or knocked out while down): it gets up the knockdown's way, not off its chest. */
export const lyingFromKnockdown = (rig: CharacterRig): boolean => held.has(rig);

/** Killed while knocked down: it lies as the knockdown left it, without a death clip. */
export const diedDown = (rig: CharacterRig): boolean => rig.dying !== null && held.has(rig);

/** Lays one killed while down (`diedDown`) as it lies `k` of the way to where it settles: the room it takes on the way is looked over by it (G-2194). */
export const layDiedDown = (rig: CharacterRig, k: number): void => {
  layFrame(rig, mixFrames(held.get(rig)!.down.frame, LYING, smooth(k)), 1, "set");
  legsOnGround(rig);
};

/**
 * Lays the knockdown over a rig after its other poses (the hit, a parry, the fists, a knockout), as
 * the death clips do: the torso turned about the hips, the hips carried, the head, the legs and the arms.
 */
export const poseKnockdown = (rig: CharacterRig): void => {
  if (rig.knockedAt === undefined) return;
  const e = rig.time - rig.knockedAt;
  const down = rig.dying !== null || rig.knockout > 0 || held.has(rig);
  const was = down ? undefined : wasDown(rig);
  const k = down ? heldFrame(rig, e) : knockdownFrame(e, was, rig.full);
  if (!k || (held.has(rig) && rig.dying === null && rig.knockout <= 0)) {
    endKnockdown(rig);
    return;
  }
  if (!down) shown.set(rig, { from: rig.knockedAt, e, was, down: k });
  // In the place of the pose under it: the stance's bent knees have the hips down already.
  // Dead, nothing sets the body anew each frame (`animateRig` stops at the procedural fall): laid whole, as the death clips do.
  if (rig.dying !== null) layFrame(rig, k.frame, k.w, "set");
  else layOver(rig, k.frame, k.w);
  raiseLying(rig, "knocked", k.w * (1 - k.lies));
  raiseLying(rig, "down", k.w * k.lies);
  riseOnFeet(rig, k.w, k.w * k.footing);
};
