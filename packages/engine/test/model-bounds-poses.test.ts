import type { ActivityId } from "@seki/core";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { type AbstractMesh, BoundingInfo, LoadAssetContainerAsync, Vector3, loadGltfPlugin } from "../src/babylon";
import { startStagger, startSwing } from "../src/renderer/characters";
import { type Doing, armScene } from "./arm-scene";
import { GAME_MODEL_FILES, disposeModelScenes, modelScene, readModelFile } from "./game-models";

/**
 * A character at the edge of the screen (G-622): whatever it does, the same meshes of it are drawn, and the see-through
 * ones in the same order, as with the boxes Babylon measures itself, each file's by skinning all its vertices.
 */

/** Who in the game wears each file. */
const WEARERS = { "seki.vrm": "seki", "civilian.vrm": "mei", "mori.vrm": "hana", "base-female.vrm": "ume", "ganger.vrm": "tetsu", "kaito.vrm": "kaito", "kurosawa.vrm": "kurosawa" };

const DOING: Record<string, Doing> = {
  standing: {},
  walking: { speed: 1.4 },
  running: { speed: 6 },
  crouching: { with: { crouch: 1 } },
  sitting: { activity: "sit" as ActivityId },
  struck: {},
  striking: {},
  lying: { with: { unconscious: true } },
};

let scene: ReturnType<typeof armScene>;
let camera: FreeCamera;

beforeAll(async () => {
  await loadGltfPlugin();
  scene = armScene();
  await scene.warm();
  camera = new FreeCamera("edge", Vector3.Zero(), scene.stage.scene);
});
afterAll(() => {
  scene.stage.scene.getEngine().dispose();
  disposeModelScenes();
  vi.unstubAllGlobals();
});

it("has a wearer for every file of the game", () => {
  expect(Object.keys(WEARERS).sort()).toEqual(GAME_MODEL_FILES);
});

it.each(Object.entries(WEARERS))("%s: %s is drawn at the edges of the screen as with Babylon's own boxes, whatever it does", async (url, cast) => {
  const file = await LoadAssetContainerAsync(readModelFile(url), modelScene(), { pluginExtension: ".glb" });
  const babylons = new Map(file.meshes.filter((m) => m.skeleton).map((m) => [m.name, m.getBoundingInfo()]));
  const d = await scene.dressed(cast);
  for (const [pose, doing] of Object.entries(DOING)) {
    scene.go(d, {}, 5);
    if (pose === "struck") startStagger(d.rig, 0.5);
    if (pose === "striking") startSwing(d.rig, 0, 0.2, 0.4);
    scene.go(d, doing, pose === "lying" ? 45 : 8);
    const pairs = d.meshes.flatMap((m: AbstractMesh) => {
      const own = babylons.get(m.name.replace(/^e\d+-m-/, ""));
      return own ? [{ m, own: new BoundingInfo(own.minimum, own.maximum, m.computeWorldMatrix(true)) }] : [];
    });
    expect(pairs.length).toBeGreaterThan(10);

    const at = d.rig.root.getAbsolutePosition().add(new Vector3(0, 0.9, 0));
    let [some, none] = [0, 0];
    for (let side = 0; side < 8; side++) {
      const from = at.add(new Vector3(Math.sin((side * Math.PI) / 4) * 4, 0.4, Math.cos((side * Math.PI) / 4) * 4));
      const order = (of: (p: (typeof pairs)[number]) => BoundingInfo) => pairs.map((p) => Vector3.Distance(of(p).boundingSphere.centerWorld, from));
      expect(order((p) => p.m.getBoundingInfo())).toEqual(order((p) => p.own));
      // The figure over each edge of the screen, a step at a time until it is out of it.
      for (const [across, up] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        for (let step = 0; step < 6; step++) {
          const turn = 0.35 + step * 0.1;
          camera.position.copyFrom(from);
          camera.setTarget(at);
          camera.rotation.y += across * turn * 1.6;
          camera.rotation.x += up * turn;
          const planes = Frustum.GetPlanes(camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true)));
          const drawn = pairs.filter((p) => p.m.isInFrustum(planes)).map((p) => p.m.name);
          expect([pose, side, drawn]).toEqual([pose, side, pairs.filter((p) => p.own.isInFrustum(planes, p.m.cullingStrategy)).map((p) => p.m.name)]);
          if (drawn.length > 0) some++;
          if (drawn.length < pairs.length) none++;
        }
      }
    }
    // The steps go over the edge: the figure is in the picture on some and out of it on others.
    expect(Math.min(some, none)).toBeGreaterThan(20);
  }
  scene.leave(d);
});
