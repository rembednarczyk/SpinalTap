import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, type Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startStagger, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { GUARD_AT, impactOf, strikeClipOf, strikeTime } from "../src/renderer/clips/fist-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { swingEnd } from "../src/renderer/melee-timing";

/*
 * Bare fists from Mixamo clips (ADR-0125 stage 1): the fight stance with the fists up, the jab and
 * the cross landing with the simulation's blow, the guard raising both fists, and a blow taken
 * unguarded jolting the head back as in “Taking Punch”.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, speed = 0, guard = 0): void => {
  animateRig(r, speed, DT, 0, { guard });
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, 0);
  poseBodyFromClips(r, speed, DT, 0);
};

/** A heroine with the melee slot active; `fists` false is a baton's holder (the procedural melee pose). */
const fighter = (name: string, fists: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = true;
  r.fists = fists;
  for (let i = 0; i < 40; i++) frame(r);
  return r;
};

/** Where a node is in the figure's frame (the figure at the origin facing +Z). */
const at = (r: CharacterRig, n: CharacterRig["wristR"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
const fistsAhead = (r: CharacterRig): number => Math.max(at(r, r.wristL).z, at(r, r.wristR).z);
const fistsHigh = (r: CharacterRig): number => Math.min(at(r, r.wristL).y, at(r, r.wristR).y);

describe("bare fists from the clips (ADR-0125)", () => {
  it("stands in the fight stance: the fists come up in front of the chest", () => {
    const fists = fighter("stance", true);
    const plain = fighter("stance-plain", false);
    expect(fistsHigh(fists)).toBeGreaterThan(fistsHigh(plain) + 0.1);
    expect(fistsHigh(fists)).toBeGreaterThan(at(fists, fists.body).y);
  });

  it("times each blow to land at the end of the windup: the clip's fist furthest ahead", () => {
    for (const strike of [0, 2]) {
      const clip = strikeClipOf(strike);
      expect(strikeTime(clip, 0.2, 0.2, 0.3)).toBeCloseTo(impactOf(clip));
      expect(strikeTime(clip, 0, 0.2, 0.3)).toBeLessThan(impactOf(clip));
      expect(strikeTime(clip, swingEnd(0.2, 0.3), 0.2, 0.3)).toBeGreaterThan(impactOf(clip));
    }
    expect(strikeClipOf(0)).toBe(BODY_CLIPS.punch);
    expect(strikeClipOf(2)).toBe(BODY_CLIPS.punchCross);
  });

  it("a jab draws a fist back and throws it out at the blow; the cross throws the rear fist far past the stance", () => {
    const jab = fighter("jab", true);
    startSwing(jab, 0, 0.12, 0.22);
    let back = Infinity;
    let out = -Infinity;
    for (let t = 0; t < 0.4; t += DT) {
      frame(jab);
      back = Math.min(back, fistsAhead(jab));
      out = Math.max(out, fistsAhead(jab));
    }
    expect(out).toBeGreaterThan(back + 0.15);
    const cross = fighter("cross", true);
    const rear = at(cross, cross.wristR).z;
    startSwing(cross, 2, 0.3, 0.45);
    let most = rear;
    for (let t = 0; t < 0.45; t += DT) {
      frame(cross);
      most = Math.max(most, at(cross, cross.wristR).z);
    }
    expect(most).toBeGreaterThan(rear + 0.3);
  });

  it("the guard lifts both fists to the face, higher than the stance", () => {
    const r = fighter("guard", true);
    const stance = fistsHigh(r);
    for (let i = 0; i < 20; i++) frame(r, 0, 1);
    expect(r.guard).toBeGreaterThan(0.9);
    expect(fistsHigh(r)).toBeGreaterThan(stance + 0.05);
    expect(GUARD_AT).toBeGreaterThan(0);
  });

  it("walking, the legs stay the walk's: the stance holds only the upper body", () => {
    const fists = fighter("walk", true);
    const plain = buildHeroine(scene, materials, "walk-plain");
    plain.melee = true;
    for (let i = 0; i < 40; i++) {
      frame(fists, 2);
      animateRig(plain, 2, DT);
      poseLegsFromClips(plain, { x: 0, z: 0 }, 2, DT, 0);
      poseBodyFromClips(plain, 2, DT, 0);
    }
    // The walk's legs, give or take the lean the stance leaves on the next frame's leg clips.
    const off = (a: CharacterRig["legL"], b: CharacterRig["legL"]) => Math.max(...a.rotation.asArray().map((v, i) => Math.abs(v - b.rotation.asArray()[i]!)));
    expect(off(fists.legL, plain.legL)).toBeLessThan(0.05);
    expect(off(fists.kneeR, plain.kneeR)).toBeLessThan(0.05);
  });

  it("off the fight clips (in the air) a swing of the fists does not twist the torso as a baton's does", () => {
    /** Most the body's yaw parts between a figure swinging in the air and its twin not swinging. */
    const twist = (fists: boolean): number => {
      const [a, b] = [fighter(`air-a-${fists}`, fists), fighter(`air-b-${fists}`, fists)];
      const air = (r: CharacterRig) => {
        animateRig(r, 0, DT, 0, {}, { air: 2 });
        poseBodyFromClips(r, 0, DT, 0);
      };
      for (let i = 0; i < 20; i++) [a, b].forEach(air);
      startSwing(a, 2, 0.3, 0.45);
      let most = 0;
      for (let i = 0; i < 20; i++) {
        [a, b].forEach(air);
        most = Math.max(most, Math.abs(a.body.rotation.y - b.body.rotation.y));
      }
      return most;
    };
    expect(twist(false)).toBeGreaterThan(0.1);
    expect(twist(true)).toBeLessThan(0.02);
  });

  it("a blow taken unguarded jolts the head back as in “Taking Punch”, longer than a shot's flinch", () => {
    const head = (r: CharacterRig): number => at(r, r.head).z;
    const hit = (name: string, punched: boolean): number[] => {
      const r = buildHeroine(scene, materials, name);
      for (let i = 0; i < 30; i++) frame(r, 2);
      const z0 = head(r);
      if (punched) startStagger(r, 0.3);
      r.flinch = 1;
      const back: number[] = [];
      for (let i = 0; i < 45; i++) {
        frame(r, 2);
        back.push(z0 - head(r));
      }
      return back;
    };
    const punched = hit("punched", true);
    const shot = hit("shot", false);
    expect(Math.max(...punched)).toBeGreaterThan(Math.max(...shot) + 0.05);
    // Still back after the shot's reaction has long ended (0.43 s).
    expect(punched[24]!).toBeGreaterThan(0.05);
  });
});
