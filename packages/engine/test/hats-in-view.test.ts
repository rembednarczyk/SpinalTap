import type { AppearanceDescriptor, EntityId, GarmentMeshId } from "@seki/core";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { type CharacterModelManifest, toonSourceOf } from "../src/renderer/model-library";
import { ScanHighlight } from "../src/renderer/scan-highlight";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/** What goes on a head, on the characters as the game shows them: scanned, faded, dressed in a variant. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const STAND = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
const PLAYER = 1;

const wearing = (mesh?: GarmentMeshId): AppearanceDescriptor => ({
  weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" },
  garments: mesh ? { head: { attachments: [{ point: "head", mesh }] } } : {},
  implants: [],
});

const stage = () => {
  const scene = modelScene();
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => PLAYER,
    lift: () => 0,
  });
  views.setCharacterModels(GAME);
  return { scene, views };
};

const spawn = async (views: CharacterViews, id: EntityId, view: Parameters<CharacterViews["spawn"]>[1]): Promise<void> => {
  views.spawn(id, view, STAND);
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(views.modelCounts.loading).toBe(0);
};

/** The hair a character draws now. */
const hairOf = (views: CharacterViews, id: EntityId): AbstractMesh[] =>
  views.rigOf(id)!.root.getChildMeshes(false).filter((m) => toonSourceOf(m)?.source.part === "hair" && m.getTotalVertices() > 0 && m.isEnabled());

beforeAll(serveModels);
afterEach(disposeModelScenes);

describe("the scanner on an enemy in a helmet (G-2030)", () => {
  const ENEMY = 7;

  it("lights the hair under it and leaves nothing lit after", async () => {
    const { scene, views } = stage();
    await spawn(views, ENEMY, { kind: "enemy", preset: "ganger" });
    views.setAppearance(ENEMY, wearing());
    const drawnLit = () => scene.meshes.filter((m) => m.renderOverlay || (toonSourceOf(m) !== null && m.renderOutline));
    expect(drawnLit()).toEqual([]);
    const lit = new ScanHighlight();
    /** One frame of the scanner with the enemy in focus, as `ScreenFx` runs it. */
    const scan = () => {
      const keep = new Set<AbstractMesh>();
      views.scanTargets((_, cls, meshesOf) => {
        lit.mark(meshesOf(), cls!, true, 1);
        for (const m of meshesOf()) keep.add(m);
      });
      lit.release(keep);
    };
    const whole = hairOf(views, ENEMY);
    scan();
    // Put on while the scanner is on it.
    views.setAppearance(ENEMY, wearing("helmet"));
    scan();
    const cut = hairOf(views, ENEMY);
    expect(cut.length).toBeGreaterThan(0);
    for (const m of cut) {
      expect(whole).not.toContain(m);
      expect(m.renderOverlay && m.renderOutline).toBe(true);
    }
    // The scanner off, the helmet still on.
    lit.release();
    expect(drawnLit()).toEqual([]);
    scan();
    views.setAppearance(ENEMY, wearing());
    scan();
    expect(hairOf(views, ENEMY)).toEqual(whole);
    for (const m of whole) expect(m.renderOverlay).toBe(true);
    lit.release();
    expect(lit.marked).toBe(0);
    expect(drawnLit()).toEqual([]);
  });
});
