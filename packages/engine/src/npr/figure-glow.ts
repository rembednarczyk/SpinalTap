import { Color4, Constants, type Effect, GeometryBufferRenderer, type GlowLayer, type Material, type Mesh, type Scene, ShaderStore, VertexBuffer, glowMapGenerationPixelShader } from "../babylon";

/*
 * The city's glow stays behind the figures (G-2396). The glow layer draws the lights alone and lays their blur over the whole picture, so a sign behind a
 * head shone on its skin. Drawn there too, every figure would cost its draws once more, and its black would cut the glow beside it; so the lights' map
 * says in its spare alpha how near they are, blurred with them, and where a figure stands (`figure-line.ts`) the blur of what is behind it is left out.
 */

/** How the glow of what stands behind a figure is told from that on it and before it. */
export const FIGURE_GLOW = {
  /** At so many metres a light is half as near as at the eye: the map's 255 steps go to the near ones. */
  half: 4,
  /** How far behind a figure's pixel a light is when its glow there begins to go out, and is gone (m). Nearer ones are its own: a tracer, the spark of a hit. */
  behind: [0.5, 1],
  /** From so many metres on both grow with the distance: the map tells far lights apart less well. */
  steady: 4,
} as const;

const DEFINE = "GLOW_NEARNESS";
const f = (n: number): string => n.toFixed(1);
const G = FIGURE_GLOW;

/**
 * Babylon's glow map with the nearness of each light in the alpha, times its brightness: so the blur's own mean is that of the lights, not of the dark between them.
 * What is see-through (a laser) needs its alpha to be mixed, and so counts as near (`drawLights`).
 */
export const glowNearnessFragment = (source: string): string => {
  if (source.includes(DEFINE)) return source;
  if (!source.includes("gl_FragColor=finalColor*glowIntensity;")) throw new Error("Babylon's glow map shader is not the one the figures' glow was made for");
  return `${source.slice(0, source.lastIndexOf("}"))}#ifdef ${DEFINE}
if (glowColor.a >= 1.0) gl_FragColor.a = dot(gl_FragColor.rgb, vec3(1.0 / 3.0)) * ${f(G.half)} / (${f(G.half)} + 1.0 / gl_FragCoord.w);
#endif
}`;
};

const VERTEX = `attribute vec2 position;
varying vec2 vUV;
void main(void) {
  vUV = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

/** Babylon's own way of laying the two blurs on the picture, but for the figures. */
export const FIGURE_GLOW_FRAGMENT = /* glsl */ `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D textureSampler2;
uniform sampler2D depthSampler;
uniform sampler2D normalSampler;
uniform float offset;
/** How much of the glow lies on a figure \`d\` metres off. */
float glowOnFigure(vec4 glow, float d) {
  float nearness = glow.a / max(dot(glow.rgb, vec3(1.0 / 3.0)), 0.0001);
  float from = ${f(G.half)} / max(nearness, 0.001) - ${f(G.half)};
  return 1.0 - smoothstep(${G.behind.map(f).join(", ")}, (from - d) / max(1.0, d / ${f(G.steady)}));
}
void main(void) {
  vec4 glow = texture2D(textureSampler, vUV) + texture2D(textureSampler2, vUV);
  float mark = texture2D(normalSampler, vUV).a, d = texture2D(depthSampler, vUV).r;
  // The sky has a figure's mark and no depth.
  float kept = mark < 0.5 && d > 0.0 ? glowOnFigure(glow, d) : 1.0;
  // The two blurs' full alphas: the map's own says how near.
  gl_FragColor = vec4(glow.rgb * kept, 2.0) * offset;
}
`;

/** What of Babylon's glow layer has to be another: it has no way to hand its last step more textures. */
interface ThinGlow {
  _createMergeEffect(): Effect;
  _internalCompose(effect: Effect): void;
  _addCustomEffectDefines(defines: string[]): void;
  _setEmissiveTextureAndColor(mesh: Mesh, subMesh: Drawn, material: Material): void;
  _renderSubMesh(subMesh: Drawn, blended?: boolean): void;
  readonly _emissiveTextureAndColor: { readonly color: Color4 };
}
interface Drawn {
  getMaterial(): Material | null;
  getRenderingMesh(): Mesh;
}

/** Under the 1 the map's shader takes for solid, and the same in its 255 steps. */
const SEE_THROUGH = 0.999;
/** GL: ONE, ONE for the alpha. */
const ADD_UP = [1, 1] as const;

/**
 * Draws the lights into the map so that its alpha is the nearness alone. Babylon blends whatever the scene blends, and a blend takes the alpha for how much of
 * the colour goes in. A tracer, a trail or a spark that fades (`mesh.visibility`) is blended there with all its colour, the fade being none of the map's: it is
 * drawn as the solid light it is. What is see-through by its material keeps its own alpha, added up even where the look keeps the scene's marks (`keepMarks`).
 */
const drawLights = (scene: Scene, thin: ThinGlow): void => {
  const engine = scene.getEngine(), state = engine.alphaState;
  const draw = thin._renderSubMesh.bind(thin), colour = thin._setEmissiveTextureAndColor.bind(thin);
  let mixed = false;
  thin._setEmissiveTextureAndColor = (mesh, subMesh, material) => {
    colour(mesh, subMesh, material);
    const { color } = thin._emissiveTextureAndColor;
    if (mixed) color.a = Math.min(color.a, SEE_THROUGH);
  };
  thin._renderSubMesh = (subMesh, blended = false) => {
    const material = subMesh.getMaterial();
    if (!blended || !material) return draw(subMesh);
    mixed = material.needAlphaBlending() || subMesh.getRenderingMesh().hasVertexAlpha;
    if (mixed) {
      engine.setAlphaMode(material.alphaMode);
      // Babylon sets the same mode again at the draw, which changes nothing.
      const [source, target] = (state as unknown as { _blendFunctionParameters: [number, number] })._blendFunctionParameters;
      state.setAlphaBlendFunctionParameters(source, target, ...ADD_UP);
    } else engine.setAlphaMode(Constants.ALPHA_DISABLE);
    draw(subMesh, mixed);
    mixed = false;
    // The next one sets its mode's own factors again.
    engine.setAlphaMode(Constants.ALPHA_DISABLE);
  };
};

/** Keeps the glow of what is behind a figure off it, by the geometry buffer whose normals tell the figures (`markFiguresInDepth`). */
export const keepGlowBehindFigures = (scene: Scene, glow: GlowLayer, gbuffer: GeometryBufferRenderer): void => {
  ShaderStore.ShadersStore[glowMapGenerationPixelShader.name] = glowNearnessFragment(glowMapGenerationPixelShader.shader);
  ShaderStore.ShadersStore["seekiFigureGlowVertexShader"] = VERTEX;
  ShaderStore.ShadersStore["seekiFigureGlowFragmentShader"] = FIGURE_GLOW_FRAGMENT;
  // Where no light is, none is near.
  glow.neutralColor = new Color4(0, 0, 0, 0);
  const thin = (glow as unknown as { _thinEffectLayer: ThinGlow })._thinEffectLayer;
  const defines = thin._addCustomEffectDefines.bind(thin), compose = thin._internalCompose.bind(thin);
  thin._addCustomEffectDefines = (list) => {
    defines(list);
    list.push(`#define ${DEFINE}`);
  };
  thin._createMergeEffect = () => scene.getEngine().createEffect("seekiFigureGlow", [VertexBuffer.PositionKind], ["offset"], ["textureSampler", "textureSampler2", "depthSampler", "normalSampler"], "");
  thin._internalCompose = (effect) => {
    const { textures } = gbuffer.getGBuffer();
    effect.setTexture("depthSampler", textures[gbuffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null);
    effect.setTexture("normalSampler", textures[gbuffer.getTextureIndex(GeometryBufferRenderer.NORMAL_TEXTURE_TYPE)] ?? null);
    compose(effect);
  };
  drawLights(scene, thin);
};
