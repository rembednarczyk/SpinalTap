import { type AppearanceDescriptor, MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Quaternion, type TransformNode, Vector3 } from "../src/babylon";
import { distanceNow, readBody } from "../src/renderer/body-now";
import type { CharacterRig } from "../src/renderer/character-rig";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { startStagger, startSwing } from "../src/renderer/characters";
import { FULL_BONES, type FullTurns } from "../src/renderer/clips/full-clip";
import { fullBodyOf, shoulderJoint, trunkTurns } from "../src/renderer/clips/full-body";
import { plantFull } from "../src/renderer/clips/full-lean";
import { EXTRA, aside, clearFull, fullShown, layBack, layFeet } from "../src/renderer/clips/full-pose";
import { rotationOf } from "../src/renderer/clips/pose-lay";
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

it("a roll cut short is no coming up from one: the hips go up into the run's as the roll gives way", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 5 }, 25);
  const hips: number[] = [];
  for (let t = 0; t < 0.75; t += 1 / 30) s.go(d, { speed: 5, with: { crouch: 1, moves: { roll: t } } as Partial<Transform> }, 1);
  for (let i = 0; i < 12; i++) {
    s.go(d, { speed: 5 }, 1);
    hips.push(worldOf(bone(d, "C_Hips")).y);
  }
  s.leave(d);
  // At once until G-2273, which took the head up by 0.6 m in a frame.
  expect(hips[0]).toBeLessThan(0.6);
  hips.slice(1).forEach((y, i) => expect(y - hips[i]!, `picture ${i + 1}`).toBeLessThan(0.18));
  expect(hips[4]).toBeGreaterThan(0.87);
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

it("a hand far off the ground carries nothing, whatever weight its clip has on it", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 1.4 }, 20);
  const wrist = worldOf(bone(d, "R_Hand")).y;
  expect(wrist).toBeGreaterThan(0.6);
  expect(wrist).toBeLessThan(0.9);
  const shown = fullShown(d.rig)!;
  for (let i = 0; i < 5; i++) {
    shown.holds[1] = 1;
    plantFull(d.rig, 1 / 30);
  }
  expect([...shown.spread]).toEqual([0, 0]);
  s.leave(d);
});

const [TIPPED, TURNED] = [Quaternion.FromEulerAngles(0.3, 0.4, -0.2), Quaternion.FromEulerAngles(-0.2, 0.5, 0.3)];
const near = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b))));

it("the chest is told against the pelvis under it", () => {
  const rig = { full: true } as CharacterRig;
  const turns = { turns: FULL_BONES.map((b) => (b === "pelvis" ? TIPPED : b === "upperChest" ? TURNED : new Quaternion())), share: 1 } as unknown as FullTurns;
  layBack(rig, turns, 1);
  const { pelvis, chest } = trunkTurns(rig, Quaternion.Identity());
  expect(near(pelvis, TIPPED)).toBeLessThan(1e-6);
  expect(near(pelvis.multiply(chest), TURNED)).toBeLessThan(1e-6);
});

it("a shoulder goes with the chest as it is turned where no clip has the back", async () => {
  const d = await s.dressed("seki");
  s.go(d, {}, 2);
  clearFull(d.rig);
  d.rig.chest!.rotationQuaternion = TURNED.clone();
  const body = fullBodyOf(d.rig)!;
  const [now, turned, still] = [shoulderJoint(d.rig, body, 0), shoulderJoint(d.rig, body, 0, rotationOf(d.rig.chest!)), shoulderJoint(d.rig, body, 0, Quaternion.Identity())];
  s.leave(d);
  expect(Vector3.Distance(now, turned)).toBeLessThan(1e-9);
  expect(Vector3.Distance(now, still)).toBeGreaterThan(0.03);
});

it("legs read under a tipped pelvis are as far from a point of its frame as with neither tipped", async () => {
  const d = await s.dressed("seki");
  const { rig } = d;
  const [l, r] = [Quaternion.FromEulerAngles(0.5, 0.1, 0.05), Quaternion.FromEulerAngles(-0.4, 0, -0.08)];
  const read = (pelvis: Quaternion | null, told = pelvis): number[] => {
    rig.legL.rotationQuaternion = pelvis ? pelvis.multiply(l) : l.clone();
    rig.legR.rotationQuaternion = pelvis ? pelvis.multiply(r) : r.clone();
    readBody(rig, rig.upper!.bare, 1, 0.5, true, told);
    return [-0.25, -0.1, 0.1, 0.25].flatMap((x) => [0.6, 0.75].map((y) => distanceNow(x < 0 ? 0 : 1, x, y, 0.15)));
  };
  const [bare, tipped, untold] = [read(null), read(TIPPED), read(TIPPED, null)];
  s.leave(d);
  expect(Math.max(...untold.map((v, i) => Math.abs(v - bare[i]!)))).toBeGreaterThan(0.02);
  tipped.forEach((v, i) => expect(v).toBeCloseTo(bare[i]!, 5));
});

it("what is looked at aside lays nothing on the figure and finds nothing laid on it", () => {
  const rig = { full: true } as CharacterRig;
  const turns = { turns: FULL_BONES.map(() => TIPPED), share: 1 } as unknown as FullTurns;
  const looked = (): number => {
    expect(fullShown(rig)).toBeUndefined();
    layBack(rig, turns, 0.5);
    return fullShown(rig)!.w[0]!;
  };
  expect(aside(rig, looked)).toBe(0.5);
  expect(fullShown(rig)).toBeUndefined();
  layBack(rig, turns, 1);
  const was = fullShown(rig);
  expect(aside(rig, looked)).toBe(0.5);
  expect(fullShown(rig)).toBe(was);
  expect(was!.w[0]).toBe(1);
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
