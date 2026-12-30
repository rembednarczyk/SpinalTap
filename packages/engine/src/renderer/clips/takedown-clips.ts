import type { GrabPhase } from "@seki/core";
import { WAKE_RISE } from "@seki/sim";
import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { CHOKE_TIME, SNAP, SNAP_TURN } from "../grab-pose";
import { BODY_CLIPS } from "./body-clips.generated";
import type { BodyFrame } from "./body-sample";
import { legsOnGround, riseOnFeet } from "./death-feet";
import { fightFrame } from "./fist-clips";
import { lyingFromKnockdown } from "./knockdown-clips";
import { bodyAt, layOver, legOf, smooth, withKnockout, wrap, yawFor } from "./lay-frame";
import { raiseLying } from "./lying-lift";

/*
 * The takedown from the clips (ADR-0125 etap 3c). The one held in the grab (ADR-0075, role `held`)
 * moves as Mixamo's "Stealth Assassination" victim: seized from behind, it struggles on its feet
 * while she holds it, goes down onto its knees through the choke or the kill and, knocked out or
 * dead, falls on its face, lying along its facing as the knockout's prone pose does. Woken, it gets
 * up off its chest as in "Getting Up", within the `WAKE_RISE` the simulation gives it.
 *
 * Until the fall the clip keeps the neck where an upright figure has it (her arms are round it):
 * the clip leans forward and walks its hips about, so the body is moved under the neck instead.
 */

const TD = BODY_CLIPS.takedownHeld;
const UP = BODY_CLIPS.gettingUp;
/** Seconds of the takedown clip (its window): seized, the struggle on its feet looped back and forth, on its knees before it goes over, lying. */
const SEIZED = 0.2;
const SWAY_FROM = 0.6;
const SWAY_TO = 1.6;
const KNEELING = 3.15;
const LYING = 4;
/** How far the head goes round at the kill's snap of the neck (`SNAP`). */
const SNAP_YAW = 0.9;
/** Seconds after the fall over which the clip gives way to the knockout's prone pose. */
export const FALL_LAID = LYING - KNEELING;
export const FALL_FADE = 0.4;

/** Lying: the chest's up along +Z, as the knockout's prone pose. */
const YAW_LYING = yawFor(TD, TD.cycle, Vector3.Up(), 0);
/** Share of the clip's lean kept on its feet and on its knees: all of it would push the hips into her, the neck being kept. */
const LEAN = 0.5;

/** Seconds of the clip `t` s into `phase`; `from`: the clip's seconds when the phase began (the choke and the kill go on from the struggle). */
export const heldClipTime = (phase: GrabPhase, t: number, from: number): number => {
  if (phase !== "hold") return from + (KNEELING - from) * Math.min(1, t / CHOKE_TIME);
  const c = SEIZED + t;
  if (c <= SWAY_TO) return c;
  const span = SWAY_TO - SWAY_FROM;
  const k = (c - SWAY_TO) % (2 * span);
  return k < span ? SWAY_TO - k : SWAY_FROM + (k - span);
};

/** Seconds of the clip `e` s into the fall from the knees onto the face. */
export const fallClipTime = (e: number): number => Math.min(TD.cycle, KNEELING + e);

/** 0..1 how far the neck is snapped round `t` s into the kill. */
export const snapOf = (t: number): number => Math.min(1, Math.max(0, (t - SNAP) / SNAP_TURN));

/**
 * The held one's frame at the clip's `c` seconds on this rig: facing +Z with the neck over the
 * upright one's until the fall, then turned and laid along +Z with the hips over the root.
 * `snap`: how far the neck is snapped round (the kill).
 */
export const heldFrame = (rig: CharacterRig, c: number, snap: number): BodyFrame => {
  const p = smooth((c - KNEELING) / (LYING - KNEELING));
  // Up to the fall the chest faces +Z (the clip turns the torso about as it struggles), then it turns to lie along +Z.
  const up = yawFor(TD, Math.min(c, KNEELING), Vector3.Forward(), 0);
  const turned = fightFrame(TD, c, false, up + wrap(YAW_LYING - up) * p);
  const f = { ...turned, chest: Quaternion.Slerp(Quaternion.Identity(), turned.chest, LEAN + (1 - LEAN) * p) };
  const head = rig.head.position;
  const neck = bodyAt(rig, f).add(head.applyRotationQuaternion(f.chest));
  const keep = 1 - p;
  const leg = legOf(rig.legL.position.y);
  const hips = new Vector3((f.hips.x - (neck.x - head.x) / leg) * keep, f.hips.y, (f.hips.z - (neck.z - head.z) / leg) * keep);
  return { ...f, hips, head: snap > 0 ? Quaternion.RotationAxis(Vector3.Up(), SNAP_YAW * snap).multiply(f.head) : f.head };
};

/** Getting up: from the clip's `UP_FROM` s (still lying), sped up to stand within `WAKE_RISE`; the fades in and out. */
const UP_FROM = 0.3;
const RISE_IN = 0.25;
const RISE_OUT = 0.3;
const UP_SPEED = (UP.cycle - UP_FROM) / (WAKE_RISE - RISE_OUT);
/** Lying with the chest's up along +Z (the prone pose's), standing with the head looking along +Z. */
const UP_YAW_LIE = yawFor(UP, UP_FROM, Vector3.Up(), 0);
const UP_YAW_STAND = yawFor(UP, UP.cycle, Vector3.Forward(), 0, true);
const UP_START = fightFrame(UP, UP_FROM, false, UP_YAW_LIE);

/** Seconds of the clip `e` s into the getting up. */
export const riseClipTime = (e: number): number => Math.min(UP.cycle, UP_FROM + e * UP_SPEED);
/** The getting up `e` seconds in: from lying prone over the root (the knockout's) to standing facing +Z. */
export const riseFrame = (e: number): BodyFrame => {
  const t = riseClipTime(e);
  const p = smooth((t - UP_FROM) / (UP.cycle - UP_FROM));
  const f = fightFrame(UP, t, false, UP_YAW_LIE + wrap(UP_YAW_STAND - UP_YAW_LIE) * p);
  return { ...f, hips: f.hips.subtract(new Vector3(UP_START.hips.x, 0, UP_START.hips.z).scale(1 - p)) };
};

/** Seconds over which one knocked out on its way up and woken before it lay is up again as far as it was. */
const AGAIN = 0.6;

/** The getting up of a woken body: how far into it (s), as if begun at `at` (`rig.time`), and how much of it showed last frame; knocked out on the way, when that was last and how much showed then. */
const rises = new WeakMap<CharacterRig, { at: number; e: number; w: number; out: { readonly at: number; readonly w: number } | null }>();

/** Getting up off its chest, not on its feet yet. */
export const getsUp = (rig: CharacterRig): boolean => rises.has(rig);

/** Knocked out again on the way up: whether it gets no further this frame (`now`) or goes on from there already; null: it was not. */
export const heldBack = (rig: CharacterRig): "now" | "before" | null => {
  const out = rises.get(rig)?.out;
  return out ? (out.at === rig.time ? "now" : "before") : null;
};

/** Lying no more (carried off, streamed in or out): no getting up under way. */
export const stopRise = (rig: CharacterRig): void => {
  rises.delete(rig);
};

/**
 * Woken (`unconscious` gone) while lying on its chest: it gets up as in "Getting Up" over the
 * knockout's own getting up. `before`: the knockout's weight before this frame (1 lying). One
 * knocked down on its back first (ADR-0125 etap 3b) gets up the knockdown's way. Killed or knocked
 * out again on the way, it gets no further and sinks back with the knockout (G-2237); woken before it lies, it goes on from there.
 */
export const poseRise = (rig: CharacterRig, unconscious: boolean, before: number): void => {
  if (rig.carried > 0) return stopRise(rig);
  let rise = rises.get(rig);
  if (!rise) {
    if (unconscious || before < 1 - 1e-6 || rig.knockout >= before || lyingFromKnockdown(rig)) return;
    rises.set(rig, (rise = { at: rig.time, e: 0, w: 0, out: null }));
  }
  if (unconscious) {
    rise.w = 1 - withKnockout(1 - rise.w, before, rig.knockout);
    rise.at = rig.time - rise.e;
    rise.out = { at: rig.time, w: rise.w };
  } else {
    rise.e = rig.time - rise.at;
    const w = smooth(Math.min(rise.e / RISE_IN, (WAKE_RISE - rise.e) / RISE_OUT));
    rise.w = rise.out ? rise.out.w + (w - rise.out.w) * smooth((rig.time - rise.out.at) / AGAIN) : w;
  }
  if (rise.e >= WAKE_RISE || (unconscious && rise.w <= 0)) return stopRise(rig);
  layOver(rig, riseFrame(rise.e), rise.w);
  raiseLying(rig, "woken", rise.w);
  riseOnFeet(rig, rise.w);
  // On its feet when it was killed, it slumps to its knees: the knockout's own way there has the boots in the ground.
  if (unconscious) legsOnGround(rig);
};
