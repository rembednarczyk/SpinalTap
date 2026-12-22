import { afterEach, describe, expect, it, vi } from "vitest";
import { type Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { rewriteGlbJson } from "./glb-json";
import { disposeModelScenes, modelScene, readModelFile } from "./game-models";

/** ADR-0132 E2b: a file of loose parts, every bone at zero, stays out of the game and says why. */

const STAND = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

const viewsOn = (scene: Scene) =>
  new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  });

afterEach(() => {
  disposeModelScenes();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const dress = async (bytes: Uint8Array) => {
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(bytes.slice().buffer) }));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const views = viewsOn(modelScene());
  views.setCharacterModels({ cast: { mori: { url: "mori.vrm" } } });
  views.spawn(1, { kind: "npc", preset: "ripperdoc", cast: "mori" }, STAND);
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  return { views, said: warn.mock.calls.map((c) => String(c[0])).filter((t) => t.startsWith("[models]")) };
};

describe("a character file with its bones at zero", () => {
  it("is refused with a readable warning and the procedural figure stays", async () => {
    const parts = rewriteGlbJson(readModelFile("ganger.vrm"), (json) => {
      for (const n of json.nodes) if (n.name.startsWith("J_")) n.translation = [0, 0, 0];
    });
    const { views, said } = await dress(parts);
    expect(views.modelCounts).toEqual({ dressed: 0, loading: 0 });
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/mori.*bones sit in one point .*file of parts, not a character; keeping the procedural/);
    expect(views.rigOf(1)!.meshes.some((m) => m.isEnabled())).toBe(true);
  });

  it("is worn when the bones have their lengths", async () => {
    const { views, said } = await dress(readModelFile("ganger.vrm"));
    expect(views.modelCounts.dressed).toBe(1);
    expect(said).toEqual([]);
  });
});
