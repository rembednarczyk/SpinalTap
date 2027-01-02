import { FILM, SEEN } from "./film-curve";
import { MAX_LAMP_STREAKS } from "./lamp-streaks";
import { NEON_FIELD } from "./neon-field";
import { POND } from "./koi-pond";
import { NEON_AIR_SAMPLER } from "./neon-air";
import { NEON_SAMPLER } from "./neon-look";
import { WATER_NEVER } from "./water-mask";
import { WET_PANES_GLSL } from "./wet-panes";
import { WET_POND_GLSL } from "./wet-pond";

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
  /** On a phone: a pane's light over the colour of its middle, the brush's bands as they are there, and the thin streaks of the lights over the street between the walls: how many to a radian, from which roll on, how strong, read so far along the ray (m), how clear, and from and to where they go out. */
  lite: { pane: 0.8, bands: { dark: 0.74, more: 0.52 }, streaks: { many: 37, from: [0.5, 0.95], strong: 0.55, up: 5, clear: 1.7, far: [10, 26] }, lamp: 0.6 },
  /** How far apart neighbours start the march, or its steps would show as bands. */
  jitter: 0.01,
  /**
   * The vision's pools are wide and shallow: a film of water on the stone, which it mirrors through as standing water does, by so much. The ground is painted as before,
   * and what stands in the puddles stays ADR-0084's: `broad` and `fine` metres to a grain and their weights, from and to where the film is.
   */
  film: { broad: [23, 0.72], fine: [5.3, 0.3], from: 0.49, to: 0.56, much: 1 },
  /** How much is mirrored looking straight down, and how much more at a grazing look: wet stone and standing water. */
  stone: [0.08, 0.6],
  water: [0.19, 0.78],
  /** What a merely wet stone mirrors of it. */
  held: 0.36,
  /** How uneven the surface is (the normal's lean), and how much of it leans across the look: windows side by side stay apart. */
  rough: { stone: 0.04, water: 0.004, across: 0.4 },
  /** How far up and down a reflection is drawn out, in heights of the picture: on stone from, and more by 30 m; in water. */
  drawn: { stone: 0.02, more: 0.095, water: 0.004 },
  /** The brush's bands across: from which roll on a band is bright, how bright a dark one is, and how much more a bright one: they tear the panes of a front near the eye into strokes. */
  bands: { from: 0.42, dark: 0.55, more: 0.55 },
  /**
   * By night only what glows is mirrored in its own light: under the first of \`glow\` (linear) a thing gives its brightness by \`dim\` in the night's violet, over the second all of itself, \`clear\` times as clear.
   * A grey one must be brighter by `grey` to count for a light. A white thing (a door's frame) gives \`white\` of itself, or it would outshine the signs.
   */
  glow: [0.14, 0.5],
  dim: 0.2,
  grey: 3.2,
  night: "#523a6a",
  clear: 1.36,
  /** How much of a light itself the street takes. */
  lit: 0.76,
  /** So much less of a pink one: a front of it lay on the stone as bright as it stands. */
  pink: 0.13,
  pale: { much: 0.32, from: 0.12, to: 0.42 },
  /**
   * Towards the edge of the picture what it holds gives way to the grid's light, over so much of its width and its height. A front whose top the picture cuts off goes on as it is at the edge up to
   * `front` metres over the street, or its panes would leave the street as the eye looks down; only as far as it is `sure`: the ray meets it no farther aside from
   * where the edge shows it than that share of the picture's width, and over the edge. A cable crossing the edge or a wall seen aslant left slanting shreds on the street.
   */
  edge: [0.08, 0.15],
  front: [2.5, 3.3],
  sure: { aside: [0.004, 0.02], over: [0.96, 0.99] },
  /**
   * What hangs over the street past the edge of the picture, the lanterns and the curtains' rods: strokes towards the eye in the colour the grid has at two of their heights (m) where the mirrored ray goes
   * through, `strong` at the most and half of it where the grid's light is `half`; `grey` of what its three colours share is taken out, or many lanterns together would be white. As of lights far off,
   * so `many` to a radian and so `long` (to a doubling of the way from the eye), from and to which roll on.
   */
  beyond: { high: [5.8, 7.6], many: 95, long: 2.2, from: [0.54, 0.74], strong: 2, half: 0.14, grey: 0.9 },
  /** The circle of a street lamp's light, over what is mirrored: its radius (m) and over how much of it its edge goes out, how much brighter than the stone beside it, its colour and how much of the stone's own goes over to it. */
  circle: { radius: 2.25, edge: 0.4, under: [3, 3.4], more: 0.075, inner: 0.7, color: "#ffbe72", own: 0.8 },
  /** All of it over what is there, and how much darker the stone under it gets. */
  gain: 1,
  under: 0.3,
  /** And so much more of its own light the stone loses where the reflection outshines it: the colours stay clear of its violet. */
  yields: 0.6,
  /** The game's picture is the screen's: a light at white was so many times brighter before the film. */
  white: 0.62,
  /** How dark a joint of the paving still makes what it mirrors. */
  joint: 0.3,
  /** Metres over the street the lanterns hang: a ray into the sky is looked up where it goes through that height. */
  lanterns: 6,
  /** The grid's light along the mirrored ray: where it is read (m), how strong, and the most of it. */
  grid: { at: [1.6, 3.4, 6, 9.5, 14, 20], gain: 0.075, most: 0.38, clear: 1 },
  /** And where what is mirrored is darker so many times that light in thin streaks towards the eye, so many to a radian and so long (1/m), from and to which roll on, from and to how far off what is mirrored stands (m), and from and to how far from the eye they go out (m): faint ones over the middle of the street, which mirrors but far walls and the sky. Before a front they would fill the dark between its panes, and far off the street has enough to mirror. */
  faint: { more: 3.5, many: 24, long: 0.16, from: [0.45, 0.8], past: [6, 12], far: [10, 26] },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const L = WET_MIRROR_LOOK;
const F = NEON_FIELD;
const G = f(FILM.gamma);
const vec3s = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const EYE = vec3s(SEEN);
/** A colour's hue as a light (`power` 1: as the screen has it) of the brightness 1. */
const hueOf = (hex: string, power: number = FILM.gamma): string => {
  const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** power);
  const its = c.reduce((sum, x, i) => sum + x * SEEN[i]!, 0);
  return vec3s(c.map((x) => x / its));
};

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
vec3 wetGrid(vec3 p, vec3 r) {
  vec3 sum = vec3(0.0);
${at
  .map((t, i) => {
    const wide = ((at[i + 1] ?? t * 1.4) - (at[i - 1] ?? 0)) / 2;
    return `  { vec4 l = texture(${NEON_SAMPLER}, (p + r * ${f(t)}) * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)})); l *= l * ${f(F.most)}; sum += l.rgb * ${f(wide)} * l.a / (0.4 + l.a); }`;
  })
  .join("\n")}
  sum = mix(dot(sum, ${EYE}) * ${hueOf(L.night)}, sum, ${f(L.grid.clear)}) * ${f(L.grid.gain)};
  return sum / (1.0 + max(sum.r, max(sum.g, sum.b)) / ${f(L.grid.most)});
}
`;

/** The strokes of what hangs over the street where the picture does not hold it, linear; \`look\` the way the eye looks over the ground, \`away\` how far off the street is. */
const BEYOND_GLSL = /* glsl */ `
vec3 wetBeyond(vec3 p, vec3 r, vec2 look, float away, float roll) {
  vec3 cell = vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)});
  vec2 at = vec2(atan(look.y, look.x) * ${f(L.beyond.many)}, log2(away) * ${f(L.beyond.long)});
  vec3 a = texture(${NEON_SAMPLER}, (p + r * (${f(L.beyond.high[0])} / r.y)) * cell).rgb;
  vec3 b = texture(${NEON_SAMPLER}, (p + r * (${f(L.beyond.high[1])} / r.y)) * cell).rgb;
  vec3 c = mix(a * a, b * b, wetNoise(at * 0.5 + 31.0)) * ${f(F.most)};
  float top = max(c.r, max(c.g, c.b));
  return (c - ${f(L.beyond.grey)} * min(c.r, min(c.g, c.b))) / (top + ${f(L.beyond.half)}) * ${f(L.beyond.strong)} * smoothstep(${L.beyond.from.map(f).join(", ")}, wetNoise(at)) * (0.7 + 0.5 * roll);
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
/** What by night the street takes of a thing it mirrors. */
const GLOW_GLSL = /* glsl */ `
vec3 wetGlow(vec3 c) {
  float top = max(c.r, max(c.g, c.b));
  float its = dot(c, ${EYE});
  float hued = 1.0 - min(c.r, min(c.g, c.b)) / max(top, 0.0001);
  vec3 clear = max(mix(vec3(its), c, ${f(L.clear)}), 0.0) * mix(${f(L.pale.much)}, 1.0, smoothstep(${f(L.pale.from)}, ${f(L.pale.to)}, hued)) * ${f(L.lit)} * (1.0 - ${f(L.pink)} * smoothstep(0.2, 0.5, (min(c.r, c.b) - c.g) / max(top, 0.0001)));
  return mix(${hueOf(L.night)} * its * ${f(L.dim)}, clear, smoothstep(${f(L.glow[0])}, ${f(L.glow[1])}, top / mix(${f(L.grey)}, 1.0, smoothstep(${f(L.pale.from)}, ${f(L.pale.to)}, hued))));
}
`;
/** The circles of the street lamps, on the screen's colour. */
const CIRCLE_GLSL = /* glsl */ `
/** How much of a circle's light a place \`d\` metres off the lamp and \`under\` metres under it has; a lantern by a door hangs lower than a street lamp and leaves the stone to the signs. */
float wetCircle(float d, float under) {
  return smoothstep(${f(L.circle.under[0])}, ${f(L.circle.under[1])}, under) * (1.0 - smoothstep(${f(L.circle.radius * (1 - L.circle.edge))}, ${f(L.circle.radius)}, d)) * (${f(L.circle.inner)} + ${f(1 - L.circle.inner)} * (1.0 - smoothstep(0.0, ${f(L.circle.radius * (1 - L.circle.edge))}, d)));
}
vec3 wetLit(vec3 c, float on) {
  float its = dot(c, ${EYE});
  vec3 lamp = ${hueOf(L.circle.color, 1)};
  return mix(c + lamp * ${f(L.circle.more)} * on, lamp * (its + ${f(L.circle.more)} * on), min(on * 1.3, 1.0) * ${f(L.circle.own)} * (1.0 - smoothstep(0.2, 0.5, its)));
}
`;
/** A light in eight bits, up to seven times white. */
const PACK_GLSL = /* glsl */ `
vec3 wetPack(vec3 c) { return pow(c / 7.0, vec3(1.0 / 3.0)); }
vec3 wetUnpack(vec3 c) { return c * c * c * 7.0; }
`;

/** Where the ground is wet stone: all but lawns, rails, kerbs and flights. The bare earth by a wall, a zebra and a deck hold no puddle but are as wet, or they lay in the street like a mat. */
const WET_GROUND = `(vWater.y > ${f(WATER_NEVER / 2)} || code < 5.5) && n.y > 0.6 && wetness > 0.02`;

/** What the wet ground writes last: how wet it is, for the pass. */
export const WET_MARK_GLSL = /* glsl */ `#if defined(WET_MIRROR) && defined(WATER_MASK) && !defined(WET_MIRROR_LITE)
  if (${WET_GROUND}) gl_FragColor.a = standing > 0.75 ? ${WET_MARK.water.toFixed(5)} : standing > 0.25 ? ${WET_MARK.rim.toFixed(5)} : ${WET_MARK.stone.toFixed(5)};
#endif
`;

/** The probe has no place: what it mirrors is not there. The pass and the grid have what is. */
export const WET_PROBE_GLSL = `    env *= step(0.25, standing);
#ifdef WET_MIRROR
    env = vec3(0.0);
#endif`;

/** The lamps' own streaks; the pass has the lamps themselves, and a phone draws them with the other lights over the street (`wetGleams`). */
export const WET_STREAKS_GLSL = `#if defined(WATER_MASK) && !defined(WET_MIRROR)
#ifdef DUSK
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness * duskStreaks();
#else
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness;
#endif
#endif`;

/** For the ground without a pass: before \`main\`. */
export const WET_LITE_GLSL = /* glsl */ `#if defined(WET_MIRROR_LITE) && defined(WATER_MASK)
${BANDS_GLSL}${FRESNEL_GLSL}${LIGHT_GLSL}${CIRCLE_GLSL}${WET_PANES_GLSL}
/** The lights over the street, as thin streaks towards the eye: the lamps where they are, the rest in the colour of the air there. Its alpha: how much of a lamp's hard circle the place has. */
vec4 wetGleams(vec3 p, vec3 r, float dist, float roll) {
  vec4 sum = vec4(0.0);
  if (dist < ${f(L.lite.streaks.far[1])}) {
    vec2 to = p.xz - cameraPosition.xz;
    float turn = atan(to.y, to.x) * ${f(L.lite.streaks.many)};
    // Two sizes of them, in groups: one size alone stood on the street like a fence.
    float thin = (0.6 * wetNoise(vec2(turn * 3.1, dist * 0.35)) + 0.55 * wetNoise(vec2(turn, dist * 0.16 + 7.0))) * (0.7 + 0.45 * roll);
    vec4 l = texture(${NEON_AIR_SAMPLER}, (p + r * ${f(L.lite.streaks.up)}) * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
    l *= l * ${f(F.most)};
    l.rgb = max(mix(vec3(dot(l.rgb, ${EYE})), l.rgb, ${f(L.lite.streaks.clear)}), 0.0);
    sum.rgb = l.rgb / (0.6 + l.a) * smoothstep(${L.lite.streaks.from.map(f).join(", ")}, thin) * ${f(L.lite.streaks.strong)} * (1.0 - smoothstep(${L.lite.streaks.far.map(f).join(", ")}, dist));
  }
  float level = max(length(r.xz), 0.01);
  float wide = 0.12 + 0.02 * dist + 0.1 * roll;
  for (int i = 0; i < ${MAX_LAMP_STREAKS}; i++) {
    if (float(i) >= streakCount) break;
    vec3 a = streakLamp[i].xyz - p;
    float far = max(length(a.xz), 0.1);
    if (dot(a.xz, r.xz) > 0.0) {
      float across = (a.x * r.z - a.z * r.x) / (level * wide);
      float up = (r.y / level - a.y / far) / 0.22;
      sum.rgb += streakColor[i].rgb * exp(-across * across - up * up) * ${f(L.lite.lamp)};
    }
    if (far < ${f(L.circle.radius + 0.4)}) sum.a = max(sum.a, wetCircle(far, a.y) * min(streakColor[i].r * 4.0, 1.0));
  }
  return sum;
}
vec3 wetStreet(vec3 color, vec3 p, vec3 v, float dist, float standing, float known) {
  float roll = wetBand(p.xz, dist, cameraPosition.y - p.y);
  standing = wetFilm(p.xz, standing);
  vec2 lean = (vec2(roll, wetNoise(p.zx / 1.4)) - 0.5) * mix(${f(2 * L.rough.stone)}, ${f(2 * L.rough.water)}, standing) / (1.0 + dist * 0.035);
  vec3 r = reflect(-v, normalize(vec3(lean.x, 1.0, lean.y)));
  r.y = max(r.y, 0.01);
  r = normalize(r);
  float share = wetShare(standing, v.y) * wetness * known;
  vec4 gleams = wetGleams(p, r, dist, roll);
  vec3 mirrored = (wetPanes(p, r, standing) * ${f(L.lite.pane)} + gleams.rgb) * (${f(L.lite.bands.dark)} + ${f(L.lite.bands.more)} * smoothstep(${f(L.bands.from - 0.12)}, ${f(L.bands.from + 0.12)}, roll));
  color = wetScreen(pow(max(color, 0.0), vec3(${G})) * (1.0 - ${f(L.under * 0.7)} * share) + mirrored * share * ${f(L.gain)});
  return wetLit(color, gleams.a * known * min(wetness * 1.5, 1.0));
}
#endif
`;
/** The street without a pass, after the neons' light on it and before the haze. */
export const WET_LITE_MAIN_GLSL = /* glsl */ `#if defined(WET_MIRROR_LITE) && defined(WATER_MASK)
  if (${WET_GROUND}) color = wetStreet(color, vWorldPos, v, dist, standing, neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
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

/**
 * Pass 1: the picture's light at a quarter of its size. Over the wet ground the brightest and the darkest of its four readings are left out: a drop of the rain,
 * a pixel wide, came into four places of this picture, and the stone there, so much darker than what is round it, was drawn as four dark dots round the drop (`joint`).
 */
export const WET_SMALL_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texel;
${LIGHT_GLSL}${PACK_GLSL}
void main(void) {
  vec3 sum = vec3(0.0);
  vec3 most = vec3(0.0);
  vec3 least = vec3(9.0);
  float ground = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 c = texture2D(textureSampler, vUV + vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel);
    ground += step(abs(c.a - ${WET_MARK.rim.toFixed(5)}), ${(WET_MARK.stone - WET_MARK.rim + MARK_HALF).toFixed(5)});
    c.rgb = wetLight(c.rgb);
    sum += c.rgb;
    most = max(most, c.rgb);
    least = min(least, c.rgb);
  }
  gl_FragColor = vec4(wetPack(ground > 2.5 ? 0.5 * max(sum - most - least, 0.0) : 0.25 * sum), 1.0);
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
${PLACE_GLSL}${BANDS_GLSL}${LIGHT_GLSL}${GLOW_GLSL}${PACK_GLSL}${WET_POND_GLSL}
${grid ? gridGlsl(L.grid.at) + BEYOND_GLSL : ""}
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
  vec2 leans = (vec2(broad, wetNoise(p.zx / 1.4)) * 2.0 + fine - 1.5) * lean;
  vec2 look = normalize(p.xz - eye.xz);
  leans = mix(look * dot(leans, look), leans, ${f(L.rough.across)});
  vec3 r = reflect((p - eye) / away, normalize(vec3(leans.x, 1.0, leans.y)));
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
  vec2 was = vUV;
  vec2 leaves = vec2(-1.0);
  for (int i = 0; i < ${steps}; i++) {
    vec3 a = at + rv * t;
    if (a.z < 0.05) break;
    vec2 u = onPicture(a);
    if (u.y > 1.0) leaves = mix(was, u, (1.0 - was.y) / max(u.y - was.y, 0.0001));
    if (u.x < -0.02 || u.x > 1.02 || u.y < 0.0 || u.y > 1.0) break;
    was = u;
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
${grid ? "  vec3 air = wetGrid(p, r) * sky.a;" : ""}
  vec3 none = mix(sky.rgb, wetGlow(sky.rgb), sky.a)${grid ? " + air" : ""};
  float held = 1.0;
  float sure = 1.0;
  // What stands where the ray goes out over the top of the picture, met past it.
  if (hit < 0.0 && leaves.x > 0.0 && leaves.x < 1.0 && rv.z > 0.01) {
    float on = (far(vec2(leaves.x, 0.995)) - at.z) / rv.z;
    leaves.x = onPicture(at + rv * on).x;
    on = (far(vec2(clamp(leaves.x, 0.0, 1.0), 0.995)) - at.z) / rv.z;
    if (on > 0.0 && on * r.y < ${f(L.front[1])}) {
      hit = on;
      uv = vec2(leaves.x, 0.995);
      vec2 met = onPicture(at + rv * on);
      sure = (1.0 - smoothstep(${L.sure.aside.map(f).join(", ")}, abs(met.x - leaves.x))) * smoothstep(${L.sure.over.map(f).join(", ")}, met.y);
    }
  }
  if (hit < 0.0) {
    // Into the sky, or out of the picture: the lanterns over the street are there, or the sky is.
    vec3 up = at + rv * min(${f(L.lanterns)} / r.y, 120.0);
    uv = up.z > 0.05 ? onPicture(up) : vec2(-1.0);
    held = depthAt(uv) > 0.0 ? 0.0 : 1.0;
    hit = 12.0;
  }
  vec2 edge = smoothstep(vec2(0.0), vec2(${f(L.edge[0])}), vec2(min(uv.x, 1.0 - uv.x), uv.y));
  float shown = edge.x * edge.y * max(smoothstep(0.0, ${f(L.edge[1])}, 1.0 - uv.y), sure * (1.0 - smoothstep(${f(L.front[0])}, ${f(L.front[1])}, hit * r.y)));
  held *= shown;
${grid ? "  if (shown < 1.0) none += wetBeyond(p, r, look, away, roll) * (1.0 - shown) * sky.a;\n" : ""}  vec3 light = none;
  if (held > 0.0) {
    float drawn = mix(${f(L.drawn.stone)} + ${f(L.drawn.more)} * clamp(hit / 30.0, 0.0, 1.0), ${f(L.drawn.water)}, water);
    vec3 sum = vec3(0.0);
    float all = 0.0;
    for (int i = -6; i <= 6; i++) {
      float g = exp(-float(i * i) * 0.045);
      vec2 o = clamp(uv + vec2((roll - 0.5) * drawn * 0.07, (float(i) + jitter - 0.5) * 0.28 * drawn), 0.001, 0.999);
      vec3 soft = wetUnpack(texture2D(textureSampler, o).rgb);
      vec3 its = water > 0.25 ? mix(soft, wetLight(texture2D(sceneSampler, o).rgb), 0.7 * water) : soft;
      sum += mix(its, wetGlow(its), sky.a) * g;
      all += g;
    }
    // The brush's bands lie on what is seen; on the grid's soft light they would be blots with a rim.
    vec3 seen = sum / all;
    vec2 pond = pondAt(p + r * hit, seen) * sky.a;
    seen = pondGives(seen, pond, water);
    light = mix(none, seen * (mix(${f(L.bands.dark)}, ${f(POND.street.bands.dark)}, pond.y) + mix(${f(L.bands.more)}, ${f(POND.street.bands.more)}, pond.y) * step(${f(L.bands.from)}, roll)), held);
  }
${grid ? `  light = max(light, air * ${f(L.faint.more)} * smoothstep(${L.faint.past.map(f).join(", ")}, hit) * (1.0 - smoothstep(${L.faint.far.map(f).join(", ")}, away)) * smoothstep(${L.faint.from.map(f).join(", ")}, wetNoise(vec2(atan(look.y, look.x) * ${f(L.faint.many)}, away * ${f(L.faint.long)})) * (0.7 + 0.6 * roll)));
` : ""}  gl_FragColor = vec4(wetPack(min(light, vec3(7.0))), 1.0);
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
${PLACE_GLSL}${BANDS_GLSL}${FRESNEL_GLSL}${LIGHT_GLSL}${CIRCLE_GLSL}${PACK_GLSL}
/** The street lamps near the eye, and how much of its circle each shows. */
uniform vec4 lamps[${MAX_LAMP_STREAKS}];
/** The picture's light at a quarter of its size. */
uniform sampler2D smallSampler;
uniform vec2 texel;
void main(void) {
  vec4 base = texture2D(sceneSampler, vUV);
  float water = wetMark(base.a);
  if (water < 0.0) { gl_FragColor = base; return; }
  float d = texture2D(depthSampler, vUV).r;
  if (d <= 0.0 || wet.x <= 0.02) { gl_FragColor = vec4(base.rgb, 1.0); return; }
  vec3 ray = mat3(toWorld) * seenAt(vUV, d);
  float away = length(ray);
  water = wetFilm(toWorld[3].xz + ray.xz, water);
  // Eight of the half picture's own mixes, closer together in water: the pattern its pixels start by does not show.
  vec2 o = texel * mix(1.7, 1.35, water);
  vec4 m = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 way = vec2(i == 0 || i == 3 ? 1.0 : -1.0, i < 2 ? 1.0 : -1.0);
    m += 0.15 * texture2D(textureSampler, vUV + way * o) + 0.1 * texture2D(textureSampler, vUV + vec2(way.x + way.y, way.y - way.x) * 1.4 * o);
  }
  if (m.a <= 0.01) { gl_FragColor = vec4(base.rgb, 1.0); return; }
  float clear = exp(-pow(away * wet.y, 2.0));
  float share = wetShare(water, -ray.y / away) * wet.x * clear;
  // The joints of the paving, darker than what is round them, stay drawn in the reflection.
  vec3 stone = pow(max(base.rgb, 0.0), vec3(${G}));
  float drawn = clamp((dot(stone, vec3(1.0)) + 0.002) / (dot(wetUnpack(texture2D(smallSampler, vUV).rgb), vec3(1.0)) + 0.002), ${f(L.joint)}, 1.0);
  vec3 seen = wetUnpack(m.rgb / m.a) * share * ${f(L.gain)};
  float over = dot(seen, ${EYE});
  vec3 light = stone * (1.0 - ${f(L.under * 0.7)} * share) * (1.0 - ${f(L.yields)} * over / (over + dot(stone, ${EYE}) + 0.002)) + seen * drawn;
  vec3 p = toWorld[3].xyz + ray;
  float on = 0.0;
  for (int i = 0; i < ${MAX_LAMP_STREAKS}; i++) if (lamps[i].w > 0.0) on = max(on, lamps[i].w * wetCircle(distance(p.xz, lamps[i].xz), lamps[i].y - p.y));
  gl_FragColor = vec4(wetLit(wetScreen(light), on * clear * min(1.5 * wet.x, 1.0)), 1.0);
}
`;
