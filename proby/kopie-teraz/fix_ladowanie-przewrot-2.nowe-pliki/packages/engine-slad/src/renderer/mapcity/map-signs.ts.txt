import { SIGN_GLYPHS } from "@seki/core";
import { type BaseTexture, Constants, DynamicTexture, RawTexture, type Scene, ShaderMaterial, Texture } from "../../babylon";
import { prng } from "../city-kit-data";
import { AD_BANNERS, AD_LANDSCAPE } from "./canyon-signs";
import { LANDMARK_TEXTS } from "./landmarks/recipes";
import { markThroughAdditive } from "../../npr/light-mark";
import { DUSK, DUSK_LOOK, DUSK_NEON_GLSL, DUSK_NEON_STREAK_GLSL, DUSK_NEON_UNIFORMS } from "../../npr/dusk-look";
import { PAINT_MARK } from "../../npr/paint-look";
import { PAINTED_INK } from "../../npr/painted-ink";
import { WATER_GLSL } from "../../npr/water-mask";
import { WET_MIRROR } from "../../npr/wet-mirror";
import { LANTERN_GLSL, LANTERN_VERTEX } from "./lantern-shader";
import { NEON_CURTAIN, ROD_SEED, ROD_SHEET_GLSL, ROD_SHEET_SEED } from "./neon-curtain";
import { LAMP_SEED, LANTERN_SEED, MAP_SIGN_BLADES, MAP_SIGN_BOARDS, MAP_SIGN_KIND, NEAR_ONLY } from "./sign-plan";
import { SCREEN_GLSL } from "./screen-glsl";
import { STREET_BLADE_GLSL, WALL_POOL_GLSL } from "./street-blades";
import { FONT, canDrawJapanese, drawLabel, isCjk } from "./sign-lettering";

/**
 * The curtains' rods (ADR-0143 P3b-2): a pixel's width a metre away (as the rooms' shader has it), the least pixels a rod is
 * wide, how far its colour goes over to its district's (the tubes and the signs go `DUSK_LOOK.neon.share`), its light by day
 * over a tube's, and the most light of it: over that its colour's lesser parts would grow while the first stands at white, and
 * violet, magenta and green all read pale. Green keeps its own: a little of the district's violet and it is turquoise.
 *
 * A rod wider than three pixels is a tube of light, not a stripe: `near` its width in pixels from which and at which it is
 * one in full, `white` how far its middle goes over to white, `core` from where to where across it that light dies (in its
 * radii), `halo` how many radii out its coloured rim reaches and from where on it dies. Past `far` (m, from and to) it burns
 * by `dim` lower at night: the rows down there lie over each other, and their colours added up to white.
 */
export const ROD_LOOK = { pixel: 0.0014, least: 3.6, share: 0.08, green: 0, day: 1.3, most: 1, near: [3, 4], white: 0.25, core: [0.2, 0.7], halo: [0.7, 1.5], far: [50, 70], dim: 0.25 } as const;
const f1 = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
/** How much of a tube of light a rod is, `dist` metres away. */
const ROD_NEAR = `smoothstep(${f1(ROD_LOOK.near[0])}, ${f1(ROD_LOOK.near[1])}, ${2 * NEON_CURTAIN.radius} / (${ROD_LOOK.pixel} * max(dist, 0.1)))`;

export const MAP_SIGNS_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec2 uv;
attribute vec2 uv2;
/** The water field of the ground under a streak (ADR-0084), none elsewhere. */
attribute vec2 uv3;
uniform mat4 viewProjection;
uniform vec3 cameraPosition;
varying vec2 vUV;
varying vec4 vColor;
varying vec2 vMeta;
varying vec3 vWorld;
varying float vFacing;
varying vec2 vWater;
varying float vRod;
varying float vAcross;
varying float vPane;
varying float vSwell;
void main(void) {
  vUV = uv;
  vWater = uv3;
  vColor = color;
  vMeta = uv2;
  vWorld = position;
  vRod = 0.0;
  vAcross = 0.0;
  vPane = 0.0;
  vSwell = 1.0;
  if (uv2.y > ${MAP_SIGN_KIND.tube - 0.5} && uv2.y < ${MAP_SIGN_KIND.tube + 0.5}) {
    ${LANTERN_VERTEX}
  }
  if (uv2.x > ${ROD_SEED - 0.5} && uv2.x < ${ROD_SEED + 0.5} && uv2.y > ${MAP_SIGN_KIND.tube - 0.5} && uv2.y < ${MAP_SIGN_KIND.tube + 0.5}) {
    // A curtain's rod: never thinner than a pixel, or it would flash as the eye moves; as much dimmer as it is wider.
    float dist = length(cameraPosition - position);
    vRod = max(1.0, dist * ${ROD_LOOK.pixel} * ${ROD_LOOK.least.toFixed(1)} / ${2 * NEON_CURTAIN.radius});
    vec3 out3 = normal * 0.5 + vec3(-normal.z, 0.0, normal.x) * (uv.y * 2.0 - 1.0) * 0.8660254;
    // Close by it is as much wider as its rim of light is.
    float close = ${ROD_NEAR};
    float wide = vRod * mix(1.0, ${f1(ROD_LOOK.halo[1])}, close);
    vWorld += out3 * ${NEON_CURTAIN.radius} * (wide - 1.0);
    // How far aside of its middle this corner is seen, in its radii: the outer two of the three are drawn out to its full
    // width, or one with three sides would have its rim on one hand and none on the other.
    vec2 to = normalize(cameraPosition.xz - position.xz + out3.xz * ${NEON_CURTAIN.radius} + 0.0001);
    vec2 aside = vec2(-to.y, to.x);
    float mine = dot(out3.xz, aside);
    float turn = 0.8660254 * dot(out3.xz, to);
    float outer = mine > abs(turn) - 0.5 * mine ? 1.0 : mine < -abs(turn) - 0.5 * mine ? -1.0 : mine;
    float edge = mix(mine, outer, close);
    vWorld.xz += aside * (edge - mine) * ${NEON_CURTAIN.radius} * wide;
    vAcross = edge * wide / vRod;
  }
  vFacing = abs(dot(normalize(normal), normalize(cameraPosition - position)));
  gl_Position = viewProjection * vec4(vWorld, 1.0);
#ifdef WET_MIRROR
  // The street mirrors the signs themselves (ADR-0143 P1c): no painted streaks.
  if (uv2.y > ${MAP_SIGN_KIND.reflection - 0.5} && uv2.y < ${MAP_SIGN_KIND.reflection + 0.5}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
}
`;

/**
 * Rows of the names atlas: 2 columns x 32 rows of 512 x 64 in a 1024 x 2048 texture (#1349: 64,
 * so the 27-31 names within 120 m in the Rynek and on Grodzka all have one and the plaques stop
 * changing at the 128 m cells' borders; 32 before).
 */
export const NAME_SLOTS = 64;

/** Height of the names atlas (px): its rows two to a line. */
const NAMES_HEIGHT = (NAME_SLOTS / 2) * 64;

/**
 * The map city's neon (ADR-0044), additive like the street signage (ADR-0030): atlas boards
 * and blades with a hum, the venues' boards and their names in neon letters (ADR-0064),
 * holo-ads with glyph rain, a ring logo or a figure (fresnel edges, scanlines, rare dropouts and slice glitches unless flashes are reduced), lit name plaques
 * from the names atlas, neon tubes and their streaks on the wet ground, and the pictures of big screens (`screen-glsl.ts`).
 * A kind past `NEAR_ONLY` is drawn near only (Alchemia's front, ADR-0074 C4): it fades out before
 * the building it hangs on goes (its mesh is drawn within some 135 m of its middle).
 */
export const MAP_SIGNS_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
varying vec4 vColor;
varying vec2 vMeta;
varying vec3 vWorld;
varying float vFacing;
varying vec2 vWater;
/** Over 0.5 on a curtain's rod: how many times its own width it is drawn (the vertex stage). */
varying float vRod;
/** How far aside of a rod's middle the pixel is, in its radii. */
varying float vAcross;
/** Over 0 on a lantern's glass: a pixel's share of its width; how many times its own size it is drawn. */
varying float vPane;
varying float vSwell;
uniform sampler2D atlas;
uniform sampler2D names;
uniform sampler2D ads;
uniform sampler2D glyphs;
uniform vec3 cameraPosition;
uniform float time;
uniform float intensity;
uniform float fogDensity;
uniform float reduce;
${DUSK_NEON_GLSL}float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
${WATER_GLSL}
${SCREEN_GLSL}${LANTERN_GLSL}void main(void) {
  float kind = floor(vMeta.y + 0.5);
  float near = step(${NEAR_ONLY.kind - 0.5}, kind);
  kind -= ${NEAR_ONLY.kind}.0 * near;
#ifdef PAINTED_INK
  float tube = step(2.5, kind) * step(kind, 3.5);
  // Light in the air and on the street: a lamp's streak, a beam, mist and a pane of glass. The rest is letters and boards.
  float airy = step(3.5, kind) * step(kind, 4.5) + step(7.5, kind) * step(kind, 9.5) + step(14.5, kind);
#endif
  float seed = vMeta.x;
  vec2 uv = vUV;
  vec3 col = vColor.rgb;
  float a = 0.0;
  float hum = 0.92 + 0.08 * sin(time * 2.3 + seed * 5.0 + vWorld.x) * (1.0 - reduce);
  if (kind > 14.5) {
    // A pane of glass (the metro's pavilions, ADR-0071: a low glass pavilion): additive, so what is behind it shows; a
    // faint tint, brighter where it turns away from the eye (Fresnel), and one soft streak of the sky slanting over it.
    float fres = 1.0 - vFacing;
    float streak = smoothstep(0.18, 0.0, abs(fract(uv.x * 0.45 + uv.y * 0.35 + seed) - 0.5) - 0.12);
    a = 0.035 + 0.22 * fres * fres + 0.05 * streak;
    col = mix(col, vec3(1.0), 0.15 * streak);
  } else if (kind > 13.5) {
    // A hologram board over its projector (a building site's, ADR-0087, 22.11): a pane of light, brightest at its
    // frame and at its foot by the lens, scanlines running up it, a flicker now and then; its letters on top of it.
    float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
    float frame = 1.0 - smoothstep(0.01, 0.028, edge);
    float scan = 0.6 + 0.4 * sin(uv.y * 150.0 - time * 5.0 * (1.0 - reduce));
    float flick = 1.0 - 0.45 * step(0.975, hash(vec2(floor(time * 8.0), seed * 29.0))) * (1.0 - reduce);
    float fres = 1.0 - vFacing;
    a = ((0.09 + 0.1 * (1.0 - uv.y)) * scan + frame * (0.6 + 0.5 * fres)) * flick * hum;
    col = mix(col, vec3(1.0), frame * 0.25);
  } else if (kind > 12.5) {
    // A big screen's picture (ADR-0074 C4): lit as a whole, its picture its colour.
    col = screenPicture(uv, seed, col, time, reduce);
    a = 1.0;
  } else if (kind > 11.5) {
    // A letter of a venue's name (ADR-0064): the middle of its cell in the glyph atlas, as wide as the letter.
    float cell = floor(seed);
    float adv = fract(seed);
    vec2 c = clamp(uv, 0.004, 0.996);
    vec2 guv = vec2((mod(cell, 8.0) + 0.5 + (c.x - 0.5) * adv) / 8.0, 1.0 - (floor(cell / 8.0) + 1.0 - c.y) / 8.0);
    float m = texture2D(glyphs, guv).r;
    a = m * 1.3 * hum;
    col = mix(col, vec3(1.0), m * 0.45);
  } else if (kind > 10.5) {
    // A venue's board (ADR-0064): a neon rim round a faint glow; seed is the board's width over its height.
    vec2 d = min(uv, 1.0 - uv) * vec2(max(seed, 1.0), 1.0);
    float edge = min(d.x, d.y);
    float rim = 1.0 - smoothstep(0.035, 0.07, edge);
    a = (rim * 1.1 + 0.09) * hum;
  } else if (kind > 9.5) {
    // A checkpoint's strip (ADR-0062): blinking in pairs, steady at half with flashes reduced.
    float on = step(0.5, fract(time * 1.6 + seed));
    a = mix(0.45 + 0.8 * on, 0.7, reduce);
  } else if (kind > 8.5) {
    // Low mist in the canyons (ADR-0051): soft drifting sheets fading at their edges and near the eye.
    float edge = smoothstep(0.0, 0.3, uv.x) * smoothstep(1.0, 0.7, uv.x) * smoothstep(0.0, 0.35, uv.y) * smoothstep(1.0, 0.65, uv.y);
    float drift = noise(vWorld.xz * 0.12 + vec2(time * 0.04, seed * 9.0)) * noise(vWorld.xz * 0.31 - vec2(0.0, time * 0.06));
    float eye = smoothstep(2.0, 6.0, length(cameraPosition - vWorld));
    a = 0.16 * edge * drift * eye;
    col *= 0.55;
  } else if (kind > 7.5) {
    // A beam of light from a billboard to the street, dust drifting in it.
    ${WALL_POOL_GLSL}{ float across = 1.0 - abs(uv.x * 2.0 - 1.0);
    float dust = 0.65 + 0.35 * noise(vWorld.xz * 0.9 + vec2(0.0, vWorld.y * 0.6 - time * 0.35));
    a = 0.3 * pow(uv.y, 1.8) * pow(across, 0.8) * dust;
    }
  } else if (kind > 6.5) {
    // An ad from the ads atlas (ADR-0051): landscape boards (cells 0-3), banners (4-11); the model street's upright signs (ADR-0143 F3).
    ${STREET_BLADE_GLSL}{
    vec2 c = clamp(uv, 0.004, 0.996);
    float cell = floor(seed + 0.5);
    vec2 auv = cell < 3.5 ? vec2((mod(cell, 2.0) + c.x) / 2.0, 1.0 - (floor(cell / 2.0) + 1.0 - c.y) / 4.0) : vec2((cell - 4.0 + c.x) / 8.0, c.y * 0.5);
    float m = texture2D(ads, auv).r;
    float scan = 0.82 + 0.18 * sin(uv.y * 120.0 + time * 4.0);
    float flick = 1.0 - 0.5 * step(0.985, hash(vec2(floor(time * 9.0), seed * 13.0 + vWorld.x))) * (1.0 - reduce);
    a = (m * 1.15 + 0.1) * hum * scan * flick;
    col = mix(col, vec3(1.0), m * 0.4);
    }
  } else if (kind > 5.5) {
    // A round sign on an Old Town bracket (ADR-0048): a neon rim and a glyph of strokes.
    vec2 q = uv * 2.0 - 1.0;
    float r = length(q);
    float disc = 1.0 - step(1.0, r);
    float rim = disc * step(0.82, r);
    vec2 g = (q * 0.66 + 0.5) * 4.0;
    vec2 cell = floor(g);
    vec2 fr = fract(g);
    float h = hash(cell + floor(seed * 37.0));
    float strokes = max(step(0.55, h) * step(abs(fr.y - 0.5), 0.13), step(h, 0.3) * step(abs(fr.x - 0.5), 0.13));
    float glyph = strokes * step(0.0, g.x) * step(g.x, 4.0) * step(0.0, g.y) * step(g.y, 4.0) * step(r, 0.7);
    a = (rim * 1.15 + glyph * 0.95 + disc * 0.08) * hum;
    col = mix(col, vec3(1.0), glyph * 0.3);
  } else if (kind < 0.5 || kind > 4.5) {
    vec2 c = clamp(uv, 0.004, 0.996);
    float cell = floor(seed + 0.5);
    vec2 auv = kind > 4.5 ? vec2((cell + c.x) / 8.0, 0.5 + c.y * 0.5) : vec2((mod(cell, 2.0) + c.x) / 2.0, 0.5 - (floor(cell / 2.0) + 1.0) / 8.0 + c.y / 8.0);
    float m = texture2D(atlas, auv).r;
    a = (m * 1.1 + 0.07) * hum;
    col = mix(col, vec3(1.0), m * 0.35);
  } else if (kind < 1.5) {
    float burst = step(0.93, hash(vec2(floor(time * 3.0), seed * 17.0))) * (1.0 - reduce);
    uv.x += burst * (hash(vec2(floor(uv.y * 9.0), floor(time * 12.0))) - 0.5) * 0.18;
    float style = floor(fract(seed * 7.13) * 3.0);
    float shape = 0.0;
    if (style < 0.5) {
      vec2 g = vec2(uv.x * 6.0, uv.y * 14.0 + time * 0.9 * (0.5 + seed));
      float glyph = step(0.45, hash(floor(g) * 7.1 + floor(fract(g) * 3.0) + floor(time * 0.5 + seed * 9.0)));
      shape = glyph * step(0.12, fract(g.x)) * step(fract(g.x), 0.88) * step(0.1, fract(g.y));
    } else if (style < 1.5) {
      float r = length((uv - vec2(0.5, 0.64)) * vec2(1.0, 1.4));
      float ring = 1.0 - step(0.045, abs(r - 0.2 - 0.015 * sin(time * 2.0)));
      float bars = step(uv.y, 0.36) * step(0.08, uv.y) * step(0.4, fract(uv.y * 14.0)) * step(uv.x, 0.15 + 0.75 * hash(vec2(floor(uv.y * 14.0), seed)));
      shape = max(ring, bars);
    } else {
      float head = 1.0 - step(0.16, length((uv - vec2(0.5, 0.66)) * vec2(1.0, 0.8)));
      float body = step(uv.y, 0.45) * (1.0 - step(0.42 - uv.y * 0.3, abs(uv.x - 0.5)));
      shape = max(head, body) * (0.55 + 0.45 * step(0.5, fract((uv.x + uv.y) * 10.0 - time * 0.4)));
    }
    float inside = step(0.0, uv.x) * step(uv.x, 1.0);
    float frame = 1.0 - step(0.03, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
    float scan = 0.7 + 0.3 * sin(uv.y * 160.0 + time * 6.0);
    float flick = 1.0 - 0.55 * step(0.97, hash(vec2(floor(time * 8.0), seed * 31.0))) * (1.0 - reduce);
    float fres = 1.0 - vFacing;
    a = ((shape * 0.5 + 0.06) * (1.0 - 0.6 * fres) + frame * (0.55 + 0.8 * fres)) * scan * flick * inside;
    col = mix(col, vec3(1.0) - col * 0.4, fres * 0.5) * mix(1.2, 0.8, uv.y);
  } else if (kind < 2.5) {
    float row = floor(seed + 0.5);
    vec2 nuv = vec2((mod(row, 2.0) + clamp(uv.x, 0.003, 0.997)) / 2.0, 1.0 - (floor(row / 2.0) + 1.0 - clamp(uv.y, 0.01, 0.99)) / ${(NAME_SLOTS / 2).toFixed(1)});
    float m = texture2D(names, nuv).r;
    a = (m * 1.2 + 0.1) * hum;
    col = mix(col * vec3(1.0, 0.85, 0.6), vec3(1.0), m * 0.5);
  } else if (vPane > 0.0) {
    vec4 pane = lanternGlass(col, uv, vPane, vMeta.x > ${LANTERN_SEED.flat - 0.5} ? 1.0 : vFacing, clamp(intensity * 2.0 - 1.0, 0.0, 1.0));
    col = pane.rgb;
    a = pane.a * hum / (vSwell * vSwell);
  } else if (kind < 3.5 && seed > ${f1(ROD_SHEET_SEED - 0.5)}) {
${ROD_SHEET_GLSL}  } else if (kind < 3.5) {
    a = (0.6 + 0.4 * (1.0 - abs(uv.y * 2.0 - 1.0))) * hum;
    // A rod by day is coloured glass, fuller than a lamp that is out.
    if (vRod > 0.5) a *= mix(${ROD_LOOK.day}, 1.0, clamp(intensity * 2.0 - 1.0, 0.0, 1.0)) / sqrt(vRod);
#ifdef DUSK
    if (vRod > 0.5) {
      // Its hue leans to the district's, as clear and as bright as it was: the mix alone would wash it out.
      vec2 own = vec2(min(col.r, min(col.g, col.b)), max(col.r, max(col.g, col.b)));
      col = mix(col, districtNeon(col), col.g > max(col.r, col.b) ? ${f1(ROD_LOOK.green / DUSK_LOOK.neon.share)} : ${(ROD_LOOK.share / DUSK_LOOK.neon.share).toFixed(4)});
      vec2 now = vec2(min(col.r, min(col.g, col.b)), max(col.r, max(col.g, col.b)));
      col = own.x + (col - now.x) * ((own.y - own.x) / max(now.y - now.x, 0.001));
    } else if (vMeta.x < ${LAMP_SEED - 0.5} || vMeta.x > ${LAMP_SEED + 0.5}) col = districtNeon(col);
#endif
  } else {
    float acrossK = 1.0 - abs(uv.x * 2.0 - 1.0);
    float x = uv.x * 22.0;
    float h = mix(hash(vec2(floor(x), seed)), hash(vec2(floor(x) + 1.0, seed)), smoothstep(0.0, 1.0, fract(x)));
    float ripple = 0.65 + 0.35 * sin(uv.y * 40.0 + h * 6.28 + time * 1.5 * (1.0 - reduce));
    // Faint on the wet street, bright in the standing water the ground's mask shows (ADR-0084).
    float puddle = waterStanding(vWater, vWorld.xz);
    a = pow(acrossK, 1.5) * pow(1.0 - uv.y, 1.3) * mix(0.25, 1.0, h * h) * ripple * mix(0.22, 1.25, puddle);
${DUSK_NEON_STREAK_GLSL}  }
  float dist = length(cameraPosition - vWorld);
  float fog = 1.0 - exp(-pow(dist * fogDensity * 0.6, 2.0));
  a *= vColor.a * intensity * (1.0 - 0.85 * fog);
#ifdef DUSK
  a *= neonGain;
#endif
  a *= 1.0 - near * smoothstep(${NEAR_ONLY.from.toFixed(1)}, ${NEAR_ONLY.to.toFixed(1)}, dist);
  if (vPane > 0.0) a = min(a, 1.0);
  if (vRod > 0.5) {
    a = min(a, ${ROD_LOOK.most.toFixed(1)});
    // Close by a white core in a soft rim of its colour; by day the glass alone, to its edge.
    float full = ${ROD_NEAR};
    float lamp = clamp(intensity * 2.0 - 1.0, 0.0, 1.0);
    a *= 1.0 - ${ROD_LOOK.dim} * lamp * smoothstep(${f1(ROD_LOOK.far[0])}, ${f1(ROD_LOOK.far[1])}, dist); float off = abs(vAcross);
    col = mix(col, vec3(1.0), ${ROD_LOOK.white} * full * lamp * (1.0 - smoothstep(${ROD_LOOK.core[0]}, ${ROD_LOOK.core[1]}, off)));
    a *= mix(1.0, 1.0 - mix(smoothstep(0.95, 1.05, off), smoothstep(${ROD_LOOK.halo[0]}, ${ROD_LOOK.halo[1]}, off), lamp), full);
  }
  gl_FragColor = vec4(col * a, a);
#ifdef PAINTED_INK
  // A tube over the ink's edges is a light (markThroughAdditive). Letters are clean to the brush alone (ADR-0143 P1d-1), to the
  // ink the wall they hang on; but two over each other leave 248 to 251, and there it draws its firm line.
  gl_FragColor.a = max(tube, ${(1 - PAINT_MARK.clean).toFixed(5)} * step(0.02, a) * (1.0 - airy));
#endif
}
`;

/** The Lublin sign atlas (1024²): eight blades with vertical lettering on top, eight boards below. */
export const drawMapSignAtlas = (ctx: CanvasRenderingContext2D, japanese: boolean, size = 1024): void => {
  const rand = prng(0x1ab11);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const bw = size / 8;
  const bh = size / 2;
  MAP_SIGN_BLADES.forEach((label, i) => {
    const x = i * bw;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 10, 10, bw - 20, bh - 20);
    const chars = [...label];
    const step = (bh - 40) / Math.max(chars.length, 1);
    chars.forEach((ch, k) => drawLabel(ctx, ch, x + bw / 2, 20 + step * (k + 0.5), Math.min(76, step * 0.9), bw - 24, japanese, rand));
  });
  const cw = size / 2;
  const ch = size / 8;
  MAP_SIGN_BOARDS.forEach((label, i) => {
    const x = (i % 2) * cw;
    const y = bh + Math.floor(i / 2) * ch;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 10, y + 10, cw - 20, ch - 20);
    drawLabel(ctx, label, x + cw / 2, y + ch / 2 + 4, 66, cw - 50, japanese, rand);
  });
};

/**
 * The ads atlas of vertical Lublin (ADR-0051, 1024²): four landscape boards (512 x 256, a big
 * Polish line over a Japanese one) on top, eight banners (128 x 512, lettered downwards) below.
 */
export const drawAdAtlas = (ctx: CanvasRenderingContext2D, japanese: boolean, size = 1024): void => {
  const rand = prng(0xad2077);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cw = size / 2;
  const ch = size / 4;
  AD_LANDSCAPE.forEach((label, i) => {
    const x = (i % 2) * cw;
    const y = Math.floor(i / 2) * ch;
    ctx.lineWidth = 7;
    ctx.strokeRect(x + 12, y + 12, cw - 24, ch - 24);
    const latin = [...label].filter((c) => !isCjk(c)).join("").trim();
    const kana = [...label].filter(isCjk).join("");
    drawLabel(ctx, latin, x + cw / 2, y + ch * 0.4, 78, cw - 60, japanese, rand);
    drawLabel(ctx, kana, x + cw / 2, y + ch * 0.74, 48, cw - 120, japanese, rand);
  });
  const bw = size / 8;
  const bh = size / 2;
  AD_BANNERS.forEach((label, i) => {
    const x = i * bw;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 8, bh + 8, bw - 16, bh - 16);
    const chars = [...label];
    const step = (bh - 40) / Math.max(chars.length, 3);
    const start = bh + (bh - step * chars.length) / 2;
    chars.forEach((c, k) => drawLabel(ctx, c, x + bw / 2, start + step * (k + 0.5), Math.min(84, step * 0.9), bw - 22, japanese, rand));
  });
};

/**
 * The glyph atlas of the venues' signs (ADR-0064, `size`²): `SIGN_GLYPHS` in 8 x 8 cells,
 * each letter centred in its cell; the sign plan lays them out one quad per letter.
 */
export const drawGlyphAtlas = (ctx: CanvasRenderingContext2D, size = 1024): void => {
  const cell = size / 8;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${Math.round(cell * 0.72)}px ${FONT}`;
  [...SIGN_GLYPHS].forEach((ch, i) => ctx.fillText(ch, (i % 8) * cell + cell / 2, Math.floor(i / 8) * cell + cell * 0.56, cell * 0.84));
};

/** The red of a square RGBA canvas image, rows bottom up (as WebGL takes raw pixels): a byte a pixel. */
export const oneChannel = (rgba: ArrayLike<number>, size: number): Uint8Array => {
  const lum = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) lum[(size - 1 - y) * size + x] = rgba[(y * size + x) * 4]!;
  return lum;
};

/**
 * The glyph atlas as a texture of one channel (`size`², luminance): drawn on a canvas, its red
 * read back and its rows turned over, so it lies as a canvas texture does (the top at v = 1).
 */
const glyphTexture = (scene: Scene, size: number): BaseTexture => {
  const canvas = new DynamicTexture("map-glyph-canvas", { width: size, height: size }, scene, false);
  const ctx = canvas.getContext() as unknown as CanvasRenderingContext2D;
  drawGlyphAtlas(ctx, size);
  const lum = oneChannel(ctx.getImageData(0, 0, size, size).data, size);
  canvas.dispose();
  return RawTexture.CreateLuminanceTexture(lum, size, size, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
};

export const drawName = (ctx: CanvasRenderingContext2D, slot: number, name: string): void => {
  const x = (slot % 2) * 512;
  const y = Math.floor(slot / 2) * 64;
  ctx.fillStyle = "#000000";
  ctx.fillRect(x, y, 512, 64);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 4, y + 4, 504, 56);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText(name.toUpperCase(), x + 256, y + 34, 480);
};

/** The sign material of the map city with its atlases: signs, names and ads. */
export class MapSignMaterial {
  readonly material: ShaderMaterial;
  private readonly names: DynamicTexture | null;
  /** Rows drawn since the names atlas last went to the card. */
  private stale = false;
  private readonly slots = new Map<string, number>();
  /** How many cells use each name's row (G-916); the landmarks' texts are not counted, they keep theirs. */
  private readonly users = new Map<string, number>();
  private readonly pinned = new Set<string>();
  /** Rows given back, taken again first; past them the next row never given. */
  private readonly free: number[] = [];
  private next = 0;
  private time = 0;

  /**
   * `atlas` replaces the drawn atlases (tests without a canvas); names then go undrawn.
   * `glyphSize` is the glyph atlas's side: 512 on the phone (ADR-0064), 1024 otherwise. `inked`: the look's painted ink
   * is on (ADR-0143), so the tubes mark themselves as lights for it.
   */
  constructor(scene: Scene, atlas?: BaseTexture, glyphSize = 1024, inked = false, dusk = false, wet = false) {
    const m = new ShaderMaterial("map-signs", scene, { vertexSource: MAP_SIGNS_VERTEX, fragmentSource: MAP_SIGNS_FRAGMENT }, {
      attributes: ["position", "normal", "color", "uv", "uv2", "uv3"],
      uniforms: ["viewProjection", "cameraPosition", "time", "intensity", "fogDensity", "reduce", ...(dusk ? DUSK_NEON_UNIFORMS : [])],
      samplers: ["atlas", "names", "ads", "glyphs"],
      needAlphaBlending: true,
      ...(inked || dusk ? { defines: [...(inked ? [PAINTED_INK] : []), ...(dusk ? [DUSK] : []), ...(wet ? [WET_MIRROR] : [])] } : {}),
    });
    if (atlas) {
      m.setTexture("atlas", atlas);
      m.setTexture("names", atlas);
      m.setTexture("ads", atlas);
      m.setTexture("glyphs", atlas);
      this.names = null;
    } else {
      const tex = new DynamicTexture("map-sign-atlas", { width: 1024, height: 1024 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
      const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
      const japanese = canDrawJapanese(ctx);
      drawMapSignAtlas(ctx, japanese);
      tex.update();
      m.setTexture("atlas", tex);
      const ads = new DynamicTexture("map-ad-atlas", { width: 1024, height: 1024 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
      drawAdAtlas(ads.getContext() as unknown as CanvasRenderingContext2D, japanese);
      ads.update();
      m.setTexture("ads", ads);
      m.setTexture("glyphs", glyphTexture(scene, glyphSize));
      this.names = new DynamicTexture("map-names", { width: 1024, height: NAMES_HEIGHT }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
      const nctx = this.names.getContext() as unknown as CanvasRenderingContext2D;
      nctx.fillStyle = "#000000";
      nctx.fillRect(0, 0, 1024, NAMES_HEIGHT);
      this.names.update();
      m.setTexture("names", this.names);
    }
    m.alphaMode = Constants.ALPHA_ONEONE;
    if (inked) markThroughAdditive(m);
    m.disableDepthWrite = true;
    m.setFloat("time", 0);
    m.setFloat("intensity", 1);
    m.setFloat("reduce", 0);
    m.setFloat("fogDensity", 0.02);
    this.material = m;
    // The landmarks' texts first (ADR-0062): the building names streamed in before a gate's cell
    // would otherwise fill the atlas and leave its plaque or date blank.
    for (const text of LANDMARK_TEXTS) {
      this.slotFor(text);
      this.pinned.add(text);
    }
    scene.onBeforeRenderObservable.add(() => this.sendNames());
  }

  /**
   * The names atlas goes to the card once before a frame is drawn, with all the rows written since the last one (G-2042):
   * the canvas goes there whole, and sent for every name a cell of the Old Town coming in took most of a frame of 200 ms.
   */
  private sendNames(): void {
    if (!this.stale) return;
    this.stale = false;
    this.names?.update();
  }

  /**
   * Row of a name in the names atlas for one more user (a cell's plaque), drawn on first use; null
   * when every row is in use. Each call is given back by `release` when its cell goes (G-916).
   */
  slotFor(name: string): number | null {
    const known = this.slots.get(name);
    if (known !== undefined) {
      this.users.set(name, (this.users.get(name) ?? 0) + 1);
      return known;
    }
    const slot = this.free.pop() ?? (this.next < NAME_SLOTS ? this.next++ : null);
    if (slot === null) return null;
    this.slots.set(name, slot);
    this.users.set(name, 1);
    if (this.names) {
      drawName(this.names.getContext() as unknown as CanvasRenderingContext2D, slot, name);
      this.stale = true;
    }
    return slot;
  }

  /** One user of `name`'s row is gone: the last one gives the row back, but for a landmark's text. */
  release(name: string): void {
    const left = (this.users.get(name) ?? 0) - 1;
    if (left > 0) {
      this.users.set(name, left);
      return;
    }
    this.users.delete(name);
    const slot = this.slots.get(name);
    if (slot === undefined || this.pinned.has(name)) return;
    this.slots.delete(name);
    this.free.push(slot);
  }

  setDaylight(daylight: number, fogDensity: number): void {
    const t = Math.max(0, Math.min(1, daylight));
    this.material.setFloat("intensity", 1 - 0.55 * t);
    this.material.setFloat("fogDensity", fogDensity);
  }

  setReduceFlashes(on: boolean): void {
    this.material.setFloat("reduce", on ? 1 : 0);
  }

  update(dt: number): void {
    this.time += dt;
    this.material.setFloat("time", this.time);
  }
}
