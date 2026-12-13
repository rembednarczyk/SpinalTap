import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type CarAct, type CarPose, type Transform, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { mirrorFrame, sampleBody } from "../src/renderer/clips/body-sample";

/*
 * A patrol car's crew gets in and out by both doors with her clips of the driver's left one (ADR-0116
 * stage 5b2): by the right door (`CarPose.side`) the clip is mirrored over the car's middle, so the
 * figure is where the left door's is with its x turned over, the car heading +Z at the origin.
 */

const SEAT = driverSeat(vehicleSpec("tessen-hover"));
const ID = 1;

/** Where the figure's hips (its body) and its root stand, and which way the root heads, at `t` of `act` by the left door or the right one. */
const poseAt = (act: CarAct, t: number, right: boolean): { body: Vector3; root: Vector3; yaw: number } => {
  const scene = new Scene(new NullEngine());
  const v = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 1.6, -4) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => 2,
    lift: () => 0,
  });
  const seat = { ...SEAT, x: right ? -SEAT.x : SEAT.x };
  const car: CarPose = { act, t, yaw: 0, seat, floor: 0, ...(right ? { side: "right" as const } : {}) };
  const at: Transform = { position: { x: seat.x, y: 0, z: seat.z }, yaw: 0, pitch: 0, speed: 0, car };
  v.spawn(ID, { kind: "heroine" } as CharacterDescriptor, at);
  v.move(ID, at);
  v.update(1 / 30);
  const node = (name: string) => scene.getTransformNodeByName(name) ?? scene.getMeshByName(name);
  const root = node(`e${ID}`)!;
  return { body: node(`e${ID}-body`)!.computeWorldMatrix(true).getTranslation(), root: root.computeWorldMatrix(true).getTranslation(), yaw: root.rotation.y };
};

describe("the clips at the right door, mirrored (ADR-0116 stage 5b2)", () => {
  it("a frame mirrored twice is itself; mirrored, the enter clip's start stands on the other side", () => {
    const f = sampleBody(BODY_CLIPS.carEnter, 1.4, false);
    const g = mirrorFrame(mirrorFrame(f));
    expect([g.hips.x, g.chest.y, g.head.z, ...g.arms, ...g.legs]).toEqual([f.hips.x, f.chest.y, f.head.z, ...f.arms, ...f.legs]);
    const m = mirrorFrame(f);
    expect(m.hips.x).toBe(-f.hips.x);
    // The left arm's rows are the right's turned over.
    expect(m.arms.slice(0, 9)).toEqual(f.arms.slice(9, 18).map((v, i) => (i % 3 === 0 ? -v : v)));
  });

  for (const [act, times] of [
    ["exit", [0, 1.1, 2.2, 3.2]],
    ["enter", [1.4, 2.8, 4.2, 5.45]],
  ] as const) {
    it(`${act}: the figure by the right door is the left door's turned over the car's middle`, () => {
      for (const t of times) {
        const left = poseAt(act, t, false);
        const right = poseAt(act, t, true);
        expect(Math.abs(right.body.x + left.body.x)).toBeLessThan(0.01);
        expect(Math.abs(right.body.z - left.body.z)).toBeLessThan(0.01);
        expect(Math.abs(right.body.y - left.body.y)).toBeLessThan(0.01);
        expect(Math.abs(right.yaw + left.yaw)).toBeLessThan(1e-9);
      }
      // Out of the right door, standing: on the car's right (+X), past its seat.
      if (act === "exit") expect(poseAt(act, 3.2, true).body.x).toBeGreaterThan(-SEAT.x + 0.8);
    });
  }
});
