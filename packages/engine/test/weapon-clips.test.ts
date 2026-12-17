import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { beginReload } from "../src/renderer/reload-motion";
import { LONG_GUN } from "../src/renderer/weapon-mount";

/*
 * Stage B of the Mixamo clips: with a long gun in both hands a figure standing still has the feet
 * of “rifle aiming idle” (apart, the left ahead), and a reload turns the chest and the head to the
 * gun once, one way, as far as “reloading” does at most, then back; a shotgun's run of rounds holds it.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig): void => {
  animateRig(r, 0, DT, 0);
  poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
};
const world = (r: CharacterRig, n: CharacterRig["head"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
/** The knees, left minus right, in the figure's frame (it faces +z). */
const kneesApart = (r: CharacterRig): Vector3 => world(r, r.kneeL).subtract(world(r, r.kneeR));
/** Where the head looks (its +z, where the visor is). */
const look = (r: CharacterRig): Vector3 => Vector3.TransformNormal(Vector3.Forward(), r.head.computeWorldMatrix(true)).normalize();
/** Degrees the head turns from looking along `a` to along `b`, signed (left or right); and how far up or down. */
const sideways = (a: Vector3, b: Vector3): number => {
  const d = Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z);
  return (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI;
};
const tipped = (a: Vector3, b: Vector3): number => (Math.abs(Math.asin(b.y) - Math.asin(a.y)) * 180) / Math.PI;

const seki = (name: string, grip: keyof typeof LONG_GUN | null): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.grip = grip ? LONG_GUN[grip]! : null;
  r.snapDraw = true;
  for (let i = 0; i < 60; i++) frame(r);
  return r;
};

describe("weapon clips (stage B)", () => {
  it("stands with a rifle as in “rifle aiming idle”: the left knee ahead, the feet further apart", () => {
    const pistol = kneesApart(seki("ready-pistol", null));
    const rifle = kneesApart(seki("ready-rifle", "rifle"));
    expect(rifle.z - pistol.z).toBeGreaterThan(0.08);
    expect(Math.abs(rifle.x)).toBeGreaterThan(Math.abs(pistol.x));
  });

  /**
   * Plays a reload of `seconds` (`perRound`: one round of a shotgun's run) on Seki holding `grip`
   * (null: the pistol) beside a twin of the same name standing the same idle without it, for
   * `frames` frames; the head's turn from the twin's per frame (signed degrees) and its tip.
   */
  const reloadTurns = (what: string, grip: keyof typeof LONG_GUN | null, seconds: number, perRound: boolean, frames: number) => {
    const [r, twin] = [seki(`reload-${what}`, grip), seki(`reload-${what}`, grip)];
    beginReload(r, seconds, perRound);
    const turns: number[] = [];
    const tips: number[] = [];
    for (let i = 0; i < frames; i++) {
      frame(r);
      frame(twin);
      turns.push(sideways(look(twin), look(r)));
      tips.push(tipped(look(twin), look(r)));
    }
    return { turns, tips };
  };
  const furthest = (turns: readonly number[]): number => Math.max(...turns.map(Math.abs));
  const mostPerFrame = (turns: readonly number[]): number => Math.max(...turns.slice(1).map((t, i) => Math.abs(t - turns[i]!)));

  it.each([
    ["pistol", null, 1.4],
    ["rifle", "rifle", 2],
  ] as const)("a %s reload turns the head to the gun once, one way, and back", (what, grip, seconds) => {
    const { turns, tips } = reloadTurns(what, grip, seconds, false, Math.round((seconds + 0.5) / DT));
    // The chest turns as far as the clip's at most (37°), the head with it, looking neither up nor down.
    expect(furthest(turns)).toBeGreaterThan(30);
    expect(Math.max(...tips)).toBeLessThan(12);
    // One way: nothing to the other side (the clip's head went -23° then +17°).
    const side = Math.sign(turns[Math.round(turns.length / 3)]!);
    expect(Math.max(...turns.map((t) => -side * t))).toBeLessThan(1);
    // No jerk: the clip's turns went 5-6° a frame.
    expect(mostPerFrame(turns)).toBeLessThan(3);
    expect(Math.abs(turns.at(-1)!)).toBeLessThan(1);
  });

  it("a shotgun's run of rounds holds the turn at its furthest, as far as a rifle's, and turns back after", () => {
    const rifle = furthest(reloadTurns("rifle-for-shotgun", "rifle", 2, false, 60).turns);
    const { turns } = reloadTurns("shotgun", "shotgun", 3, true, Math.round(4 / DT));
    // Held from 0.8 s to 2.5 s into the run (it eases in and out over 0.7 s), as smoothly as a magazine's.
    const held = turns.slice(Math.round(0.8 / DT), Math.round(2.5 / DT));
    expect(Math.min(...held.map(Math.abs))).toBeGreaterThan(rifle - 1);
    expect(mostPerFrame(turns)).toBeLessThan(3);
    expect(Math.abs(turns.at(-1)!)).toBeLessThan(1);
  });
});
