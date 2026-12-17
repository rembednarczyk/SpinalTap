import { MELEE_KNOCKDOWN } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startDeath, startStagger } from "../src/renderer/characters";
import { poseDeathFromClip } from "../src/renderer/clips/death-clips";
import { animateKnockout } from "../src/renderer/knockout-pose";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { knockdownFrame, poseKnockdown } from "../src/renderer/clips/knockdown-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/*
 * Knocked down (ADR-0125 etap 3b): a stagger as long as `MELEE_KNOCKDOWN` lays the figure on its
 * back (“Knocked Out”) and gets it up again (“Stand Up”) within it, near the root, and leaves the
 * rig as it stood.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 15;

/** One frame in the views' order: the walk, the clips, a knockout, the knockdown, then the death clip. */
const frame = (r: CharacterRig, unconscious = false): void => {
  animateRig(r, 0, DT, 0, { guard: 0 });
  poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
  animateKnockout(r, DT, unconscious, null);
  poseKnockdown(r);
  poseDeathFromClip(r);
};
const at = (r: CharacterRig, n: CharacterRig["head"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};

describe("knocked down by a blow (ADR-0125 etap 3b)", () => {
  it("falls on its back, gets up within the knockdown and stands as before", () => {
    const r = buildHeroine(scene, materials, "knockdown");
    r.melee = true;
    r.fists = true;
    for (let i = 0; i < 20; i++) frame(r);
    const head0 = at(r, r.head);
    startStagger(r, MELEE_KNOCKDOWN);
    const heads: Vector3[] = [];
    for (let t = 0; t < MELEE_KNOCKDOWN + 0.5; t += DT) {
      frame(r);
      heads.push(at(r, r.head));
    }
    const lowest = Math.min(...heads.map((h) => h.y));
    // On the ground: the head under 0.4 m (standing 1.5 m or so), the fall's carry cut short.
    expect(lowest).toBeLessThan(0.4);
    const lying = heads.find((h) => h.y === lowest)!;
    expect(Math.hypot(lying.x - head0.x, lying.z - head0.z)).toBeLessThan(2.2);
    // Up again before the knockdown ends, then the stance where it stood.
    const upAt = heads.findIndex((h, i) => i * DT > 2 && h.y > head0.y - 0.15) * DT;
    expect(upAt).toBeGreaterThan(2);
    expect(upAt).toBeLessThan(MELEE_KNOCKDOWN);
    expect(Vector3.Distance(heads.at(-1)!, head0)).toBeLessThan(0.05);
    expect(r.knockedAt).toBeUndefined();
  });

  it("the getting up takes over from the fall lying, without a jump", () => {
    let last = knockdownFrame(0)!.frame;
    let most = 0;
    for (let e = DT; e < MELEE_KNOCKDOWN; e += DT / 4) {
      const f = knockdownFrame(e)!.frame;
      most = Math.max(most, Vector3.Distance(f.hips, last.hips));
      last = f;
    }
    // Leg lengths per quarter frame: under 0.15 (some 0.13 m).
    expect(most).toBeLessThan(0.15);
    expect(knockdownFrame(MELEE_KNOCKDOWN)).toBeNull();
  });

  it("killed or knocked out while down, it does not get up: it settles on its back from where it was", () => {
    for (const how of ["killed", "knocked out"] as const)
      for (const when of [1.5, 3]) {
        const r = buildHeroine(scene, materials, `down-${how}-${when}`);
        for (let i = 0; i < 20; i++) frame(r);
        startStagger(r, MELEE_KNOCKDOWN);
        for (let t = 0; t < when; t += DT) frame(r);
        const then = at(r, r.head).y;
        if (how === "killed") startDeath(r);
        const after: number[] = [];
        for (let t = 0; t < 2.5; t += DT) {
          frame(r, how === "knocked out");
          after.push(at(r, r.head).y);
        }
        // Never higher than when it went (0.15 m at 1.5 s, sitting up some 0.8 m at 3 s), lying at the end.
        expect(Math.max(...after), `${how} at ${when} s`).toBeLessThan(Math.max(0.5, then + 0.03));
        expect(after.at(-1)!, `${how} at ${when} s`).toBeLessThan(0.5);
      }
  });
});
