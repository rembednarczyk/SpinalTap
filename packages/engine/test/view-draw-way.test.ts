import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform, WeaponLook } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { STOWED, stowedAt, turnedAt, viewmodelPose } from "../src/camera/viewmodel-poses";
import { ToonMaterials } from "../src/npr/toon-material";

/*
 * ADR-0132 E14j: seen through her eyes the blade and the baton come up from under the frame and go down the same way, no
 * step of the blade over 15 % of the frame, and the hand comes with the blade, not a quarter of a second after it.
 */

const DT = 1 / 60;
const STILL: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
/** The top of each from the grip in the viewmodel, and the top of the fist. */
const TIP: Readonly<Partial<Record<WeaponLook, Vector3>>> = { blade: new Vector3(0, 0.628, -0.323), baton: new Vector3(0, 0.42, 0) };
const FIST = new Vector3(0, 0.045, 0);

/** How high the tip and the fist are at each step of a draw (shares of the frame from its bottom edge), and then of putting away. */
const draw = (look: WeaponLook) => {
  const scene = new Scene(new NullEngine({ renderWidth: 1280, renderHeight: 720, textureSize: 256, deterministicLockstep: false, lockstepMaxSteps: 1 }));
  const rig = new CameraRig(scene, new ToonMaterials(scene), () => false);
  rig.setMode("FPP");
  rig.setHeldWeapon(look);
  rig.setWeaponDrawn(false, true);
  rig.update(STILL, DT);
  const vm = (rig as unknown as { viewmodel: TransformNode }).viewmodel;
  const high = (p: Vector3): number => {
    rig.camera.computeWorldMatrix();
    (vm.parent as TransformNode).computeWorldMatrix(true);
    const at = Vector3.TransformCoordinates(Vector3.TransformCoordinates(p, vm.computeWorldMatrix(true)), rig.camera.getViewMatrix());
    return at.z < 0.03 ? -1 : (at.y / (at.z * Math.tan(rig.camera.fov / 2)) + 1) / 2;
  };
  const run = (drawn: boolean) => {
    rig.setWeaponDrawn(drawn);
    return Array.from({ length: 22 }, () => {
      rig.update(STILL, DT);
      return { shown: vm.isEnabled(false), tip: high(TIP[look]!), fist: high(FIST), roll: vm.rotation.z, tilt: vm.rotation.x };
    });
  };
  return { up: run(true), down: run(false) };
};

describe("a blade and a baton drawn in her eyes (ADR-0132 E14j)", () => {
  it.each(["blade", "baton"] as const)("%s: comes up from under the frame, no step over 15 % of it, and goes down the same way", (look) => {
    const { up, down } = draw(look);
    expect(Math.min(up[0]!.tip, up[0]!.fist)).toBeLessThan(0);
    for (const way of [up, down]) {
      const seen = way.map(({ tip }) => Math.min(1, Math.max(0, tip)));
      const steps = seen.slice(1).map((y, i) => Math.abs(y - seen[i]!));
      expect(Math.max(...steps)).toBeLessThan(0.15);
    }
    expect(up.at(-1)!.tip).toBeGreaterThan(0.8);
    expect(down.at(-1)!.shown).toBe(false);
    // The same way back: the step `k` of the one is the step `k` from the end of the other.
    for (const k of [3, 8, 13]) expect(down[k]!.tip).toBeCloseTo(up[19 - k]!.tip, 5);
  });

  it("the hand that draws the blade is in the frame 0.15 s in, and not before the blade is", () => {
    const { up } = draw("blade");
    const first = up.findIndex(({ fist }) => fist > 0) + 1;
    expect(first).toBeGreaterThan(up.findIndex(({ tip }) => tip > 0) + 1);
    expect(first * DT).toBeGreaterThan(0.1);
    expect(first * DT).toBeLessThanOrEqual(0.17);
  });

  it("the blade turns upright at a slower pace than the hand comes up", () => {
    const { stowed } = viewmodelPose("blade");
    expect(stowedAt(stowed!, 0.5)).toBeCloseTo(0.5 ** 1.8, 6);
    expect(turnedAt(stowed!, 0.5)).toBeCloseTo(0.5 ** 1.3, 6);
    const { up } = draw("blade");
    // 10 steps of 21 in: what is left of the tip (2.1 rad).
    expect(up[9]!.tilt).toBeCloseTo((11 / 21) ** 1.3 * 2.1, 2);
  });

  it("without a pace of its own the turn goes with the way, soft at both ends", () => {
    for (const d of [0, 0.3, 0.5, 0.9, 1]) expect(turnedAt(STOWED, d)).toBeCloseTo(1 - d * d * (3 - 2 * d), 9);
    expect(turnedAt({ ...STOWED, pace: 2 }, 0.5)).toBeCloseTo(0.25, 9);
    // The baton rolls in with its way.
    expect(draw("baton").up[9]!.roll).toBeCloseTo(0.5 * stowedAt(STOWED, 10 / 21), 2);
  });
});
