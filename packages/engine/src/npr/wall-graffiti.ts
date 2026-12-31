import { Constants, type Scene, Texture } from "../babylon";
import { fileRetriesOf } from "../file-retry";
import { GRAFFITI_ATLAS } from "../renderer/mapcity/graffiti-atlas.generated";

/**
 * The graffiti's paint (ADR-0143 P3i), a part of the street furniture's material: a vertex whose uv is not 0 is a piece of
 * graffiti, its uv in the atlas' texels and its colour what `graffitiModel` put there. Where there is no paint the piece is cut
 * away and the wall's own plaster shows, so the paint takes the lamps, the rain and the fog where it lies.
 */
export const GRAFFITI = "GRAFFITI";
export const GRAFFITI_SAMPLER = "graffitiSampler";
export const GRAFFITI_FILE = "graffiti.webp";
/** The phone's, half as wide and as high. */
export const GRAFFITI_LOW_FILE = "graffiti-low.webp";

export const SPRAY = {
  /** How light the paint is under the lamps. */
  paint: 0.92,
  /** How much of a faded piece has come off and how much more of an old one (it is still to be read), and how pale the old one is. */
  chipped: [0.18, 0.26],
  faded: 0.5,
  /** How bright the shining paint is by night. */
  glow: 0.62,
  /** The light a wall's shade leaves on it, so that the paint is no darker than its wall: how much, of what hue, gone where the light on it is so many times more. */
  shade: { least: 0.16, hue: [0.95, 0.88, 1.12], gone: 3 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const SIZE = `vec2(${f(GRAFFITI_ATLAS.width)}, ${f(GRAFFITI_ATLAS.height)})`;

export const GRAFFITI_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
uniform sampler2D ${GRAFFITI_SAMPLER};
vec4 sprayLight = vec4(0.0);
#endif
`;

export const GRAFFITI_PAINT_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  vec2 sprayX = dFdx(vUV);
  vec2 sprayY = dFdy(vUV);
  if (vUV.x > 0.5) {
    vec4 spray = textureGrad(${GRAFFITI_SAMPLER}, vUV / ${SIZE}, sprayX / ${SIZE}, sprayY / ${SIZE});
    float age = vColor.r;
    // Flakes off in patches, the thin paint first.
    float flake = 0.65 * vnoise(vUV * 0.045) + 0.35 * vnoise(vUV * 0.33);
    float left = spray.a * (1.0 - step(0.01, age) * smoothstep(0.0, 0.05, ${f(SPRAY.chipped[0])} + ${f(SPRAY.chipped[1])} * age - flake));
    // The edge a pixel wide however near, its last pixel broken up like the mist of a can; from afar thin lines thin out.
    float wide = clamp(max(length(sprayX), length(sprayY)), 0.15, 1.0) * 0.7;
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if ((left - 0.5) / wide + 0.5 <= 0.04 + 0.92 * grain) discard;
    float turn = vColor.g * 6.2831853;
    vec3 axis = vec3(0.57735);
    vec3 paint = spray.rgb * cos(turn) + cross(axis, spray.rgb) * sin(turn) + axis * dot(axis, spray.rgb) * (1.0 - cos(turn));
    paint = clamp(paint, 0.0, 1.0);
    paint = mix(paint, vec3(0.75 * dot(paint, vec3(0.3, 0.59, 0.11)) + 0.1), ${f(SPRAY.faded)} * age);
    albedo = paint * ${f(SPRAY.paint)};
    sprayLight = vec4(paint, vColor.b * ${f(SPRAY.glow)});
  }
#endif
`;

/** Before the haze: what the walls have and the street furniture has not (the neon's light low on them, no black hole in the shade), and the shining paint by night. */
export const GRAFFITI_AIR_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  if (vUV.x > 0.5) {
#ifdef DUSK
    float fall = dot(color, vec3(0.3, 0.59, 0.11)) / max(dot(albedo, vec3(0.3, 0.59, 0.11)), 0.02);
    float dim = max(1.0 - fall / ${f(Number((SPRAY.shade.least * SPRAY.shade.gone).toFixed(3)))}, 0.0);
    color += albedo * vec3(${SPRAY.shade.hue.map(f).join(", ")}) * ${f(SPRAY.shade.least)} * dim;
#else
    color += albedo * mix(vec3(1.0, 0.45, 0.75), rimTint.rgb, rimTint.a) * 0.18 * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
  }
  color = mix(color, sprayLight.rgb, sprayLight.a * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** Loads the atlas with its mipmaps and hands it over. A file that fails is asked for again. */
export const graffitiTexture = (scene: Scene, folder: string, low: boolean, swap: (tex: Texture) => void): void => {
  const url = new URL(low ? GRAFFITI_LOW_FILE : GRAFFITI_FILE, folder).href;
  const retries = fileRetriesOf(scene.getEngine());
  const load = (): Promise<void> => new Promise((done, fail) => {
    const tex = new Texture(url, scene, { noMipmap: false, invertY: false, samplingMode: Texture.TRILINEAR_SAMPLINGMODE, onLoad: () => { swap(tex); done(); }, onError: (m) => { tex.dispose(); fail(new Error(m)); } });
    tex.wrapU = tex.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    tex.anisotropicFilteringLevel = 8;
  });
  load().catch(() => { retries.failed(url); void retries.again(url, load, () => !scene.isDisposed); });
};
