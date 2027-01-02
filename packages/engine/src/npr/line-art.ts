import { type Camera, Color3, GeometryBufferRenderer, PostProcess, type Scene, ShaderStore } from "../babylon";
import { CONTACT_SHADE_TINT, type ContactShade, SHADE_STEP } from "./contact-shade";
import { ContactShadePass } from "./contact-shade-pass";
import { FIGURE_LINE_GLSL, markFiguresInDepth } from "./figure-line";
import { filmedHex } from "./film-curve";
import { keepCutOutDepth } from "./gbuffer-cut-outs";
import { DEPTH_TEXEL_GLSL, type GBufferCaps, NORMAL_DECODE_GLSL, gbufferBytes, gbufferFormats, halfDepth, normalDefines, webGLVersionOf } from "./gbuffer-formats";
import { type FewerPixels, inkStep } from "./fewer-pixels";
import { type InkLight, PAINTED_INK, PAINTED_INK_GLSL, PAINTED_INK_UNIFORMS, PAINTED_LINE_GLSL, PaintedInk } from "./painted-ink";
import { INK_REACH_GLSL } from "./ink-reach";
import { INK_REACH_NAMES, InkReachPass } from "./ink-reach-pass";
import type { LightingRig } from "./lighting";
import type { ToonMaterials } from "./toon-material";

/**
 * Joint bilateral upsampling of the half-resolution shade: four neighbours weighed by how close
 * their depth is to this pixel's, so the shade's edge follows the silhouettes at full resolution.
 *
 * With the painted ink its tiles (`ink-reach.ts`) say first where no floor is near, so no shade.
 */
const UPSAMPLE_GLSL = /* glsl */ `
uniform sampler2D colorSampler;
${DEPTH_TEXEL_GLSL}
float shareAt(vec2 to) { return texture2D(textureSampler, vUV + to * texel).r; }
float upsampledShade(float d) {
#ifdef PAINTED_INK
  if (reach.z > 0.0) return 0.0;
#endif
  vec4 shares = vec4(shareAt(vec2(-1.0, -1.0)), shareAt(vec2(1.0, -1.0)), shareAt(vec2(-1.0, 1.0)), shareAt(vec2(1.0, 1.0)));
  // Their mean is under the hard step too, whatever the depths say (ADR-0079).
  if (max(max(shares.x, shares.y), max(shares.z, shares.w)) <= shadeParams.z - ${SHADE_STEP}) return 0.0;
  float sum = 0.0;
  float wsum = 1e-4;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel;
    float w = exp(-abs(depthTexel(vUV + o) - d) / (0.02 * d + 1e-3));
    sum += shares[i] * w;
    wsum += w;
  }
  return sum / wsum;
}
`;

/**
 * The geometry buffer's depth and normal. The painted ink reads them behind branches that not every pixel of a quad takes, where a
 * plain read has no neighbours to take its anisotropy from and gave the lines stray points: it names the only level there is, so
 * a read is the same wherever it stands and may be left out alone (ADR-0079). WebGL1 cannot, and today's line reads as ever.
 */
const bufferReads = (read: (sampler: string) => string): string => /* glsl */ `
float depthAt(vec2 uv) { return ${read("depthSampler")}.r; }
${NORMAL_DECODE_GLSL}
vec3 normalAt(vec2 uv) { return decodeNormal(${read("normalSampler")}); }
/** 1 on a character (\`figure-line.ts\`). */
float figureAt(vec2 uv) { return 1.0 - step(0.5, ${read("normalSampler")}.a); }
`;

/**
 * With `SHADED` defined, the input is the blurred contact shade and the scene's colour comes from
 * `colorSampler`; without it the input is the scene. A define, not two shaders, so the player's
 * contact-shade setting switches the pass at once (graphics toggles 14.11). With
 * `ENCODED_NORMALS` the normals are stored as n * 0.5 + 0.5 (RGB10_A2, frame profile 14.11).
 */
export const LINE_ART_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthSampler;
uniform sampler2D normalSampler;
uniform vec2 texel;
/** x: thickness in pixels, y: relative depth threshold, z: normal threshold, w: fade-out distance (m). */
uniform vec4 lineParams;
uniform vec3 inkColor;
uniform float inkStrength;

#if defined(PAINTED_INK) && defined(WEBGL2)
${bufferReads((sampler) => `textureLod(${sampler}, uv, 0.0)`)}
#else
${bufferReads((sampler) => `texture2D(${sampler}, uv)`)}
#endif
#ifdef SHEET_INK
${FIGURE_LINE_GLSL}#endif
#ifdef PAINTED_INK
${INK_REACH_GLSL}
vec4 reach = vec4(0.0);
#endif
uniform vec3 shadeTint;
/** x: unused, y: strength (0 off), z: step threshold. */
uniform vec4 shadeParams;
#ifdef SHADED
${UPSAMPLE_GLSL}
#endif
#ifdef PAINTED_INK
/** The mark of the pixel uv lies in: between two pixels the filter would mix a light with the wall into a character. */
#ifdef SHADED
float markAt(vec2 uv) { return texture2D(colorSampler, (floor(uv / texel) + 0.5) * texel).a; }
vec3 sceneAt(vec2 uv) { return texture2D(colorSampler, uv).rgb; }
#else
float markAt(vec2 uv) { return texture2D(textureSampler, (floor(uv / texel) + 0.5) * texel).a; }
vec3 sceneAt(vec2 uv) { return texture2D(textureSampler, uv).rgb; }
#endif
${PAINTED_INK_GLSL}${PAINTED_LINE_GLSL}
#endif

void main(void) {
#ifdef SHADED
  vec4 base = texture2D(colorSampler, vUV);
#else
  vec4 base = texture2D(textureSampler, vUV);
#endif
  float d = depthAt(vUV);
#ifdef PAINTED_INK
  // The marks in the scene's alpha end here: the picture is solid.
  base.a = d <= 0.0 ? 1.0 : base.a;
#endif
  if (d <= 0.0) { gl_FragColor = base; return; }
#ifdef PAINTED_INK
  reach = reachHere(texel);
#else
  vec2 o = texel * lineParams.x;
  vec2 offs[4];
  offs[0] = vec2(o.x, 0.0);
  offs[1] = vec2(-o.x, 0.0);
  offs[2] = vec2(0.0, o.y);
  offs[3] = vec2(0.0, -o.y);
  vec3 n = normalAt(vUV);
  float dEdge = 0.0;
  float nEdge = 0.0;
#ifdef SHEET_INK
  float figure = figureAt(vUV);
#endif
  for (int i = 0; i < 4; i++) {
    float dn = depthAt(vUV + offs[i]);
    // Only the nearer side draws the line, so silhouettes stay one pixel wide.
    float gap = dn <= 0.0 ? 1.0 : max(0.0, dn - d) / d;
    float turned = 1.0 - dot(n, normalAt(vUV + offs[i]));
#ifdef SHEET_INK
    if ((gap > lineParams.y || turned > lineParams.z) && figure > 0.5) {
      float keeps = figureKeeps(n, d, offs[i]);
      gap *= keeps;
      turned *= keeps;
    }
#endif
    dEdge = max(dEdge, gap);
    nEdge = max(nEdge, turned);
  }
  float line = max(smoothstep(lineParams.y, lineParams.y * 2.0, dEdge), smoothstep(lineParams.z, lineParams.z * 1.6, nEdge));
  line *= 1.0 - smoothstep(lineParams.w * 0.55, lineParams.w, d);
#endif
#ifdef SHADED
  float occ = upsampledShade(d);
#else
  float occ = 0.0;
#endif
  // One hard step, as a painted shadow shape; the blur before this keeps its edge clean.
  float shade = shadeParams.y * smoothstep(shadeParams.z - ${SHADE_STEP}, shadeParams.z + ${SHADE_STEP}, occ);
  vec3 shaded = mix(base.rgb, base.rgb * shadeTint, shade);
#ifdef PAINTED_INK
  gl_FragColor = vec4(paintedInk(shaded, base.a, normalAt(vUV), d, inkClear(reach)), 1.0);
#else
  gl_FragColor = vec4(mix(shaded, inkColor * shaded + inkColor * 0.15, line * inkStrength), base.a);
#endif
}
`;

/** The line art's defines with or without the contact shade. */
export const shadeDefines = (on: boolean): string => (on ? "#define SHADED" : "");

/** All of the line art's defines: the contact shade and the normals' encoding. */
const lineDefines = (shade: boolean, encoded: boolean, painted: boolean, sheet: boolean): string =>
  [shadeDefines(shade), normalDefines(encoded), painted ? `#define ${PAINTED_INK}` : "", sheet ? "#define SHEET_INK" : ""].filter((d) => d).join("\n");

export interface LineArtOptions {
  /** Line weight at 720p; scaled with the render height. */
  readonly thickness?: number;
  readonly depthThreshold?: number;
  readonly normalThreshold?: number;
  readonly fadeDistance?: number;
  readonly ink?: string;
  readonly strength?: number;
  /** Contact shade in the same pass (graphics backlog 13.11, step 2); off when absent. */
  readonly contactShade?: ContactShade | null;
  /** The painted ink of the trial look (ADR-0143) and the light that colours it; today's line when absent. */
  readonly painted?: InkLight | null;
  /** The trial of fewer pixels (ADR-0079 K2). */
  readonly pixels?: FewerPixels;
  /** The characters are in the sheet shading (ADR-0142): their hems have a line of their own. */
  readonly sheet?: boolean;
}

/**
 * Screen-space ink lines for the whole scene: depth discontinuities (silhouettes) and normal
 * creases (building corners, crate edges), read from the geometry buffer. Lines fade with
 * distance so the far city reads as painted background, like an anime layout.
 */
export class LineArt {
  readonly postProcess: PostProcess;
  private readonly gbuffer: GeometryBufferRenderer;
  /** The contact-shade passes in front, when the quality builds them. */
  private readonly shadePass: ContactShadePass | null;
  /** The player's contact-shade setting (graphics toggles 14.11): the passes are on the camera. */
  private shadeOn: boolean;
  /** The geometry buffer stores the normals as n * 0.5 + 0.5. */
  private readonly encodedNormals: boolean;
  /** Bytes per pixel of the depth and normal targets (frame profile 14.11). */
  readonly gbufferBytesPerPixel: number;
  enabled = true;
  /** The painted ink of the trial look, null with today's line. */
  private readonly painted: PaintedInk | null;
  private readonly sheet: boolean;

  constructor(
    scene: Scene,
    private readonly camera: Camera,
    options: LineArtOptions = {},
  ) {
    const shade = options.contactShade ?? null;
    ShaderStore.ShadersStore["seekiLineArtFragmentShader"] = LINE_ART_FRAGMENT;
    const caps = gbufferCaps(scene);
    const formats = gbufferFormats(caps);
    // Where the lighter targets cannot be created after all, Babylon's default ones.
    const lite = scene.enableGeometryBufferRenderer(1, undefined, formats);
    const gbuffer = lite ?? scene.enableGeometryBufferRenderer();
    if (!gbuffer) throw new Error("Geometry buffer unavailable");
    gbuffer.enableNormal = true;
    gbuffer.enableDepth = true;
    keepCutOutDepth(gbuffer.getGBuffer());
    if (options.sheet) markFiguresInDepth();
    this.gbuffer = gbuffer;
    this.gbufferBytesPerPixel = gbufferBytes(lite ? formats : {}, caps);
    const encoded = gbuffer.normalsAreUnsigned;
    this.encodedNormals = encoded;
    const ink = Color3.FromHexString(options.ink ?? "#0b1016");
    const thickness = options.thickness ?? 1;
    const params = [thickness, options.depthThreshold ?? 0.035, options.normalThreshold ?? 0.35, options.fadeDistance ?? 70] as const;
    const strength = options.strength ?? 0.92;
    const engine = scene.getEngine();
    const painted = options.painted ? new PaintedInk(camera, options.painted) : null;
    this.painted = painted;
    this.sheet = options.sheet === true;
    const stepOf = inkStep(thickness, options.pixels);
    const reach = painted ? new InkReachPass(scene, camera, gbuffer, { encodedNormals: encoded, halfDepth: halfDepth(lite ? formats : {}, caps), step: stepOf }) : null;
    // In front of the line art on the camera, so it is built first.
    const shadePass = shade ? new ContactShadePass(scene, camera, gbuffer, shade, params[3], () => this.enabled, encoded, reach) : null;
    this.shadePass = shadePass;
    this.shadeOn = shadePass !== null;
    this.postProcess = new PostProcess(
      "line-art",
      "seekiLineArt",
      ["texel", "lineParams", "inkColor", "inkStrength", "shadeParams", "shadeTint", ...(painted ? [...PAINTED_INK_UNIFORMS, ...INK_REACH_NAMES.uniforms] : [])],
      ["depthSampler", "normalSampler", ...(shade ? ["colorSampler"] : []), ...(painted ? INK_REACH_NAMES.samplers : [])],
      1,
      camera,
      undefined,
      undefined,
      undefined,
      lineDefines(this.shadeOn, encoded, painted !== null, this.sheet),
    );
    this.postProcess.onApply = (effect) => {
      const w = engine.getRenderWidth();
      const h = engine.getRenderHeight();
      const g = gbuffer.getGBuffer();
      effect.setTexture("depthSampler", g.textures[gbuffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null);
      effect.setTexture("normalSampler", g.textures[gbuffer.getTextureIndex(GeometryBufferRenderer.NORMAL_TEXTURE_TYPE)] ?? null);
      effect.setFloat2("texel", 1 / w, 1 / h);
      effect.setFloat4("lineParams", stepOf(h), params[1], params[2], params[3]);
      effect.setColor3("inkColor", ink);
      effect.setFloat("inkStrength", this.enabled ? strength : 0);
      if (shadePass && this.shadeOn) effect.setTextureFromPostProcess("colorSampler", shadePass.colourSource);
      effect.setFloat4("shadeParams", 0, this.enabled && shade && this.shadeOn ? shade.strength : 0, shade?.threshold ?? 1, 0);
      effect.setFloat3("shadeTint", ...CONTACT_SHADE_TINT);
      painted?.apply(effect);
      reach?.apply(effect);
    };
  }

  /** The quality builds the contact shade, so the player's setting can switch it. */
  get hasContactShade(): boolean {
    return this.shadePass !== null;
  }

  get contactShade(): boolean {
    return this.shadeOn;
  }

  /**
   * The player's contact-shade setting, at once (graphics toggles 14.11): off takes both passes
   * off the camera, so they cost nothing, and the line art reads the scene again. The scene's
   * multisampling moves with the first pass. Without the passes (Low, Medium) nothing changes.
   */
  setContactShade(on: boolean): void {
    const pass = this.shadePass;
    if (!pass || on === this.shadeOn) return;
    this.shadeOn = on;
    if (on) {
      pass.attach(this.camera, this.postProcess);
      pass.colourSource.samples = this.postProcess.samples;
      this.postProcess.samples = 1;
    } else {
      this.postProcess.samples = pass.colourSource.samples;
      pass.colourSource.samples = 1;
      pass.detach(this.camera);
    }
    this.postProcess.updateEffect(lineDefines(on, this.encodedNormals, this.painted !== null, this.sheet));
  }

  /** Keeps a mesh out of the line pass (glow sprites, rain, VFX). */
  exclude(meshes: { isPickable: boolean }[]): void {
    void meshes;
  }

  get geometryBuffer(): GeometryBufferRenderer {
    return this.gbuffer;
  }
}

/** The rig with its haze as the paint pass shows it, or far ink would lie lighter on the air than the air itself; made anew only as the haze changes. */
const filmedRig = (rigOf: () => LightingRig): (() => LightingRig) => {
  let last: LightingRig | null = null;
  let shown: LightingRig | null = null;
  return () => {
    const rig = rigOf();
    if (rig !== last || shown === null) shown = { ...rig, fogColor: filmedHex(rig.fogColor, rig.ambient) };
    last = rig;
    return shown;
  };
};

/** What colours the painted ink (ADR-0143): the materials' own light, null where their look has none. */
export const inkLightOf = (materials: Pick<ToonMaterials, "cityLook" | "currentRig" | "dusk">): InkLight | null => {
  const { ink, paint } = materials.cityLook;
  const rig = () => materials.currentRig;
  return ink ? { rig: paint ? filmedRig(rig) : rig, rim: () => materials.dusk.inkRim } : null;
};

/** The capabilities that pick the geometry buffer's formats. */
const gbufferCaps = (scene: Scene): GBufferCaps => {
  const engine = scene.getEngine();
  const c = engine.getCaps();
  return {
    webGLVersion: webGLVersionOf(engine),
    isWebGPU: engine.isWebGPU,
    textureFloatRender: c.textureFloatRender,
    textureFloatLinearFiltering: c.textureFloatLinearFiltering,
    textureHalfFloatRender: c.textureHalfFloatRender,
    textureHalfFloatLinearFiltering: c.textureHalfFloatLinearFiltering,
  };
};
