import { afterEach, describe, expect, it } from "vitest";
import { FreeCamera, MeshBuilder, RenderTargetTexture, Scene, StandardMaterial, Vector3 } from "../../engine/src/babylon";
import { NullEngine } from "../../engine/test/fixtures/null-engine";
import { runFrames } from "../src/game-stop";

/*
 * G-2180: an error in the middle of a picture drawn off the screen (a shadow map, a reflection) left Babylon with that
 * picture's camera, uniforms, pass and target, and every frame after it was drawn from there. On the real Babylon.
 */

const engines: NullEngine[] = [];
afterEach(() => engines.splice(0).forEach((e) => e.dispose()));

const drawing = () => {
  const engine = new NullEngine();
  engines.push(engine);
  // The scene's uniforms in a buffer, as on WebGL 2; the frames by hand, not by the engine's timer.
  const loops: (() => void)[] = [];
  Object.defineProperty(engine, "supportsUniformBuffers", { value: true });
  Object.assign(engine, { runRenderLoop: (f: () => void) => void loops.push(f), stopRenderLoop: () => {} });
  const scene = new Scene(engine);
  const eye = new FreeCamera("eye", new Vector3(0, 1, -5), scene);
  scene.activeCamera = eye;
  scene.imageProcessingConfiguration.applyByPostProcess = false;
  const box = MeshBuilder.CreateBox("box", {}, scene);
  box.material = new StandardMaterial("m", scene);
  const lamp = new FreeCamera("lamp", new Vector3(0, 9, 0), scene);
  const shadow = new RenderTargetTexture("shadow", 16, scene);
  shadow.activeCamera = lamp;
  shadow.renderList = [box];
  shadow.disableImageProcessing = true;
  scene.customRenderTargets.push(shadow);
  const own = scene.getSceneUniformBuffer();
  const page = { throwing: false, reports: [] as unknown[] };
  shadow.onBeforeRenderObservable.add(() => {
    if (page.throwing) throw new Error("boom");
  });
  /** What the scene stands with between two frames. */
  const state = () => ({
    camera: scene.activeCamera?.name,
    ownUniforms: scene.getSceneUniformBuffer() === own,
    tone: scene.imageProcessingConfiguration.applyByPostProcess,
    pass: engine.currentRenderPassId,
    target: engine._currentRenderTarget,
  });
  const parts = {
    engine, session: { pictureLost: () => {} }, now: () => 0, report: (e: unknown) => void page.reports.push(e), next: () => {}, press: () => {}, ui: null as never, input: null as never, audio: null as never,
  };
  runFrames(() => scene.render(), parts);
  return { page, state, turn: () => loops.forEach((f) => f()) };
};

describe("the picture after an error in the middle of it", () => {
  it("is drawn from her camera again, with the scene's own uniforms, tone, pass and target", () => {
    const { page, state, turn } = drawing();
    turn();
    const before = state();
    expect(before).toMatchObject({ camera: "eye", ownUniforms: true, tone: false, target: null });
    page.throwing = true;
    turn();
    expect(page.reports).toHaveLength(1);
    expect(state()).toEqual(before);
    page.throwing = false;
    turn();
    expect(state()).toEqual(before);
  });
});
