import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { WEAPON_CATALOG } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { strikeTime } from "../src/renderer/clips/fist-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { weaponImpactOf, weaponStrikeOf, weaponStrikeTime } from "../src/renderer/clips/melee-clips";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { swingEnd } from "../src/renderer/melee-timing";

/*
 * The baton and the blade from Mixamo clips (ADR-0125 stage 2): the axe pack's stance and guard,
 * its swings for the baton and the sword pack's cuts for the blade landing with the simulation's
 * blow, the blade's cuts leaving the left arm to the stance, and the weapon lying in the fist as
 * the clip's does.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, guard = 0): void => {
  animateRig(r, 0, DT, 0, { guard });
  poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
};

/** A heroine with a baton (or the blade) drawn. */
const holder = (name: string, blade: boolean, guard = 0): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = true;
  r.blade = blade;
  for (let i = 0; i < 40; i++) frame(r, guard);
  return r;
};

const world = (r: CharacterRig, n: CharacterRig["wristR"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
const turnOf = (n: CharacterRig["wristR"]): Quaternion => {
  const q = new Quaternion();
  n.computeWorldMatrix(true).decompose(undefined, q);
  return q;
};
/** Where the weapon's handle points in the world: the forearm's frame turned by the clips' grip. */
const handle = (r: CharacterRig): Vector3 => new Vector3(0, -1, 0).applyRotationQuaternion(turnOf(r.elbowR).multiply(r.meleeGrip!.turn));

describe("the baton and the blade from the clips (ADR-0125 stage 2)", () => {
  it("the guard brings the weapon before the face, its tip up and across to the left", () => {
    const stance = holder("stance", false);
    const guard = holder("guard", false, 1);
    expect(world(guard, guard.wristR).z).toBeGreaterThan(world(stance, stance.wristR).z + 0.2);
    const up = handle(guard);
    expect(up.y).toBeGreaterThan(0.6);
    expect(up.x).toBeLessThan(-0.3);
  });

  it("each weapon's strikes: the baton's from the axe pack, the blade's from the sword pack, the third the finisher", () => {
    expect([0, 1, 2, 5].map((s) => weaponStrikeOf(false, s))).toEqual([BODY_CLIPS.batonSide, BODY_CLIPS.batonRise, BODY_CLIPS.batonDown, BODY_CLIPS.batonDown]);
    expect([0, 1, 2].map((s) => weaponStrikeOf(true, s))).toEqual([BODY_CLIPS.bladeCut, BODY_CLIPS.bladeRise, BODY_CLIPS.bladeSweep]);
    for (const clip of [BODY_CLIPS.batonSide, BODY_CLIPS.bladeSweep]) {
      const hit = weaponImpactOf(clip);
      expect(weaponStrikeTime(clip, 0.16, 0.16, 0.3)).toBeCloseTo(hit);
      expect(weaponStrikeTime(clip, 0, 0.16, 0.3)).toBeLessThan(hit);
      expect(weaponStrikeTime(clip, swingEnd(0.16, 0.3), 0.16, 0.3)).toBeGreaterThan(hit);
    }
  });

  it("the weapon lies in the fist as the clip's: the handle along its knuckles", () => {
    const r = holder("grip", false);
    expect(r.meleeGrip!.weight).toBeGreaterThan(0.99);
    const clip = sampleBody(BODY_CLIPS.meleeIdle, r.time, true).grip!;
    const want = new Vector3(clip[0]!, clip[1]!, clip[2]!).applyRotationQuaternion(turnOf(r.body));
    expect(Vector3.Dot(handle(r), want)).toBeGreaterThan(0.95);
  });

  it("the overhead finisher raises the baton over the head before it comes down", () => {
    const r = holder("overhead", false);
    startSwing(r, 2, 0.24, 0.5);
    let high = -Infinity;
    for (let t = 0; t < 0.24; t += DT) {
      frame(r);
      high = Math.max(high, world(r, r.wristR).y - world(r, r.head).y);
    }
    expect(high).toBeGreaterThan(0);
  });

  it("the blade's cuts leave the left arm to the stance; the baton's swings take it", () => {
    /** The most the left arm turns at the shoulder (radians) during a light strike. */
    const turned = (blade: boolean): number => {
      const r = holder(`left-${blade}`, blade);
      const rest = rotationOf(r.armL).clone();
      startSwing(r, 0, 0.16, 0.3);
      let most = 0;
      for (let t = 0; t < 0.4; t += DT) {
        frame(r);
        most = Math.max(most, 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(rotationOf(r.armL), rest)))));
      }
      return most;
    };
    const blade = turned(true);
    expect(blade).toBeLessThan(0.15);
    expect(turned(false)).toBeGreaterThan(blade + 0.3);
  });

  it("through the windup the body turns as the clip's chest does, with no procedural swing twist on top", () => {
    /** The turn about +Y (radians) of `q`: where it takes +Z. */
    const yaw = (q: Quaternion): number => {
      const ahead = new Vector3(0, 0, 1).applyRotationQuaternion(q);
      return Math.atan2(ahead.x, ahead.z);
    };
    for (const [blade, strike] of [[false, 0], [false, 2], [true, 0], [true, 1]] as const) {
      const r = holder(`twist-${blade}-${strike}`, blade);
      startSwing(r, strike, 0.3, 0.3);
      const clip = weaponStrikeOf(blade, strike);
      let most = 0;
      // From the swing's ease in (0.08 s) to the blow: the clip alone has the body.
      while (r.swing && r.swing.elapsed < r.swing.windup - 1e-6) {
        frame(r);
        if (r.swing.elapsed < 0.1) continue;
        const want = yaw(sampleBody(clip, weaponStrikeTime(clip, r.swing.elapsed, r.swing.windup, r.swing.recovery), false).chest);
        const body = yaw(Quaternion.Inverse(turnOf(r.root)).multiply(turnOf(r.body)));
        most = Math.max(most, Math.abs(Math.atan2(Math.sin(body - want), Math.cos(body - want))));
      }
      expect(most, `${blade ? "blade" : "baton"} ${strike}`).toBeLessThan(0.1);
    }
  });

  it("after the blow the body turns back to the stance smoothly, never round in a spin (PR #1778 review)", () => {
    const yaw = (r: CharacterRig): number => {
      const ahead = new Vector3(0, 0, 1).applyRotationQuaternion(Quaternion.Inverse(turnOf(r.root)).multiply(turnOf(r.body)));
      return Math.atan2(ahead.x, ahead.z);
    };
    const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
    for (const [blade, profile] of [[false, WEAPON_CATALOG.baton.melee], [true, WEAPON_CATALOG.shirasaya.melee]] as const) {
      for (const [strike, s] of profile!.combo.entries()) {
        const r = holder(`spin-${blade}-${strike}`, blade);
        const stance = yaw(r);
        startSwing(r, strike, s.windup, s.recovery);
        while (r.swing && r.swing.elapsed < s.windup) frame(r);
        let last = yaw(r);
        let step = 0;
        while (r.swing) {
          frame(r);
          step = Math.max(step, Math.abs(wrap(yaw(r) - last)));
          last = yaw(r);
        }
        // 30 frames a second: no step of 40° or more (the ease flipping its way round jumped 88°).
        expect(step, `${blade ? "blade" : "baton"} ${strike}`).toBeLessThan(0.7);
        expect(Math.abs(wrap(last - stance)), `${blade ? "blade" : "baton"} ${strike} back`).toBeLessThan(0.2);
      }
    }
  });

  it("without a weapon drawn nothing of the clips holds it", () => {
    const r = holder("holstered", false);
    r.drawTarget = false;
    for (let i = 0; i < 40; i++) frame(r);
    expect(r.meleeGrip).toBeNull();
  });
});
