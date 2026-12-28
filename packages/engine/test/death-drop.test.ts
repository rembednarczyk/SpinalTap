import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { type Box, GROUND, box, boxProbe } from "./box-world";

/*
 * G-481: the simulation keeps the body of one killed in a jump or on a ladder where it died, and the picture left it lying
 * there in the air. It falls to the first ground under it, the street, a roof or a footbridge, as it goes down.
 */

const DT = 1 / 60;
const LIFT = 0.12;
/** The sidewalk's lift, on the street alone (`groundLift`). */
const lift = (_x: number, y: number): number => (Math.abs(y) < 0.3 ? LIFT : 0);

/** Killed `high` over the street, `more` saying how it hung there: the height of the body's root over time, and where the head ends. */
const killed = (high: number, more: Partial<Transform>, boxes: readonly Box[] = [GROUND]) => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift,
    wall: boxProbe(boxes),
  });
  const alive: Transform = { position: { x: 0, y: high, z: 0 }, yaw: 0, pitch: 0, speed: 0, ...more };
  const dead: Transform = { position: alive.position, yaw: 0, pitch: 0, speed: 0, unconscious: true, dead: true };
  const spawned = (t: Transform) => {
    views.spawn(7, { kind: "enemy", preset: "ganger" }, t);
    return views.rigOf(7)!;
  };
  const rig = spawned(alive);
  const run = (t: Transform, seconds: number): number[] =>
    Array.from({ length: Math.round(seconds / DT) }, () => {
      views.move(7, t);
      views.update(DT);
      return rig.root.position.y;
    });
  run(alive, 0.3);
  const down = run(dead, 5);
  rig.root.computeWorldMatrix(true);
  rig.body.computeWorldMatrix(true);
  rig.head.computeWorldMatrix(true);
  const head = rig.head.getAbsolutePosition().y;
  views.despawn(7, false);
  views.clear();
  // A page loaded anew: nothing known of it but where it is.
  const loaded = new CharacterViews({ scene, materials: new ToonMaterials(scene), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig, cameraTarget: () => 1, lift, wall: boxProbe(boxes) });
  loaded.spawn(8, { kind: "enemy", preset: "ganger" }, dead);
  return { down, rests: down.at(-1)!, head, loaded: loaded.rigOf(8)!.root.position.y };
};

describe("killed off the ground (G-481)", () => {
  it("in a jump it comes down to the street as a thing falls, and lies there; loaded, it lies there at once", () => {
    const { down, rests, head, loaded } = killed(2, { air: 1 });
    expect(rests).toBeCloseTo(LIFT, 4);
    expect(loaded).toBeCloseTo(LIFT, 4);
    expect(head).toBeLessThan(0.45);
    // 1.88 m take 0.62 s: no jump at the start or the end, and faster as it goes.
    expect(down[Math.round(0.3 / DT) - 1]).toBeCloseTo(2 - (9.81 * 0.3 * 0.3) / 2, 1);
    expect(down[Math.round(0.55 / DT)]).toBeGreaterThan(0.3);
    expect(down[Math.round(0.66 / DT)]).toBeCloseTo(LIFT, 4);
  });

  it("on a ladder it comes down on the roof or the footbridge under it, not on the street", () => {
    const ladder = { climb: 0.5 } as const;
    expect(killed(7, ladder, [GROUND, box(-5, 5, 0, 4, -5, 5)]).rests).toBeCloseTo(4, 4);
    const bridge = killed(7, ladder, [GROUND, box(-1, 1, 4.8, 5, -9, 9)]);
    expect(bridge.rests).toBeCloseTo(5, 4);
    expect(bridge.loaded).toBeCloseTo(5, 4);
  });

  it("a hand over the ground in a jump it comes down that hand; on a step of 0.17 m it lies on the step", () => {
    const step = (y: number): Box[] => [box(-9, 9, -1, y, -9, 9)];
    expect(killed(1.1, { air: 0.2 }, step(1)).rests).toBeCloseTo(1, 4);
    expect(killed(1.17, {}, step(1)).rests).toBeCloseTo(1.17, 4);
    expect(killed(1.24, {}, step(1)).rests).toBeCloseTo(1, 4);
  });

  it("over no ground known within 60 m it lies where it died", () => {
    expect(killed(70, { air: 1 }).rests).toBeCloseTo(70, 4);
    expect(killed(50, { air: 1 }).rests).toBeCloseTo(LIFT, 4);
  }, 10_000);
});
