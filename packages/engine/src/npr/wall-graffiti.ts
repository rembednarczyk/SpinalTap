import { TAG_PAINTS } from "@seki/core";
import { Constants, type Scene, Texture } from "../babylon";
import { fileRetriesOf } from "../file-retry";
import { GRAFFITI_ATLAS } from "../renderer/mapcity/graffiti-atlas.generated";

/**
 * The graffiti's paint (ADR-0143 P3i), a part of the street furniture's material: a vertex whose uv is over the 0 to 1 of the block's other quads is a piece of
 * graffiti, its uv in the atlas' texels and its colour what `graffitiModel` put there. Where there is no paint the piece is cut
 * away and the wall's own plaster shows, so the paint takes the lamps, the rain and the fog where it lies.
 */
export const GRAFFITI = "GRAFFITI";
export const GRAFFITI_SAMPLER = "graffitiSampler";
export const GRAFFITI_FILE = "graffiti.webp";
/** The phone's, half as wide and as high. */
export const GRAFFITI_LOW_FILE = "graffiti-low.webp";

/** From which uv on a pixel is paint: half way to the atlas' first texel of it, over the 1 a quad of any other furniture ends at (`MeshSink`). */
export const PAINT_FROM = GRAFFITI_ATLAS.left / 2;

export const SPRAY = {
  /** How light the paint is under the lamps. */
  paint: 0.92,
  /** The flakes: how much of the noise's height has come off a faded piece and how much more of an old one (8 and 16 % of the paint), and the noise's two grains, per texel: narrower than half a tag's stroke. */
  chipped: [0.235, 0.115], grain: [0.05, 0.24],
  /** Age shows mostly in the colour: how far an old one has gone to chalk. */
  faded: 0.42,
  /** How bright the shining paint is by night. */
  glow: 0.37,
  /** From which cover on the paint is whole: under it its grains thin out into the wall. */
  whole: 0.74,
  /**
   * The mist round a stroke is thin, so the plaster shows through its grains: their light is the plinth band's or the plaster's
   * and so much of the paint's, up to the paint's own between the two covers. A lone pixel far lighter than the wall comes out
   * of the picture's sharpening and smoothing as a dark cross of the opposite hue.
   */
  mist: { band: 0.3, wall: 0.55, own: 0.22, from: 0.45, to: 1 },
  /** The light a wall's shade leaves on it by day and by night, and a mural's floodlight: how much, of what hue, gone where the light on it is so many times more. */
  shade: { day: 0.295, night: 0.5, mural: 0.74, hue: [1, 0.95, 1.06], gone: 1.6 },
  /** How much of its own colour it keeps in light of another. */
  keep: 0.6,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const SIZE = `vec2(${f(GRAFFITI_ATLAS.width)}, ${f(GRAFFITI_ATLAS.height)})`;

/** The can by its number, from 8 up. */
const CANS = TAG_PAINTS.map((c, i) => `${i < TAG_PAINTS.length - 1 ? `can < ${f(i + 8.5)} ? ` : ""}vec3(${[1, 3, 5].map((k) => f(Number((parseInt(c.slice(k, k + 2), 16) / 255).toFixed(3)))).join(", ")})`).join(" : ");

export const GRAFFITI_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
uniform sampler2D ${GRAFFITI_SAMPLER};
vec4 sprayLight = vec4(0.0);
#endif
`;

export const GRAFFITI_PAINT_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  vec2 sprayX = dFdx(vUV);
  vec2 sprayY = dFdy(vUV);
  if (vUV.x > ${f(PAINT_FROM)}) {
    vec4 spray = textureGrad(${GRAFFITI_SAMPLER}, vUV / ${SIZE}, sprayX / ${SIZE}, sprayY / ${SIZE});
    float age = vColor.r;
    // Flakes off in small patches; the word stays whole.
    float flake = 0.3 * vnoise(vUV * ${f(SPRAY.grain[0])}) + 0.7 * vnoise(vUV * ${f(SPRAY.grain[1])});
    float left = spray.a * (1.0 - step(0.01, age) * smoothstep(0.0, 0.05, ${f(SPRAY.chipped[0])} + ${f(SPRAY.chipped[1])} * age - flake));
    // A can's edge: its grains rarer and rarer, on the wall itself from near, a pixel each from afar.
    vec2 speck = max(length(sprayX), length(sprayY)) < 0.5 ? floor(vUV * 2.0) : gl_FragCoord.xy;
    float grain = fract(52.9829189 * fract(dot(speck, vec2(0.06711056, 0.00583715))));
    if (left / ${f(SPRAY.whole)} <= 0.03 + 0.97 * grain) discard;
    // The hue turns round the greys, its light kept; a tag is sprayed from a can of its own.
    float can = floor(vColor.g * 16.0 + 0.5);
    float turn = can * 0.78539816;
    vec3 axis = vec3(0.57735);
    vec3 paint = spray.rgb * cos(turn) + cross(axis, spray.rgb) * sin(turn) + axis * dot(axis, spray.rgb) * (1.0 - cos(turn));
    paint += dot(spray.rgb - paint, vec3(0.3, 0.59, 0.11));
    if (can > 7.5) paint = ${CANS};
    paint = clamp(paint, 0.0, 1.0);
    paint = mix(paint, vec3(0.8 * dot(paint, vec3(0.3, 0.59, 0.11)) + 0.12), ${f(SPRAY.faded)} * age);
    float paintLight = max(dot(paint, vec3(0.3, 0.59, 0.11)), 0.02);
    float mist = mix(vColor.b > 0.06 && vColor.b < 0.25 ? ${f(SPRAY.mist.band)} : ${f(SPRAY.mist.wall)}, paintLight, ${f(SPRAY.mist.own)});
    paint = min(paint * mix(mist / paintLight, 1.0, smoothstep(${f(SPRAY.mist.from)}, ${f(SPRAY.mist.to)}, left / ${f(SPRAY.whole)})), 1.0);
    albedo = paint * ${f(SPRAY.paint)};
    sprayLight = vec4(paint, vColor.b);
  }
#endif
`;

/** Before the haze: the paint keeps its own colour and is no black hole in the shade, a mural has its floodlight by night, and the shining paint shines. */
export const GRAFFITI_AIR_GLSL = /* glsl */ `#ifdef ${GRAFFITI}
  if (vUV.x > ${f(PAINT_FROM)}) {
    float dark = clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
    float light = dot(color, vec3(0.3, 0.59, 0.11)) / max(dot(albedo, vec3(0.3, 0.59, 0.11)), 0.02);
    color = mix(color, albedo * light, ${f(SPRAY.keep)});
    float least = mix(${f(SPRAY.shade.day)}, sprayLight.a > 0.25 && sprayLight.a < 0.75 ? ${f(SPRAY.shade.mural)} : ${f(SPRAY.shade.night)}, dark);
    color += albedo * vec3(${SPRAY.shade.hue.map(f).join(", ")}) * least * max(1.0 - light / (least * ${f(SPRAY.shade.gone)}), 0.0);
    color = mix(color, sprayLight.rgb, step(0.75, sprayLight.a) * ${f(SPRAY.glow)} * dark);
  }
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
