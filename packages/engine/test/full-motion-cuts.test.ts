import { type AppearanceDescriptor, MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Quaternion, type TransformNode } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { startStagger, startSwing } from "../src/renderer/characters";
import { FULL_BONES, type FullTurns } from "../src/renderer/clips/full-clip";
import { EXTRA, clearFull, fullShown, layFeet } from "../src/renderer/clips/full-pose";
import { armScene, worldOf } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/* What every bone of a clip does when the movement is cut short or goes over another one (G-2252). */

let s: ReturnType<typeof armScene>;
type Dressed = Awaited<ReturnType<ReturnType<typeof armScene>["dressed"]>>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});
const CLAVICLES = [EXTRA.indexOf("clavicleL"), EXTRA.indexOf("clavicleR")] as const;
const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };
const bone = (d: Dressed, name: string): TransformNode => d.rig.root.getDescendants(false).find((n): n is TransformNode => n.name.endsWith(`J_Bip_${name}`))!;

it("a blow on the move turns the chest over her stance as it stands", async () => {
  const d = await s.dressed("seki");
  s.stage.views.setAppearance(d.id, FISTS);
  const doing = { speed: 3.5 };
  s.go(d, doing, 25);
  startSwing(d.rig, 0, 0.16, 0.3, { own: true });
  let most = 0;
  for (let i = 0; i < 13; i++) {
    s.go(d, doing, 1);
    const [l, r] = [worldOf(bone(d, "L_UpperArm")), worldOf(bone(d, "R_UpperArm"))];
    most = Math.max(most, Math.abs(Math.atan2(r.z - l.z, r.x - l.x)));
  }
  s.leave(d);
  // As it is standing, by the clip alone: 57 degrees.
  expect((most * 180) / Math.PI).toBeGreaterThan(75);
});

it("a roll cut short in its middle is no coming up from one: the hips are the run's at once", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 5 }, 25);
  for (let t = 0; t < 0.45; t += 1 / 30) s.go(d, { speed: 5, with: { crouch: 1, moves: { roll: t } } as Partial<Transform> }, 1);
  s.go(d, { speed: 5 }, 1);
  const { y } = worldOf(bone(d, "C_Hips"));
  s.leave(d);
  // Held down as coming up from a whole one: 0.867.
  expect(y).toBeGreaterThan(0.885);
});

it("knocked out as she leans on a hand, it goes with the clip", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, {}, 5);
  startStagger(d.rig, MELEE_KNOCKDOWN);
  s.go(d, {}, Math.round(2.6 * 30));
  const most = Math.max(...fullShown(d.rig)!.spread);
  expect(most).toBeGreaterThan(0.5);
  const wrists: number[] = [];
  for (let i = 0; i < 12; i++) {
    s.go(d, { with: { unconscious: true } }, 1);
    const { w, spread } = fullShown(d.rig)!;
    const shows = Math.max(w[CLAVICLES[0]]!, w[CLAVICLES[1]]!);
    expect(Math.max(...spread) / most, `picture ${i}`).toBeLessThanOrEqual(shows * shows * (3 - 2 * shows) + 1e-6);
    wrists.push(worldOf(bone(d, "R_Hand")).y);
  }
  s.leave(d);
  // Let go of no sooner than on her own: 0.085.
  expect(wrists[7]).toBeGreaterThan(0.093);
});

it("a gait half shown has the hips half as high as its clip, however long it goes on", () => {
  const rig = { full: true } as CharacterRig;
  const turns = { turns: FULL_BONES.map(() => new Quaternion()), share: 1, low: [0, 0], holds: [0, 0] } as unknown as FullTurns;
  for (let i = 0; i < 3; i++) {
    clearFull(rig);
    layFeet(rig, turns, 0.5, 0.04);
    expect(fullShown(rig)!.rise).toBeCloseTo(0.02, 9);
  }
});
