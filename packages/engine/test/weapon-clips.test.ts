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
 * gun as in “reloading”, then back.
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
/** Degrees the head turns, left or right, from looking along `a` to along `b`; and how far up or down. */
const turned = (a: Vector3, b: Vector3): number => (Math.abs(Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z)) * 180) / Math.PI;
const tipped = (a: Vector3, b: Vector3): number => (Math.abs(Math.asin(b.y) - Math.asin(a.y)) * 180) / Math.PI;

const seki = (name: string, rifle: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.grip = rifle ? LONG_GUN.rifle! : null;
  r.snapDraw = true;
  for (let i = 0; i < 60; i++) frame(r);
  return r;
};

describe("weapon clips (stage B)", () => {
  it("stands with a rifle as in “rifle aiming idle”: the left knee ahead, the feet further apart", () => {
    const pistol = kneesApart(seki("ready-pistol", false));
    const rifle = kneesApart(seki("ready-rifle", true));
    expect(rifle.z - pistol.z).toBeGreaterThan(0.08);
    expect(Math.abs(rifle.x)).toBeGreaterThan(Math.abs(pistol.x));
  });

  it.each([
    ["pistol", false],
    ["rifle", true],
  ] as const)("a %s reload turns the head to the gun and back", (what, rifle) => {
    // A twin of the same name stands the same idle without reloading.
    const [r, twin] = [seki(`reload-${what}`, rifle), seki(`reload-${what}`, rifle)];
    beginReload(r, 2);
    const turns: number[] = [];
    const tips: number[] = [];
    for (let i = 0; i < 60; i++) {
      frame(r);
      frame(twin);
      turns.push(turned(look(twin), look(r)));
      tips.push(tipped(look(twin), look(r)));
    }
    // The head turns to the gun (the clip's some 30°, with the chest's), looking neither up nor down.
    expect(Math.max(...turns)).toBeGreaterThan(20);
    expect(Math.max(...tips)).toBeLessThan(12);
    for (let i = 0; i < 15; i++) {
      frame(r);
      frame(twin);
    }
    expect(turned(look(twin), look(r))).toBeLessThan(1);
  });
});
