import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { ROLL_TIME, rollCrouch } from "../src/renderer/clips/roll-clips";

/*
 * ADR-0126: the dodge roll from “falling to roll”. The figure goes over (its chest upside down),
 * lower than a crouch, and comes out of it into the crouch or up into the run without the hips
 * jumping between frames.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
/** The simulation's crouch eases over 0.22 s (`CROUCH_TIME`), into the roll over 0.12 s (`ROLL_DOWN_TIME`). */
const STEP = DT / 0.22;
const ROLL_STEP = DT / 0.12;
const RUN = 3.5;

interface Sample {
  readonly hips: number;
  readonly up: number;
}

/** One frame as the views pose it: the roll's time on the rig, the crouch under it. */
const frame = (r: CharacterRig, crouch: number, speed: number, roll: number | null): Sample => {
  r.roll = roll;
  const c = rollCrouch(crouch, roll);
  animateRig(r, speed, DT, c);
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, c);
  poseBodyFromClips(r, speed, DT, c);
  r.root.computeWorldMatrix(true);
  const hips = r.legL.computeWorldMatrix(true).getTranslation().y;
  const up = Vector3.TransformNormal(Vector3.Up(), r.body.computeWorldMatrix(true)).normalize().y;
  return { hips, up };
};

/**
 * A run of a second, then crouch pressed: with `roll` a roll and after it the crouch held or
 * (`release`) let go at the run's pace; without, the plain crouch. Returns the samples per frame
 * and from which the roll started.
 */
const play = (name: string, roll: boolean, release = false): { readonly s: Sample[]; readonly from: number; readonly r: CharacterRig } => {
  const r = buildHeroine(scene, materials, name);
  const s: Sample[] = [];
  for (let i = 0; i < 30; i++) s.push(frame(r, 0, RUN, null));
  const from = s.length;
  let c = 0;
  if (roll) {
    for (let t = 0; t < ROLL_TIME - 1e-9; t += DT) {
      c = Math.min(1, c + ROLL_STEP);
      s.push(frame(r, c, RUN, t));
    }
  }
  for (let i = 0; i < 45; i++) {
    c = release ? Math.max(0, c - STEP) : Math.min(1, c + STEP);
    s.push(frame(r, c, release ? RUN : 0, null));
  }
  return { s, from, r };
};
const mostPerFrame = (s: readonly Sample[], from: number, to: number): number => Math.max(...s.slice(from + 1, to).map((x, i) => Math.abs(x.hips - s[from + i]!.hips)));

/** The most the hips move in a frame as a figure crouched at the run lets go and runs on (the crouch's rise). */
const rise = (name: string): number => {
  const r = buildHeroine(scene, materials, name);
  const s: Sample[] = [];
  for (let i = 0; i < 30; i++) frame(r, Math.min(1, i * STEP), RUN, null);
  for (let i = 0; i < 45; i++) s.push(frame(r, Math.max(0, 1 - (i + 1) * STEP), RUN, null));
  return mostPerFrame(s, 0, s.length);
};

describe("the dodge roll from the clip (ADR-0126)", () => {
  it("goes over, lower than a crouch, and ends in the crouch held", () => {
    const { s, from } = play("roller", true);
    const plain = play("roller-twin", false).s;
    const rolled = s.slice(from, from + Math.round(ROLL_TIME / DT));
    // Upside down half way: the chest points to the ground.
    expect(Math.min(...rolled.map((x) => x.up))).toBeLessThan(-0.5);
    expect(Math.min(...rolled.map((x) => x.hips))).toBeLessThan(plain.at(-1)!.hips - 0.2);
    expect(Math.abs(s.at(-1)!.hips - plain.at(-1)!.hips)).toBeLessThan(0.02);
    expect(s.at(-1)!.up).toBeGreaterThan(0.9);
  });

  it("the hips do not jump into it, out into the crouch or up into the run", () => {
    const end = Math.round(ROLL_TIME / DT);
    for (const release of [false, true]) {
      const { s, from } = play(release ? "roller-up" : "roller-down", true, release);
      // Into the roll, and out of it to the crouch held or to the start of the rise.
      expect(mostPerFrame(s, from - 2, from + 4)).toBeLessThan(0.11);
      expect(mostPerFrame(s, from + end - 9, from + end + (release ? 2 : 45))).toBeLessThan(0.11);
    }
    // The rise from the roll is the crouch's rise at the run, and it ends running as the run does.
    const { s, from } = play("roller-run", true, true);
    const twin = rise("roller-rise-twin");
    expect(mostPerFrame(s, from + end, s.length)).toBeLessThan(twin + 0.01);
    expect(Math.abs(s.at(-1)!.hips - play("roller-run-twin", false, true).s.at(-1)!.hips)).toBeLessThan(0.02);
  });
});
