import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { fullCrouchDrop } from "../src/renderer/character-animation";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { kneelSetOf } from "../src/renderer/clips/crouch-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { toes } from "./stance-rig";

/*
 * ADR-0090 point 15: crouched still, a figure goes down on one knee as in the rifle pack's clips,
 * no lower than the crouch (her eyes at the simulation's crouched eye, G-1095), and gets up again
 * as in “Crouch To Stand”; a tap, a rise cut short or a crouch again half way up do not jump.
 * With the pistol drawn (stage B) the kneel and the rise are the pistol pack's, as low and as smooth.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
/** The simulation's crouch eases over 0.22 s (`CROUCH_TIME`). */
const STEP = DT / 0.22;
/** The most the hips moved in a frame on main (the procedural crouch), with a little to spare. */
const MOST_PER_FRAME = 0.11;

const frame = (r: CharacterRig, crouch: number, speed = 0): void => {
  animateRig(r, speed, DT, crouch);
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, crouch);
  poseBodyFromClips(r, speed, DT, crouch);
};

const world = (r: CharacterRig, n: CharacterRig["head"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
const hips = (r: CharacterRig): number => world(r, r.legL).y;
/** The ankle at the end of the shin (the rig's 0.42 m), in the world. */
const ankle = (r: CharacterRig, knee: CharacterRig["kneeL"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(new Vector3(0, -0.42, 0), knee.computeWorldMatrix(true));
};

/**
 * Plays `held`: per span, whether crouch is held down and for how many seconds, the simulation's
 * crouch easing after it; returns the hips' height per frame.
 */
const play = (r: CharacterRig, held: readonly (readonly [boolean, number])[]): number[] => {
  let c = 0;
  const ys: number[] = [];
  for (const [down, seconds] of held) {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      c = down ? Math.min(1, c + STEP) : Math.max(0, c - STEP);
      frame(r, c);
      ys.push(hips(r));
    }
  }
  return ys;
};
/** The hips of a twin crouched by the procedural rig alone (as on main): the height the simulation's eye is measured on. */
const procedural = (name: string): number => {
  const t = buildHeroine(scene, materials, name);
  for (let i = 0; i < 30; i++) animateRig(t, 0, DT, 1);
  return hips(t);
};
/** Seki with the pistol in the holster (the rifle pack's kneel) or drawn (the pistol pack's). */
const kneeler = (name: string, pistol: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.drawTarget = pistol;
  r.snapDraw = true;
  animateRig(r, 0, DT, 0);
  return r;
};
const mostPerFrame = (ys: readonly number[]): number => Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i]!)));

describe.each([
  ["holstered", false],
  ["pistol drawn", true],
] as const)("crouched still, down on one knee from the clips (ADR-0090 point 15), %s", (hands, pistol) => {
  it("kneels as low as the crouch, one knee down, and gets up", () => {
    const r = kneeler(`kneeler-${hands}`, pistol);
    const stand = play(r, [[false, 1]]).at(-1)!;
    const ankleStand = Math.min(ankle(r, r.kneeL).y, ankle(r, r.kneeR).y);
    play(r, [[true, 2]]);
    const knee = (n: CharacterRig["kneeL"]) => world(r, n).y;
    expect(Math.abs(procedural("kneeler-proc") - hips(r))).toBeLessThan(0.02);
    expect(stand - hips(r)).toBeGreaterThan(-fullCrouchDrop(r) - 0.03);
    // One knee lower than the other, as in a kneel (the procedural crouch keeps them level).
    expect(Math.abs(knee(r.kneeL) - knee(r.kneeR))).toBeGreaterThan(0.08);
    // On the ground: the foot in front stands where a standing foot does (within 6 cm), the knee behind
    // is down by the ground, and the foot behind it stands up on its toes, straight on the shin (G-2061).
    const [front, back] = knee(r.kneeL) > knee(r.kneeR) ? [r.kneeL, r.kneeR] : [r.kneeR, r.kneeL];
    expect(Math.abs(ankle(r, front).y - ankleStand), "front foot").toBeLessThan(0.06);
    expect(knee(back), "back knee").toBeLessThan(0.15);
    expect(Math.abs(toes(r)[back === r.kneeL ? 0 : 1].y), "back foot").toBeLessThan(0.01);
    const ys = play(r, [[false, 0.5]]);
    // Half a second into the rise it is on its way up, not yet standing.
    expect(stand - ys.at(-1)!).toBeGreaterThan(0.05);
    expect(Math.abs(stand - play(r, [[false, 1.5]]).at(-1)!)).toBeLessThan(0.04);
  });

  it("a figure first seen crouched is down at once; one crouched on the move keeps the crouching walk", () => {
    const t = kneeler(`kneeler-b-twin-${hands}`, pistol);
    frame(t, 0);
    const stand = hips(t);
    const r = kneeler(`kneeler-b-${hands}`, pistol);
    frame(r, 1);
    expect(Math.abs(procedural("kneeler-b-proc") - hips(r))).toBeLessThan(0.02);
    const w = buildHeroine(scene, materials, "kneeler-walk");
    for (let i = 0; i < 30; i++) frame(w, 1, 1.2);
    expect(stand - hips(w)).toBeLessThan(0.45);
  });

  it.each([
    ["down and up", [[false, 0.5], [true, 2], [false, 2]]],
    ["a tap", [[false, 0.5], [true, 0.15], [false, 2]]],
    ["held 0.4 s", [[false, 0.5], [true, 0.4], [false, 2]]],
    ["down again half way up", [[false, 0.5], [true, 2], [false, 0.4], [true, 2], [false, 2]]],
  ] as const)("%s: the hips move no more in a frame than the procedural crouch did", (what, held) => {
    const ys = play(kneeler(`kneeler-${what}-${hands}`, pistol), held);
    expect(mostPerFrame(ys), what).toBeLessThan(MOST_PER_FRAME);
  });

  it("kneels with the pistol pack's clips only with the pistol in the hand", () => {
    const r = kneeler(`kneeler-set-${hands}`, pistol);
    expect(kneelSetOf(r).idle === kneelSetOf(kneeler(`kneeler-set-drawn-${hands}`, true)).idle).toBe(pistol);
  });
});
