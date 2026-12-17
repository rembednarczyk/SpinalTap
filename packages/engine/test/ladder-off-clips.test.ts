import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { LADDER_OFF_TIME as SIM_LADDER_OFF_TIME } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { LADDER_OFF_TIME } from "../src/renderer/clips/ladder-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/*
 * ADR-0127 stage 2: the drop from a ladder let go of high, from “Jumping Down”. The simulation
 * pushes her off and drops her as before; the clip only lays the body over the falling root: the
 * legs coming down under her, upright (its lean into the leap turned back), and nothing left of it
 * once she has landed.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 60;
/** Let go this high over the street (metres), pushed off the wall at 1.6 m/s, falling at the simulation's 20 m/s². */
const HEIGHT = 3;
const PUSH_OFF = 1.6;
const GRAVITY = 20;

interface Sample {
  /** The lower ankle's height over the root (the feet). */
  readonly feet: number;
  /** The hips against the root. */
  readonly hips: Vector3;
  readonly ankleL: Vector3;
  /** How far the rearmost ankle is behind the hips, away from the wall (she faces it, +z). */
  readonly back: number;
  /** How far the head is ahead of the hips, towards the wall. */
  readonly lean: number;
}

const at = (node: CharacterRig["kneeL"], y: number): Vector3 => Vector3.TransformCoordinates(new Vector3(0, y, 0), node.computeWorldMatrix(true));

/** One frame as the views pose it: the root at `y`, `z` (facing +z), with the motion and the drop as sent. */
const frame = (r: CharacterRig, y: number, z: number, motion: { climb?: number; air?: number }, t: number | null): Sample => {
  r.root.position.set(0, y, z);
  r.ladderOut = t === null ? null : { kind: "off", t };
  animateRig(r, 0, DT, 0, {}, motion);
  poseLegsFromClips(r, { x: 0, z }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
  r.root.computeWorldMatrix(true);
  const root = r.root.position;
  const ankleL = at(r.kneeL, -0.42);
  const feet = Math.min(ankleL.y, at(r.kneeR, -0.42).y) - root.y;
  const hips = r.legL.computeWorldMatrix(true).getTranslation();
  const back = hips.z - Math.min(ankleL.z, at(r.kneeR, -0.42).z);
  const lean = r.head.computeWorldMatrix(true).getTranslation().z - hips.z;
  return { feet, hips: hips.subtract(root), ankleL: ankleL.subtract(root), back, lean };
};

/** On the rungs for half a second, let go and fall to the street as the simulation moves her, then a second standing. */
const play = (name: string, drop: boolean): { readonly s: Sample[]; readonly from: number; readonly landed: number; readonly r: CharacterRig } => {
  const r = buildHeroine(scene, materials, name);
  const s: Sample[] = [];
  for (let i = 0; i < 30; i++) s.push(frame(r, HEIGHT, 0, { climb: 1.5 }, null));
  const from = s.length;
  let k = 0;
  for (let t = 0; HEIGHT - (GRAVITY / 2) * t * t > 0; t = ++k * DT) {
    const off = drop && t < LADDER_OFF_TIME - 1e-9 ? t : null;
    s.push(frame(r, HEIGHT - (GRAVITY / 2) * t * t, -PUSH_OFF * t, { air: -GRAVITY * t }, off));
  }
  const landed = s.length;
  for (let i = 0; i < 90; i++) s.push(frame(r, 0, -PUSH_OFF * k * DT, {}, null));
  return { s, from, landed, r };
};

describe("the drop from a ladder from the clip (ADR-0127 stage 2)", () => {
  it("plays in the simulation's time", () => {
    expect(LADDER_OFF_TIME).toBe(SIM_LADDER_OFF_TIME);
  });

  it("in the flight the legs reach down and she stays upright, not leaning into the wall she drops from", () => {
    const drop = play("dropper", true);
    const fall = play("dropper", false);
    // From when it has come in (0.12 s) to its end, both while she is in the air.
    const steps = Math.round(LADDER_OFF_TIME / DT);
    expect(drop.landed - drop.from).toBeGreaterThan(steps);
    const legs: number[] = [];
    const lean: number[] = [];
    for (let k = 8; k < steps; k++) {
      legs.push(fall.s[drop.from + k]!.feet - drop.s[drop.from + k]!.feet);
      lean.push(drop.s[drop.from + k]!.lean);
    }
    // The plain fall tucks the feet 0.27-0.55 m over the root; the drop's legs reach down (0.07-0.08 m).
    expect(Math.min(...legs)).toBeGreaterThan(0.1);
    // The head 0.07-0.12 m ahead of the hips, as on the rungs (0.08 m); the plain fall leans 0.3 m into
    // the wall, and the clip's own lean into its leap 0.45-0.49 m (the screenshot of 17.12: a leap into the wall).
    expect(Math.max(...lean)).toBeLessThan(0.16);
  });

  it("comes in over the ladder pose without the hips jumping and leaves nothing once she has landed", () => {
    const drop = play("dropper", true);
    const fall = play("dropper", false);
    // In a frame the hips move against the falling root no more than a walk's sway.
    const air = drop.s.slice(drop.from - 1, drop.landed);
    expect(Math.max(...air.slice(1).map((x, i) => Vector3.Distance(x.hips, air[i]!.hips)))).toBeLessThan(0.02);
    // No hop up and no leap ahead of the root: the simulation drops her (the clip's hips go 0.33 m up and 0.9 m on).
    air.forEach((x, i) => expect(Vector3.Distance(x.hips, fall.s[drop.from - 1 + i]!.hips)).toBeLessThan(0.05));
    // Half a second after the landing the figure stands as after a plain fall, the ladder pose gone.
    const end = drop.landed + 30;
    expect(Vector3.Distance(drop.s[end]!.hips, fall.s[end]!.hips)).toBeLessThan(0.01);
    expect(Vector3.Distance(drop.s[end]!.ankleL, fall.s[end]!.ankleL)).toBeLessThan(0.01);
    expect(drop.r.climbBlend).toBeLessThan(0.01);
  });
});
