import { type LightingRig, mixHex } from "./lighting";
import { NEON_COLD, NEON_SPILL } from "./neon-look";
import { SHOP_LIGHT, shopLine } from "./shop-fronts";
import { WORN_MARK } from "./worn-mark";

/**
 * The dusk of the "full power" look (ADR-0143 P1b, `?look=mrok`), compiled in with DUSK: the light makes islands. By the
 * lamps and the shop fronts the street and the ground floors read; the floors over them, the roofs and the sky fall to
 * near black; between the islands the paint is dim, cold and grey, and what glows keeps its colour. By day the same city
 * under a lid of cloud. Pattern: the lighting by practicals of night films, the key light falling off up the facade.
 *
 * All of it hangs on the uniform `duskNow` (`toon-dusk.ts`): 0 in the rooms, so an interior looks as it does without it.
 */

/** The define of every program the look changes. */
export const DUSK = "DUSK";

/** On the style of a landmark's vertices in the dusk look: over every style and the roofs' 16. */
export const MONUMENT_MARK = 32;

/** The vertex alpha of a door's paint in the dusk look (`door-light.ts`): between plain paint's 1 and glass's 0.66. */
export const DOOR_MARK = 0.9;

export const DUSK_LOOK = {
  /** The ambient and the moon on the city at night: at the foot of a wall and up high, and where up the wall the one ends and the other begins (m). */
  light: { street: 0.78, high: 0.32, from: 3.2, to: 9.5 },
  /** A lamp's pool on the city at night, over today's: how bright on the street and up the wall over it, and how much of its reach it keeps. */
  lamp: { street: 1.4, high: 0.55, reach: 0.6 },
  /** The brightest paint of a wall at night and by day: a pastel over `luma` comes down to it, this share of the way. */
  paint: { luma: 0.3, share: 0.8, day: 0.35 },
  /** The light a lit shop front throws on its wall: how much, and how far over the ground floor it reaches (m). */
  spill: { gain: 0.95, reach: 3.2 },
  /** Between the islands the paint greys this much, towards this cold grey, under these lumas; the grey leans this far to the hue of the district's haze. */
  cold: { share: 0.4, grey: [0.88, 0.95, 1.16], air: 0.5, from: 0.1, to: 0.34 },
  /** Of the homes lit today this many stay lit; of them this share behind heavy curtains, letting this much light through. */
  homes: { lit: 0.6, covered: 0.3, through: 0.3 },
  /** A failing lamp: its share of the lit homes, how deep it dips, never fast (rad/s), and from where on it is seen to burn still (m). */
  flicker: { share: 0.06, depth: 0.3, rates: [1.7, 0.61], gone: [40, 60] },
  /**
   * A character's rim against the dark, in the district's colour: how bright the edge is painted from close by and from
   * afar (never over it, so no cloth goes white), the turn from the eye where it begins and is whole, near and far, and
   * the distances (m) between them. A cloth whose normals look away from the eye further than `back` has no edge there,
   * it is all of one. From afar the ink's outline takes the light itself (`painted-ink.ts`), `ink` of the district's tint,
   * the less the brighter it is behind (luma): before a shop window it stays dark.
   */
  rim: { light: [0.5, 0.6], near: [0.52, 0.56], far: [0.38, 0.52], over: [4, 14], back: -0.2, ink: 0.65, behind: [0.15, 0.35] },
  /** From here on (m) a monument is drawn with the characters' firm line: the painted one thins to a hair there and the skyline's marks with it. A door has it at any distance. */
  firm: 24,
  /**
   * What the wet ground mirrors: a neon, whose hue is as clear as this, in its own colour and this much brighter; the sky
   * without its glow, in a sheen that leans this far to the district's colour and is never less than `least` in standing
   * water; and the streaks of the lamps and of the neon over today's.
   */
  wet: { neon: [0.6, 0.85], gain: 1.4, sheen: 0.6, least: 0.055, streaks: 1.6 },
  /** By day: the skylight and the sun, the grey, the glass and the gates without a lamp, and the haze. */
  day: { sky: 0.7, sun: 0.66, grey: 0.18, glass: 0.28, haze: 0.86 },
  /**
   * The sky at night over today's: the city's glow in a band behind the roofs, the dark overhead, and between which heights
   * the one gives way to the other; under the horizon, where only an eye high up looks, no glow; the clouds; and the plum on them and
   * overhead, where the glow is gone, or the night is a black hole; so much more of it over the roofs, for an eye as high (m) as from and to, and among the neons (P1d-2) a `plum` of its own there.
   */
  sky: { glow: 1.7, overhead: 0.35, from: 0.12, to: 0.45, under: 0.6, below: [-0.08, 0.02], cloud: 0.5, plum: [0.055, 0.03, 0.053], roofs: { high: [12, 24], more: 1.5, plum: [0.1025, 0.072, 0.117] } },
  /** How far a neon tube's colour goes over to its district's, and how much brighter the signs burn at night. */
  neon: { share: 0.7, gain: 1.5 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const L = DUSK_LOOK;

/** The share of today's lit homes, as GLSL. */
export const DUSK_HOMES = `mix(1.0, ${f(L.homes.lit)}, duskNow.x)`;
/** A lamp's strength on the city, `up` the wall, as GLSL. */
export const duskLamp = (up: string): string => `mix(1.0, mix(${f(L.lamp.street)}, ${f(L.lamp.high)}, ${up}), duskNow.x)`;

export const DUSK_GLSL = /* glsl */ `
#ifdef DUSK
/** x: how much of the night's dusk there is, y: of the day's, z: of the failing lamps' flicker, w: their clock (s). */
uniform vec4 duskNow;

float duskLuma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

/** The skylight (x) and the moon's or the sun's light (y) left on the city, up = 0 at the street .. 1 up high; a monument is floodlit at night and a door keeps its light. */
vec2 duskLight(float up, float kept) {
  float night = mix(1.0, mix(${f(L.light.street)}, ${f(L.light.high)}, up), duskNow.x * (1.0 - kept));
  return night * mix(vec2(1.0), vec2(${f(L.day.sky)}, ${f(L.day.sun)}), duskNow.y);
}

/** 1 on the paint of a door on a facade: a way in keeps its light, or it would sink into the wall. */
float duskDoor(float alpha) {
  return step(${f(DOOR_MARK - 0.05)}, alpha) * step(alpha, ${f(DOOR_MARK + 0.05)});
}

/** What of a lamp's light falls on the city: its pool drawn in, so the dark begins sooner. */
float duskPool(float fall) {
  return fall * mix(1.0, ${f(L.lamp.reach)}, duskNow.x);
}

/** A pastel wall's paint: down to a mid tone, its hue kept. */
vec3 duskPaint(vec3 albedo) {
  return albedo * mix(1.0, min(1.0, ${f(L.paint.luma)} / max(duskLuma(albedo), 0.001)), max(${f(L.paint.share)} * duskNow.x, ${f(L.paint.day)} * duskNow.y));
}

/** The painted city between the islands of light: greyer and colder the darker it is, in a grey of its district's air; by day greyer all over. */
vec3 duskCold(vec3 color, vec3 air) {
  float l = duskLuma(color);
  vec3 grey = mix(${vec3(L.cold.grey)}, air / max(duskLuma(air), 0.001), ${f(L.cold.air)});
  float dark = 1.0 - smoothstep(${f(L.cold.from)}, ${f(L.cold.to)}, l);
#ifdef NEON
  dark *= ${NEON_COLD};
#endif
  color = mix(color, l * grey, ${f(L.cold.share)} * dark * duskNow.x);
  return mix(color, vec3(l), ${f(L.day.grey)} * duskNow.y);
}

/** A character's colour with the rim that keeps it off the dark: its edge turned from the eye painted up to the district's tint, toEye = dot(normal, to the eye). */
vec3 duskRim(vec3 color, vec3 tint, float toEye, float dist) {
  float away = smoothstep(${L.rim.over.map(f).join(", ")}, dist);
  vec2 edge = mix(vec2(${L.rim.near.map(f).join(", ")}), vec2(${L.rim.far.map(f).join(", ")}), away);
  float rim = smoothstep(edge.x, edge.y, 1.0 - toEye) * step(${f(L.rim.back)}, toEye) * duskNow.x;
  return mix(color, max(color, tint * mix(${f(L.rim.light[0])}, ${f(L.rim.light[1])}, away)), rim);
}

/** Whether a surface of the city is drawn in the characters' firm line: a door, and a monument from afar. */
float duskFirm(float kept, float dist) {
#ifdef FACADE
  return kept * step(${f(L.firm)}, dist);
#else
  return kept;
#endif
}

/** How clear a hue is: 0 the grey of the sky .. 1 a neon's. */
float duskHue(vec3 c) {
  float v = max(c.r, max(c.g, c.b));
  return smoothstep(${L.wet.neon.map(f).join(", ")}, (v - min(c.r, min(c.g, c.b))) / max(v, 0.001));
}

/** What the wet ground sees of the sky and the city (\`raw\`): the sky as dark as it was before the look's glow. */
vec3 duskMirrored(vec3 raw) {
  return raw * mix(1.0, mix(${f(1 / L.sky.glow)}, 1.0, duskHue(raw)), duskNow.x);
}

/** What it shows of it: the neon in its own colour, the sky as a sheen of the district's; \`wet\` is today's. */
vec3 duskMirror(vec3 wet, vec3 raw, vec3 tint) {
  float v = max(wet.r, max(wet.g, wet.b));
  vec3 neon = v * ${f(L.wet.gain)} * raw / max(max(raw.r, max(raw.g, raw.b)), 0.001);
  float light = max(duskLuma(wet), ${f(L.wet.least)});
  vec3 sheen = light * mix(vec3(1.0), tint / max(duskLuma(tint), 0.001), ${f(L.wet.sheen)});
  return mix(wet, mix(sheen, neon, duskHue(raw)), duskNow.x);
}

/** The lamps' streaks on the wet ground over today's. */
float duskStreaks() {
  return mix(1.0, ${f(L.wet.streaks)}, duskNow.x);
}
#ifdef FACADE

/** 1 on a landmark (\`monument-light.ts\`), 0 on the other buildings. */
float duskMonument(vec2 meta) {
#ifdef FACADE
  if (isMural(meta)) return 1.0;
#endif
#ifdef WORN
  if (meta.y > ${f(WORN_MARK - 0.5)}) return 0.0;
#endif
  return step(${f(MONUMENT_MARK - 0.5)}, meta.y);
}

/** The day's panes and gates without a lamp behind them: dark holes under a dull sky. */
float duskGlass(float glow) {
  return mix(1.0, ${f(L.day.glass)}, duskNow.y * (1.0 - glow));
}

/** 0 on the ground floor .. 1 on the upper floors and the roofs. */
float duskUp(vec2 q, vec3 n) {
  return abs(n.y) > 0.5 ? 1.0 : smoothstep(${f(L.light.from)}, ${f(L.light.to)}, q.y);
}

/** How bright the light of a lit home is: one behind heavy curtains lets little of it out, one with a failing lamp dips now and then. */
float homeDim(float c, float row, float seed, float dist) {
  float h = hash(vec2(c * 5.0 + 1.0, row * 3.0) + seed * 61.0);
  float covered = mix(1.0, ${f(L.homes.through)}, step(h, ${f(L.homes.covered)}) * duskNow.x);
  float dip = (0.5 + 0.5 * sin(duskNow.w * ${f(L.flicker.rates[0])} + h * 900.0)) * (0.5 + 0.5 * sin(duskNow.w * ${f(L.flicker.rates[1])} + h * 370.0));
  return covered * (1.0 - ${f(L.flicker.depth)} * step(${f(1 - L.flicker.share)}, h) * dip * duskNow.z * (1.0 - smoothstep(${L.flicker.gone.map(f).join(", ")}, dist)));
}

#endif
#endif
`;

/** How far a surface keeps its light, as GLSL: a landmark and a door's paint do (the city kit's alpha is its glow). */
export const DUSK_KEPT_GLSL = /* glsl */ `#ifdef DUSK
#ifdef FACADE
  float kept = duskMonument(vUV2);
#elif defined(VERTEXCOLOR) && !defined(CITYKIT)
  float kept = duskDoor(vColor.a);
#else
  float kept = 0.0;
#endif
#endif
`;

/** After the facade's own functions: the light of the shop fronts. */
export const DUSK_WALL_GLSL = /* glsl */ `
#if defined(DUSK) && defined(FACADE)
/** The light the shop fronts throw on the wall round them, each bay's running over into the next one's. */
vec3 shopSpill(vec2 q, vec2 meta) {
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float ground = storey * 1.25;
#ifdef NEON
  float low = ${NEON_SPILL};
#else
  float low = 1.0 - smoothstep(ground - 0.6, ground + ${f(L.spill.reach)}, q.y);
#endif
  if (shop < 0.5 || low <= 0.0) return vec3(0.0);
  float sb = bay * (fract(seed * 3.1) > 0.5 ? 1.0 : 2.0);
  float x = q.x / sb - 0.5;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float c = floor(x) + float(i);
${shopLine("    float h = hash(vec2(c, seed * 53.0));")}
    vec3 front = ${SHOP_LIGHT};
${shopLine("    float open = 1.0 - step(0.8, hash(vec2(c, seed * 7.0)));")}
    float share = smoothstep(0.0, 1.0, 1.0 - abs(x - c));
    sum += front * open * share;
  }
  return sum * low * ${f(L.spill.gain)};
}
#endif
`;

/** How much brighter than today's the night sky is at the height `rise` (0 the horizon .. 1 overhead, under 0 below it), as GLSL. */
const skyLight = (rise: string): string =>
  `mix(${f(L.sky.under)}, mix(${f(L.sky.overhead)}, ${f(L.sky.glow)}, 1.0 - smoothstep(${f(L.sky.from)}, ${f(L.sky.to)}, ${rise})), smoothstep(${L.sky.below.map(f).join(", ")}, ${rise}))`;

/** The mist at the towers' feet is of the same sky. */
export const DUSK_MIST_GLSL = /* glsl */ `#ifdef DUSK
  haze *= mix(${skyLight("vRise")}, 1.0, day);
#endif
`;

/** The sky's part before the clouds go over it: the glow lies behind the roofs, overhead it is near black, and the clouds are darker than it. */
export const DUSK_SKY_GLSL = /* glsl */ `  col *= mix(1.0, ${skyLight("h")}, duskNow);
  vec3 clouds = cloudLit * mix(1.0, ${f(L.sky.cloud)}, duskNow);
#ifdef NEON
  vec3 plum = mix(${vec3(L.sky.plum)}, ${vec3(L.sky.roofs.plum)}, smoothstep(${L.sky.roofs.high.map(f).join(", ")}, vHigh)) * duskNow;
#else
  vec3 plum = ${vec3(L.sky.plum)} * duskNow * mix(1.0, ${f(L.sky.roofs.more)}, smoothstep(${L.sky.roofs.high.map(f).join(", ")}, vHigh));
#endif
  col += plum * smoothstep(${f(L.sky.from)}, ${f(L.sky.to)}, h);
  clouds += plum;
`;

/** On the neon's own streaks on the wet ground (`map-signs.ts`), as the lamps': over the signs' gain at night. */
export const DUSK_NEON_STREAK_GLSL = /* glsl */ `#ifdef DUSK
    a *= mix(1.0, ${f(L.wet.streaks)}, (neonGain - 1.0) * ${f(1 / (L.neon.gain - 1))});
#endif
`;

export const DUSK_NEON_UNIFORMS = ["neonA", "neonB", "neonShare", "neonGain"];
/** Neon in the colours of its district: \`neonA\` and \`neonB\`, whichever is nearer the tube's own hue, as bright as it was. */
export const DUSK_NEON_GLSL = /* glsl */ `
#ifdef DUSK
uniform vec3 neonA;
uniform vec3 neonB;
uniform float neonShare;
uniform float neonGain;
vec3 districtNeon(vec3 c) {
  vec3 own = c / max(max(c.r, max(c.g, c.b)), 0.001);
  vec3 to = length(own - neonA) < length(own - neonB) ? neonA : neonB;
  return mix(c, to * max(c.r, max(c.g, c.b)), neonShare);
}
#endif
`;

/** The rig under the look's day: the haze a tone darker, for a lid of cloud lets less light into it; the night's stays. */
export const duskRig = (rig: LightingRig, day: number): LightingRig =>
  day <= 0 ? rig : { ...rig, fogColor: mixHex(rig.fogColor, mixHex("#000000", rig.fogColor, L.day.haze), Math.min(1, day)) };
