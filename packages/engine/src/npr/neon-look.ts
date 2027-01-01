import { TOWN_WALL } from "./town-mark";
import { WORN_MARK } from "./worn-mark";
import { FILM, SEEN } from "./film-curve";
import { KOI_GLOW_GLSL } from "./koi-glow";
import { NEON_FIELD } from "./neon-field";

/**
 * The light of the neons on the walls (ADR-0143 P1d-2, `?look=neony`), compiled into the facades with NEON: one reading of
 * the light in the air (`neon-field.ts`) at a pixel of a wall. The vision's four steps of light (`docs/plany/karta-wizji.md`,
 * "Światło neonów na powierzchniach"), its share that leaves a wall its own paint, and its lighter stucco. The vision holds
 * linear light, the game the screen's values, so the light is added in linear light.
 */

/** The define of the program of the facades and the ground. */
export const NEON = "NEON";
export const NEON_SAMPLER = "neonField";

export const NEON_LOOK = {
  /** Metres before the wall the light is read at. */
  off: 0.42,
  /** How square to the wall the light falls on the average: the grid keeps no direction. */
  fall: 0.75,
  /** The steps: where each begins and what it adds; half the width of its edge is this share of it, and this many pixels at the least. */
  steps: [[0.18, 0.06], [0.46, 0.24], [1.18, 0.46], [3.4, 0.8]],
  edge: { bare: 0.22, painted: 0.08 },
  soft: 2.5,
  /** How much of the light is in the steps; the rest goes on evenly, `even` strong. */
  stepped: 0.84,
  even: 0.55,
  /** All of it over the vision's. */
  gain: 1.15,
  /** The light's colour goes over to this pale one by `pale`, and `own` of it shows a wall its own paint. */
  white: [0.8, 0.74, 0.78],
  pale: 0.1,
  own: 0.45,
  /** Between the lights a wall is left this much of the dusk's cold grey: it keeps its own colour, only darker. */
  cold: 0.25,
  /**
   * Every house has one dark, clear colour at night, after the hue of its plaster: `slate` a grey or a cold one, `violet` a
   * mauve one (red over green by `red`, blue over red by `blue`), `wine` a tan, a red or a brick one, `berry` a clear ochre one, `plum`
   * every other cold one (by its `seed`: two blue houses side by side are no longer one). Under the brush, whose film turns the
   * shadows to plum, a grey one goes over to `brushed` in its shade (between these brightnesses), or it ends as violet as its neighbour. A paint clearer than
   * `clear` that is none of the last two (an awning, a door) keeps its own. The wall is turned to it by `dark` in the shade
   * and by `lit` (`lamped`: a wine one, or the lamps turned it brown) in the full light, between these brightnesses; the light makes it brighter and hardly another colour.
   */
  house: { slate: "#2f2e52", violet: "#2c2559", wine: "#502033", berry: "#501f40", plum: "#542a52", brushed: "#0d3a4e", shade: [0.14, 0.36], seed: 0.5, red: [1.085, 1.13], blue: [0.8, 0.88], clear: [0.35, 0.5], dark: 0.88, lit: 0.5, lamped: 0.72, from: 0.1, to: 0.34 },
  /**
   * By a sign: light of these strengths and up is a neon's close by. There the wall is up to `gain` brighter over all of the
   * above (a wine house by the second), and its house's colour goes over to the light's by `hue` (so too); `wide` is how much
   * it does so in any light of a neon, told by how clear its colour is (`clear`: a street lamp's is pale), and on a house that is neither violet nor wine by `cold`: a front's pink light goes into the sign's over it. The light of a pale
   * cold sign is `lilac`, as the vision's white boards are; an amber one and a street lamp turn a cold or a violet house by `warm` less.
   */
  glow: { from: 0.12, to: 0.8, gain: [-0.14, 0.7], hue: [0.55, 0.66], warm: 0.75, wide: [0.08, 0.22], clear: [0.7, 0.95], lilac: "#e29cff", cold: [0.35, 0.7] },
  /** A wall is no lamp: over this brightness it goes on up to `room` more at the most; a wine one has this much of both, and a house of each colour is so bright all over (`plum`: any cold one of that colour, `ochre`: a wine one of as clear a plaster, no roof of `tiles`, whose red over green is of these), the last two but for the light by a sign. */
  knee: { from: 0.13, room: 0.25, wine: 0.55, bright: { violet: 1.28, plum: 1.4, wine: 0.88, ochre: 1.15, clear: [0.44, 0.5], tiles: [1.4, 1.6] } },
  /** The light of the lit sky in the shade, over a wall's own paint, in linear light: the vision has 0.25 of it; a cold paint (green over red, from and from which on wholly) has more. */
  sky: { light: 0.25, tint: "#443c66", cold: [1, 1.08], more: 4 },
  /** The dusk brings a pastel wall down to a mid tone; the neons light it as much brighter than that as this power of it, or a pale front would blaze. */
  pastel: 0.7,
  /** The stucco at night over the wall in the shade and in the full light: a trim, and the lintels, sills and jambs drawn round the windows, so wide (m). */
  trim: [1.45, 1.4],
  frame: 0.13,
  /** The light of a wall's own shop fronts goes up to the third floor, so many metres over the ground floor, and this strong. */
  spill: { reach: 9, gain: 1.8 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const L = NEON_LOOK;
const F = NEON_FIELD;
const EYE = vec3(SEEN);
/** A colour as the screen has it. */
const screen = (hex: string): string => vec3([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
/** A colour as linear light. */
const linear = (hex: string): string => vec3([1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma));
/** A colour as the screen has it, at the brightness 1. */
export const hueOf = (hex: string): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const l = c.reduce((sum, x, i) => sum + x * SEEN[i]!, 0);
  return vec3(c.map((x) => x / l));
};

export const NEON_GLSL = /* glsl */ `
#ifdef NEON
uniform highp sampler3D ${NEON_SAMPLER};
/** The eye's x, the middle of the grid's height, the eye's z, and how far out the light has come, as a share of the way it goes. */
uniform vec4 neonAt;

/** How much of the light in the air is known at a place, 0..1. */
float neonKnown(vec3 p) {
  vec3 d = abs(p - neonAt.xyz);
  float far = ${f(F.fade[1])} * neonAt.w;
  return (1.0 - smoothstep(far - ${f(F.fade[1] - F.fade[0])}, far, max(d.x, d.z))) * (1.0 - smoothstep(${f(F.tall / 2 - 5)}, ${f(F.tall / 2 - 1)}, d.y));
}

${KOI_GLOW_GLSL}
/** The light in the air at a place, linear: its colour times its strength, and its strength. */
vec4 neonAround(vec3 p) {
  vec4 l = texture(${NEON_SAMPLER}, p * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
#ifdef KOI_GLOW
  return l * l * ${f(F.most)} + koiGlowOnWall(p);
#else
  return l * l * ${f(F.most)};
#endif
}

#ifdef FACADE
/** The lighter stucco of a front at night: a trim, and a frame round every window that has none of its own. */
float neonStucco(vec2 q, vec2 meta, vec3 n, float dist) {
  if (abs(n.y) > 0.5) return 0.0;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  // Without windows as well are an attic, a gable, a tower: their seed lies further on in its bin (PLAIN_WALL).
  if (style + shop < 0.5) return fract(fract(meta.y) * 256.0) < 0.65 ? 1.0 : 0.0;
  if (style > 3.5 || storey < 0.05 || q.y < storey * 1.25 || bay < 0.05) return 0.0;
  float ground = storey * 1.25;
  float u = fract(q.x / bay);
  float fy = fract((q.y - ground) / storey);
  float wide = ${f(L.frame)};
  float framed = facadeWindow(style, 0.5 + sign(u - 0.5) * max(abs(u - 0.5) - wide / bay, 0.0), clamp(fy + sign(0.52 - fy) * min(wide / storey, abs(0.52 - fy)), 0.0, 1.0));
#if defined(WORN) && !defined(WORN_LITE)
  // Near a front of 2077 has frames built round its windows: a painted one looked out from under them.
  if (meta.y > ${f(WORN_MARK - 0.5)} && !${TOWN_WALL}) framed *= smoothstep(18.0, 40.0, dist);
#endif
  return framed * (1.0 - facadeWindow(style, u, fy)) * (1.0 - smoothstep(50.0, 130.0, dist));
}

#endif

/** One step of light with a soft edge. */
float neonStep(float light, float from, float px) {
  #if defined(PAINTED)
  float w = max(${f(L.edge.painted)} * from, px);
#else
  float w = max(${f(L.edge.bare)} * from, px);
#endif
  return smoothstep(from - w, from + w, light);
}

/** A wall's colour with the neons' light \`l\` on it; paint = the wall's own, not dimmed by the dusk, known = \`neonKnown\` by night. */
vec3 neonWall(vec3 color, vec3 paint, vec4 l, float known) {
  float light = l.a * ${f(L.fall)};
  float px = min(${f(L.soft)} * fwidth(light), 0.5 * light);
#if defined(PAINTED) && defined(FACADE)
  light *= 1.0 + 0.8 * brushEdge;
#endif
  float steps = ${L.steps.map(([from, more]) => `${f(more)} * neonStep(light, ${f(from)}, px)`).join(" + ")};
  float even = light / (1.0 + 0.3 * light);
  vec3 hue = l.rgb / max(max(l.r, max(l.g, l.b)), 0.0001);
  hue = mix(hue, ${vec3(L.white)}, ${f(L.pale)});
  vec3 own = pow(paint, vec3(${f(FILM.gamma)}));
  vec3 sky = own * ${linear(L.sky.tint)} * ${f(L.sky.light)} * mix(1.0, ${f(L.sky.more)}, smoothstep(${L.sky.cold.map(f).join(", ")}, paint.g / max(paint.r, 0.001)));
  own = mix(own * hue, own * dot(hue, vec3(0.3, 0.5, 0.2)) * 1.15, ${f(L.own)});
  vec3 lit = pow(max(color, 0.0), vec3(${f(FILM.gamma)})) + own * mix(even * ${f(L.even)}, steps, ${f(L.stepped)}) * ${f(L.gain)} * known + sky * known;
  return pow(lit, vec3(${f(1 / FILM.gamma)}));
}

#ifdef FACADE
/** A floodlit monument's wall: what the neons' light adds to its own colour, up to \`room\` more. */
vec3 neonMonument(vec3 color, vec3 wall) {
  vec3 more = wall - color;
  return color + more / (1.0 + dot(more, ${EYE}) / ${f(L.knee.room)});
}

/** A wall at night in the one colour of its house (\`hue\`: its plaster's own), no brighter than a wall is, its stucco lighter; by a sign in that one's light \`l\`. */
vec3 neonHouse(vec3 color, vec3 hue, vec4 l, float seed, float stucco, float known, float night) {
  float red = smoothstep(${L.house.red.map(f).join(", ")}, hue.r / max(hue.g, 0.001));
  float blue = smoothstep(${L.house.blue.map(f).join(", ")}, hue.b / max(hue.r, 0.001));
  float wine = red * (1.0 - blue);
  float top = max(hue.r, max(hue.g, hue.b));
  float clear = (top - min(hue.r, min(hue.g, hue.b))) / max(top, 0.001);
  float plaster = max(red, 1.0 - smoothstep(${L.house.clear.map(f).join(", ")}, clear));
  float seen0 = dot(color, ${EYE});
  float knee = ${f(L.knee.from)} * mix(1.0, ${f(L.knee.wine)}, wine);
  float room = ${f(L.knee.room)} * mix(1.0, ${f(L.knee.wine)}, wine);
  float over = max(seen0 - knee, 0.0);
  float seen = (seen0 - over + over / (1.0 + over / room));
  float near = l.a * ${f(L.fall)};
  float glow = smoothstep(${f(L.glow.from)}, ${f(L.glow.to)}, near) * known;
  float ochre = smoothstep(${L.knee.bright.clear.map(f).join(", ")}, clear) * (1.0 - smoothstep(${L.knee.bright.tiles.map(f).join(", ")}, hue.r / max(hue.g, 0.001)));
  float cold = step(${f(L.sky.cold[1])}, hue.g / max(hue.r, 0.001));
  float plum = cold * step(seed, ${f(L.house.seed)}) * (1.0 - red);
  seen *= mix(1.0, mix(mix(${f(L.knee.bright.wine)}, ${f(L.knee.bright.ochre)}, ochre * (1.0 - glow)), mix(${f(L.knee.bright.violet)}, 1.0, glow), blue), red) * mix(1.0, ${f(L.knee.bright.plum)}, plum);
#if defined(PAINTED)
  vec3 grey = mix(${hueOf(L.house.brushed)}, ${hueOf(L.house.slate)}, max(cold, smoothstep(${L.house.shade.map(f).join(", ")}, seen0)));
#else
  vec3 grey = ${hueOf(L.house.slate)};
#endif
  vec3 house = mix(mix(grey, ${hueOf(L.house.plum)}, plum), mix(mix(${hueOf(L.house.wine)}, ${hueOf(L.house.berry)}, ochre), ${hueOf(L.house.violet)}, blue), red);
  float share = mix(${f(L.house.dark)}, mix(${f(L.house.lit)}, ${f(L.house.lamped)}, wine), smoothstep(${f(L.house.from)}, ${f(L.house.to)}, seen0)) * plaster;
  float bright = max(l.r, max(l.g, l.b));
  float neon = smoothstep(mix(${f(L.glow.cold[0])}, ${f(L.glow.clear[0])}, red), mix(${f(L.glow.cold[1])}, ${f(L.glow.clear[1])}, red), 1.0 - min(l.r, min(l.g, l.b)) / max(bright, 0.0001)) * smoothstep(0.02, 0.2, near) * known;
  vec3 light = pow(l.rgb / max(bright, 0.0001), vec3(${f(1 / FILM.gamma)}));
  light = mix(${screen(L.glow.lilac)}, light, max(neon, smoothstep(0.9, 1.1, l.r / max(l.b, 0.0001))));
  light /= max(dot(light, ${EYE}), 0.05);
  float warm = smoothstep(1.0, 2.0, l.g / max(l.b, 0.0001)) * smoothstep(0.9, 1.3, l.r / max(l.g, 0.0001)) * (1.0 - wine);
  house = mix(house, light, (1.0 - ${f(L.glow.warm)} * warm) * max(mix(${L.glow.wide.map(f).join(", ")}, wine) * neon, mix(${L.glow.hue.map(f).join(", ")}, wine) * glow));
  share = mix(share, ${f(L.house.dark)} * plaster, glow);
  seen *= 1.0 + mix(${L.glow.gain.map(f).join(", ")}, wine) * glow;
  seen *= 1.0 + stucco * mix(${f(L.trim[0] - 1)}, ${f(L.trim[1] - 1)}, smoothstep(${f(L.house.from)}, ${f(L.house.to)}, seen0));
  return mix(color, mix(color / max(seen0, 0.0001), house, share) * seen, night);
}
#endif
#endif
`;

/** Round the dusk's own paint, which darkens the pastels: `before` keeps the hue of the plaster, `after` how much darker it got. */
export const NEON_PAINT_GLSL = {
  before: `#ifdef NEON
  float neonNight = clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  vec3 neonHue = albedo;
  float neonDim = dot(albedo, ${EYE});
#endif
`,
  after: `#ifdef NEON
  neonDim /= max(dot(albedo, ${EYE}), 0.001);
#endif
`,
} as const;

/** After the light of the shop fronts, before the brush's shade: the wall without its panes; a roof has none of it, and by day nothing has. */
export const NEON_MAIN_GLSL = /* glsl */ `#ifdef NEON
  if (abs(n.y) < 0.5 && neonNight > 0.0) {
    float known = neonKnown(vWorldPos) * neonNight;
    // Past the light that is known there is none to read, and the wall is as it was.
    vec4 l = vec4(0.0);
    vec3 wall = color;
    if (known > 0.0) {
      l = neonAround(vWorldPos + n * ${f(L.off)});
      wall = neonWall(color, min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), l, known);
    }
    vec3 house = neonHouse(wall, neonHue, l, floor(fract(vUV2.y) * 256.0) / 256.0, neonStucco(vUV, vUV2, n, dist), known, neonNight);
#ifdef DUSK
    // A monument stands in its floodlight: its own colour and brightness, and the light by a sign over them (P1b).
    house = mix(house, neonMonument(color, wall), kept);
#endif
#ifdef WORN
    house = wearLit(house, wall, neonNight);
#endif
    color = mix(house, color, glass.a);
#ifdef NEON_AIR
    neonBehind = house;
#endif
  }
#endif
`;

/** How much of the dusk's grey is left on a wall, as GLSL. */
export const NEON_COLD = f(L.cold);

/** How much of a shop front's light is left up its wall, as GLSL. */
export const NEON_SPILL = `${f(L.spill.gain)} * pow(1.0 - clamp((q.y - ground + 0.6) / ${f(L.spill.reach)}, 0.0, 1.0), 2.0)`;
