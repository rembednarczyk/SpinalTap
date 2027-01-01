import { Constants, RawTexture, type Scene, Texture } from "../babylon";
import { fileRetriesOf } from "../file-retry";
import { GRAFFITI_AIR_GLSL, GRAFFITI_GLSL, GRAFFITI_PAINT_GLSL } from "./wall-graffiti";
import { WORN_LITE } from "./wall-wear";
import { muralMark } from "./worn-mark";

/**
 * The patron saint's picture on the clinic's wall (ADR-0143 P4), painted by the facades' shader from one texture of its own on
 * quads a centimetre before the wall (`facade2077/mural.ts`). Neither the coat nor the brush goes over it; where its paint is off, the wall shows.
 * Its floodlight is a light of the shader's own, on every wall in its reach, and takes none of the eight slots.
 */
export const MURAL_SAMPLER = "muralSampler";
export const MURAL_FILE = "mural-bronka.png";
/** The phone's, half as wide, its lines of light in the picture: what is brighter than `MURAL.glow` in any channel shines. */
export const MURAL_LOW_FILE = "mural-bronka-low.png";
/** How high up its texture's rows begin, over any light of the street in uv.y. */
export const MURAL_HIGH = 40;
export const MURAL = {
  /** The floodlight's glass (world m), its colour, strength, reach and how much of it falls whatever the wall's turn to it. */
  lamp: { at: [324.02, 11.5, -73.5], color: [1, 0.86, 0.68], power: 0.7, reach: 10, even: 0.45 },
  /** The share of the haze that lies before it. */
  haze: 0.3,
  /** How light its paint is under the lamps: whole, the white arm and the sleeve burnt out by night. */
  paint: 0.78,
  /** How much lighter that is by day, beside the sunlit frames. */
  noon: 1.18,
  /** And from afar, where it is a few pixels in the haze: how light, from how far to how far (m). */
  far: [1.05, 18, 38],
  /** On the phone: from where to where a colour turns from paint to light, and the share its paint was darkened by for it (`wydaj.py`). */
  glow: [0.86, 0.98], low: 0.82,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const L = MURAL.lamp;
const HAS = "#if defined(WORN) && defined(FACADE)";

export const MURAL_GLSL = /* glsl */ `${GRAFFITI_GLSL}#ifdef FACADE
bool mural = false;
vec4 muralLight = vec4(0.0);
bool isMural(vec2 meta) {
#ifdef WORN
  return ${muralMark("meta")};
#else
  return false;
#endif
}
#endif
${HAS}
uniform sampler2D ${MURAL_SAMPLER};
#endif
`;

/** After the coat and the brush: the picture in their place. It stands last but one in the facades' own part of the shader, which it leaves for the graffiti's, of the street furniture's material. */
export const muralPaint = (neon: string): string => /* glsl */ `${HAS}
  vec2 muralX = dFdx(vUV);
  vec2 muralY = dFdy(vUV);
  if (isMural(vUV2)) {
    vec4 picture = textureGrad(${MURAL_SAMPLER}, vUV - vec2(0.0, ${f(MURAL_HIGH)}), muralX, muralY);
    if (picture.a < 0.5) discard;
    mural = true;
    float muralFar = mix(${f(MURAL.paint)}, ${f(MURAL.far[0])}, smoothstep(${f(MURAL.far[1])}, ${f(MURAL.far[2])}, dist)) * mix(${f(MURAL.noon)}, 1.0, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#ifdef ${WORN_LITE}
    albedo = picture.rgb * muralFar * ${f(1 / MURAL.low)};
    muralLight = vec4(picture.rgb, smoothstep(${f(MURAL.glow[0])}, ${f(MURAL.glow[1])}, max(picture.r, max(picture.g, picture.b))));
#else
    albedo = picture.rgb * muralFar;
#endif
#ifdef ${neon}
    neonHue = albedo;
    neonDim = 1.0;
#endif
#ifdef PAINTED
    brushEdge = 0.0;
    hazeWash = 1.0;
#endif
  }
#endif
#endif
${GRAFFITI_PAINT_GLSL}#ifdef FACADE
`;

/** With the point lights: the floodlight, by night. */
export const MURAL_LAMP_GLSL = /* glsl */ `${HAS}
  vec3 toFlood = ${vec3(L.at)} - vWorldPos;
  float floodFar = length(toFlood);
  if (floodFar < ${f(L.reach)}) {
    float fall = 1.0 - floodFar / ${f(L.reach)};
    float turned = max(dot(n, toFlood / max(floodFar, 0.01)), 0.0);
    lit += ${vec3(L.color)} * ${f(L.power)} * band(1.8 * fall * fall * mix(turned, step(0.01, turned), ${f(L.even)})) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  }
#endif
`;
export const MURAL_AIR_GLSL = /* glsl */ `${HAS}
  if (mural) {
    color = mix(color, muralLight.rgb * selfLit, muralLight.a);
    fog *= ${f(MURAL.haze)};
  }
#endif
${GRAFFITI_AIR_GLSL}`;

/** What stands for the picture until it has loaded: nothing painted. */
export const noMural = (scene: Scene): RawTexture => new RawTexture(new Uint8Array(4), 1, 1, Constants.TEXTUREFORMAT_RGBA, scene, false, false, Constants.TEXTURE_NEAREST_SAMPLINGMODE);

/** Loads the picture with its mipmaps and hands it over. A file that fails is asked for again. */
export const muralTexture = (scene: Scene, folder: string, low: boolean, swap: (tex: Texture) => void): void => {
  const url = new URL(low ? MURAL_LOW_FILE : MURAL_FILE, folder).href;
  const retries = fileRetriesOf(scene.getEngine());
  const load = (): Promise<void> => new Promise((done, fail) => {
    const tex = new Texture(url, scene, { noMipmap: false, invertY: true, samplingMode: Texture.TRILINEAR_SAMPLINGMODE, onLoad: () => { swap(tex); done(); }, onError: (m) => { tex.dispose(); fail(new Error(m)); } });
    tex.wrapU = tex.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    tex.anisotropicFilteringLevel = 4;
  });
  load().catch(() => { retries.failed(url); void retries.again(url, load, () => !scene.isDisposed); });
};
