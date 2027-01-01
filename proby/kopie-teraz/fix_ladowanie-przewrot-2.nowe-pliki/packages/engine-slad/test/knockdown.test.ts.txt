import "@babylonjs/core/Animations/animatable";
import { MELEE_KNOCKDOWN } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import { type CharacterRig, animateRig, buildHeroine, startStagger } from "../src/renderer/characters";
import { animateKnockout } from "../src/renderer/knockout-pose";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { hipsAt } from "../src/renderer/clips/ground";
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

/** One frame of a live rig in the views' order: the walk, the clips, a knockout, then the knockdown. */
const frame = (r: CharacterRig, unconscious = false, dt = DT): void => {
  animateRig(r, 0, dt, 0, { guard: 0 });
  poseLegsFromClips(r, { x: 0, z: 0 }, 0, dt, 0);
  poseBodyFromClips(r, 0, dt, 0);
  animateKnockout(r, dt, unconscious, null);
  poseKnockdown(r);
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

  it("gives way to the stance over its last 0.3 s", () => {
    expect(knockdownFrame(MELEE_KNOCKDOWN - 0.31)!.w).toBe(1);
    expect(knockdownFrame(MELEE_KNOCKDOWN - 0.15)!.w).toBeCloseTo(0.5, 6);
  });

  it("comes over the stance in 0.12 s, and its feet are down on the ground 0.2 s after that", () => {
    expect([0.06, 0.12].map((e) => knockdownFrame(e)!.w)).toEqual([expect.closeTo(0.5, 6), 1]);
    expect([0.12, 0.22, 0.33].map((e) => knockdownFrame(e)!.footing)).toEqual([0, expect.closeTo(0.5, 6), 1]);
  });

  it("knocked down again from the ground, it is there whole at once, its feet down (G-2237)", () => {
    const again = knockdownFrame(0, knockdownFrame(2)!)!;
    expect([again.w, again.footing]).toEqual([1, 1]);
  });

  it("knocked out while down and woken, it gives way to the getting up as the knockout does, without a jump at its end", () => {
    const r = buildHeroine(scene, materials, "down-woken");
    for (let i = 0; i < 20; i++) frame(r);
    startStagger(r, MELEE_KNOCKDOWN);
    for (let t = 0; t < 3; t += DT) frame(r, t > 1.5);
    const hips = (): Vector3 => at(r, r.legL).add(at(r, r.legR)).scaleInPlace(0.5);
    let [was, most, side] = [hips(), 0, 0];
    for (let t = 0; t < 3; t += 1 / 30) {
      frame(r, false, 1 / 30);
      const now = hips();
      most = Math.max(most, Vector3.Distance(now, was));
      side = Math.max(side, Math.abs(now.x - was.x));
      was = now;
    }
    expect(at(r, r.head).y).toBeGreaterThan(1.3);
    // In a thirtieth of a second, up and to the side (G-2236).
    expect(most).toBeLessThan(0.06);
    expect(side).toBeLessThan(0.06);
  });

  it("killed or knocked out while down, it does not get up: it settles on its back from where it was", () => {
    for (const how of ["killed", "knocked out"] as const)
      for (const when of [1.5, 3]) {
        const r = buildHeroine(scene, materials, `down-${how}-${when}`);
        for (let i = 0; i < 20; i++) frame(r);
        startStagger(r, MELEE_KNOCKDOWN);
        for (let t = 0; t < when; t += DT) frame(r);
        const then = at(r, r.head).y;
        // The game's way: a death is kept by `CharacterDeaths` (the views skip a kept rig), a knockout stays in the views.
        const deaths = new CharacterDeaths(() => {});
        if (how === "killed") deaths.keep(r, false);
        const after: number[] = [];
        for (let t = 0; t < 2.5; t += DT) {
          if (!deaths.holds(r)) frame(r, how === "knocked out");
          deaths.update(DT);
          after.push(at(r, r.head).y);
        }
        // Never higher than when it went (0.15 m at 1.5 s, sitting up some 0.8 m at 3 s), lying at the end.
        expect(Math.max(...after), `${how} at ${when} s`).toBeLessThan(Math.max(0.5, then + 0.03));
        expect(after.at(-1)!, `${how} at ${when} s`).toBeLessThan(0.5);
      }
  });

  it.each(["killed", "knocked out"])("%s a fifth of a second in, as its feet come down to the ground, it does not drop onto them", (how) => {
    const r = buildHeroine(scene, materials, `reeling-${how}`);
    for (let i = 0; i < 20; i++) frame(r);
    startStagger(r, MELEE_KNOCKDOWN);
    for (let i = 0; i < 3; i++) frame(r);
    const hips = hipsAt(r);
    const deaths = new CharacterDeaths(() => {});
    if (how === "killed") {
      deaths.keep(r, false);
      deaths.update(1 / 60);
    } else {
      r.knockout = 1e-3;
      r.time += 1 / 60;
      poseKnockdown(r);
    }
    expect(Math.abs(hipsAt(r) - hips)).toBeLessThan(0.03);
  });

  it("knocked out while down, it is carried over the shoulder as any knocked out body", () => {
    const hips = (carried: boolean): number => {
      const r = buildHeroine(scene, materials, `carried-${carried}`);
      for (let i = 0; i < 20; i++) frame(r);
      if (carried) startStagger(r, MELEE_KNOCKDOWN);
      for (let t = 0; t < 3; t += DT) frame(r, t > 1.5);
      for (let t = 0; t < 1.5; t += DT) {
        animateRig(r, 0, DT, 0, { guard: 0 });
        poseBodyFromClips(r, 0, DT, 0);
        animateKnockout(r, DT, true, { x: 0.2, y: 1.45, z: 0 });
        poseKnockdown(r);
      }
      return at(r, r.body).y;
    };
    // Over the shoulder the hips are where they are without a knockdown before.
    expect(Math.abs(hips(true) - hips(false))).toBeLessThan(0.05);
  });
});
