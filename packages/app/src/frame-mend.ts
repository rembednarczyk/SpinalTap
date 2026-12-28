import type { Stage } from "@seki/engine";

type Engine = Pick<Stage["engine"], "scenes" | "currentRenderPassId" | "restoreDefaultFramebuffer">;

/**
 * The renderer as it was before a frame that threw (G-2180). Babylon draws a shadow map or a reflection by lending the
 * scene another camera, other uniforms and no tone mapping, and gives them back after the draw, with no `finally`: an
 * error in there left the game drawn from the lamp's place for good. `keep` before each frame, `mend` after one that threw.
 */
export const pictureKeeper = (engine: Engine): { keep(): void; mend(): void } => {
  let back: (() => void)[] = [];
  return {
    keep: () => {
      const pass = engine.currentRenderPassId;
      back = engine.scenes.map((scene) => {
        const [camera, uniforms, tone] = [scene.activeCamera, scene.getSceneUniformBuffer(), scene.imageProcessingConfiguration.applyByPostProcess];
        return () => {
          scene.activeCamera = camera;
          scene.setSceneUniformBuffer(uniforms);
          scene.imageProcessingConfiguration.applyByPostProcess = tone;
        };
      });
      back.push(() => void (engine.currentRenderPassId = pass));
    },
    mend: () => {
      engine.restoreDefaultFramebuffer();
      for (const put of back) put();
    },
  };
};
