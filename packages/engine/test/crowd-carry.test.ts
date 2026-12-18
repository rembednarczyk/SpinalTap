import { describe, expect, it } from "vitest";
import { activityJoints } from "../src/renderer/activity-poses";
import { freshPuppet, gaitJoints, puppetPose, setPuppetActivity, stepPuppet } from "../src/renderer/crowd-pose";
import { puppetDims } from "../src/renderer/crowd-puppet";

/*
 * G-1400 (ADR-0128): a carrier of the far crowd keeps its load walking, as the full characters do.
 * Its arms hold the carry's pose, its legs walk the gait, standing or walking; the other
 * activities still blend out into the walk.
 */

const DT = 1 / 30;
const d = puppetDims(1.7, 1);

describe("a carrier of the far crowd (G-1400)", () => {
  it.each(["carry_bag", "carry_box"] as const)("%s: walking, the arms hold the load and the legs walk", (activity) => {
    const s = freshPuppet();
    setPuppetActivity(s, activity);
    for (let i = 0; i < 30; i++) stepPuppet(s, 0, 0, DT);
    const arms = activityJoints(activity, 0);
    for (let i = 0; i < 60; i++) stepPuppet(s, 1.2, 0, DT);
    const pose = puppetPose(s, 1.2, d, false);
    expect(pose.armLX).toBeCloseTo(arms.armLX, 5);
    expect(pose.elbowR).toBeCloseTo(arms.elbowR, 5);
    const gait = gaitJoints(s.phase, 1.2);
    expect(pose.legLX).toBeCloseTo(gait.legLX, 5);
    expect(pose.kneeR).toBeCloseTo(gait.kneeR, 5);
  });

  it("any other activity still blends out into the walk", () => {
    const s = freshPuppet();
    setPuppetActivity(s, "phone");
    for (let i = 0; i < 30; i++) stepPuppet(s, 0, 0, DT);
    for (let i = 0; i < 60; i++) stepPuppet(s, 1.2, 0, DT);
    const pose = puppetPose(s, 1.2, d, false);
    expect(pose.armLX).toBeCloseTo(gaitJoints(s.phase, 1.2).armLX, 5);
  });
});
