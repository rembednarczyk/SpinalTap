import { describe, expect, it } from "vitest";
import type { CharacterRig } from "../src/renderer/character-rig";
import { footUnder, legOver, seatFeet } from "../src/renderer/clips/ground";
import { figure } from "./stance-rig";

/* The feet of one seated, limit by limit (ADR-0132 E7): which way a shin gives way to the ground, and what it cannot the hips do. */

/** The leg's lean at the thigh of one seated: level, or a little up (radians). */
const THIGH = -Math.PI / 2;
/** The figure seated with its shins `lean` ahead of straight down, its lower boot `deep` in the ground. */
const seated = (lean: number, deep: number, other = lean): CharacterRig => {
  const { rig } = figure("man", 0, "nothing", 0.1);
  rig.body.rotationQuaternion = null;
  rig.body.rotation.setAll(0);
  rig.body.position.setAll(0);
  for (const n of [rig.legL, rig.legR, rig.kneeL, rig.kneeR]) n.rotationQuaternion = null;
  for (const leg of [rig.legL, rig.legR]) leg.rotation.set(THIGH, 0, 0);
  rig.kneeL.rotation.set(-THIGH - lean, 0, 0);
  rig.kneeR.rotation.set(-THIGH - other, 0, 0);
  rig.body.position.y += footUnder(rig) - deep;
  return rig;
};
/** How far the left knee turned (radians, back positive). */
const bent = (rig: CharacterRig, was: number, knee = rig.kneeL): number => {
  const q = knee.rotationQuaternion ?? knee.rotation.toQuaternion();
  return 2 * Math.atan2(q.x, q.w) - was;
};

describe("the feet of one seated", () => {
  it.each([[0, 1], [0.32, 1], [0.38, -1], [0.7, -1], [-0.3, 1]])("a shin leant %s rad ahead gives way %s, back or further ahead, and the hips stay on the seat", (lean, way) => {
    const rig = seated(lean, 0.03);
    const { y } = rig.body.position;
    seatFeet(rig, 0, 1);
    expect(Math.sign(bent(rig, -THIGH - lean))).toBe(way);
    expect(Math.abs(footUnder(rig))).toBeLessThan(0.0015);
    expect(rig.body.position.y - y).toBeLessThan(0.0015);
  });

  it("a boot deep in it comes all the way up, though the sole turns with the shin", () => {
    const rig = seated(0.3, 0.09);
    const { y } = rig.body.position;
    seatFeet(rig, 0, 1);
    expect(rig.body.position.y - y).toBeLessThan(0.002);
    expect(footUnder(rig)).toBeLessThan(0.0015);
    expect(bent(rig, -THIGH - 0.3)).toBeGreaterThan(0.5);
  });

  it("a boot over the ground or just on it stays as it is, and so do the hips", () => {
    for (const deep of [-0.05, 0]) {
      const rig = seated(0.1, deep);
      const { y } = rig.body.position;
      seatFeet(rig, 0, 1);
      expect(bent(rig, -THIGH - 0.1)).toBeCloseTo(0, 6);
      expect(rig.body.position.y).toBeCloseTo(y, 4);
    }
  });

  it("each shin for itself: the one whose boot is over the ground does not move", () => {
    const rig = seated(0, 0.03, 0.9);
    seatFeet(rig, 0, 1);
    expect(bent(rig, -THIGH)).toBeGreaterThan(0.1);
    expect(bent(rig, -THIGH - 0.9, rig.kneeR)).toBeCloseTo(0, 6);
  });

  it("what a shin cannot take the hips come up for, no more", () => {
    const rig = seated(0, 0.6);
    const { y } = rig.body.position;
    seatFeet(rig, 0, 1);
    expect(rig.body.position.y - y).toBeGreaterThan(0.05);
    expect(rig.body.position.y - y).toBeLessThan(0.6);
    expect(footUnder(rig)).toBeCloseTo(0, 4);
  });

  it.each([[0.5, 0.02, 0.01], [0.25, 0.02, 0.015], [0.5, -0.02, 0]])("%s of the way in from a boot %s m in the ground it is let %s m in", (w, before, left) => {
    const rig = seated(0, 0.05);
    seatFeet(rig, before, w);
    expect(footUnder(rig)).toBeGreaterThan(left - 0.0015);
    expect(footUnder(rig)).toBeLessThan(left + 0.0015);
    expect(legOver(rig, 0).boot).toBeLessThan(0.0015);
  });
});
