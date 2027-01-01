import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { MetroRider } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { BENCH_FRONT, BENCH_TOP } from "../src/renderer/metro-plan";
import { CAR_ORIGIN, MetroRide, rideCastOf } from "../src/renderer/metro-ride";
import { readModelFile, serveModels } from "./game-models";

/*
 * The riders on the metro's bench wear the game's models (ADR-0117 §6), whose hips are their own:
 * a girl's 0.87 m and a tall man's 1.12 m over the feet, the procedural rig's 0.79 m. Raised by the
 * rig's hips, the girl sat 8 cm over the cushion and the man 33 cm. Their feet stood under the knees,
 * which rested on the cushion: the shins went through the bench and only the shoes showed before it.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
afterEach(() => vi.unstubAllGlobals());

describe("riders on the bench in the game's models", () => {
  it("sit with the model's hip joints a thigh over the cushion and the knees past its edge, short and tall alike", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const camera = new CameraRig(scene, materials, () => false);
    const cam = new Vector3(0, 1.6, -4);
    const activities = new CharacterActivities(scene, materials, () => cam);
    const characters = new CharacterViews({
      scene,
      materials,
      shadow: { addCaster: () => undefined } as unknown as MoonShadow,
      camera,
      cameraTarget: () => null,
      lift: () => 0,
      pose: (id, rig, speed, dt, retarget, clock) => activities.apply(id, rig, speed, dt, retarget, clock),
    });
    characters.setCharacterModels(GAME);
    const ride = new MetroRide({ scene, materials, shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera, cast: rideCastOf(characters, activities) });
    // A student (akane.vrm, 1.5 m) and a docker (tomo.vrm, 1.8 m) on the bench, the model loading after the spawn.
    const cast: MetroRider[] = [
      { archetype: "student", activity: "sit", place: "bench", look: 1 },
      { archetype: "docker", activity: "sit", place: "bench_far", look: 0 },
    ];
    ride.set({ from: "kanal", to: "doki", seconds: 9, cast });
    for (let i = 0; i < 4000 && characters.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(characters.modelCounts.loading).toBe(0);
    for (let i = 0; i < 40; i++) {
      ride.update(1 / 30);
      camera.update(null, 1 / 30);
      characters.update(1 / 30);
    }
    cast.forEach((r, i) => {
      const hip = scene.getTransformNodeByName(`e${-9000 - i}-m-J_Bip_L_UpperLeg`);
      expect(hip, `${r.archetype}: dressed in a model`).toBeTruthy();
      const y = hip!.computeWorldMatrix(true).getTranslation().y - CAR_ORIGIN.y;
      expect(Math.abs(y - (BENCH_TOP + 0.1)), `${r.archetype}: hip joint ${y.toFixed(3)} m over the floor`).toBeLessThan(0.03);
      // The hips on the cushion, the knees past its edge: the shins hang before the bench, not through it.
      const hx = hip!.computeWorldMatrix(true).getTranslation().x - CAR_ORIGIN.x;
      const knee = scene.getTransformNodeByName(`e${-9000 - i}-m-J_Bip_L_LowerLeg`)!.computeWorldMatrix(true).getTranslation().x - CAR_ORIGIN.x;
      expect(hx, `${r.archetype}: hip joint at x ${hx.toFixed(3)}`).toBeGreaterThan(BENCH_FRONT + 0.15);
      // The back rest starts at 1.285: the hip joint at least 5 cm before it, the buttocks against it.
      expect(hx, `${r.archetype}: hip joint at x ${hx.toFixed(3)}`).toBeLessThan(1.235);
      expect(knee, `${r.archetype}: knee joint at x ${knee.toFixed(3)}, the cushion's edge at ${BENCH_FRONT}`).toBeLessThan(BENCH_FRONT - 0.04);
    });
  }, 30_000);
});
