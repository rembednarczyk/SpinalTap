import { type Camera, CameraClass, GeometryBufferRenderer, PostProcess, type Scene, ShaderStore, Vector3 } from "../babylon";
import { CONTACT_BLUR_FRAGMENT, CONTACT_OCCLUSION_FRAGMENT, type ContactShade, halfTangents, shareFormat } from "./contact-shade";
import { normalDefines, webGLVersionOf } from "./gbuffer-formats";
import { INK_REACH_NAMES, type InkReachPass } from "./ink-reach-pass";
import { PAINTED_INK } from "./painted-ink";

/**
 * The two passes in front of the line art (graphics backlog 13.11, step 2): occlusion from the
 * geometry buffer into a half-resolution target, then a blur along each surface. The line art
 * thresholds the blurred value into one hard step and takes the scene's colour from the first
 * pass's input (`colourSource`), since its own input is the blurred shade.
 */
export class ContactShadePass {
  /** Its input is the rendered scene: the line art reads the colour from here. */
  readonly colourSource: PostProcess;
  private readonly blur: PostProcess;

  constructor(
    scene: Scene,
    camera: Camera,
    gbuffer: GeometryBufferRenderer,
    shade: ContactShade,
    fadeDistance: number,
    active: () => boolean,
    encodedNormals: boolean,
    /** The painted ink's tiles, which tell the blur where there is no floor; null with today's line. */
    reach: InkReachPass | null,
  ) {
    ShaderStore.ShadersStore["seekiContactOcclusionFragmentShader"] = CONTACT_OCCLUSION_FRAGMENT;
    ShaderStore.ShadersStore["seekiContactBlurFragmentShader"] = CONTACT_BLUR_FRAGMENT;
    const engine = scene.getEngine();
    const depth = (): ReturnType<GeometryBufferRenderer["getGBuffer"]>["textures"][number] | null =>
      gbuffer.getGBuffer().textures[gbuffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null;
    // Full-resolution input (the scene renders into it), so ratio 1; it draws into the blur's half-size input.
    this.colourSource = new PostProcess(
      "contact-occlusion",
      "seekiContactOcclusion",
      ["shadeParams", "tanHalf", "upView"],
      ["depthSampler", "normalSampler"],
      1,
      camera,
      undefined,
      undefined,
      undefined,
      normalDefines(encodedNormals),
    );
    this.colourSource.onApply = (effect) => {
      const w = engine.getRenderWidth();
      const h = engine.getRenderHeight();
      effect.setTexture("depthSampler", depth());
      effect.setTexture("normalSampler", gbuffer.getGBuffer().textures[gbuffer.getTextureIndex(GeometryBufferRenderer.NORMAL_TEXTURE_TYPE)] ?? null);
      const [tx, ty] = halfTangents(camera.fov, camera.fovMode === CameraClass.FOVMODE_HORIZONTAL_FIXED, w, h);
      effect.setFloat2("tanHalf", tx, ty);
      // The geometry buffer's normals are in view space: world up through the view matrix.
      const up = Vector3.TransformNormal(Vector3.Up(), camera.getViewMatrix()).normalize();
      effect.setFloat3("upView", up.x, up.y, up.z);
      effect.setFloat4("shadeParams", shade.radius, active() ? shade.strength : 0, shade.threshold, fadeDistance);
    };
    this.blur = new PostProcess("contact-blur", "seekiContactBlur", { uniforms: ["texel", ...(reach ? INK_REACH_NAMES.uniforms : [])], samplers: ["depthSampler", ...(reach ? INK_REACH_NAMES.samplers : [])], defines: reach ? `#define ${PAINTED_INK}` : "", size: 0.5, camera, textureFormat: shareFormat(webGLVersionOf(engine)) });
    this.blur.onApply = (effect) => {
      effect.setTexture("depthSampler", depth());
      effect.setFloat2("texel", 2 / engine.getRenderWidth(), 2 / engine.getRenderHeight());
      reach?.apply(effect);
    };
  }

  /** Both passes off the camera (the player's setting, graphics toggles 14.11); their slots stay empty. */
  detach(camera: Camera): void {
    camera.detachPostProcess(this.colourSource);
    camera.detachPostProcess(this.blur);
  }

  /** Both passes back right in front of `before` (the line art), in their order. */
  attach(camera: Camera, before: PostProcess): void {
    const chain = camera._postProcesses;
    const at = chain.indexOf(before);
    if (at < 0) return;
    // Their own empty slots when nothing moved in between, so the chain does not grow.
    const free = at >= 2 && chain[at - 2] === null && chain[at - 1] === null;
    camera.attachPostProcess(this.colourSource, free ? at - 2 : at);
    camera.attachPostProcess(this.blur, free ? at - 1 : at + 1);
  }
}
