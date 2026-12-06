import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { CarPose, StruckPose } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";

const LIFT = 0.15;

const viewsOn = (scene: Scene) =>
  new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 4, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => LIFT,
  });

describe("death fall on raised ground (G-457)", () => {
  it("lays the body on the terrain where the character died, not at y = 0", () => {
    for (const ground of [3, 0, -2]) {
      const views = viewsOn(new Scene(new NullEngine()));
      views.spawn(7, { kind: "enemy", preset: "ganger" }, { position: { x: 0, y: ground, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
      for (let i = 0; i < 30; i++) views.update(0.1);
      const rig = views.rigOf(7)!;
      const standing = rig.root.position.y;
      expect(standing).toBeCloseTo(ground + LIFT, 3);
      views.despawn(7, true);
      for (let i = 0; i < 10; i++) views.update(0.1);
      // Fully fallen and lying still: the root rests on the ground it stood on (the death clip,
      // ADR-0090, turns the body down with the root upright: no lift for a tipped root).
      expect(rig.root.position.y).toBeCloseTo(standing, 5);
    }
  });
});

describe("killed lying after a car's throw (ADR-0118, verifier of #1427)", () => {
  it("stays down in the throw's last pose where the track ended: no standing up to fall again, then sinks", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const at = { x: 3, y: 1, z: -2 };
    // The old clip's end laid along the track (`strike-run.ts`): the hips at the rest, the seat a clip's carry back.
    const car: CarPose = { act: "thrown", t: 4.8, yaw: 0.4, seat: { x: at.x - 1.5, y: at.y, z: at.z + 0.7 }, floor: at.y };
    const struck: StruckPose = { kind: "wrap", phase: "down", t: 2.4, track: [{ t: 0, at: { ...at, y: at.y + 0.15 } }], hits: [], rest: { at: { ...at, y: at.y + 0.15 }, yaw: 0.4, t: 2.3 }, spin: 0, fatal: true };
    views.spawn(9, { kind: "npc", preset: "civilian", look: 3 }, { position: at, yaw: 0.4, pitch: 0, speed: 0, car, struck });
    for (let i = 0; i < 10; i++) views.update(1 / 30);
    const rig = views.rigOf(9)!;
    const where = (n: typeof rig.head): Vector3 => {
      rig.root.computeWorldMatrix(true);
      return n.computeWorldMatrix(true).getTranslation().clone();
    };
    const head = where(rig.head);
    const hips = where(rig.body);
    expect(head.y - at.y).toBeLessThan(0.5);
    views.despawn(9, true);
    let highest = -Infinity;
    let farthest = 0;
    for (let i = 0; i < 6 * 30; i++) {
      views.update(1 / 30);
      highest = Math.max(highest, where(rig.head).y);
      farthest = Math.max(farthest, Vector3.Distance(where(rig.body), hips));
    }
    // Lying still: the head never rises (the death clip from its first, standing frame would bring it up 1.5 m).
    expect(highest - head.y).toBeLessThan(0.05);
    expect(farthest).toBeLessThan(0.05);
    // At the end it sinks out of view as every death does, and goes.
    for (let i = 0; i < 3 * 30; i++) views.update(1 / 30);
    expect(rig.root.isDisposed()).toBe(true);
  });
});

describe("death fall from a crouch (G-512)", () => {
  it("brings the knees in from the crouch's spread, lying like a body that died standing", () => {
    /** The knees' distance apart once fallen, after dying in `crouch`. */
    const kneesApart = (crouch: number): number => {
      const views = viewsOn(new Scene(new NullEngine()));
      views.spawn(7, { kind: "enemy", preset: "ganger" }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0, crouch });
      for (let i = 0; i < 30; i++) views.update(0.1);
      const rig = views.rigOf(7)!;
      if (crouch > 0) expect(Math.abs(rig.legL.rotation.z)).toBeGreaterThan(0.05);
      views.despawn(7, true);
      for (let i = 0; i < 30; i++) views.update(0.1);
      const at = (n: typeof rig.kneeL) => n.computeWorldMatrix(true).getTranslation().clone();
      rig.root.computeWorldMatrix(true);
      return Vector3.Distance(at(rig.kneeL), at(rig.kneeR));
    };
    const standing = kneesApart(0);
    for (const crouch of [1, 0.5]) expect(Math.abs(kneesApart(crouch) - standing), `crouch ${crouch}`).toBeLessThan(0.02);
  });
});
