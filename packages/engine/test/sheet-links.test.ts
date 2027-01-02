import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { AssetContainer } from "@babylonjs/core/assetContainer";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { afterAll, describe, expect, it, vi } from "vitest";
import { type BaseTexture, FreeCamera, LoadAssetContainerAsync, MeshBuilder, RawTexture, Scene, type ShaderMaterial, Vector3, loadGltfPlugin } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { SHEET, SHEET_MAP } from "../src/npr/sheet-tones";
import { ToonMaterials } from "../src/npr/toon-material";
import { CrowdViews } from "../src/renderer/crowd-views";
import { convertModelMaterials } from "../src/renderer/model-library";
import { PreviewStage } from "../src/renderer/preview-stage";
import { disposeModelScenes, modelScene, readModelFile } from "./game-models";

/** Who hands what to whom in the sheet shading (ADR-0142 C4, G-2379): the second neon to a figure and to the crowd, the eye it is seen from, the shading to the heroine in the menu, and the maps of shade of a file. */

const SIGNS = [
  { x: 2, y: 1.5, z: 0, color: [1, 0.1, 0.5], power: 9, reach: 9 },
  { x: -3, y: 1.5, z: 0, color: [0.1, 1, 0.9], power: 6, reach: 9 },
] as const;
const AT = { x: 0, y: 0, z: 0 };
/** A street with a pink sign on one side and a teal one on the other, the camera at `z`. */
const street = (z: number, sheet = true) => {
  const scene = new Scene(new NullEngine());
  scene.activeCamera = new FreeCamera("eye", new Vector3(0, 1.6, z), scene);
  scene.activeCamera.getViewMatrix(true);
  const materials = new ToonMaterials(scene, NIGHT_RIG, null, { ...TODAY_LOOK, neons: true, figures: true }, true, sheet);
  materials.neon.field!.give("sign", [...SIGNS]);
  materials.neon.update(0.016, AT, 0, Infinity, () => 0);
  return { scene, materials, neon: materials.neon.figures! };
};

describe("the second neon", () => {
  const sideAt = (z: number, sheet = true) => {
    const { neon } = street(z, sheet), who = {};
    neon.follow(who, AT, 0);
    return neon.sideOf(who);
  };
  it("lights a figure of the sheet, and none of the shading from before", () => {
    const side = sideAt(5)!;
    expect(Math.max(side.r, side.g, side.b)).toBeGreaterThan(0.3);
    expect(sideAt(5, false)).toBeNull();
  });

  it("is on the side the camera has it on: seen from behind, on the other", () => {
    expect(sideAt(5)!.lean).toBe(-sideAt(-5)!.lean);
    expect(Math.abs(sideAt(5)!.lean)).toBe(1);
  });

  it("goes to each resident of the crowd with the first", () => {
    const { scene, materials, neon } = street(5);
    const crowd = new CrowdViews({ scene, materials, eye: () => ({ x: 0, z: 5 }), drawDistance: 30, lift: () => 0 });
    crowd.spawn(1, { kind: "crowd", look: 11, umbrella: false }, { position: AT, yaw: 0, pitch: 0, speed: 0 });
    crowd.update(0.016);
    const given: Record<string, number[]> = {};
    neon.crowd.bind({ setArray4: (name: string, v: number[]) => void (given[name] = [...v]) } as never);
    expect(Math.abs(given.crowdNeonSide![0]!)).toBe(1);
    expect(Math.max(...given.crowdNeonSide!.slice(1, 4))).toBeGreaterThan(0.3);
  });
});

describe("the heroine in the menu", () => {
  it("is shaded as she is in the game, at either setting (G-2378)", () => {
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) } as unknown as HTMLCanvasElement;
    const shaded = (sheetShading?: boolean) => {
      const preview = new PreviewStage(new NullEngine(), canvas, { sheetShading });
      preview.warm();
      const scene = (preview as unknown as { scene: Scene }).scene;
      return scene.materials.map((m) => (m as ShaderMaterial).options?.defines.includes(SHEET) ?? false).some(Boolean);
    };
    expect([shaded(), shaded(true), shaded(false)]).toEqual([true, true, false]);
  });
});

describe("the maps of shade", () => {
  afterAll(disposeModelScenes);

  it("painted into a file are read by its material and kept, and freed unread in the shading from before", () => {
    const converted = (sheet: boolean) => {
      const scene = new Scene(new NullEngine()), container = new AssetContainer(scene);
      const texture = () => RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene);
      const file = new PBRMaterial("N00_000_00_Body_00_SKIN (Instance)", scene);
      const [albedo, shade] = [(file.albedoTexture = texture()), (file.ambientTexture = texture())] as [BaseTexture, BaseTexture];
      const mesh = MeshBuilder.CreateBox("body", { size: 1 }, scene);
      mesh.material = file;
      container.meshes.push(mesh);
      container.materials.push(file);
      container.textures.push(albedo, shade);
      convertModelMaterials(container, new ToonMaterials(scene, NIGHT_RIG, null, undefined, true, sheet), "importedCharacter");
      const made = mesh.material as unknown as { options: ShaderMaterial["options"]; _textures: Record<string, BaseTexture> };
      return { kept: [albedo, shade].map((t) => container.textures.includes(t) && scene.textures.includes(t)), map: made.options.defines.includes(SHEET_MAP), read: made._textures.sheetSampler === shade };
    };
    expect(converted(true)).toEqual({ kept: [true, true], map: true, read: true });
    expect(converted(false)).toEqual({ kept: [true, false], map: false, read: false });
  });

  it("made for a head go with its file", async () => {
    await loadGltfPlugin();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const scene = modelScene();
    const container = await LoadAssetContainerAsync(readModelFile("kaito.vrm"), scene, { pluginExtension: ".glb" });
    convertModelMaterials(container, new ToonMaterials(scene), "importedCharacter", false);
    const maps = [...new Set(container.meshes.flatMap((m) => (m.material as unknown as { _textures?: Record<string, BaseTexture> } | null)?._textures?.sheetSampler ?? []))];
    // One for the face and one for the neck, whatever the parts VRoid cuts them in; every part reads its material's.
    expect(maps.map((t) => t.getSize().width).sort()).toEqual([1024, 512]);
    expect(container.textures.filter((t) => t.getSize().width > 0 && maps.includes(t)).length).toBe(2);
    expect(maps.every((t) => scene.textures.includes(t))).toBe(true);
    container.dispose();
    expect(maps.filter((t) => scene.textures.includes(t))).toEqual([]);
    vi.restoreAllMocks();
  });
});
