import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { eyeHeightAt } from "@seki/sim";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { FADE_BODY_RADIUS, FIGURE_CROUCHED, FIGURE_HEIGHT, bodyFadeTarget, figureHeightAt } from "../src/camera/body-fade";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { readModelFile, serveModels } from "./game-models";

/*
 * Seki's eyes and height on her model (ADR-0097, "Oczy Seki"; G-1095): `seki.vrm` at the manifest's
 * scale (1.04 since 3.12, 1.68 m), dressed on the heroine's rig as the game draws her, standing and
 * crouched. The simulation's eye (`eyeHeightAt`: the shots, what she sees, the first-person camera)
 * is at her model's eyes, and the figure the TPP camera fades (`figureHeightAt`) is as tall as her
 * model. Before: eyes at 1.62 m and a figure of 1.85 m, from the 1.88 m Seki (scale 1.15).
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
/** How far the numbers may be from the model's (m). */
const NEAR = 0.02;

interface Measure {
  /** Between her eyes (the VRM's `J_Adj_*_FaceEye`), over her feet. */
  readonly eyes: number;
  /** The top of her skinned vertices (the hair), over her feet. */
  readonly top: number;
}
const measured = new Map<number, Measure>();

beforeAll(async () => {
  serveModels();
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 1.6, -4) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  });
  views.setCharacterModels(GAME);
  const stand = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
  views.spawn(1, { kind: "heroine" } as CharacterDescriptor, stand);
  for (let i = 0; i < 6000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  const node = (name: string) => scene.getTransformNodeByName(`e1-m-${name}`)!.computeWorldMatrix(true).getTranslation();
  const meshes = scene.meshes.filter((m) => m.name.startsWith("e1-m"));
  for (const crouch of [0, 1]) {
    views.move(1, { ...stand, crouch });
    // Two seconds into the pose: the crouch and the idle have eased in.
    for (let i = 0; i < 60; i++) views.update(1 / 30);
    let top = -Infinity;
    for (const m of meshes) {
      m.skeleton?.prepare(true);
      const pos = m.getPositionData(true, true);
      if (!pos) continue;
      const wm = m.computeWorldMatrix(true);
      for (let i = 0; i < pos.length; i += 3) top = Math.max(top, Vector3.TransformCoordinates(new Vector3(pos[i]!, pos[i + 1]!, pos[i + 2]!), wm).y);
    }
    measured.set(crouch, { eyes: (node("J_Adj_L_FaceEye").y + node("J_Adj_R_FaceEye").y) / 2, top });
  }
}, 120000);
afterAll(() => vi.unstubAllGlobals());

describe("Seki's eyes and height on her model (ADR-0097, G-1095)", () => {
  it("dresses her in her model: some vertices, eyes under the top", () => {
    for (const crouch of [0, 1]) expect(measured.get(crouch)!.eyes).toBeLessThan(measured.get(crouch)!.top);
  });

  it.each([0, 1])("crouch %d: the simulation's eye is at her model's eyes", (crouch) => {
    const m = measured.get(crouch)!;
    expect(Math.abs(eyeHeightAt(crouch) - m.eyes), `eye ${eyeHeightAt(crouch)} m, model's ${m.eyes.toFixed(3)} m`).toBeLessThan(NEAR);
  });

  it.each([0, 1])("crouch %d: the figure the TPP camera fades is as tall as her model", (crouch) => {
    const m = measured.get(crouch)!;
    expect(Math.abs(figureHeightAt(crouch) - m.top), `figure ${figureHeightAt(crouch)} m, model's ${m.top.toFixed(3)} m`).toBeLessThan(NEAR);
  });

  it("does not fade her for a crosshair over her head, the clearance taken from her model's top (G-1095)", () => {
    expect(figureHeightAt(0)).toBe(FIGURE_HEIGHT);
    expect(figureHeightAt(1)).toBe(FIGURE_CROUCHED);
    const ahead = { x: 0, y: 0, z: 1 };
    const feet = { x: 0, y: 0, z: 0 };
    for (const crouch of [0, 1]) {
      const top = measured.get(crouch)!.top;
      // From 3 m behind her (past the near fade), the line level 12 cm over the figure's width round her top.
      const over = { x: 0, y: top + FADE_BODY_RADIUS + 0.12, z: -3 };
      expect(bodyFadeTarget(over, ahead, feet, figureHeightAt(crouch)), `crouch ${crouch} over`).toBe(0);
      // Through her eyes it fades her.
      expect(bodyFadeTarget({ x: 0, y: measured.get(crouch)!.eyes, z: -3 }, ahead, feet, figureHeightAt(crouch)), `crouch ${crouch} eyes`).toBe(1);
    }
  });
});
