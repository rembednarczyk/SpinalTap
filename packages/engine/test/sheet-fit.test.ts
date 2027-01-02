import { type AppearanceDescriptor, type EntityId, GARMENT_CATALOG, type ViewDescriptor } from "@seki/core";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { RendererStats, type RendererStatsDeps } from "../src/renderer/renderer-stats";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/** What a figure is made of does not hang on its shading (ADR-0142 C4): the clothes and the skin under them go by the file's normals, not by those its head is lit by. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const VIEWS = [{ kind: "heroine" }, { kind: "npc", preset: "ripperdoc", cast: "mori" }] as unknown as ViewDescriptor[];
const JACKET: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] };

beforeAll(serveModels);
afterEach(disposeModelScenes);

/** The heroine in a jacket and Mori: each of their meshes by its name, its faces and its points. */
const figures = async (sheet: boolean) => {
  const scene = modelScene();
  const camera = { camera: { position: new Vector3(2, 1.6, 2) }, setHeldWeapon: () => undefined, setPlaceholders: () => undefined };
  const views = new CharacterViews({ scene, materials: new ToonMaterials(scene, undefined, null, undefined, true, sheet), shadow: { addCaster: () => undefined, removeCaster: () => undefined } as unknown as MoonShadow, camera: camera as unknown as CameraRig, cameraTarget: () => null, lift: () => 0 });
  const stats = new RendererStats({ characters: views } as unknown as RendererStatsDeps);
  views.setCharacterModels(GAME);
  VIEWS.forEach((v, i) => views.spawn((i + 1) as EntityId, v as Parameters<CharacterViews["spawn"]>[1], { position: { x: i, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 }));
  await vi.waitFor(() => expect(views.modelCounts).toEqual({ dressed: VIEWS.length, loading: 0 }), { timeout: 10_000, interval: 5 });
  views.setAppearance(1 as EntityId, JACKET);
  await vi.waitFor(() => expect(stats.garmentsLoading).toBe(0), { timeout: 10_000, interval: 5 });
  return VIEWS.flatMap((_, i) => stats.wornBy((i + 1) as EntityId)!.model.root.getChildMeshes(false)).filter((m) => m.getTotalVertices() > 0).map((m) => ({ name: m.name, faces: Array.from(m.getIndices()!), at: Array.from(m.getVerticesData("position")!) }));
};

it("fits the clothes and leaves out the skin under them as in the shading before", async () => {
  const [now, before] = [await figures(true), await figures(false)];
  expect(now.map((m) => m.name)).toEqual(before.map((m) => m.name));
  expect(now.some((m) => /jacket/.test(m.name))).toBe(true);
  for (const [i, m] of now.entries()) {
    expect(m.faces.length, m.name).toBe(before[i]!.faces.length);
    expect(m.faces.every((v, k) => v === before[i]!.faces[k]), m.name).toBe(true);
    expect(m.at.every((v, k) => v === before[i]!.at[k]), m.name).toBe(true);
  }
});
