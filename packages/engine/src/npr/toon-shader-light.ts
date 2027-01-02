/*
 * How the toon shader lights a surface and paints its shade, parts of `main` in `TOON_FRAGMENT` in the order they run (ADR-0142 C0):
 * what the shading of the characters changes stands here, the city's own light in `dusk-look.ts` and `neon-*.ts`.
 */
import { DUSK_LOOK } from "./dusk-look";
import { CROWD_HAIR, SHEET_FILM, SHEET_TONES } from "./sheet-tones";

/** The numbers of the sheet shading (ADR-0142). */
export const SHEET_LOOK = {
  /** Where the key stands, round the figure: towards the eye, to the sun's side of it, and up. */
  key: { eye: 0.64, side: 0.6, up: 0.42 },
  /** The sun crossing the line of sight takes the key over from one side to the other within so much of its way: no jump as the camera turns. */
  turn: 0.08,
  /** The two hard edges: the turn to the key under which a surface is in the shade (skin and hair later: a third of a face, not half), and away from it past which in the deep one. */
  edge: { shade: 0.36, skin: 0.1, deep: 0.62 },
  /** The levels of the shade map under which a line is drawn there (the lips'), and how much of the paint it leaves. */
  drawn: { at: [4, 14], left: [0.52, 0.42, 0.42] },
  /** How many of the shade map's 255 levels over or under 128 move the edge by a whole turn. */
  map: 80,
  /** The sum of the lights is brought under white: how fast it fills, and how much of its hue goes to white in the sky's light and in a lamp's. */
  exposure: 5,
  white: { sky: 0.4, lamp: 0.1, skin: 0.85 },
  /** A dark cloth is lifted by its `kind`, all of it up to the one brightness and none from the other on: a black one has a shade to see. Lifted in its own colour, `grey` of it in none: navy stays navy. */
  dark: [0.04, 0.24],
  grey: 0.3,
  /** The paint's colour drawn apart from its grey: on cloth and hair, and on skin. */
  vivid: { cloth: 1.55, skin: 1 },
  /** Its brights drawn up and its darks down, about the one brightness: how much. */
  contrast: { at: 0.3, by: 1.7, skin: 0.5 },
  /** What is painted white keeps a light shade: from which brightness that begins and is whole (`at`), what share of the way to white its shade goes (`shade`), and how much brighter the paint itself gets (`white`; more would wash out the folds of an apron in the sun). */
  pale: { at: [0.55, 0.8], shade: 0.5, white: 0.05 },
  /** The least of its colour that dyed hair has at its roots. */
  roots: 0.5,
  /** From which turn to the sun on a figure's own shadow counts. */
  own: 0.1,
  /** The wet street's light under an umbrella: its share of the district's tint on the wedges turned one way and the other. */
  under: [0.3, 0.15],
  /** In the sun's full day the sky is white: a garment is the colour the catalogue gives it. How white, and at which light of the sky that begins and is whole. */
  day: { white: 0.95, from: 1.15, to: 1.55 },
  /** The share of the characters' fill, and of the sun left in a building's shadow. */
  fill: 0.35,
  shaded: 0.36,
  /** What a building's shadow takes of the light, in the sun's full day. */
  city: 0.2,
  /** A lamp's light on a figure, the same all round it: the shade is the key's alone, or a second and weaker one fell across the face. How far from its middle a point is still the figure's (m). */
  lamp: { round: 0.68, body: 1.2 },
  /** The light from behind, across from the key: how strong. */
  back: 0.8,
  /**
   * On hair it is the hair's own colour, so many times as bright at most, and fades in from the edge over so much (m): in white it lay on long red hair as a stripe of another colour.
   */
  hair: { bright: 2, deep: 0.03 },
  /** It is none on an edge where the surface turns so fast that the light would be under two pixels wide (the turn in a pixel, from, to): a row of dots. */
  narrow: [0.12, 0.2],
} as const;

const S = SHEET_LOOK;
const vec = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const pair = (p: readonly number[]): string => p.map(f).join(", ");

/** The drawing's colour by the file's (`SHEET_FILM`), a broken line as the sum of its bends. */
const filmBack = (c: string): string => {
  const { file, drawn } = SHEET_FILM;
  const slope = (row: readonly number[], i: number): number => (i < 0 ? 0 : (row[i + 1]! - row[i]!) / (file[i + 1]! - file[i]!));
  return file.slice(0, -1).map((x, i) => `vec3(${drawn.map((row) => (slope(row, i) - slope(row, i - 1)).toFixed(4)).join(", ")}) * max(${c} - ${(x / 255).toFixed(4)}, 0.0)`).join(" + ");
};

/** What the sheet shading takes besides. */
export const SHEET_GLSL = /* glsl */ `#ifdef SHEET
/** What the material's tone multiplies the paint by in the light, the shade and the deepest shade. */
uniform vec3 sheetLight;
uniform vec3 sheetShade;
uniform vec3 sheetDeep;
/** How much of the light from behind it takes. */
uniform float sheetEdge;
/** 1 when the texture comes decoded from sRGB: the paint is mixed and shown as it was painted. */
uniform float sheetGamma;
/** 1 on a file painted brighter for today's shading. */
uniform float sheetFilm;
/** x: 1 on skin, -1 on an eye, y: how much a dark paint is lifted. */
uniform vec2 sheetKind;
/** How much of skin a point is (the crowd's by its colour). */
float sheetSkin = 0.0;
/** 1 on hair. */
float sheetHair = 0.0;
#ifndef INSTANCES
/** Its place in the world is the figure's. */
uniform mat4 world;
#endif
#ifdef SHEET_MAP
/** The shade painted into the file (128 neutral, darker falls into the shade sooner). */
uniform sampler2D sheetSampler;
#endif
/**
 * Whether an edge turned from the eye is the figure's outline (1) or a hollow, where the smoothed normals turn as well (0: a crotch, an armpit, under a buttock):
 * the surface itself turns away and bulges, and does not look down. \`away\`: 0 close by, 1 from afar, where a rim begins at a lesser turn.
 */
float outerEdgeOf(vec3 right, vec3 down, vec2 deeper, vec2 bend, vec3 n, vec3 v, float away) {
  float turned = abs(dot(normalize(cross(right, down) + 1e-12), v));
  float bulge = dot(bend, deeper) / max(dot(deeper, deeper), 1e-12);
  return (1.0 - smoothstep(mix(0.5, 0.64, away), mix(0.65, 0.8, away), turned)) * (1.0 - smoothstep(0.0, 2.0, bulge)) * smoothstep(-0.35, -0.05, n.y);
}
float outerEdge(vec3 n, vec3 v, float away) {
  float d = length(cameraPosition - vWorldPos), facing = dot(n, v);
  return outerEdgeOf(dFdx(vWorldPos), dFdy(vWorldPos), vec2(dFdx(d), dFdy(d)), vec2(dFdx(facing), dFdy(facing)), n, v, away);
}
/** Hair in a light on its edge: its own colour, so many times as bright at most. */
vec3 hairGlow(vec3 hair) {
  return hair * min(${f(S.hair.bright)}, 1.0 / max(max(hair.r, hair.g), max(hair.b, 0.01)));
}
/** How much of that light is so far (m) from the edge, the surface turning so much in a pixel. */
float hairEdge(float toEdge, float turn) {
  return (1.0 - smoothstep(0.0, ${f(S.hair.deep)}, toEdge)) * (1.0 - smoothstep(${pair(S.narrow)}, turn));
}
/** The same at a pixel, for the lights of the night. */
float hairEdgeAt(vec3 n, vec3 v) {
  float facing = dot(n, v);
  vec3 right = dFdx(vWorldPos);
  float turn = length(vec2(dFdx(facing), dFdy(facing)));
  return hairEdge(max(facing, 0.0) * length(right - v * dot(right, v)) / max(turn, 1e-5), turn);
}
vec3 sheetPainted(vec3 c) {
  c = mix(c, mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(0.41667)) - 0.055, step(0.0031308, c)), sheetGamma);
  // Every other file's paint is as it is, spared the curve's price.
  if (sheetFilm <= 0.0) return c;
  const vec3 eye = vec3(0.299, 0.587, 0.114);
  vec3 drawn = ${filmBack("c")};
  float seen = dot(c, eye);
  return mix(c, min(drawn * pow(seen / max(dot(drawn, eye), 0.004), ${f(SHEET_FILM.keep)}), 1.0), sheetFilm * (1.0 - smoothstep(${pair(SHEET_FILM.bright)}, seen)));
}
#endif
`;

/**
 * The key of the sheet shading: it stands on the sun's side of the view, two thirds towards the eye, so the shade falls in large shapes
 * and on the side the city's does. \`moon\`: 1 in the light, 0 in the shade; \`deep\`: the deepest shade; \`thrown\`: the city's shadow and the figures'.
 */
export const SHEET_KEY_GLSL = /* glsl */ `  vec3 sun = normalize(sunDir);
  vec3 eyeWay = normalize(vec3(v.x, 0.0, v.z) + 1e-4);
  vec3 sideWay = vec3(eyeWay.z, 0.0, -eyeWay.x);
  float across = dot(sun, sideWay);
  sideWay *= across / (abs(across) + ${f(S.turn)});
  // The crowd's boxes: a key from above laid the edge aslant across a flat wall, a level one lays it upright.
#ifdef SHEET_VERTEX_TONE
  float turn = max(dot(normalize(vec3(n.x, 0.0, n.z) + 1e-4), normalize(eyeWay * ${f(S.key.eye)} + sideWay * ${f(S.key.side)})), n.y * 2.0 - 1.0);
#else
  float turn = dot(n, normalize(eyeWay * ${f(S.key.eye)} + sideWay * ${f(S.key.side)} + vec3(0.0, ${f(S.key.up)}, 0.0)));
#endif
#ifdef SHEET_MAP
  float mapped = texture2D(sheetSampler, vUV).r * 255.0;
  turn += (mapped - 128.0) / ${f(S.map)};
#endif
  float soft = max(0.012, fwidth(turn) * 0.7);
  ownBias = ownBiasAt(dot(n, sun));
  vec2 thrown = moonShadow();
  // Read by the leaves' light (\`leaf-light.ts\`), whose code the crowd's material has too.
  float moonCast = min(thrown.x, thrown.y);
  float shadeAt = sheetKind.y > 0.0 ? ${f(S.edge.shade)} : ${f(S.edge.skin)};
  float own = max(0.012, fwidth(dot(n, sun)) * 0.7);
  float moon = smoothstep(shadeAt - soft, shadeAt + soft, turn) * mix(1.0, thrown.y, smoothstep(-own, own, dot(n, sun) - ${f(S.own)}));
  float deep = smoothstep(${f(S.edge.deep)} - soft, ${f(S.edge.deep)} + soft, -turn) * (1.0 - moon);
  vec3 lit = ambientColor + sunColor * mix(${f(S.shaded)}, 1.0, thrown.x) + fillColor * fill * ${f(S.fill)};
  float skyLit = max(lit.r, max(lit.g, lit.b));
`;

/** Number of point lights the toon shader evaluates per fragment. */
export const MAX_POINT_LIGHTS = 8;

/** The key of what has a `fill` (the characters), from the camera's side: added to `lit`, and to `moon`, the share of the lit paint. */
export const LIGHT_KEY_GLSL = /* glsl */ `  if (fill > 0.0) {
    vec3 key = normalize(v + vec3(0.0, 0.35, 0.0));
    // Wrapped: anything roughly facing the camera lands in the lit band (flat anime faces).
    float k = band(max(dot(n, key), 0.0) * 0.6 + 0.4 * step(0.0, dot(n, v)));
    lit += fillColor * k * fill;
    moon = max(moon, k * fill * 0.8);
  }
`;

/** The street's lamps: each a band of `lit`, and its highlight on what is glossy in `spec`. */
export const LIGHT_LAMPS_GLSL = /* glsl */ `  vec3 lampSeen = vWorldPos;
#ifdef SHEET
#ifndef INSTANCES
  // A lamp lights a figure as a whole, from where it stands: measured at each point, one by the head laid a soft glow across the hair and the face.
  vec3 figureAt = vec3(world[3].x, vWorldPos.y, world[3].z);
  lampSeen = mix(vWorldPos, figureAt, step(length(figureAt - vWorldPos), ${f(S.lamp.body)}));
#endif
#endif
  for (int i = 0; i < ${MAX_POINT_LIGHTS}; i++) {
    if (float(i) >= pointCount) break;
    vec3 toL = pointPos[i].xyz - lampSeen;
    float d = length(toL);
    vec3 l = toL / max(d, 0.0001);
    float att = clamp(1.0 - d / pointPos[i].w, 0.0, 1.0);
    att *= att;
    vec4 clip = pointClip[i];
    att *= step(clip.x, vWorldPos.x) * step(vWorldPos.x, clip.z) * step(clip.y, vWorldPos.z) * step(vWorldPos.z, clip.w);
    att *= step(pointClipY[i].x, vWorldPos.y) * step(vWorldPos.y, pointClipY[i].y);
    float ndl = max(dot(n, l), 0.0);
#ifdef SHEET
    lit += pointColor[i].rgb * pointColor[i].a * att * ${f(S.lamp.round)};
#elif defined(DUSK)
    lit += pointColor[i].rgb * pointColor[i].a * (fill > 0.0 ? band(ndl * att * 1.8) : band(duskPool(ndl * att * 1.8)) * lamp);
#else
    lit += pointColor[i].rgb * pointColor[i].a * band(ndl * att * 1.8);
#endif
    // A face turned from the light gets no highlight of it: else a lamp over a ceiling glows
    // on its underside along the eye's line to it (G-490).
    if (g > 0.0 && ndl > 0.0) {
      vec3 h = normalize(l + v);
      float s = pow(max(dot(n, h), 0.0), shine) * att;
      spec += pointColor[i].rgb * pointColor[i].a * smoothstep(0.18, 0.22, s) * g;
    }
  }
`;

/** The flash of a shot. */
export const LIGHT_FLASH_GLSL = /* glsl */ `  if (flashLight.w > 0.0) {
    vec3 toF = flashLight.xyz - vWorldPos;
    float fd = length(toF);
    float fatt = clamp(1.0 - fd / 9.0, 0.0, 1.0);
    lit += vec3(1.0, 0.78, 0.45) * flashLight.w * band(max(dot(n, toF / max(fd, 0.001)), 0.0) * fatt * fatt * 2.0) * 1.6;
  }

`;

/** The paint, lit or in the shade. */
export const LIGHT_PAINT_GLSL = /* glsl */ `#ifdef SHEET
  // Under white with most of its hue, a lamp's more than the sky's; the shade is a share of it. The city's shadow is taken after, or the exposure would paint it out.
  float peak = max(max(lit.r, max(lit.g, lit.b)), 0.001);
  sheetSkin = max(sheetKind.x, 0.0);
  sheetHair = abs(sheetKind.x) + abs(sheetKind.y) > 0.0 ? 0.0 : 1.0;
#ifdef SHEET_VERTEX_TONE
  // Skin and cloth on one material: skin is what is painted warm, not dark and not too clear.
  float warm = smoothstep(0.05, 0.09, albedo.r - albedo.g) * smoothstep(0.02, 0.05, albedo.g - albedo.b) * smoothstep(0.3, 0.38, albedo.r) * (1.0 - smoothstep(0.55, 0.65, 1.0 - albedo.b / max(albedo.r, 0.01)));
  sheetSkin = warm;
  // The crowd's hair says so itself (crowd-puppet.ts).
  sheetHair = step(${f(CROWD_HAIR - 0.05)}, vColor.a) * (1.0 - step(${f(CROWD_HAIR + 0.05)}, vColor.a));
#endif
  float seen = dot(albedo, vec3(0.299, 0.587, 0.114));
  float drawn = 1.0;
#ifdef TINT
  // A dyed garment keeps the colour the catalogue gives it.
  drawn = sheetKind.y > 0.0 ? 0.0 : 1.0;
#endif
  albedo *= 1.0 + drawn * mix(${f(S.contrast.by)}, ${f(S.contrast.skin)}, sheetSkin) * (1.0 - seen) * (seen - ${f(S.contrast.at)});
  seen = dot(albedo, vec3(0.299, 0.587, 0.114));
  float pale = smoothstep(${pair(S.pale.at)}, seen) * (1.0 - sheetSkin);
  albedo = clamp(mix(vec3(seen), albedo, sheetKind.x < 0.0 || drawn < 0.5 ? 1.0 : mix(mix(${f(S.vivid.cloth)}, 1.0, pale), ${f(S.vivid.skin)}, sheetSkin)) * (1.0 + drawn * pale * ${f(S.pale.white)}), 0.0, 1.0);
  albedo += sheetKind.y * (1.0 - sheetSkin) * (1.0 - smoothstep(${pair(S.dark)}, seen)) * mix(albedo / max(seen, 0.01), vec3(0.94, 1.0, 1.12), ${f(S.grey)});
  lit = mix(lit / peak, vec3(1.0), mix(${f(S.white.lamp)}, max(sheetSkin * ${f(S.white.skin)}, mix(${f(S.white.sky)}, ${f(S.day.white)}, smoothstep(${f(S.day.from)}, ${f(S.day.to)}, skyLit))), min(1.0, skyLit / peak))) * (1.0 - exp(-${f(S.exposure)} * peak));
  lit *= 1.0 - ${f(S.city)} * (1.0 - thrown.x) * max(sunColor.r, sunColor.b);
  vec3 toned = sheetLight, shaded = sheetShade, darkest = sheetDeep;
#ifdef SHEET_VERTEX_TONE
  toned = mix(toned, ${vec(SHEET_TONES.skin.light)}, warm);
  shaded = mix(shaded, ${vec(SHEET_TONES.skin.shade)}, warm);
  darkest = mix(darkest, ${vec(SHEET_TONES.skin.deep)}, warm);
#endif
  shaded = mix(shaded, vec3(1.0), pale * ${f(S.pale.shade)});
  darkest = mix(darkest, vec3(1.0), pale * ${f(S.pale.shade)});
  vec3 paint = albedo * mix(mix(shaded, darkest, deep), toned, moon);
#ifdef SHEET_MAP
  // A drawn line is as dark in the light as in the shade: the map's own low value has it shaded already.
  paint = mix(albedo * ${vec(S.drawn.left)}, paint, smoothstep(${pair(S.drawn.at)}, mapped));
#endif
#if defined(SHEET_VERTEX_TONE) && defined(DUSK)
  // Under an umbrella: black without the street's light from below.
  spec += mix(rimColor, rimTint.rgb, rimTint.a) * mix(${f(S.under[0])}, ${f(S.under[1])}, step(0.0, dot(n, sideWay))) * smoothstep(0.72, 0.8, -n.y) * (1.0 - sheetSkin) * duskNow.x;
#endif
#else
  // Shadow side takes a cool tint instead of just getting darker (cel paint convention).
  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));
#endif
`;

/** The light on the edges turned from the eye. */
export const LIGHT_RIM_GLSL = /* glsl */ `  float fres = 1.0 - max(dot(n, v), 0.0);
#ifdef SHEET
  // A light behind the figure, across from the key: a hard line on one side only. Smoothed normals would turn it on in hollows too (a crotch, an armpit),
  // so the surface itself must turn away from the eye and bulge, and only its last two centimetres count, none of them looking down.
  // The derivatives are read outside the branch, which most of a figure, turned to the eye, never enters.
  float facing = dot(n, v), away1 = length(cameraPosition - vWorldPos);
  vec3 right1 = dFdx(vWorldPos), down1 = dFdy(vWorldPos);
  vec2 deeper1 = vec2(dFdx(away1), dFdy(away1)), bend1 = vec2(dFdx(facing), dFdy(facing));
  if (fres > 0.6) {
    float toEdge = max(facing, 0.0) * length(right1 - v * dot(right1, v)) / max(length(bend1), 1e-5);
    float line = outerEdgeOf(right1, down1, deeper1, bend1, n, v, 0.0) * (1.0 - smoothstep(0.012, 0.026, toEdge));
    line *= mix(1.0 - smoothstep(${pair(S.narrow)}, length(bend1)), hairEdge(toEdge, length(bend1)), sheetHair);
    float back = smoothstep(0.6, mix(0.63, 0.9, sheetHair), fres) * line * smoothstep(0.42, 0.46, dot(n, normalize(vec3(0.0, 0.25, 0.0) - eyeWay * 0.62 - sideWay * 0.7)));
#ifdef DUSK
    back *= 1.0 - duskNow.x;
#endif
    vec3 glow = albedo * 0.3 + mix(rimColor, rimTint.rgb, rimTint.a) * 0.7 * mix(vec3(1.0), hairGlow(albedo), sheetHair);
    color = mix(color, glow * max(lit.r, lit.b), back * ${f(S.back)} * sheetEdge * step(0.01, rimStrength));
  }
#ifdef DUSK
  vec3 night = duskRim(color, rimTint.rgb, dot(n, v), dist);
  // On hair no hue of another: the tint lay on brown hair as a grey stripe.
  night = mix(night, min(night, hairGlow(color)), sheetHair);
  color = mix(color, night, sheetEdge * outerEdge(n, v, smoothstep(${pair(DUSK_LOOK.rim.over)}, dist)) * mix(1.0, hairEdgeAt(n, v), sheetHair));
#endif
#else
#ifdef DUSK
  // In the dark a character's rim is painted, below, not added: added, it turns white on a light cloth.
  if (fill > 0.0) fres *= 1.0 - duskNow.x;
#endif
  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * rimStrength * (0.35 + 0.65 * moon);
#ifdef DUSK
  // What the city's surfaces mirror keeps its colour.
  color = fill > 0.0 ? duskRim(color, rimTint.rgb, dot(n, v), dist) : duskCold(color - spec, fogColor) + spec;
#endif
#endif
`;
