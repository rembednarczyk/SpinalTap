import { type Camera, Constants, GeometryBufferRenderer, PostProcess, type Scene, ShaderStore } from "../babylon";
import { NEON_SAMPLER } from "./neon-look";
import type { RenderQuality } from "./quality";
import type { ToonMaterials } from "./toon-material";
import { WET_HUNG_SAMPLER } from "./wet-beyond";
import { WET_MIX_FRAGMENT, WET_SMALL_FRAGMENT, wetTraceFragment } from "./wet-mirror";

export interface WetMirrorOptions {
  readonly materials: ToonMaterials;
  readonly quality: RenderQuality;
  /** The line art's geometry buffer; asked each frame, since the line art is built after. */
  readonly depth: () => GeometryBufferRenderer | null;
}

/**
 * The wet street's reflections (`wet-mirror.ts`, ADR-0143 P1c) in three passes in front of the paint, the contact shade and the
 * ink, so what is mirrored is painted and drawn over as the street is: the picture's light at a quarter of its size, the
 * march at half of it, and the street with it. The scene renders into the first one's texture.
 */
export class WetMirrorPass {
  constructor(scene: Scene, camera: Camera, { materials, quality, depth }: WetMirrorOptions) {
    const store = ShaderStore.ShadersStore;
    const grid = materials.neon.field !== null;
    store["sekiWetSmallFragmentShader"] = WET_SMALL_FRAGMENT;
    store["sekiWetTraceFragmentShader"] = wetTraceFragment(quality === "high" ? "high" : "medium", grid);
    store["sekiWetMixFragmentShader"] = WET_MIX_FRAGMENT;
    const engine = scene.getEngine();
    const samplingMode = Constants.TEXTURE_BILINEAR_SAMPLINGMODE;
    const place = ["lens", "toWorld", "wet"];
    const small = new PostProcess("wet-small", "sekiWetSmall", { uniforms: ["texel"], size: 1, camera, samplingMode });
    const trace = new PostProcess("wet-trace", "sekiWetTrace", { uniforms: [...place, "size", "view", "sky"], samplers: ["sceneSampler", "depthSampler", ...(grid ? [NEON_SAMPLER, WET_HUNG_SAMPLER] : [])], size: 0.25, camera, samplingMode });
    const mix = new PostProcess("wet-mix", "sekiWetMix", { uniforms: [...place, "texel", "lamps"], samplers: ["sceneSampler", "depthSampler", "smallSampler"], size: 0.5, camera, samplingMode });
    type Effect = Parameters<NonNullable<typeof mix.onApply>>[0];
    const shared = (effect: Effect): void => {
      const lens = camera.getProjectionMatrix().m;
      const buffer = depth();
      effect.setTextureFromPostProcess("sceneSampler", small);
      effect.setTexture("depthSampler", buffer?.getGBuffer().textures[buffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null);
      effect.setFloat4("lens", lens[0]!, lens[5]!, lens[8]!, lens[9]!);
      effect.setMatrix("toWorld", camera.getWorldMatrix());
      effect.setFloat4("wet", materials.wet.wetness, materials.currentRig.fogDensity, 0, 0);
    };
    small.onApply = (effect) => effect.setFloat2("texel", 1 / engine.getRenderWidth(), 1 / engine.getRenderHeight());
    trace.onApply = (effect) => {
      shared(effect);
      effect.setFloat2("size", engine.getRenderWidth(), engine.getRenderHeight());
      effect.setMatrix("view", camera.getViewMatrix());
      const { fogColor } = materials.currentRig;
      const c = (i: number): number => 0.6 * (parseInt(fogColor.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) ** 2.2;
      const light = materials.neon.night;
      effect.setFloat4("sky", c(0), c(1), c(2), light);
      if (!grid) return;
      effect.setTexture(NEON_SAMPLER, materials.neon.grid);
      effect.setTexture(WET_HUNG_SAMPLER, materials.neon.hung);
    };
    mix.onApply = (effect) => {
      shared(effect);
      effect.setArray4("lamps", materials.wet.lampCircles());
      effect.setTextureFromPostProcess("smallSampler", trace);
      effect.setFloat2("texel", 1 / engine.getRenderWidth(), 1 / engine.getRenderHeight());
    };
  }
}
