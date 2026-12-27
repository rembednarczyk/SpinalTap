import { FILM } from "./film-curve";
import { NEON_FIELD } from "./neon-field";
import { NEON_SAMPLER } from "./neon-look";
import { WATER_NEVER } from "./water-mask";
import { WET_PANES_GLSL } from "./wet-panes";

/**
 * The wet street mirrors what stands over it (ADR-0143 P1c, `?look=mokro`): the panes, the signs and the lanterns where they
 * are, drawn out along the street and cut across like a pull of a flat brush. After the vision's "zloz" (`docs/plany/karta-wizji.md`,
 * "Mokry bruk"): a march in the picture, on the depth the line art has (`wet-mirror-pass.ts`). Where the picture does not
 * hold what is mirrored, the light comes off the grid of the neons (`neon-field.ts`), marched along the same mirrored ray. On a
 * phone, which has no such depth, the ground itself mirrors the lit panes near the eye (`wet-panes.ts`). How much water lies where stays ADR-0084's.
 */

/** The define of the programs of the wet street; `LITE`: mirrored by the ground itself, without a pass. */
export const WET_MIRROR = "WET_MIRROR";
export const WET_MIRROR_LITE = "WET_MIRROR_LITE";

/**
 * What the ground writes into the scene's alpha for the pass, which takes it out again: wet stone, the rim of standing water, the
 * water. Under the brush's marks, over the ink's; the water the farthest down, so that a pixel half ground and half something
 * else reads as less wet, never as more.
 */
export const WET_MARK = { stone: 248 / 255, rim: 244.5 / 255, water: 241 / 255 } as const;
const MARK_HALF = 1.75 / 255;

export const WET_MIRROR_LOOK = {
  /** Steps of the march and how each grows, on high and on medium; halvings of the last one (the vision's). */
  march: { high: { steps: 42, grow: 1.2 }, medium: { steps: 24, grow: 1.36 } },
  first: 0.12,
  /** The most a pixel of the far street counts for as its own depth (m). */
  grain: 0.8,
  halvings: 5,
  /** How deep behind what is seen a ray still meets it (m): the vision has 0.25, but no round crowns of trees, behind which every other ray went on and the leaves came out as specks. */
  thick: 1.1,
  /** On a phone: a pane's light over the colour of its middle. */
  lite: 1.15,
  /** How far apart neighbours start the march, or its steps would show as bands. */
  jitter: 0.1,
  /**
   * The vision's pools are wide and shallow: a film of water on the stone, which it mirrors through as standing water does, by so much. The ground is painted as before,
   * and what stands in the puddles stays ADR-0084's: `broad` and `fine` metres to a grain and their weights, from and to where the film is.
   */
  film: { broad: [23, 0.72], fine: [5.3, 0.3], from: 0.47, to: 0.6, much: 0.85 },
  /** How much is mirrored looking straight down, and how much more at a grazing look: wet stone and standing water. */
  stone: [0.05, 0.62],
  water: [0.12, 0.85],
  /** What a merely wet stone mirrors of it. */
  held: 0.55,
  /** How uneven the surface is (the normal's lean). */
  rough: { stone: 0.04, water: 0.004 },
  /** How far up and down a reflection is drawn out, in heights of the picture: on stone from, and more by 30 m; in water. */
  drawn: { stone: 0.02, more: 0.07, water: 0.004 },
  /** The brush's bands across: from which roll on a band is bright, how bright a dark one is, and how much more a bright one. */
  bands: { from: 0.42, dark: 0.74, more: 0.52 },
  /** All of it over what is there, and how much darker the stone under it gets. */
  gain: 1.15,
  under: 0.45,
  /** The game's picture is the screen's: a light at white was so many times brighter before the film. */
  white: 0.62,
  /** How dark a joint of the paving still makes what it mirrors. */
  joint: 0.3,
  /** Metres over the street the lanterns hang: a ray into the sky is looked up where it goes through that height. */
  lanterns: 6,
  /** The grid's light along the mirrored ray: where it is read (m), how strong, and the most of it. */
  grid: { at: [1.6, 3.4, 6, 9.5, 14, 20], gain: 0.16, most: 0.9 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const L = WET_MIRROR_LOOK;
const F = NEON_FIELD;
const G = f(FILM.gamma);

/** The brush's bands: rolls lying on the street, so they do not crawl as the eye turns, as large as they look one size from everywhere. */
const BANDS_GLSL = /* glsl */ `
float wetHash(vec2 q) {
  vec2 p = fract(q * vec2(0.1031, 0.103));
  float d = p.x * (p.y + 33.33) + p.y * (p.x + 33.33);
  p += d;
  return fract((p.x + p.y) * p.x);
}
float wetNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(wetHash(i), wetHash(i + vec2(1.0, 0.0)), u.x), mix(wetHash(i + vec2(0.0, 1.0)), wetHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
/** How much of a mirror a place of the street is: \`water\` that stands there, or the film on the stone. */
float wetFilm(vec2 at, float water) {
  return max(water, ${f(L.film.much)} * smoothstep(${f(L.film.from)}, ${f(L.film.to)}, ${f(L.film.broad[1])} * wetNoise(at / ${f(L.film.broad[0])}) + ${f(L.film.fine[1])} * wetNoise(at / ${f(L.film.fine[0])} + 0.37)));
}
/** The roll 0..1 of the band a place of the street lies in, seen from \`high\` metres over it and \`away\` metres off. */
float wetBand(vec2 at, float away, float high) {
  float size = log2(clamp(away * away * 0.022 / max(high, 0.3), 0.06, 8.0));
  float by = floor(size);
  float a = wetNoise(at / exp2(by) + by * 7.0);
  float b = wetNoise(at / exp2(by + 1.0) + (by + 1.0) * 7.0);
  return mix(a, b, smoothstep(0.35, 0.65, size - by));
}
`;

const FRESNEL_GLSL = /* glsl */ `
/** How much of the light the street mirrors: \`water\` 0 wet stone .. 1 standing water, \`down\` how straight down the eye looks. */
float wetShare(float water, float down) {
  float graze = pow(1.0 - clamp(down, 0.0, 1.0), 3.0);
  return mix(${f(L.stone[0])} + ${f(L.stone[1])} * graze, ${f(L.water[0])} + ${f(L.water[1])} * graze, water) * mix(${f(L.held)}, 1.0, water);
}
`;

/** The grid's light along a mirrored ray, linear; needs the sampler of the neons. */
const gridGlsl = (at: readonly number[]): string => /* glsl */ `
vec3 wetGrid(vec3 p, vec3 r, float roll) {
  vec3 sum = vec3(0.0);
${at
  .map((t, i) => {
    const wide = ((at[i + 1] ?? t * 1.4) - (at[i - 1] ?? 0)) / 2;
    return `  { vec4 l = texture(${NEON_SAMPLER}, (p + r * (${f(t)} * (0.8 + 0.4 * roll))) * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)})); l *= l * ${f(F.most)}; sum += l.rgb * ${f(wide)} * l.a / (0.4 + l.a); }`;
  })
  .join("\n")}
  sum *= ${f(L.grid.gain)};
  return sum / (1.0 + max(sum.r, max(sum.g, sum.b)) / ${f(L.grid.most)});
}
`;

/** Of the screen's colour the light it was, and back: over the brightest it nears white and keeps its hue. */
const LIGHT_GLSL = /* glsl */ `
vec3 wetLight(vec3 c) {
  c = pow(max(c, 0.0), vec3(${G}));
  return c / (1.0 - ${f(L.white)} * min(max(c.r, max(c.g, c.b)), 1.0));
}
vec3 wetScreen(vec3 c) {
  float top = max(c.r, max(c.g, c.b));
  if (top > 0.6) c *= (0.6 + 0.4 * (1.0 - exp((0.6 - top) / 0.4))) / top;
  return pow(max(c, 0.0), vec3(1.0 / ${G}));
}
`;
/** A light in eight bits, up to seven times white. */
const PACK_GLSL = /* glsl */ `
vec3 wetPack(vec3 c) { return pow(c / 7.0, vec3(1.0 / 3.0)); }
vec3 wetUnpack(vec3 c) { return c * c * c * 7.0; }
`;

/** What the wet ground writes last: how wet it is, for the pass. Where no water ever lies the mark is left alone. */
export const WET_MARK_GLSL = /* glsl */ `#if defined(WET_MIRROR) && defined(WATER_MASK) && !defined(WET_MIRROR_LITE)
  if (vWater.y > ${f(WATER_NEVER / 2)} && n.y > 0.6 && wetness > 0.02) gl_FragColor.a = standing > 0.75 ? ${WET_MARK.water.toFixed(5)} : standing > 0.25 ? ${WET_MARK.rim.toFixed(5)} : ${WET_MARK.stone.toFixed(5)};
#endif
`;

/** The probe has no place: what it mirrors is not there. The pass and the grid have what is. */
export const WET_PROBE_GLSL = `    env *= step(0.25, standing);
#ifdef WET_MIRROR
    env = vec3(0.0);
#endif`;

/** The lamps' own streaks; the pass has the lamps themselves. */
export const WET_STREAKS_GLSL = `#if defined(WATER_MASK) && (!defined(WET_MIRROR) || defined(WET_MIRROR_LITE))
#ifdef DUSK
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness * duskStreaks();
#else
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness;
#endif
#endif`;

/** For the ground without a pass: before \`main\`. */
export const WET_LITE_GLSL = /* glsl */ `#if defined(WET_MIRROR_LITE) && defined(WATER_MASK)
${BANDS_GLSL}${FRESNEL_GLSL}${LIGHT_GLSL}${WET_PANES_GLSL}
vec3 wetStreet(vec3 color, vec3 p, vec3 v, float dist, float standing, float known) {
  float roll = wetBand(p.xz, dist, cameraPosition.y - p.y);
  standing = wetFilm(p.xz, standing);
  vec2 lean = (vec2(roll, wetNoise(p.zx / 1.4)) - 0.5) * mix(${f(2 * L.rough.stone)}, ${f(2 * L.rough.water)}, standing) / (1.0 + dist * 0.035);
  vec3 r = reflect(-v, normalize(vec3(lean.x, 1.0, lean.y)));
  r.y = max(r.y, 0.01);
  float share = wetShare(standing, v.y) * wetness * known;
  vec3 mirrored = wetPanes(p, normalize(r)) * ${f(L.lite)} * (${f(L.bands.dark)} + ${f(L.bands.more)} * smoothstep(${f(L.bands.from - 0.12)}, ${f(L.bands.from + 0.12)}, roll));
  return wetScreen(pow(max(color, 0.0), vec3(${G})) * (1.0 - ${f(L.under * 0.7)} * share) + mirrored * share * ${f(L.gain)});
}
#endif
`;
/** The street without a pass, after the neons' light on it and before the haze. */
export const WET_LITE_MAIN_GLSL = /* glsl */ `#if defined(WET_MIRROR_LITE) && defined(WATER_MASK)
  if (vWater.y > ${f(WATER_NEVER / 2)} && n.y > 0.6 && wetness > 0.02) color = wetStreet(color, vWorldPos, v, dist, standing, neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

const PLACE_GLSL = /* glsl */ `
/** The projection: its two scales and its two shifts. */
uniform vec4 lens;
uniform mat4 toWorld;
/** x: how wet the streets are, y: the haze's density. */
uniform vec4 wet;
float wetMark(float a) {
  if (abs(a - ${WET_MARK.stone.toFixed(5)}) < ${MARK_HALF.toFixed(5)}) return 0.0;
  if (abs(a - ${WET_MARK.rim.toFixed(5)}) < ${MARK_HALF.toFixed(5)}) return 0.5;
  return abs(a - ${WET_MARK.water.toFixed(5)}) < ${MARK_HALF.toFixed(5)} ? 1.0 : -1.0;
}
vec3 seenAt(vec2 uv, float d) { return vec3((uv * 2.0 - 1.0 - lens.zw) * d / lens.xy, d); }
vec2 onPicture(vec3 at) { return (at.xy * lens.xy / at.z + lens.zw) * 0.5 + 0.5; }
`;

/** Pass 1: the picture's light at a quarter of its size. */
export const WET_SMALL_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texel;
${LIGHT_GLSL}${PACK_GLSL}
vec3 lightAt(vec2 o) { return wetLight(texture2D(textureSampler, vUV + o * texel).rgb); }
void main(void) {
  gl_FragColor = vec4(wetPack(0.25 * (lightAt(vec2(-1.0, -1.0)) + lightAt(vec2(1.0, -1.0)) + lightAt(vec2(-1.0, 1.0)) + lightAt(vec2(1.0, 1.0)))), 1.0);
}
`;

/** Pass 2, at half the size: what each wet pixel mirrors. */
export const wetTraceFragment = (quality: "high" | "medium", grid: boolean): string => {
  const { steps, grow } = L.march[quality];
  return /* glsl */ `
precision highp float;
precision highp sampler3D;
varying vec2 vUV;
/** The small picture's light. */
uniform sampler2D textureSampler;
uniform sampler2D sceneSampler;
uniform sampler2D depthSampler;
${grid ? `uniform highp sampler3D ${NEON_SAMPLER};` : ""}
uniform vec2 size;
uniform mat4 view;
/** The sky's own light, and by night 1. */
uniform vec4 sky;
${PLACE_GLSL}${BANDS_GLSL}${LIGHT_GLSL}${PACK_GLSL}
${grid ? gridGlsl(L.grid.at) : ""}
vec2 texelOf(vec2 uv) { return (floor(uv * size) + 0.5) / size; }
float depthAt(vec2 uv) { return texture2D(depthSampler, texelOf(uv)).r; }
float far(vec2 uv) { float d = depthAt(uv); return d > 0.0 ? d : 100000.0; }
void main(void) {
  float water = wet.x > 0.02 ? wetMark(texture2D(sceneSampler, texelOf(vUV)).a) : -1.0;
  float d = depthAt(vUV);
  if (water < 0.0 || d <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 eye = toWorld[3].xyz;
  vec3 at = seenAt(texelOf(vUV), d);
  vec3 p = (toWorld * vec4(at, 1.0)).xyz;
  float away = distance(p, eye);
  float roll = wetBand(p.xz, away, eye.y - p.y);
  water = wetFilm(p.xz, water);
  float fine = wetNoise(p.xz / 0.37);
  float broad = wetNoise(p.xz / 1.4 + 9.0);
  float lean = mix(${f(L.rough.stone)}, ${f(L.rough.water)}, water) / (1.0 + away * 0.035);
  vec3 r = reflect((p - eye) / away, normalize(vec3(((broad - 0.5) * 2.0 + fine - 0.5) * lean, 1.0, ((wetNoise(p.zx / 1.4) - 0.5) * 2.0 + fine - 0.5) * lean)));
  r.y = max(r.y, 0.01);
  r = normalize(r);
  vec3 rv = mat3(view) * r;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  // How much farther the street is a pixel on: nearer than that a flat ray would meet the very stone it leaves.
  float grain = min(away * away / (max(eye.y - p.y, 0.3) * lens.y * 0.5 * size.y), ${f(L.grain)});
  float t = (${f(L.first)} + grain) * (1.0 + ${f(L.jitter)} * jitter);
  float before = 0.0;
  float hit = -1.0;
  vec2 uv = vec2(0.0);
  for (int i = 0; i < ${steps}; i++) {
    vec3 a = at + rv * t;
    if (a.z < 0.05) break;
    vec2 u = onPicture(a);
    if (u.x < -0.02 || u.x > 1.02 || u.y < 0.0 || u.y > 1.0) break;
    float there = far(u);
    float past = a.z - there;
    if (past > grain && past < ${f(L.thick)} + grain + (t - before) * 1.6 + there * 0.01) {
      float lo = before;
      float hi = t;
      uv = u;
      for (int m = 0; m < ${L.halvings}; m++) {
        float mid = 0.5 * (lo + hi);
        vec3 b = at + rv * mid;
        vec2 w = onPicture(b);
        if (b.z > far(w)) { hi = mid; uv = w; } else lo = mid;
      }
      hit = hi;
      break;
    }
    before = t;
    t *= ${f(grow)};
  }
  vec3 none = sky.rgb${grid ? ` + wetGrid(p, r, roll) * sky.a` : ""};
  float held = 1.0;
  if (hit < 0.0) {
    // Into the sky, or out of the picture: the lanterns over the street are there, or the sky is.
    vec3 up = at + rv * min(${f(L.lanterns)} / r.y, 120.0);
    uv = up.z > 0.05 ? onPicture(up) : vec2(-1.0);
    held = depthAt(uv) > 0.0 ? 0.0 : 1.0;
    hit = 12.0;
  }
  vec2 edge = smoothstep(vec2(0.0), vec2(0.06), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv);
  held *= edge.x * edge.y;
  vec3 light = none;
  if (held > 0.0) {
    float drawn = mix(${f(L.drawn.stone)} + ${f(L.drawn.more)} * clamp(hit / 30.0, 0.0, 1.0), ${f(L.drawn.water)}, water);
    vec3 sum = vec3(0.0);
    float all = 0.0;
    for (int i = -6; i <= 6; i++) {
      float g = exp(-float(i * i) * 0.045);
      vec2 o = clamp(uv + vec2((roll - 0.5) * drawn * 0.15 + (jitter - 0.5) * drawn * 0.05, (float(i) + jitter - 0.5) * 0.28 * drawn), 0.001, 0.999);
      vec3 soft = wetUnpack(texture2D(textureSampler, o).rgb);
      sum += (water > 0.25 ? mix(soft, wetLight(texture2D(sceneSampler, o).rgb), water) : soft) * g;
      all += g;
    }
    light = mix(none, sum / all, held);
  }
  light *= ${f(L.bands.dark)} + ${f(L.bands.more)} * step(${f(L.bands.from)}, roll);
  gl_FragColor = vec4(wetPack(min(light, vec3(7.0))), 1.0);
}
`;
};

/** Pass 3, full size: the reflection on the scene, and the ground's mark taken out again. */
export const WET_MIX_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
/** What is mirrored, at half the size; its alpha: there is something. */
uniform sampler2D textureSampler;
uniform sampler2D sceneSampler;
uniform sampler2D depthSampler;
${PLACE_GLSL}${BANDS_GLSL}${FRESNEL_GLSL}${LIGHT_GLSL}${PACK_GLSL}
/** The picture's light at a quarter of its size. */
uniform sampler2D smallSampler;
uniform vec2 texel;
void main(void) {
  vec4 base = texture2D(sceneSampler, vUV);
  float water = wetMark(base.a);
  if (water < 0.0) { gl_FragColor = base; return; }
  float d = texture2D(depthSampler, vUV).r;
  // Four of the half picture's own mixes: a pixel's step in it does not show.
  vec4 m = 0.25 * (texture2D(textureSampler, vUV + 1.5 * texel) + texture2D(textureSampler, vUV - 1.5 * texel) + texture2D(textureSampler, vUV + vec2(1.5, -1.5) * texel) + texture2D(textureSampler, vUV - vec2(1.5, -1.5) * texel));
  if (d <= 0.0 || m.a <= 0.01 || wet.x <= 0.02) { gl_FragColor = vec4(base.rgb, 1.0); return; }
  vec3 ray = mat3(toWorld) * seenAt(vUV, d);
  float away = length(ray);
  water = wetFilm(toWorld[3].xz + ray.xz, water);
  float share = wetShare(water, -ray.y / away) * wet.x * exp(-pow(away * wet.y, 2.0));
  // The joints of the paving, darker than what is round them, stay drawn in the reflection.
  vec3 stone = pow(max(base.rgb, 0.0), vec3(${G}));
  float drawn = clamp((dot(stone, vec3(1.0)) + 0.002) / (dot(wetUnpack(texture2D(smallSampler, vUV).rgb), vec3(1.0)) + 0.002), ${f(L.joint)}, 1.0);
  vec3 light = stone * (1.0 - ${f(L.under * 0.7)} * share) + wetUnpack(m.rgb / m.a) * share * drawn * ${f(L.gain)};
  gl_FragColor = vec4(wetScreen(light), 1.0);
}
`;
