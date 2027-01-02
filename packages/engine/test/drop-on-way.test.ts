import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { WeaponLook } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import { DroppedWeapons } from "../src/renderer/dropped-weapons";

/*
 * ADR-0132 E14j: a blade or a baton let go by one killed as she drew it goes straight out from the body, fast for the first
 * frames and then slower, and lies beside her: at one pace it lay a metre and a half off, or the body fell on it.
 */

const scene = new Scene(new NullEngine());
const DT = 1 / 60;
/** Where the grip is as the hand has it, and which way the blade points, as measured on Seki at the half of the draw. */
const SHEATH = { at: new Vector3(0.15, 1.3, -0.12), barrel: new Vector3(-0.8, -0.58, 0.14) };
const BELLY = { at: new Vector3(-0.1, 1.05, 0.2), barrel: new Vector3(0.1, 0.5, 0.85) };

/** Lets one go there and follows it until it lies; `push`: the way of the hit. */
const letGo = (look: WeaponLook, { at, barrel }: typeof SHEATH, push: Vector3 | null = null, onWay = true) => {
  const dropped = new DroppedWeapons();
  const rig = { root: new TransformNode("body", scene) } as unknown as CharacterRig;
  const node = new TransformNode("weapon", scene);
  node.position.copyFrom(at);
  const y = barrel.normalizeToNew().negate();
  const x = Vector3.Cross(y, new Vector3(0, 0, 1)).normalize();
  node.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(x, y, Vector3.Cross(x, y));
  dropped.drop(rig, { node, look }, push, onWay);
  const way = [node.position.clone()];
  for (let i = 0; i < 90; i++) {
    dropped.update(DT, { x: 0, z: 0 });
    way.push(node.position.clone());
  }
  const pace = way.slice(1).map((p, i) => Math.hypot(p.x - way[i]!.x, p.z - way[i]!.z) / DT);
  const tip = Vector3.Down().applyRotationQuaternion(node.rotationQuaternion);
  return { grip: node.position, tip, pace, off: Math.hypot(node.position.x, node.position.z) };
};

describe("a weapon let go on its way to the hand (ADR-0132 E14j)", () => {
  it("the blade lands half a metre behind the body, not a metre and more", () => {
    const { grip, off } = letGo("blade", SHEATH);
    expect(grip.z).toBeLessThan(-0.4);
    // Seen from the middle of the blade, not from the grip, it goes back and not to the right.
    expect(Math.abs(grip.x - SHEATH.at.x)).toBeLessThan(0.1);
    expect(off).toBeGreaterThan(0.5);
    expect(off).toBeLessThan(0.75);
  });

  it("it leaves the back fast and slows down on the way", () => {
    const { pace } = letGo("blade", SHEATH);
    expect(pace[0]).toBeGreaterThan(1.8);
    expect(pace[0]).toBeLessThan(3);
    const flying = pace.filter((v) => v > 0);
    expect(flying.length).toBeGreaterThan(20);
    expect(flying.at(-1)! / flying[0]!).toBeLessThan(0.2);
    expect(flying.at(-1)! / flying[0]!).toBeGreaterThan(0.05);
  });

  it("the fling has a limit: one let go in the middle of the body, over the ground, is no faster than 3 m/s", () => {
    const { pace } = letGo("blade", { at: new Vector3(0.05, 0.3, -0.05), barrel: new Vector3(-0.1, -1, 0) });
    expect(pace[0]).toBeGreaterThan(2.6);
    expect(pace[0]).toBeLessThan(3);
  });

  it("one that is out of the body's way already only falls, no slower than any other let go", () => {
    const { pace, off, grip } = letGo("blade", { at: new Vector3(0.7, 1.2, 0), barrel: new Vector3(0.9, -0.1, 0.2) });
    expect(pace[0]).toBeGreaterThan(0.5);
    expect(pace[0]).toBeLessThan(0.6);
    expect(off).toBeLessThan(0.85);
    expect(grip.x).toBeGreaterThan(0.75);
  });

  it("its tip turns away from the body, at most a quarter of a turn", () => {
    const { tip } = letGo("blade", SHEATH);
    // It pointed to the left; the way out is back and a little left.
    expect(tip.z).toBeLessThan(-0.9);
    const across = letGo("blade", { at: new Vector3(0, 1.3, -0.5), barrel: new Vector3(0.05, -0.1, 1) }).tip;
    // Half a turn from the way out, it stops short of it.
    expect(across.z).toBeGreaterThan(-0.15);
    expect(across.z).toBeLessThan(0.15);
  });

  it("a baton before the belly goes further, out from under one who falls on it", () => {
    const { off } = letGo("baton", BELLY);
    expect(off).toBeGreaterThan(0.65);
    expect(off).toBeLessThan(1);
    expect(off - letGo("blade", BELLY).off).toBeGreaterThan(0.2);
  });

  it("the same whichever of eight ways the hit came from, and no push throws it", () => {
    const still = letGo("blade", SHEATH).grip;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      expect(letGo("blade", SHEATH, new Vector3(Math.sin(a), 0, Math.cos(a))).grip.equals(still), `${k * 45} degrees`).toBe(true);
    }
  });

  it("one held in the hand still goes the hit's way at one pace", () => {
    const { pace, grip } = letGo("blade", SHEATH, new Vector3(0, 0, 1), false);
    expect(grip.z).toBeGreaterThan(0);
    const flying = pace.filter((v) => v > 0);
    expect(flying.at(-1)!).toBeCloseTo(flying[0]!, 5);
  });

  it("one held in the hand leaves it on the grip's own side, thrown at 1.2 m/s over that, and turns by a radian", () => {
    const from = { at: new Vector3(0.3, 1.1, 0), barrel: new Vector3(-1, -0.1, 0.01) };
    const still = letGo("blade", from, null, false);
    expect(still.grip.x).toBeGreaterThan(0.35);
    expect(letGo("blade", from, new Vector3(1, 0, 0), false).pace[0]! - still.pace[0]!).toBeCloseTo(1.2, 2);
    const turned = Math.acos(Vector3.Dot(still.tip, new Vector3(-1, 0, 0)) / Math.hypot(still.tip.x, still.tip.z));
    expect(turned).toBeGreaterThan(0.9);
    expect(turned).toBeLessThan(1.3);
  });
});
