import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ActivityId } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { animateRig, buildCivilian } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { footUnder } from "../src/renderer/clips/ground";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { toesUp } from "../src/renderer/toes-up";

/* When an activity puts the boots on the ground, and how far of the way (ADR-0132 E7); what it does then: `seat-feet`, `activity-feet`. */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
let count = 0;
const figure = () => {
  const acts = new CharacterActivities(scene, materials, () => ({ x: 0, y: 1.6, z: -3 }));
  const rig = buildCivilian(scene, materials, `ground-${count++}`);
  let z = 0;
  /**
   * Goes on for `n` frames; under the last of them the walk's pose has the lower boot `under` the ground (m, negative over it).
   * Where the boot is once the activity is laid.
   */
  const frames = (n: number, { speed = 0, under = 0.05 } = {}): number => {
    for (let i = 0; i < n; i++) {
      z += speed * DT;
      animateRig(rig, speed, DT);
      poseLegsFromClips(rig, { x: 0, z }, speed, DT, 0);
      poseBodyFromClips(rig, speed, DT, 0);
      if (i === n - 1) rig.body.position.y += footUnder(rig) - under;
      acts.apply(1, rig, speed, DT, null);
    }
    return footUnder(rig);
  };
  return { rig, frames, does: (a: ActivityId | null) => acts.set(1, a) };
};

describe("an activity puts the boots on the ground (ADR-0132 E7)", () => {
  it("as far as it is there: not before it, part of the way as it comes in, all of it then, not once it is over", () => {
    const f = figure();
    expect(f.frames(5)).toBeCloseTo(0.05, 6);
    f.does("talk");
    const coming = f.frames(3);
    expect(coming).toBeGreaterThan(0.002);
    expect(coming).toBeLessThan(0.048);
    expect(f.frames(40)).toBeCloseTo(0, 3);
    // Down onto it too.
    expect(f.frames(1, { under: -0.05 })).toBeCloseTo(0, 3);
    f.does(null);
    expect(f.frames(40)).toBeCloseTo(0.05, 6);
  });

  it("the seated by their shins: up out of it", () => {
    const f = figure();
    f.does("sit");
    const coming = f.frames(3);
    expect(coming).toBeGreaterThan(0.002);
    expect(coming).toBeLessThan(0.048);
    f.frames(40);
    expect(footUnder(f.rig)).toBeLessThan(0.0015);
  });

  it("a load standing still; on the move the legs are the walk's", () => {
    const f = figure();
    f.does("carry_bag");
    expect(f.frames(40)).toBeCloseTo(0, 3);
    expect(f.frames(60, { speed: 1.2 })).toBeGreaterThan(0.02);
  });

  it("nobody dying", () => {
    const f = figure();
    f.does("talk");
    expect(f.frames(40)).toBeCloseTo(0, 3);
    f.rig.dying = 0.1;
    expect(f.frames(1)).toBeGreaterThan(0.004);
  });

  it("the clips under it level the boots of one busy, but not of one waking on the chair, nor of one dying", () => {
    const turned = (a: ActivityId, dying: number | null = null): number => {
      const { rig } = figure();
      rig.dying = dying;
      for (let i = 0; i < 150; i++) {
        rig.doing = [a];
        animateRig(rig, 0, DT);
        poseLegsFromClips(rig, { x: 0, z: 0 }, 0, DT, 0);
        poseBodyFromClips(rig, 0, DT, 0);
      }
      return Math.max(...toesUp(rig).map(Math.abs));
    };
    expect(turned("talk")).toBeGreaterThan(0.01);
    expect(turned("wake")).toBeLessThan(0.001);
    expect(turned("talk", 0)).toBeLessThan(0.001);
  });
});
