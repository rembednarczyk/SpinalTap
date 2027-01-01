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

const look = (secondary: "pistol" | null, active: "secondary" | "melee" = "secondary"): AppearanceDescriptor => ({ weapons: { primary: null, secondary, melee: null, active }, garments: {}, implants: [] });
const standing: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

const setup = (target: { id: number | null } = { id: 1 }) => {
  const scene = new Scene(new NullEngine({ renderWidth: 640, renderHeight: 360, textureSize: 256, deterministicLockstep: false, lockstepMaxSteps: 1 }));
  const materials = new ToonMaterials(scene);
  const camera = new CameraRig(scene, materials, () => false);
  const kit = new CharacterKit({ scene, materials, shadow: { addCaster: () => {} } as unknown as MoonShadow, camera, cameraTarget: () => target.id, library: new ModelLibrary(scene, materials) });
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

  it("keeps the arm down when her look comes before the camera takes her (a new game, a load)", () => {
    // The session dresses the player before it attaches the camera: no target yet at `arm`.
    const target: { id: number | null } = { id: null };
    const { kit, rig, settle, viewShown } = setup(target);
    kit.arm(1, rig, "hero", look(null));
    target.id = 1;
    kit.holdInView(1);
    settle();
    expect(viewShown()).toBe(false);
    expect(rig.emptyHand).toBe(true);
    expect(rig.drawn).toBe(0);
  });

  it("raises her bare fists in TPP like anyone's: the melee slot with nothing in it is no empty hand (ADR-0125, 17.12)", () => {
    // Before: the player's rig took the fists for an empty hand, drawn stayed 0 and the fight clips
    // (stance, guard, punches) had no weight on her; only other characters raised their fists.
    const { kit, rig, settle, viewShown } = setup();
    kit.arm(1, rig, "hero", look("pistol", "melee"));
    settle();
    expect(rig.fists).toBe(true);
    expect(rig.emptyHand).toBe(false);
    expect(rig.drawn).toBe(1);
    // In FPP both fists come up in the frame (ADR-0125 etap 3; before it the view held nothing up).
    expect(viewShown()).toBe(true);
  });
});
