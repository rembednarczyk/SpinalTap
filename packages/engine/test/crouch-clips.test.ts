import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/*
 * ADR-0090 point 15: crouched still, a figure goes down on one knee as in the rifle pack's clips,
 * with its feet on the ground, and gets up again as in “Crouch To Stand”.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
/** The simulation's crouch eases over 0.22 s (`CROUCH_TIME`). */
const STEP = DT / 0.22;

const frame = (r: CharacterRig, crouch: number, speed = 0): void => {
  animateRig(r, speed, DT, crouch);
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, crouch);
  poseBodyFromClips(r, speed, DT, crouch);
};

const world = (r: CharacterRig, n: CharacterRig["head"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
/** Each leg's ankle and knee in the world (the knee's end, the rig's shin of 0.42 m). */
const leg = (r: CharacterRig, knee: CharacterRig["kneeL"]) => ({ knee: world(r, knee), ankle: Vector3.TransformCoordinates(new Vector3(0, -0.42, 0), knee.computeWorldMatrix(true)) });
const hips = (r: CharacterRig): number => world(r, r.legL).y;

/** Crouches over the simulation's 0.22 s, or stands up, and holds it for `seconds`. */
const crouchTo = (r: CharacterRig, from: number, to: number, seconds: number): void => {
  let c = from;
  for (let i = 0; i < seconds / DT; i++) {
    c = to > c ? Math.min(to, c + STEP) : Math.max(to, c - STEP);
    frame(r, c);
  }
};

describe("crouched still, down on one knee from the clips (ADR-0090 point 15)", () => {
  it("kneels lower than the procedural crouch, one knee near the ground, the feet on it, and gets up", () => {
    const r = buildHeroine(scene, materials, "kneeler");
    for (let i = 0; i < 30; i++) frame(r, 0);
    const stand = hips(r);
    const ankleStand = leg(r, r.kneeL).ankle.y;
    crouchTo(r, 0, 1, 1.5);
    const [l, rt] = [leg(r, r.kneeL), leg(r, r.kneeR)];
    // The procedural crouch drops the hips some 0.37 m; the kneel some 0.6.
    expect(stand - hips(r)).toBeGreaterThan(0.5);
    // One knee down by the ground, the other up over the foot in front.
    expect(Math.abs(l.knee.y - rt.knee.y)).toBeGreaterThan(0.2);
    expect(Math.min(l.knee.y, rt.knee.y)).toBeLessThan(0.2);
    // The foot in front stands where a standing foot does (within 6 cm).
    expect(Math.abs(Math.min(l.ankle.y, rt.ankle.y) - ankleStand)).toBeLessThan(0.06);
    crouchTo(r, 1, 0, 0.5);
    // Half a second into the rise it is on its way up, not yet standing.
    expect(stand - hips(r)).toBeGreaterThan(0.05);
    crouchTo(r, 0, 0, 1.5);
    expect(Math.abs(stand - hips(r))).toBeLessThan(0.04);
  });

  it("a figure first seen crouched is down at once; one crouched on the move keeps the crouching walk", () => {
    const r = buildHeroine(scene, materials, "kneeler-b");
    const stand = (() => {
      const t = buildHeroine(scene, materials, "kneeler-b-twin");
      frame(t, 0);
      return hips(t);
    })();
    frame(r, 1);
    expect(stand - hips(r)).toBeGreaterThan(0.5);
    const w = buildHeroine(scene, materials, "kneeler-walk");
    for (let i = 0; i < 30; i++) frame(w, 1, 1.2);
    expect(stand - hips(w)).toBeLessThan(0.45);
  });
});
