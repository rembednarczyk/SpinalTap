import { type BaseTexture, Matrix, ProceduralTexture, type Scene, ShaderStore, Vector3 } from "../babylon";
import { MIST_MOST, NEON_AIR_SAMPLER, NEON_SCATTER_GLSL } from "./neon-air";
import { MIST_TILES, mistTilesFragment } from "./mist-tiles";
import { WET_MIRROR } from "./wet-mirror";

interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * Draws the tiles of `mist-tiles.ts` before the scene is, every frame there is mist in, and says whose eye they are of. Until
 * its program is there `eye.w` stays 0, and the surfaces read the grid on their own way. So they do in the scene's other targets:
 * the wet street's probe is told the camera's place as its eye's, but its pixels are not the picture's.
 */
export class MistTilesPass {
  readonly texture: ProceduralTexture;

  constructor(scene: Scene, mist: BaseTexture, air: Vec4, wet: boolean, eye: Vec4, pixel: Vec4) {
    ShaderStore.ShadersStore["sekiMistTilesFragmentShader"] = mistTilesFragment(NEON_SCATTER_GLSL, MIST_MOST);
    const t = new ProceduralTexture("neon-tiles", { width: MIST_TILES.across, height: MIST_TILES.up * MIST_TILES.deep }, "sekiMistTiles", scene, null, false);
    this.texture = t;
    // Two pixels side by side may read two tiles: a reading drawn out from the one to the other took in all those between, a line of wrong light round every edge.
    t.anisotropicFilteringLevel = 1;
    if (wet) t.defines = `#define ${WET_MIRROR}\n`;
    t.setTexture(NEON_AIR_SAMPLER, mist);
    // All of them now: the program is made for the names it was given before its first frame.
    const lens = { x: 1, y: 1, z: 0, w: 0 };
    t.setVector4("neonAir", air).setVector4("lens", lens).setMatrix("toWorld", Matrix.Identity()).setVector3("cameraPosition", Vector3.Zero());
    let drawn = 0;
    scene.onBeforeRenderTargetsRenderObservable.add(() => {
      drawn = eye.w;
      eye.w = 0;
    });
    scene.onAfterRenderTargetsRenderObservable.add(() => void (eye.w = drawn));
    const engine = scene.getEngine();
    t.onBeforeGenerationObservable.add(() => {
      const camera = scene.activeCamera;
      if (!camera) return;
      const { m } = camera.getProjectionMatrix();
      Object.assign(lens, { x: m[0]!, y: m[5]!, z: m[8]!, w: m[9]! });
      t.setMatrix("toWorld", camera.getWorldMatrix());
      const at = camera.globalPosition;
      t.setVector3("cameraPosition", at);
      Object.assign(eye, { x: at.x, y: at.y, z: at.z, w: 1 });
      Object.assign(pixel, { x: 1 / engine.getRenderWidth(true), y: 1 / engine.getRenderHeight(true) });
    });
  }

  /** Whether there is any mist to draw. */
  draw(on: boolean): void {
    this.texture.isEnabled = on;
  }
}
