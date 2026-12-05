import type { AppearanceDescriptor, Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterKit } from "../src/renderer/character-kit";
import { easeDrawn } from "../src/renderer/character-poses";
import { buildHeroine } from "../src/renderer/characters";
import { ModelLibrary } from "../src/renderer/model-library";

/**
 * Seki with nothing in her hand (the prologue: the first pistol comes from Kaito, decision of
 * 5.12): no weapon held up in the FPP view and the arm not raised in TPP. With the pistol the
 * view and the arm come back as before.
 */

const look = (secondary: "pistol" | null): AppearanceDescriptor => ({ weapons: { primary: null, secondary, melee: null, active: "secondary" }, garments: {}, implants: [] });
const standing: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

const setup = () => {
  const scene = new Scene(new NullEngine({ renderWidth: 640, renderHeight: 360, textureSize: 256, deterministicLockstep: false, lockstepMaxSteps: 1 }));
  const materials = new ToonMaterials(scene);
  const camera = new CameraRig(scene, materials, () => false);
  const kit = new CharacterKit({ scene, materials, shadow: { addCaster: () => {} } as unknown as MoonShadow, camera, cameraTarget: () => 1, library: new ModelLibrary(scene, materials) });
  const rig = buildHeroine(scene, materials, "hero");
  const settle = () => {
    for (let t = 0; t < 1; t += 0.05) {
      camera.update(standing, 0.05);
      easeDrawn(rig, 0.05);
    }
  };
  const viewShown = () => scene.getMeshByName("vm-hand")!.isEnabled();
  return { kit, rig, settle, viewShown };
};

describe("an empty hand (decision of 5.12)", () => {
  it("holds nothing up in FPP and keeps the arm down in TPP, then draws the pistol once it is there", () => {
    const { kit, rig, settle, viewShown } = setup();
    kit.arm(1, rig, "hero", look(null));
    settle();
    expect(viewShown()).toBe(false);
    expect(rig.emptyHand).toBe(true);
    expect(rig.drawn).toBe(0);
    kit.arm(1, rig, "hero", look("pistol"));
    settle();
    expect(viewShown()).toBe(true);
    expect(rig.emptyHand).toBe(false);
    expect(rig.drawn).toBe(1);
  });

  it("leaves other characters' pose as it was", () => {
    const { kit, rig, settle } = setup();
    kit.arm(2, rig, "other", look(null));
    settle();
    expect(rig.emptyHand).toBe(false);
    expect(rig.drawn).toBe(1);
  });
});
