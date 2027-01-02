import type { EntityId } from "@seki/core";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, Color3, FreeCamera, StandardMaterial, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { OUTLINE_COLOR } from "../src/npr/outline";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { SCAN_COLORS, ScanHighlight } from "../src/renderer/scan-highlight";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/** The scanner on a figure of the game in the sheet shading (ADR-0142 C4), which has a line of its own where there was none: the focused one is marked as before it, and the others cost nothing. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const ENEMY = 7;

beforeAll(serveModels);
afterEach(disposeModelScenes);

type Line = readonly [drawn: boolean, width: number];

/** A ganger at the origin, the scanner over it (`ScreenFx.updateScanHighlight`) and what is drawn round it `far` metres off. */
const ganger = async (sheet: boolean) => {
  const scene = modelScene(), seen = new Map<string, number>(), lines = scene.getOutlineRenderer();
  lines.render = (subMesh) => void seen.set(subMesh.getRenderingMesh().name, subMesh.getRenderingMesh().outlineWidth);
  const camera = new FreeCamera("eye", new Vector3(0, 1.5, -4), scene);
  const views = new CharacterViews({ scene, materials: new ToonMaterials(scene, undefined, null, undefined, true, sheet), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig, cameraTarget: () => 1, lift: () => 0 });
  views.setCharacterModels(GAME);
  views.spawn(ENEMY as EntityId, { kind: "enemy", preset: "ganger" }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
  await vi.waitFor(() => expect(views.modelCounts).toEqual({ dressed: 1, loading: 0 }), { timeout: 10_000, interval: 5 });
  const meshes: AbstractMesh[] = [], lit = new ScanHighlight();
  views.scanTargets((_, cls, of) => {
    expect(cls).toBe("hostile");
    meshes.push(...of().filter((m) => m.getTotalVertices() > 0));
  });
  // The renderer hands over what it draws; the sub-mesh's own material is the shader's, not compiled here.
  const plain = new StandardMaterial("plain", scene);
  const drawnFrom = (far: number): ReadonlyMap<string, number> => {
    camera.position.z = -far;
    camera.getViewMatrix(true);
    camera.getProjectionMatrix(true);
    seen.clear();
    for (const m of meshes) {
      m.computeWorldMatrix(true);
      if (!m.renderOutline) continue;
      for (const s of m.subMeshes) {
        vi.spyOn(s, "getMaterial").mockReturnValue(plain);
        lines.render(s, {} as never, false);
      }
    }
    return new Map(seen);
  };
  return {
    meshes,
    drawnFrom,
    scan: (focus: boolean) => lit.mark(meshes, "hostile", focus, 1),
    close: () => lit.release(),
    own: (): ReadonlyMap<string, Line> => new Map(meshes.map((m) => [m.name, [m.renderOutline === true, m.outlineWidth]])),
  };
};

describe("the scanner on a figure in the sheet shading", () => {
  it("draws the outline of the focused one as wide as in the shading before, near and from 12 m, and gives its own lines back", async () => {
    const [now, before] = [await ganger(true), await ganger(false)], own = now.own();
    expect([...own.values()].some(([on]) => on)).toBe(true);
    for (const g of [now, before]) g.scan(true);
    for (const far of [4, 12]) {
      expect(now.drawnFrom(far), `${far} m`).toEqual(before.drawnFrom(far));
      expect(now.drawnFrom(far).size).toBe(now.meshes.length);
      for (const [name, width] of now.drawnFrom(far)) expect(width, name).toBeCloseTo(0.044, 9);
    }
    for (const m of now.meshes) expect([m.renderOverlay, m.outlineColor.equals(Color3.FromHexString(SCAN_COLORS.hostile))]).toEqual([true, true]);
    now.close();
    expect(now.own()).toEqual(own);
    for (const m of now.meshes) expect([m.renderOverlay, m.outlineColor]).toEqual([false, OUTLINE_COLOR]);
  });

  it("leaves those out of focus their own lines, black and gone with the distance, and the one that loses the focus too", async () => {
    const g = await ganger(true), own = g.own(), near = g.drawnFrom(3);
    expect(near.size).toBeGreaterThan(0);
    for (const was of [false, true]) {
      if (was) g.scan(true);
      g.scan(false);
      expect(g.own()).toEqual(own);
      expect(g.drawnFrom(3)).toEqual(near);
      expect(g.drawnFrom(20).size).toBe(0);
      for (const m of g.meshes) expect([m.renderOverlay ?? false, m.outlineColor.equals(OUTLINE_COLOR) || !m.renderOutline]).toEqual([false, true]);
    }
  });
});
