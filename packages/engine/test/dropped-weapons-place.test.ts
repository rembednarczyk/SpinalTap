import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor, Transform } from "@seki/core";
import { describe, expect, it, vi } from "vitest";
import { Scene, TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { setWeaponDrawn } from "../src/renderer/characters";
import { CharacterViews } from "../src/renderer/character-views";
import { noteHit } from "../src/renderer/clips/death-clips";
import { type Box, GROUND, box, boxProbe } from "./box-world";
import { weaponUrl } from "./weapon-files";

/*
 * G-1301, four scenes of the weapon of a dead one: holstered, it is by the holster when the body's chunk is back; a body
 * carried into a hiding place does not take the one that lies where it fell; by the edge of a roof it lies on the roof; let
 * fall before the weapon models were known, it has its model once they are.
 */

const DT = 1 / 30;
const armed = (look: "pistol" | "baton" | "rifle"): AppearanceDescriptor => {
  const slot = look === "pistol" ? "secondary" : look === "baton" ? "melee" : "primary";
  return { weapons: { primary: null, secondary: null, melee: null, [slot]: look, active: slot } as AppearanceDescriptor["weapons"], garments: {}, implants: [] };
};
const at = (x: number, z: number, yaw = 0, y = 0): Transform => ({ position: { x, y, z }, yaw, pitch: 0, speed: 0 });
const dead = (t: Transform): Transform => ({ ...t, unconscious: true, dead: true });

const viewsIn = (boxes: readonly Box[] = [GROUND], ground?: () => number) => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) }, setPlaceholders: () => undefined, weaponMount: new TransformNode("mount", scene) } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    wall: boxProbe(boxes),
    ...(ground ? { ragdolls: { ground } } : {}),
  });
  return { scene, views };
};
const watch = (views: CharacterViews, t: Transform, seconds: number): void => {
  for (let i = 0; i < seconds / DT; i++) {
    views.move(7, t);
    views.update(DT);
  }
};
const spawn = (views: CharacterViews, t: Transform, look: "pistol" | "baton" | "rifle" = "pistol"): void => {
  views.spawn(7, { kind: "enemy", preset: "ganger" }, t);
  views.setAppearance(7, armed(look));
};
/** Killed at `t`, the weapon in hand or in its holster. */
const killed = (views: CharacterViews, t: Transform, drawn: boolean): void => {
  spawn(views, t);
  setWeaponDrawn(views.rigOf(7)!, drawn);
  watch(views, t, 1);
  watch(views, dead(t), 4);
};
const named = (scene: Scene, name: string): TransformNode[] => scene.transformNodes.filter((n) => n.name === name && !n.isDisposed());
const worldAt = (n: TransformNode): Vector3 => {
  for (let p: TransformNode | null = n, up: TransformNode[] = []; p || up.length; p = p && (p.parent as TransformNode | null)) {
    if (p) up.unshift(p);
    else {
      for (const q of up) q.computeWorldMatrix(true);
      up = [];
    }
  }
  return Vector3.TransformCoordinates(Vector3.Zero(), n.getWorldMatrix());
};

describe("the weapon of a dead one (G-1301)", () => {
  it("(a) in its holster at the death, it is in it when the chunk is back; drawn, it lies where it fell", () => {
    const { scene, views } = viewsIn();
    const t = at(2, 1, 0.6);
    killed(views, t, false);
    views.despawn(7, false);
    spawn(views, dead(t));
    watch(views, dead(t), 0.5);
    const hip = named(scene, "e7-hip-pistol");
    expect(hip).toHaveLength(1);
    expect(hip[0]!.isDescendantOf(views.rigOf(7)!.root)).toBe(true);
    expect(hip[0]!.isEnabled()).toBe(true);

    const other = viewsIn();
    killed(other.views, t, true);
    const fell = named(other.scene, "e7-hand-pistol")[0]!;
    const [place, turn] = [fell.position.clone(), fell.rotationQuaternion!.clone()];
    other.views.despawn(7, false);
    expect(fell.isDisposed()).toBe(true);
    spawn(other.views, dead(t));
    const back = named(other.scene, "e7-hand-pistol")[0]!;
    expect(Vector3.Distance(back.position, place)).toBeLessThan(1e-4);
    expect(back.rotationQuaternion!.equalsWithEpsilon(turn, 1e-4)).toBe(true);
  });

  it.each([true, false])("(a) its weapon the simulation's own by now (drawn: %s), the body is back without one", (drawn) => {
    const { scene, views } = viewsIn();
    const t = at(2, 1, 0.6);
    killed(views, t, drawn);
    const shown = (): TransformNode[] => scene.transformNodes.filter((n) => /-pistol$/.test(n.name) && !n.isDisposed() && n.isEnabled());
    expect(shown()).toHaveLength(1);
    views.spawn(40, { kind: "loot", style: "weapon", look: "pistol", holder: 7 } as never, at(2.5, 1));
    const [taken] = shown();
    watch(views, dead(t), 1);
    views.despawn(7, false);
    spawn(views, dead(t));
    watch(views, dead(t), 0.5);
    expect(shown()).toEqual([taken]);
    expect(taken!.isDescendantOf(views.rigOf(7)!.root)).toBe(false);
  });

  it.each([["pistol", "legR", "legL"], ["baton", "legL", "legR"]] as const)("(a) loaded, a %s lies on the ground by the hip it is carried on", (look, own, other) => {
    const { scene, views } = viewsIn();
    spawn(views, dead(at(0, 0, 0.6)), look);
    const rig = views.rigOf(7)!;
    const gun = named(scene, `e7-hand-${look}`)[0]!;
    expect(gun.position.y).toBeLessThan(0.05);
    const off = (n: TransformNode): number => {
      const p = worldAt(n);
      return Math.hypot(p.x - gun.position.x, p.z - gun.position.z);
    };
    expect(off(rig[own])).toBeCloseTo(0.3, 3);
    expect(off(rig[other])).toBeGreaterThan(off(rig[own]) + 0.05);
  });

  it("(a) loaded with a wall by that hip, it lies by the other", () => {
    const { scene, views } = viewsIn();
    spawn(views, dead(at(0, 0)));
    const [free, hip] = [named(scene, "e7-hand-pistol")[0]!.position.clone(), worldAt(views.rigOf(7)!.legR)];
    // Low, a hand thick, between the hip and where the weapon lay: the body is not turned for it.
    const mid = Vector3.Center(free, hip);
    const low = box(mid.x - 0.02, mid.x + 0.02, 0.1, 0.2, mid.z - 0.3, mid.z + 0.3);
    const walled = viewsIn([GROUND, low]);
    spawn(walled.views, dead(at(0, 0)));
    const gun = named(walled.scene, "e7-hand-pistol")[0]!.position;
    expect(Math.sign(gun.x - mid.x)).toBe(-Math.sign(free.x - mid.x));
  });

  it("(b) carried off and hidden, the body leaves the weapon where it fell; asleep with its chunk or cleared, not", () => {
    const { scene, views } = viewsIn();
    views.spawn(1, { kind: "heroine" }, at(-4, 0));
    killed(views, at(2, 1), true);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    const place = gun.position.clone();
    watch(views, dead(at(-4, 0)), 1);
    expect(views.rigOf(7)!.carried).toBeGreaterThan(0.9);
    views.despawn(7, false);
    for (let i = 0; i < 30; i++) views.update(DT);
    expect(gun.isDisposed()).toBe(false);
    expect(Vector3.Distance(gun.position, place)).toBe(0);
    views.clear();
    expect(gun.isDisposed()).toBe(true);
  });

  it("(b) hidden before its weapon is down, the weapon flies on and lands", () => {
    const { scene, views } = viewsIn();
    views.spawn(1, { kind: "heroine" }, at(-4, 0));
    const t = at(2, 1, 0, 14);
    spawn(views, t);
    setWeaponDrawn(views.rigOf(7)!, true);
    watch(views, { ...t, air: -1 }, 1);
    watch(views, dead(t), 0.2);
    watch(views, dead(at(-4, 0)), DT);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    views.despawn(7, false);
    expect(gun.position.y).toBeGreaterThan(10);
    for (let i = 0; i < 60; i++) views.update(DT);
    expect(gun.isDisposed()).toBe(false);
    expect(gun.position.y).toBeCloseTo(0.014, 3);
  });

  it("(b) the weapon left behind goes once it is out of sight", () => {
    const eye = new Vector3(0, 4, -6);
    const scene = new Scene(new NullEngine());
    const views = new CharacterViews({ scene, materials: new ToonMaterials(scene), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: eye } } as unknown as CameraRig, cameraTarget: () => 1, lift: () => 0 });
    views.spawn(1, { kind: "heroine" }, at(-4, 0));
    killed(views, at(2, 1), true);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    watch(views, dead(at(-4, 0)), 1);
    views.despawn(7, true);
    views.update(DT);
    expect(gun.isDisposed()).toBe(false);
    eye.x = 5000;
    views.update(DT);
    expect(gun.isDisposed()).toBe(true);
  });

  it.each([0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6])("(c) killed 0.35 m from the edge of a roof, facing %f, its weapon lies on the roof", (yaw) => {
    const { scene, views } = viewsIn([box(-9, 9, -6, 0, -9, 0.35), box(-50, 50, -7, -6, -50, 50)]);
    killed(views, at(0, 0, yaw), true);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    expect(gun.position.z).toBeLessThan(0.35);
    expect(gun.position.y).toBeCloseTo(0.014, 4);
    expect(Math.hypot(gun.position.x, gun.position.z)).toBeLessThan(1.7);
    // Loaded, it lies on it too.
    const loaded = viewsIn([box(-9, 9, -6, 0, -9, 0.35), box(-50, 50, -7, -6, -50, 50)]);
    spawn(loaded.views, dead(at(0, 0, yaw)));
    expect(named(loaded.scene, "e7-hand-pistol")[0]!.position.z).toBeLessThan(0.35);
  });

  it("(c) loaded with its place over a hole, it lies a tenth of a metre back from it", () => {
    const free = viewsIn();
    spawn(free.views, dead(at(0, 0)));
    const { x, z } = named(free.scene, "e7-hand-pistol")[0]!.position;
    // A hole 6 cm wide: the body lies over it as it did.
    const holed = viewsIn([box(-9, x - 0.03, -6, 0, -9, 9), box(x + 0.03, 9, -6, 0, -9, 9), box(-9, 9, -6, 0, -9, z - 0.03), box(-9, 9, -6, 0, z + 0.03, 9)]);
    spawn(holed.views, dead(at(0, 0)));
    const back = named(holed.scene, "e7-hand-pistol")[0]!.position;
    expect(Math.hypot(back.x - x, back.z - z)).toBeCloseTo(0.1, 2);
  });

  it("(c) from 14 m up it falls to the ground in 1.7 s, no jump down to it, and no further than 1.6 m off along it", () => {
    const { scene, views } = viewsIn();
    const t = at(0, 0, 0, 14);
    spawn(views, t);
    setWeaponDrawn(views.rigOf(7)!, true);
    watch(views, { ...t, air: -1 }, 1);
    noteHit(views.rigOf(7)!, { x: 0, y: 15.2, z: 0.3 }, false);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    let [was, most] = [gun.getAbsolutePosition().y, 0];
    for (let i = 0; i < 54; i++) {
      watch(views, dead(t), DT);
      most = Math.max(most, was - gun.getAbsolutePosition().y);
      was = gun.getAbsolutePosition().y;
    }
    expect(was).toBeCloseTo(0.014, 3);
    expect(most).toBeLessThan(0.65);
    const off = Math.hypot(gun.position.x, gun.position.z);
    expect(off).toBeGreaterThan(1.3);
    expect(off).toBeLessThan(1.61);
  });

  it.each([[0.3, 0.3], [0.4, 0]])("(c) the drawn ground %f m over the feet: the weapon lies %f m over them", (drawn, lies) => {
    const { scene, views } = viewsIn([GROUND], () => drawn);
    killed(views, at(0, 0), true);
    expect(named(scene, "e7-hand-pistol")[0]!.position.y).toBeCloseTo(lies + 0.014, 4);
  });

  it("(c) of one killed in a jump it lies on the ground under it", () => {
    const { scene, views } = viewsIn();
    killed(views, at(0, 0, 0, 1.5), true);
    expect(named(scene, "e7-hand-pistol")[0]!.position.y).toBeCloseTo(0.014, 4);
  });

  it("(d) let fall before the weapon models were known, it takes its model once they are, the simulation's too", async () => {
    const { scene, views } = viewsIn();
    killed(views, at(2, 1), true);
    const gun = named(scene, "e7-hand-pistol")[0]!;
    views.spawn(40, { kind: "loot", style: "weapon", look: "pistol" } as never, at(4, 0));
    const fallen = named(scene, "fallen-weapon-40")[0]!;
    const plain = (n: TransformNode): boolean => n.getChildMeshes(false).some((m) => m.name.endsWith("-box"));
    expect([plain(gun), plain(fallen)]).toEqual([true, true]);
    const place = gun.position.clone();
    views.setWeaponModels({ pistol: weaponUrl("pistol") });
    await vi.waitFor(() => expect([gun, fallen].every((n) => n.getChildMeshes(false).length > 0)).toBe(true), { timeout: 4000 });
    expect([plain(gun), plain(fallen)]).toEqual([false, false]);
    expect(Vector3.Distance(gun.position, place)).toBe(0);
  });
});
