import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { WAKE_SCENE } from "@seki/core";
import { CLINIC_MATTRESS_GAP, CLINIC_MATTRESS_TOP } from "@seki/sim";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { buildHeroine } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { RIG_LEG } from "../src/renderer/clips/leg-pose";
import { WAKE_SINK, poseWake, wakeBlur, wakeClipTime, wakeEyeWeight, wakeLift } from "../src/renderer/clips/wake-clip";

/** The clip's hips and a leg joint (0 hip, 1 knee, 2 ankle, 3 toe; +4 the right leg) at `t` s, from where she stands at its end (m, z forward). */
const clip = BODY_CLIPS.standUp;
const at = (t: number) => Math.min(clip.frames - 1, Math.round((t / clip.cycle) * clip.frames));
const hips = (t: number) => clip.hips.slice(at(t) * 3, at(t) * 3 + 3).map((v) => v * RIG_LEG);
const joint = (t: number, j: number) => {
  const h = hips(t);
  return clip.legs.slice(at(t) * 24 + j * 3, at(t) * 24 + j * 3 + 3).map((v, i) => h[i]! + v * RIG_LEG);
};

describe("the first waking's clip (17.12)", () => {
  it("is Stand Up cut where she stands: lying 0.8 m behind on its plane, standing on her spot at its end", () => {
    expect(clip.cycle).toBe(WAKE_SCENE.stand);
    expect(hips(0)[2]!).toBeLessThan(-0.7);
    expect(hips(0)[1]!).toBeLessThan(-0.75);
    expect(Math.hypot(...hips(WAKE_SCENE.stand))).toBeLessThan(0.01);
  });

  it("keeps her heels off the mattress and her seat on it as she sits up", () => {
    const edge = -CLINIC_MATTRESS_GAP;
    const sat = WAKE_SINK.to;
    // Sitting, the ankles stand on the floor before the mattress's end, the hips over it.
    for (const j of [2, 6]) expect(joint(sat, j)[2]!).toBeGreaterThan(edge + 0.1);
    expect(hips(sat)[2]!).toBeLessThan(edge - 0.2);
    // Lying she is raised by the mattress; seated on the floor's plane.
    expect(wakeLift(0)).toBeCloseTo(CLINIC_MATTRESS_TOP, 5);
    expect(wakeLift(WAKE_SCENE.lie + sat)).toBe(0);
  });

  it("lies still first, the blur gone by the time she gets up, the eye back on her own at the end", () => {
    expect(wakeClipTime(WAKE_SCENE.lie)).toBe(0);
    expect(wakeClipTime(WAKE_SCENE.total + 3)).toBe(WAKE_SCENE.stand);
    expect(wakeBlur(0)).toBe(1);
    expect(wakeBlur(WAKE_SCENE.blur)).toBe(0);
    expect(wakeEyeWeight(WAKE_SCENE.total - 1)).toBe(1);
    expect(wakeEyeWeight(WAKE_SCENE.total)).toBe(0);
  });

  it("lays her on her back and stands her up by the scene's time", () => {
    const scene = new Scene(new NullEngine());
    const upright = (t: number): number => {
      const rig = buildHeroine(scene, new ToonMaterials(scene), `wake-${t}`);
      poseWake(rig, t);
      return Vector3.TransformNormal(Vector3.Up(), rig.body.computeWorldMatrix(true)).normalize().y;
    };
    expect(upright(WAKE_SCENE.lie)).toBeLessThan(0.3);
    expect(upright(WAKE_SCENE.total)).toBeGreaterThan(0.95);
  });
});
