import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { setWeaponDrawn } from "../src/renderer/characters";
import { CharacterViews } from "../src/renderer/character-views";
import { HALF_THICK } from "../src/renderer/dropped-weapons";

/*
 * ADR-0119 E3 (the user 13.12): the weapon a dead enemy lets fall is an item of the simulation, a
 * `loot` view of style "weapon". The renderer draws it where the simulation laid it: the weapon
 * from the dead hand carried on there (no second one), or, with no body drawn, one lying there at
 * once. It goes when the simulation takes it (picked up), not with the body.
 */

const DT = 1 / 30;
const GROUND = 0.08;
const BODY = { x: 3, y: 0, z: -2 };
const PLACE = { x: 3.6, y: 0, z: -2 };
const LOOK: AppearanceDescriptor = { weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" }, garments: {}, implants: [] };
const ALIVE: Transform = { position: BODY, yaw: 0.4, pitch: 0, speed: 0 };
const DEAD: Transform = { ...ALIVE, dead: true };
const LYING: Transform = { position: PLACE, yaw: 1.1, pitch: 0, speed: 0 };

const viewsOn = () => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    ragdolls: { ground: () => GROUND },
  });
  return { scene, views };
};

const run = (views: CharacterViews, seconds: number): void => {
  for (let i = 0; i < seconds / DT; i++) {
    views.move(7, DEAD);
    views.update(DT);
  }
};

/** Pistols drawn in the scene (holders of the loadout, a holster's hidden one aside, and of the fallen weapons alike). */
const pistols = (scene: Scene): TransformNode[] => scene.transformNodes.filter((n) => !n.isDisposed() && n.isEnabled() && (n.name.endsWith("-pistol") || n.name.startsWith("fallen-weapon")));

describe("a weapon on the ground as the simulation keeps it (ADR-0119 E3)", () => {
  it("is the dead hand's weapon, carried on to the simulation's place, lying flat; one weapon, gone when picked up", () => {
    const { scene, views } = viewsOn();
    views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
    views.setAppearance(7, LOOK);
    const rig = views.rigOf(7)!;
    setWeaponDrawn(rig, true);
    for (let i = 0; i < 30; i++) views.update(DT);
    const inHand = pistols(scene);
    expect(inHand).toHaveLength(1);
    // The death, its unarmed look (the simulation's, a dead enemy's) and the weapon on the ground, in one sync.
    views.move(7, DEAD);
    views.setAppearance(7, { ...LOOK, weapons: { ...LOOK.weapons, secondary: null } });
    views.spawn(20, { kind: "loot", style: "weapon", look: "pistol", best: "common", holder: 7 }, LYING);
    expect(views.has(20)).toBe(true);
    run(views, 1.5);
    const lying = pistols(scene);
    expect(lying).toEqual(inHand);
    const gun = lying[0]!;
    expect(gun.parent).toBeNull();
    expect(gun.position.x).toBeCloseTo(PLACE.x, 5);
    expect(gun.position.z).toBeCloseTo(PLACE.z, 5);
    expect(gun.position.y).toBeCloseTo(GROUND + HALF_THICK.pistol, 5);
    // Picked up: it goes; the body stays.
    views.despawn(20, true);
    expect(gun.isDisposed()).toBe(true);
    expect(views.has(20)).toBe(false);
    expect(views.has(7)).toBe(true);
    expect(pistols(scene)).toHaveLength(0);
  });

  it("knocked out first, then killed: no weapon falls, as the simulation lays none (its bag got it, G-918)", () => {
    const { scene, views } = viewsOn();
    const out: Transform = { ...ALIVE, unconscious: true };
    views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
    views.setAppearance(7, LOOK);
    setWeaponDrawn(views.rigOf(7)!, true);
    for (let i = 0; i < 30; i++) views.update(DT);
    views.move(7, out);
    for (let i = 0; i < 30; i++) views.update(DT);
    expect(pistols(scene)).toHaveLength(1);
    // Its death and its unarmed look in one sync, and no weapon of the simulation's beside it.
    views.move(7, { ...out, dead: true });
    views.setAppearance(7, { ...LOOK, weapons: { ...LOOK.weapons, secondary: null } });
    for (let i = 0; i < 45; i++) {
      views.move(7, { ...out, dead: true });
      views.update(DT);
    }
    expect(pistols(scene)).toHaveLength(0);
  });

  it("with no body drawn (a load, a chunk back) lies at its place at once", () => {
    const { scene, views } = viewsOn();
    views.spawn(20, { kind: "loot", style: "weapon", look: "pistol", best: "common" }, LYING);
    const gun = pistols(scene)[0]!;
    expect(gun.position.x).toBeCloseTo(PLACE.x, 5);
    expect(gun.position.y).toBeCloseTo(GROUND + HALF_THICK.pistol, 5);
    views.update(DT);
    expect(gun.position.z).toBeCloseTo(PLACE.z, 5);
    views.clear();
    expect(gun.isDisposed()).toBe(true);
  });
});
