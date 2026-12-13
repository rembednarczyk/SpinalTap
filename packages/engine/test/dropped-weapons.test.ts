import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { WallProbe } from "../src/renderer/body-lay";
import { setWeaponDrawn } from "../src/renderer/characters";
import { CharacterViews } from "../src/renderer/character-views";
import { noteHit } from "../src/renderer/clips/death-clips";
import { HALF_THICK } from "../src/renderer/dropped-weapons";

/*
 * The user 13.12: at a death the weapon in hand leaves the hand and lies on the ground beside the
 * body, instead of staying stiff in the dead hand (dropped-weapons.ts). It falls from where the
 * hand held it, pushed along the hit's way, lands flat (its grip half its thickness over the
 * ground) within 2 m of the body, and goes with the body's view. A body made dead by a load has
 * none in its hand and the weapon beside it. The same death gives the same place.
 */

const DT = 1 / 30;
const GROUND = 0.08;
const AT = { x: 3, y: 0, z: -2 };
const YAW = 0.4;
const AHEAD = { x: Math.sin(YAW), z: Math.cos(YAW) };
const LOOK: AppearanceDescriptor = { weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" }, garments: {}, implants: [] };
const ALIVE: Transform = { position: AT, yaw: YAW, pitch: 0, speed: 0 };
const DEAD: Transform = { ...ALIVE, dead: true };

const viewsOn = (wall?: WallProbe) => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    ragdolls: { ground: () => GROUND },
    ...(wall ? { wall } : {}),
  });
  return { scene, views };
};

const watch = (views: CharacterViews, t: Transform, seconds: number): void => {
  for (let i = 0; i < seconds / DT; i++) {
    views.move(7, t);
    views.update(DT);
  }
};

/** The pistol's holder, wherever it is (`<name>-<place>-<look>`, loadout.ts). */
const pistolOf = (scene: Scene): TransformNode | undefined => scene.transformNodes.find((n) => n.name === "e7-hand-pistol" && !n.isDisposed());

/** An armed ganger with the pistol drawn, killed (`hit`: the last hit landed there first); `seconds` after the death. */
const killed = (hit: { x: number; y: number; z: number } | null, seconds: number, wall?: WallProbe) => {
  const { scene, views } = viewsOn(wall);
  views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
  views.setAppearance(7, LOOK);
  const rig = views.rigOf(7)!;
  setWeaponDrawn(rig, true);
  watch(views, ALIVE, 1);
  const inHand = pistolOf(scene)!;
  expect(inHand.isDescendantOf(rig.root), "drawn: in the hand").toBe(true);
  if (hit) noteHit(rig, hit, false);
  watch(views, DEAD, seconds);
  return { scene, views, rig, gun: pistolOf(scene)! };
};

const apart = (n: TransformNode, p: { x: number; z: number }): number => Math.hypot(n.position.x - p.x, n.position.z - p.z);
/** The holder's side (its X) in the world: up or down when the weapon lies flat on its side. */
const sideOf = (n: TransformNode): Vector3 => Vector3.TransformNormal(new Vector3(1, 0, 0), n.computeWorldMatrix(true)).normalize();

describe("the weapon falls from a dead hand (the user 13.12)", () => {
  it("leaves the hand at the death and lies flat on the ground within 2 m of the body, the same for the same death", () => {
    const { rig, gun } = killed(null, 2);
    expect(gun.parent, "off the hand").toBeNull();
    expect(gun.isDescendantOf(rig.root)).toBe(false);
    expect(gun.position.y).toBeCloseTo(GROUND + HALF_THICK.pistol, 5);
    expect(Math.abs(sideOf(gun).y), "flat on its side").toBeGreaterThan(0.999);
    expect(apart(gun, AT)).toBeLessThan(2);
    expect(apart(gun, AT)).toBeGreaterThan(0.2);
    // No copy of it left in the hand or the holster.
    expect(rig.root.getChildTransformNodes(false).some((n) => n.name.includes("pistol"))).toBe(false);
    const again = killed(null, 2).gun;
    expect(again.position.equals(gun.position)).toBe(true);
    expect(again.rotationQuaternion!.equals(gun.rotationQuaternion!)).toBe(true);
  });

  it("goes the hit's way: shot from the front it lies further behind the body", () => {
    const front = { x: AT.x + AHEAD.x * 0.3, y: 1.2, z: AT.z + AHEAD.z * 0.3 };
    const behind = (n: TransformNode) => -((n.position.x - AT.x) * AHEAD.x + (n.position.z - AT.z) * AHEAD.z);
    const shot = killed(front, 2).gun;
    expect(behind(shot) - behind(killed(null, 2).gun)).toBeGreaterThan(0.2);
    expect(apart(shot, AT)).toBeLessThan(2);
  });

  it("is in the air a moment after the death and stops at a wall", () => {
    const { gun } = killed(null, 0.1);
    expect(gun.position.y).toBeGreaterThan(GROUND + HALF_THICK.pistol + 0.05);
    // A wall all round, 5 cm off wherever the weapon is: it comes straight down.
    const held = killed(null, 2, (_o, _dir, max) => (max > 0.05 ? 0.05 : null));
    const free = killed(null, 2);
    expect(apart(held.gun, AT)).toBeLessThan(apart(free.gun, AT));
  });

  it("goes with the body's view", () => {
    const { views, gun } = killed(null, 2);
    views.despawn(7, false);
    expect(gun.isDisposed()).toBe(true);
  });

  it("holstered at the death, it stays in the holster", () => {
    const { scene, views } = viewsOn();
    views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
    views.setAppearance(7, LOOK);
    const rig = views.rigOf(7)!;
    setWeaponDrawn(rig, false);
    watch(views, ALIVE, 1);
    watch(views, DEAD, 1);
    expect(scene.transformNodes.find((n) => n.name === "e7-hip-pistol")?.isDescendantOf(rig.root)).toBe(true);
  });

  it("made dead by a load: none in the hand, the weapon flat beside the body", () => {
    const { scene, views } = viewsOn();
    views.spawn(7, { kind: "enemy", preset: "ganger" }, { ...DEAD, unconscious: true });
    views.setAppearance(7, LOOK);
    views.update(DT);
    const rig = views.rigOf(7)!;
    const gun = pistolOf(scene)!;
    expect(gun.isDescendantOf(rig.root)).toBe(false);
    expect(rig.root.getChildTransformNodes(false).some((n) => n.name.includes("pistol"))).toBe(false);
    expect(gun.position.y).toBeCloseTo(GROUND + HALF_THICK.pistol, 5);
    expect(Math.abs(sideOf(gun).y)).toBeGreaterThan(0.999);
    expect(apart(gun, AT)).toBeLessThan(2);
  });
});
