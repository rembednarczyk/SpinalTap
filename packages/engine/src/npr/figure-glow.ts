import { Color4, type Effect, GeometryBufferRenderer, type GlowLayer, type Scene, ShaderStore, VertexBuffer, glowMapGenerationPixelShader } from "../babylon";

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
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const G = FIGURE_GLOW;

/**
 * Babylon's glow map with the nearness of each light in the alpha, times its brightness: so the blur's own mean is that of the lights, not of the dark between them.
 * What is see-through (a laser) needs its alpha to be mixed, and so counts as near.
 */
export const glowNearnessFragment = (source: string): string => {
  if (source.includes(DEFINE)) return source;
  const end = source.lastIndexOf("}");
  if (!source.includes("gl_FragColor=finalColor*glowIntensity;") || end < 0) throw new Error("Babylon's glow map shader is not the one the figures' glow was made for");
  return `${source.slice(0, end)}#ifdef ${DEFINE}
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
  _internalCompose(effect: Effect, index: number): void;
  _addCustomEffectDefines(defines: string[]): void;
  _disposeMergeEffects(): void;
}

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
  thin._internalCompose = (effect, index) => {
    const { textures } = gbuffer.getGBuffer();
    effect.setTexture("depthSampler", textures[gbuffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null);
    effect.setTexture("normalSampler", textures[gbuffer.getTextureIndex(GeometryBufferRenderer.NORMAL_TEXTURE_TYPE)] ?? null);
    compose(effect, index);
  };
  thin._disposeMergeEffects();
};
