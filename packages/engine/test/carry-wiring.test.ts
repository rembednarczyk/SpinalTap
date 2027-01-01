import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import "@babylonjs/core/Meshes/instancedMesh";
import { type AppearanceDescriptor, type CarAct, type Transform, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Bone, Matrix, Scene, TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { QUALITY_TIERS, type RenderQuality } from "../src/npr/quality";
import { ToonMaterials } from "../src/npr/toon-material";
import { CarryGear } from "../src/renderer/carry-gear";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { buildHeroine } from "../src/renderer/characters";
import { Stowage } from "../src/renderer/stowage";
import { clothBones, clothScene, tube } from "./cloth-figure";
import { nullRenderer } from "./fixtures/null-renderer";

/* Where the belts and holsters (ADR-0132 E14i) are plugged into the game: the quality, a car's wheel, the rig's own hips, the trousers' mesh. */

const armed = (weapons: Partial<AppearanceDescriptor["weapons"]>): AppearanceDescriptor => ({ weapons: { primary: null, secondary: null, melee: null, active: "secondary", ...weapons }, garments: {}, implants: [] });

describe("belts and holsters in the game", () => {
  it("are the plainer ones on the low quality alone", () => {
    const plainer = (quality: RenderQuality): boolean => {
      const { characters, stage } = nullRenderer({}, { quality }) as unknown as { characters: { kit: { loadouts: { gear: { lite: boolean } } } }; stage: { dispose(): void } };
      stage.dispose();
      return characters.kit.loadouts.gear.lite;
    };
    expect(Object.fromEntries((Object.keys(QUALITY_TIERS) as RenderQuality[]).map((q) => [q, plainer(q)]))).toEqual({ low: true, medium: false, high: false });
  });

  it("the blade comes off the back at the wheel and by its horn, and is there again on the way out", () => {
    const scene = new Scene(new NullEngine());
    const views = new CharacterViews({
      scene, materials: new ToonMaterials(scene), shadow: { addCaster: () => undefined } as unknown as MoonShadow,
      camera: { camera: { position: new Vector3(0, 1.6, -4) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
      cameraTarget: () => 1, lift: () => 0,
    });
    const seat = driverSeat(vehicleSpec("sedan"));
    const at = (act: CarAct | null): Transform => ({ position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0, ...(act ? { car: { act, t: 0.1, yaw: 0, seat, floor: 0 } } : {}) });
    views.spawn(1, { kind: "heroine" } as CharacterDescriptor, at(null));
    views.setAppearance(1, armed({ secondary: "pistol", melee: "blade" }));
    const onBack = (act: CarAct | null): boolean => {
      views.move(1, at(act));
      // The second frame shows what the first has set.
      for (let i = 0; i < 2; i++) views.update(1 / 30);
      return scene.transformNodes.find((n) => n.name.includes("-stowedMelee-"))!.isEnabled();
    };
    expect(([null, "drive", "exit", "horn", null] as const).map(onBack)).toEqual([true, false, true, false, true]);
  });

  it("without a model the weapons hang at the rig's own hips, one on each side, and behind it", () => {
    const scene = new Scene(new NullEngine());
    const rig = buildHeroine(scene, new ToonMaterials(scene), "r");
    const { holsterR, holsterL, blade } = new Stowage(rig, "r", scene);
    const hip = rig.gunHip!.position;
    expect(hip.x).toBeGreaterThan(0.1);
    expect(holsterR.position.asArray()).toEqual(hip.asArray());
    expect([holsterL.position.x, holsterL.position.y]).toEqual([-hip.x, hip.y + 0.05]);
    expect(blade.position.z).toBeLessThan(0);
  });
});

describe("the gear on the trousers' mesh", () => {
  const WHO = {};
  /** Trousers of 50 points a row. */
  const figure = (rows: number) => {
    const scene = clothScene();
    const skeleton = clothBones(scene);
    new Bone("J_Bip_C_Chest", skeleton, null, Matrix.Translation(0, 1.15, 0));
    const legs = tube(skeleton, "legs", { from: 0.4, to: 0.4 + (rows - 1) * 0.01, radius: 0.12, columns: 50 });
    legs.setVerticesData(VertexBuffer.UVKind, new Float32Array(legs.getTotalVertices() * 2));
    return { scene, legs, gear: new CarryGear(scene), body: new TransformNode("body", scene) };
  };

  it("takes its colours from a VRoid file's texture with more than 5000 points, from the generator's with 5000", () => {
    for (const [rows, strap] of [[100, [0.18, 0.345]], [101, [0.18, 0.102]]] as const) {
      const { legs, gear, body } = figure(rows);
      const own = legs.getTotalVertices();
      expect(own).toBe(rows * 50);
      gear.wear(WHO, armed({ secondary: "pistol" }), [legs], body);
      // The belt's first point.
      expect(Array.from(legs.getVerticesData(VertexBuffer.UVKind)!.slice(own * 2, own * 2 + 2))).toEqual(strap.map((v) => expect.closeTo(v, 5)));
    }
  });

  it("goes on a mesh of its own alone: a copy drawn of another's would put it on all of them", () => {
    const { legs, gear, body } = figure(100);
    const copy = legs.createInstance("copy");
    copy.metadata = legs.metadata;
    gear.wear(WHO, armed({ secondary: "pistol" }), [copy], body);
    expect(gear.trianglesOf(WHO)).toBe(0);
    gear.wear(WHO, armed({ secondary: "pistol" }), [copy, legs], body);
    expect(gear.trianglesOf(WHO)).toBeGreaterThan(100);
  });
});
