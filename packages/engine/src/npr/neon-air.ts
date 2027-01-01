import { LEAF_LIGHT_GLSL } from "./leaf-light";
import { FILM, SEEN } from "./film-curve";
import { mistTilesGlsl } from "./mist-tiles";
import { NEON_FIELD } from "./neon-field";
import { NEON_LOOK, hueOf } from "./neon-look";

/**
 * The light of the neons on the street and in the mist over it (ADR-0143 P1d-2, `?look=neony`), from the grid the walls have
 * it from (`neon-field.ts`). The street takes one reading, in the walls' steps. The mist takes a few along the way to the
 * eye, off the grid's own mean over `NEON_FIELD.mist` metres: the vision marches 30 steps in a pass of its own and blurs
 * them, a mean this wide needs neither. After the vision's "vol" (`docs/plany/karta-wizji.md`, "Mgła barwna"); all in linear light.
 */

/** The define of every surface the mist lies before: all but the characters and what they hold. */
export const NEON_AIR = "NEON_AIR";
export const NEON_AIR_SAMPLER = "neonMist";
/** The light on the street from above (`NeonField.street`). */
export const NEON_STREET_SAMPLER = "neonOnStreet";

export const NEON_AIR_LOOK = {
  /** Readings on the way on a computer and on a phone, how far they go (m) and how they thin out with it. */
  steps: { full: 8, lite: 3 },
  far: 96,
  thin: 1.6,
  /** The vision's share of the light that a metre of the mist throws to the eye (its density is in the grid's mean, `mistDensity`); the game's lamps are a quarter as strong as the vision's or less. */
  light: 0.0032 * 56,
  /** It comes in over these metres from the eye: what is near stands clear of it, or the lamps wash the walls out. */
  near: [10, 50],
  /** The most light it throws to the eye (linear), neared ever slower: a street's end full of neons stays a dusk. */
  most: 0.16,
  /** What the strong light by a sign is held back by. */
  held: 3,
  /** How much clearer its colour is than the mix of all the light on the way. */
  clear: 1.1,
  /** How high over the street the mist lies (m), and its share that does not thin out with the height. */
  high: 13,
  even: 0.25,
  /**
   * The street at night has one colour between the lights (`night`), so light there as its own brightness times `dark`, less and less of it by
   * `knee`: the point lights' pools go flat. In a light it goes over to that one's hue, all of it from a light of `full` on, no clearer than
   * `clear` and a green one `cold` of the way over to cyan, and gets `strong` of its brightness on top, in the walls' steps with so soft an `edge` and `stepped` of it in them.
   * The stone is drawn over all of it: its slabs by `drawn` as strong as by day, their joints `joint` darker still.
   * `pools`, `glints`: how much of the point lights' pools and of their glints it takes the place of.
   */
  street: { night: "#523a6a", dark: 5.8, knee: 50, full: 0.36, clear: 0.46, strong: 0.055, cold: 0.7, edge: 0.75, stepped: 0.55, drawn: 1.6, joint: 0.1, pools: 0.85, glints: 0.85 },
  /** The same under the wet look (ADR-0143 P1c): darker between the lights, and none of the point lights' pools and glints, for it mirrors the lamps themselves. */
  wet: { night: "#563a70", dark: 4.3, knee: 24, full: 0.3, clear: 0.62, strong: 0.05, pools: 1, glints: 1 },
  /** On the wet street by night so much of the moon's light and of its cast shadow goes over to one even light, this share of the moon's: the cables' and the lanterns' shadows lay on the brighter stone like creepers. */
  moon: { share: 0.7, even: 0.35 },
  /** The mist under the wet look: thicker where there is much light in it and thinner between, so a lamp and a curtain stand in puffs; the middle stays. */
  puffs: { least: 0.76, more: 3.4, most: 0.26 },
  /**
   * The far end of a street under the wet look, on a computer: from and to where along the look (m), how much more light the mist there throws, how much of it goes over to the amber of the lamps, and from and to which height (m) that goes out: over the lanterns it stays violet.
   */
  end: { from: [32, 46], to: [88, 104], more: 1.3, warm: 0.62, hue: "#f08c66", high: [5, 15] },
  /** There the mist also hides what stands in it: from and to where (m), how much of it, and from and to which height (m) that goes out. */
  veil: { far: [48, 74], much: 0.45, high: [10, 24] },
  /**
   * Steam out of the manholes at the far end of the deptak, drawn by what stands behind it and so no mesh: where (x, z) and how tall (m), in the street and clear of its walls; how far off they are still drawn and how near
   * no more, half its width at the foot and how much more at the top (of its height), how fast they rise (m/s), over how many metres they go out towards what is behind, the share of the light round them and their own grey and how much of it.
   */
  columns: { at: [[350.6, -95.6, 3.4], [361, -90.6, 4.4], [387, -95.6, 5.2]], far: [95, 120], near: [12, 18], wide: [0.07, 0.32], rise: 0.45, soft: 0.6, light: 0.84, held: 0.35, own: "#cc976c", least: 0.56 },
  /** On a phone, whose three readings meet more of the lamps than of the signs: so much of it, and its colour over that. */
  phone: { much: 0.35, tint: [1, 0.96, 1.2] },
  /** A dark pane lets the mist before it through: `share` of it, `most` of its light at the most (linear), in the wall's own hue so clear; its bars, darker than these, stay drawn. */
  pane: { share: 0.3, most: 0.0016, clear: 0.55, bars: [0.008, 0.03] },
  /** The vents' steam: the vision's share of the light round it, what holds it back, its own violet, and how much of what is behind it a puff hides. */
  steam: { light: 0.62, held: 0.35, own: "#6a5c90", least: 0.22, over: 0.4 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const vec3s = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
/** A screen colour in linear light. */
const linearOf = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma);
const A = NEON_AIR_LOOK;
const F = NEON_FIELD;

/** The numbers of the street's light a look changes, by name. */
const streetNumbers = (by: Readonly<Record<"dark" | "knee" | "full" | "clear" | "strong", number>>): string => (["dark", "knee", "full", "clear", "strong"] as const).map((k) => `#define STREET_${k.toUpperCase()} ${f(by[k])}\n`).join("");

/** The most the mist throws to the eye by night, over both looks. */
export const MIST_MOST = A.puffs.most * Math.max(...A.phone.tint) ** A.clear;

/** The mist's own readings of the grid on a way from the eye: for its tiles (`mist-tiles.ts`), and for a picture that has none. */
export const NEON_SCATTER_GLSL = /* glsl */ `uniform highp sampler3D ${NEON_AIR_SAMPLER};
/** The street's height at the eye, the readings on the way, the mist's strength by night, how far the light in it is known (m). */
uniform vec4 neonAir;
/** The neons' light the mist on the way along \`ray\` to a place \`dist\` metres off throws to the eye, linear: by night, without the steam. */
vec3 neonScatter(vec3 ray, float dist) {
  float far = min(dist, neonAir.w);
  vec3 sum = vec3(0.0);
  float from = 0.0;
  for (int i = 0; i < ${A.steps.full}; i++) {
    if (float(i) >= neonAir.y) break;
    float to = far * pow((float(i) + 1.0) / neonAir.y, ${f(A.thin)});
    // The mist this near is not seen, so it is not read either.
    if (0.5 * (from + to) > ${f(A.near[0])}) {
      vec3 a = cameraPosition + ray * (0.5 * (from + to));
      vec4 l = texture(${NEON_AIR_SAMPLER}, a * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
      l *= l * ${f(F.most)};
      float high = a.y - neonAir.x;
      float lies = (${f(A.even)} + ${f(1 - A.even)} * exp(-max(high, 0.0) / ${f(A.high)})) * (1.0 - smoothstep(${f(F.tall - F.under - F.rise - 8)}, ${f(F.tall - F.under - F.rise - 2)}, high));
#ifdef WET_MIRROR
      if (neonAir.y > ${f(A.steps.full - 0.5)}) {
        float end = smoothstep(${A.end.from.map(f).join(", ")}, 0.5 * (from + to)) * (1.0 - smoothstep(${A.end.to.map(f).join(", ")}, 0.5 * (from + to))) * (1.0 - smoothstep(${A.end.high.map(f).join(", ")}, high));
        l.rgb = mix(l.rgb, mix(l.rgb, dot(l.rgb, ${vec3s(SEEN)}) * ${hueOf(A.end.hue)}, ${f(A.end.warm)}) * ${f(A.end.more)}, end);
      }
#endif
      sum += l.rgb * (to - from) * lies * smoothstep(${f(A.near[0])}, ${f(A.near[1])}, 0.5 * (from + to)) / (1.0 + ${f(A.held)} * l.a);
    }
    from = to;
  }
  float top = max(max(sum.r, max(sum.g, sum.b)), 0.0001);
  float light = top * ${f(A.light)};
#ifdef WET_MIRROR
  if (neonAir.y < ${f(A.steps.full - 0.5)}) {
    sum *= ${vec3s(A.phone.tint)};
    light *= ${f(A.phone.much)};
  }
  light *= ${f(A.puffs.least)} + ${f(A.puffs.more)} * light;
  light /= 1.0 + light / ${f(A.puffs.most)};
#else
  light /= 1.0 + light / ${f(A.most)};
#endif
  return pow(sum / top, vec3(${f(A.clear)})) * light;
}
`;

export const NEON_AIR_GLSL = /* glsl */ `
#ifdef WET_MIRROR
${streetNumbers(A.wet)}#else
${streetNumbers(A.street)}#endif
#if defined(NEON) && defined(MAP_GROUND)
uniform sampler2D ${NEON_STREET_SAMPLER};
/** The light on the street at a place of it, linear. */
vec4 neonOnGround(vec2 at) {
  vec4 l = texture2D(${NEON_STREET_SAMPLER}, at * ${f(1 / F.size)});
  return l * l * ${f(F.most)};
}

/** The slabs and joints \`groundPaint\` drew, as a factor: the light lies under them. */
float streetDrawn = 1.0;

/** The street's colour with the neons' light \`l\` on it, known = \`neonKnown\` by night. */
vec3 neonStreet(vec3 color, vec4 l, float known) {
  float light = l.a;
  float steps = ${NEON_LOOK.steps.map(([from, more]) => `${f(more)} * smoothstep(${f(from * (1 - A.street.edge))}, ${f(from * (1 + A.street.edge))}, light)`).join(" + ")};
  float more = mix(light / (1.0 + 0.3 * light) * ${f(NEON_LOOK.even)}, steps, ${f(A.street.stepped)}) * STREET_STRONG;
  vec3 hue = pow(l.rgb / max(max(l.r, max(l.g, l.b)), 0.0001), vec3(${f(1 / FILM.gamma)}));
  hue.b += ${f(A.street.cold)} * max(hue.g - max(hue.r, hue.b), 0.0);
  float clear = 1.0 - min(hue.r, min(hue.g, hue.b));
  hue = 1.0 - (1.0 - hue) * STREET_CLEAR * smoothstep(0.0, 0.5, clear) / max(clear, 0.001);
  float seen = dot(color, ${vec3s(SEEN)}) / max(streetDrawn, 0.2) * STREET_DARK;
  seen /= 1.0 + STREET_KNEE / STREET_DARK * seen;
  float its = dot(hue, ${vec3s(SEEN)});
  seen = pow(pow(seen, ${f(FILM.gamma)}) + more * pow(its, ${f(FILM.gamma)}), ${f(1 / FILM.gamma)});
#ifdef WET_MIRROR
  vec3 night = ${hueOf(A.wet.night)};
#else
  vec3 night = ${hueOf(A.street.night)};
#endif
  vec3 to = mix(night, hue / its, smoothstep(0.0, STREET_FULL, light));
  return mix(color, to * seen * streetDrawn, known);
}
#endif
#ifdef NEON_AIR
${NEON_SCATTER_GLSL}${mistTilesGlsl(MIST_MOST)}#ifdef WET_MIRROR
/** The steam's time (s), and how much of it there is where the eye is. */
uniform vec4 neonSteam;
/** Where the way along \`ray\` goes through a column of steam (x, z, how tall), a flat card turned to the eye, before \`dist\` metres: across it -1..1, up it 0..1, how much of it there is, by how near it and what is behind it are; 0: it does not. */
vec3 steamCard(vec3 ray, float dist, vec3 c) {
  float level = max(length(ray.xz), 0.001);
  vec2 way = ray.xz / level;
  float off = dot(c.xy - cameraPosition.xz, way);
  vec3 a = cameraPosition + ray * off / level;
  float y = (a.y - neonAir.x + 0.1) / c.z;
  float x = (dot(a.xz - c.xy, vec2(-way.y, way.x)) - y * y * 0.5) / ((${f(A.columns.wide[0])} + ${f(A.columns.wide[1])} * y) * c.z);
  return y < 0.0 || y > 1.0 || abs(x) > 1.0 ? vec3(0.0) : vec3(x, y, smoothstep(${A.columns.near.map(f).join(", ")}, off) * smoothstep(0.0, ${f(A.columns.soft)}, dist - off / level));
}
/** The light of the columns of steam before a place, linear: the vision's ("para"). The card is found first and its grain read once, whichever it is: they hardly ever stand one behind another. */
vec3 steamLight(vec3 ray, float dist) {
  vec3 card = vec3(0.0);
  vec3 at = vec3(0.0);
  vec3 its;
${A.columns.at.map((c) => `  its = steamCard(ray, dist, ${vec3s(c)});\n  if (its.z > 0.0) { card = its; at = ${vec3s(c)}; }`).join("\n")}
  if (card.z <= 0.0) return vec3(0.0);
  // In wisps: three sizes of grain, each drawn out upwards, and the rim eaten by them.
  vec2 q = vec2(card.x * 2.5 + at.x, card.y * at.z * 0.9 - neonSteam.x * ${f(A.columns.rise * 0.9)});
  float n = 0.5 * vnoise(q);
  n += 0.3 * vnoise(q * 2.3 + n * 2.0);
  n += 0.2 * vnoise(q * 5.1 + n * 3.0);
  float rim = abs(card.x + 0.9 * (n - 0.5));
  float much = card.z * (1.0 - smoothstep(-0.1, 1.0, rim + 1.3 * (0.5 - n))) * (1.0 - smoothstep(0.55, 1.0, abs(card.x))) * smoothstep(0.0, 0.3, card.y) * (1.0 - smoothstep(0.35, 1.0, card.y));
  vec4 l = texture(${NEON_AIR_SAMPLER}, vec3(at.x, neonAir.x + card.y * at.z, at.y) * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
  l *= l * ${f(F.most)};
  return much * (l.rgb / (1.0 + ${f(A.columns.held)} * l.a) * ${f(A.columns.light)} + ${vec3s(linearOf(A.columns.own).map((c) => c * A.columns.least))});
}
#endif
/** The neons' light the mist between the eye and a place throws to the eye, linear. */
vec3 neonHaze(vec3 p, float dist) {
  vec3 ray = (p - cameraPosition) / max(dist, 0.001);
  vec3 sum = mistIsTiled() ? mistTiled(dist) : neonScatter(ray, dist);
#ifdef WET_MIRROR
  if (neonSteam.y > 0.0) sum += steamLight(ray, dist) * neonSteam.y;
#endif
  return sum * neonAir.z;
}
#ifdef FACADE
/** The house's colour behind a pane (\`neonHouse\`). */
vec3 neonBehind = vec3(1.0);

/** What of the mist \`haze\` lies on a dark pane of the brightness \`own\`. */
vec3 neonPane(vec3 haze, float own) {
  float light = dot(haze, ${vec3s(SEEN)}) * ${f(A.pane.share)};
  light /= 1.0 + light / ${f(A.pane.most)};
  float top = max(max(neonBehind.r, max(neonBehind.g, neonBehind.b)), 0.0001);
  vec3 hue = mix(vec3(1.0), pow(max(neonBehind, 0.0) / top, vec3(${f(FILM.gamma)})), ${f(A.pane.clear)});
  return hue / dot(hue, ${vec3s(SEEN)}) * light * smoothstep(${A.pane.bars.map(f).join(", ")}, own);
}
#endif
#endif
`;

/** Before the point lights: the street has their light from the grid. */
export const NEON_STREET_LAMP_GLSL = `
#if defined(NEON) && defined(MAP_GROUND)
#ifdef WET_MIRROR
    float evened = neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
    lamp *= 1.0 - ${f(A.wet.pools)} * evened;
    if (shadowParams.z > 0.0) {
      float even = band(max(dot(n, normalize(sunDir)), 0.0)) * mix(moonCast, ${f(A.moon.even)}, ${f(A.moon.share)} * evened * wetness);
      lit += sunColor * (even - moon) * sky.y;
      moon = even;
    }
#else
    lamp *= 1.0 - ${f(A.street.pools)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
#endif`;

/** After the point lights: their glints on the street are the grid's as well. */
export const NEON_GLINT_GLSL = /* glsl */ `#if defined(NEON) && defined(MAP_GROUND)
#ifdef WET_MIRROR
  spec *= 1.0 - ${f(A.wet.glints)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#else
  spec *= 1.0 - ${f(A.street.glints)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
#endif
`;

/** The street in the neons' light, and what the leaves of the trees on it hold, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `${LEAF_LIGHT_GLSL}#if defined(NEON) && defined(MAP_GROUND)
  float streetLit = neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  if (streetLit > 0.0) color = neonStreet(color, neonOnGround(vWorldPos.xz), streetLit);
#ifdef KOI_GLOW
  // The fish of light shines on the wet stone past the grid, whose steps would show only the hue of it.
  color += koiGlowOnStreet(vWorldPos.xz).rgb * streetDrawn * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
#endif
`;

/** At the end of `groundPaint`: what it drew on the stone (its factor `k`, the joints `line`); a sett's joints are in `k` alone. */
export const NEON_DRAWN_GLSL = `#ifdef NEON
  streetDrawn = code > 3.5 && code < 4.5 ? k : pow(max(k, 0.0), ${f(A.street.drawn)}) * (1.0 - ${f(A.street.joint)} * line);
#endif
`;

/** The mist over whatever is there, after the haze; none by day nor as near as it is not seen (`near`, no steam stands there either), and nothing read for it. */
export const NEON_MIST_GLSL = /* glsl */ `#ifdef NEON_AIR
  if (neonAir.z > 0.0 && dist > ${f(A.near[0])}) {
  vec3 haze = neonHaze(vWorldPos, dist);
  float veil = 0.0;
#ifdef WET_MIRROR
  if (neonAir.y > ${f(A.steps.full - 0.5)}) veil = neonAir.z * smoothstep(${A.veil.far.map(f).join(", ")}, dist) * (1.0 - smoothstep(${A.veil.high.map(f).join(", ")}, vWorldPos.y - neonAir.x));
#endif
#if defined(NEON) && defined(FACADE)
  // In the veil a dark pane is as far behind the mist as the wall is.
  haze = mix(haze, neonPane(haze, dot(glass.rgb, ${vec3s(SEEN)})), glass.a * (1.0 - facadeGlow) * (1.0 - veil));
#endif
#ifdef WET_MIRROR
  veil *= ${f(A.veil.much)};
#endif
  color = pow(pow(max(color, 0.0), vec3(${f(FILM.gamma)})) * (1.0 - veil) + haze, vec3(${f(1 / FILM.gamma)}));
  }
#endif
`;
