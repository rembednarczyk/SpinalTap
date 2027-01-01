import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { LADDER_TOP_TIME as SIM_LADDER_TOP_TIME, ladderTopAt } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { LADDER_TOP_TIME } from "../src/renderer/clips/ladder-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/*
 * ADR-0127 stage 1: the way out over a ladder's top from “Climbing To Top”. The root goes along the
 * simulation's path (the clip's hips, up and across) and the clip lays the body over it, so the
 * foot that stands on the roof in the clip stands still in the world too.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 60;
/** The Alchemia pavilion's ladder (`content/alchemia/pavilion.ts`): the exit 1.1 m from its line, the roof 4 m up. */
const TOP = 4;
const ACROSS = 1.1;
const LIFT = 0.6;

interface Sample {
  readonly ankleL: Vector3;
  readonly ankleR: Vector3;
  readonly hips: Vector3;
}

/** The ankle at the knee's end (the rig's shin of 0.42 m), in the world. */
const ankle = (knee: CharacterRig["kneeL"]): Vector3 => Vector3.TransformCoordinates(new Vector3(0, -0.42, 0), knee.computeWorldMatrix(true));

/** One frame as the views pose it: the root at `y`, `z` (facing +z), on the ladder with `climb`, the way out `t` seconds in. */
const frame = (r: CharacterRig, y: number, z: number, climb: boolean, t: number | null): Sample => {
  r.root.position.set(0, y, z);
  r.ladderOut = t === null ? null : { kind: "top", t };
  animateRig(r, 0, DT, 0, {}, climb ? { climb: 1.5 } : {});
  poseLegsFromClips(r, { x: 0, z }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
  r.root.computeWorldMatrix(true);
  return { ankleL: ankle(r.kneeL), ankleR: ankle(r.kneeR), hips: r.legL.computeWorldMatrix(true).getTranslation().clone() };
};

/** On the rungs for half a second, the way out as the simulation sends it (60 steps a second), then standing on the roof. */
const play = (name: string): { readonly s: Sample[]; readonly from: number; readonly r: CharacterRig } => {
  const r = buildHeroine(scene, materials, name);
  const s: Sample[] = [];
  for (let i = 0; i < 30; i++) s.push(frame(r, TOP - LIFT, 0, true, null));
  const from = s.length;
  const steps = Math.round(LADDER_TOP_TIME / DT);
  for (let k = 1; k < steps; k++) {
    const { up, across } = ladderTopAt(k * DT);
    s.push(frame(r, TOP - LIFT + LIFT * up, ACROSS * across, true, k * DT));
  }
  for (let i = 0; i < 30; i++) s.push(frame(r, TOP, ACROSS, false, null));
  return { s, from, r };
};

const drift = (s: readonly Sample[], key: "ankleL" | "ankleR", from: number, to: number): number =>
  Math.max(...s.slice(from, to).map((x) => Vector3.Distance(x[key], s[from]![key])));
const mostPerFrame = (s: readonly Sample[], from: number, to: number): number =>
  Math.max(...s.slice(from + 1, to).map((x, i) => Vector3.Distance(x.hips, s[from + i]!.hips)));

describe("the way out over a ladder's top from the clip (ADR-0127)", () => {
  it("plays in the simulation's time", () => {
    expect(LADDER_TOP_TIME).toBe(SIM_LADDER_TOP_TIME);
  });

  it("the foot on the roof stays put from 60% of the clip to its end", () => {
    const { s, from } = play("climber");
    const end = from + Math.round(LADDER_TOP_TIME / DT) - 1;
    const at60 = from + Math.round((0.6 * LADDER_TOP_TIME) / DT);
    // The right foot is down on the roof from 2.8 s of the file (60%), the left steps after it.
    expect(drift(s, "ankleR", at60, end)).toBeLessThan(0.03);
    // On the roof, as high as standing on it after: the clip's bent knees do not lift it (6 cm before).
    expect(Math.abs(s[end - 1]!.ankleR.y - s[s.length - 1]!.ankleR.y)).toBeLessThan(0.02);
  });

  it("comes in over the ladder pose and eases out into standing without the hips jumping", () => {
    const { s, from, r } = play("climber-twin");
    const end = from + Math.round(LADDER_TOP_TIME / DT) - 1;
    // In a frame the hips go no further than the way out's own pace (at most about 1.3 m/s).
    expect(mostPerFrame(s, from - 1, end + 30)).toBeLessThan(0.04);
    // The ladder pose is gone on the roof.
    expect(r.climbBlend).toBeLessThan(0.01);
  });
});
