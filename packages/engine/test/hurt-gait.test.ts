import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { hurtIdleOf, poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { LEG_CLIPS } from "../src/renderer/clips/leg-clips.generated";
import { legWeights, poseLegsFromClips, sampleLegs } from "../src/renderer/clips/leg-pose";

/*
 * ADR-0090 point 14: a hurt figure limps ahead and back with the Male Injured Pack's walk and
 * run, as far as it is hurt, and stands bent over the wound; sideways it steps as ever.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, speed: number, z: number): void => {
  animateRig(r, speed, DT);
  poseLegsFromClips(r, { x: 0, z }, speed, DT, 0);
  poseBodyFromClips(r, speed, DT, 0);
};
const joints = (r: CharacterRig): number[] => [r.body, r.head, r.armL, r.legL, r.kneeL, r.legR, r.kneeR].flatMap((n) => (n.rotationQuaternion ?? n.rotation.toQuaternion()).asArray());
const differs = (a: readonly number[], b: readonly number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

describe("ADR-0090 point 14: the injured walk and stance", () => {
  it("the mix: ahead and back the hurt clips as far as hurt, sideways the plain ones", () => {
    const share = (mix: ReturnType<typeof legWeights>, clip: object) => mix.filter(([c]) => c === clip).reduce((a, [, w]) => a + w, 0);
    expect(share(legWeights(0, 0, 0, false, 1), LEG_CLIPS.walkHurt)).toBeCloseTo(1, 6);
    // G-1594: the legs limp twice as far as hurt, wholly from half (about a third of health left).
    expect(share(legWeights(0, 0, 0, false, 0.25), LEG_CLIPS.walkHurt)).toBeCloseTo(0.5, 6);
    expect(share(legWeights(0, 1, 0, false, 0.5), LEG_CLIPS.runHurt)).toBeCloseTo(1, 6);
    expect(share(legWeights(Math.PI, 1, 0, false, 1), LEG_CLIPS.runBackHurt)).toBeCloseTo(1, 6);
    expect(share(legWeights(Math.PI / 2, 0, 0, false, 1), LEG_CLIPS.walkRight)).toBeCloseTo(1, 6);
    // Unhurt, the mix is as before.
    expect(share(legWeights(0, 0, 0, false, 0), LEG_CLIPS.walkHurt)).toBe(0);
  });

  it("lightly hurt and at a running pace, one ankle lifts plainly less than the other (G-1594)", () => {
    // The ankle's rise over a loop of the mix, the lower foot's over the higher's (1: an even step).
    const evenness = (hurt: number, speed: number): number => {
      const mix = legWeights(0, (speed - 2) / 2, 0, false, hurt);
      const [l, r] = [[] as number[], [] as number[]];
      for (let i = 0; i < 200; i++) {
        const j = sampleLegs(mix, i / 200);
        l.push(j[7]! - j[1]!);
        r.push(j[19]! - j[13]!);
      }
      const rise = (a: number[]) => Math.max(...a) - Math.min(...a);
      return Math.min(rise(l), rise(r)) / Math.max(rise(l), rise(r));
    };
    // The speeds the sim gives at 100%, 40% and 30% of health (hurt 0, 0.29, 0.57).
    expect(evenness(0, 3.5)).toBeGreaterThan(0.8);
    expect(evenness(0.29, 3.2)).toBeLessThan(0.65);
    expect(evenness(0.57, 2.9)).toBeLessThan(0.5);
  });

  it("walking and standing, a hurt figure moves otherwise than an unhurt twin", () => {
    const [hurt, fine] = [buildHeroine(scene, materials, "hurt-a"), buildHeroine(scene, materials, "hurt-a")];
    hurt.hurt = 1;
    let z = 0;
    let walking = 0;
    for (let i = 0; i < 60; i++) {
      z += 1.2 * DT;
      frame(hurt, 1.2, z);
      frame(fine, 1.2, z);
      walking = Math.max(walking, differs(joints(hurt), joints(fine)));
    }
    expect(walking).toBeGreaterThan(0.05);
    let standing = 0;
    for (let i = 0; i < 90; i++) {
      frame(hurt, 0, z);
      frame(fine, 0, z);
      if (i > 60) standing = Math.max(standing, differs(joints(hurt), joints(fine)));
    }
    expect(standing).toBeGreaterThan(0.05);
  });

  it("on the move, hurt, the torso bends as in the injured walk and the left hand holds the wound (G-1594)", () => {
    // The torso's lean forward (degrees) and the left hand in the body's frame (m), each a loop's mean.
    const lean = (q: Quaternion): number => {
      const up = new Vector3(0, 1, 0).applyRotationQuaternion(q);
      return (Math.atan2(up.z, up.y) * 180) / Math.PI;
    };
    const held = (hurt: number, speed: number) => {
      const r = buildHeroine(scene, materials, "hurt-c");
      r.hurt = hurt;
      let [z, bent, n] = [0, 0, 0];
      const hand = new Vector3();
      for (let i = 0; i < 150; i++) {
        z += speed * DT;
        frame(r, speed, z);
        if (i < 60) continue;
        bent += lean(r.body.rotationQuaternion ?? r.body.rotation.toQuaternion());
        r.root.computeWorldMatrix(true);
        for (const node of [r.body, r.armL, r.elbowL, r.wristL]) node.computeWorldMatrix(true);
        hand.addInPlace(Vector3.TransformCoordinates(r.wristL.getAbsolutePosition(), r.body.getWorldMatrix().clone().invert()));
        n++;
      }
      return { bent: bent / n, hand: hand.scale(1 / n), rig: r };
    };
    // The injured walk's own mean lean (the clip's chest over its frames).
    const clip = BODY_CLIPS.walkHurtBody;
    let own = 0;
    for (let f = 0; f < clip.frames; f++) own += lean(Quaternion.FromArray(clip.chest, f * 4));
    own /= clip.frames;
    // Health 30%: hurt 0.57 at the 2.9 m/s the sim gives it.
    const [hurt, fine, still] = [held(0.57, 2.9), held(0, 2.9), held(1, 0)];
    expect(hurtIdleOf(still.rig)).toBe(BODY_CLIPS.idleHurt);
    expect(fine.bent).toBeLessThan(5);
    expect(hurt.bent - fine.bent).toBeGreaterThan(20);
    expect(Math.abs(hurt.bent - own)).toBeLessThan(8);
    // The hand plainly elsewhere than walking unhurt, and near where it holds the wound standing.
    expect(Vector3.Distance(hurt.hand, fine.hand)).toBeGreaterThan(0.1);
    expect(Vector3.Distance(hurt.hand, still.hand)).toBeLessThan(Vector3.Distance(hurt.hand, fine.hand) / 2);
  });
});
