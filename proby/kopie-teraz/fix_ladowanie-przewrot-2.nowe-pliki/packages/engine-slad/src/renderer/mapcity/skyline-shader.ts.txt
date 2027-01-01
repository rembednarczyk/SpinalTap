import { DUSK_MIST_GLSL, DUSK_NEON_GLSL } from "../../npr/dusk-look";
import { PAINT_MARK } from "../../npr/paint-look";
import { BODY_GLOW } from "./skyline-bodies";
import { TRAFFIC, TRAFFIC_GLSL } from "./skyline-life";

/** The define of the towers of the trial look (ADR-0143, `?look=wieze`); without it the program is today's. */
export const MOONLIT = "MOONLIT";

export const MOONLIT_LOOK = {
  /** The body's colour over the silhouette's on the moon's side and in the shadow, at night and by day. */
  side: { night: [1.6, 0.55], day: [1.3, 0.85] },
  /** The mist takes the feet: whole at `solid` metres over the ground, gone at `clear` plus a share of the height; only `near` of it up to `from` metres off, all of it from `to`. */
  mist: { solid: 4, clear: 30, share: 0.05, near: 0.5, from: 350, to: 1000 },
  /** A thin veil over a whole tower far off, so it stands behind the roofs of the street: its share, and where it is whole (m). */
  veil: { share: 0.2, from: 150, to: 700 },
  /** A window's cell (m). */
  cell: [4.5, 4],
  /** From here on whole floors shine in place of windows, which would alias (m). */
  far: [700, 1100],
  /** The day's bands of glass: floors in one, how much darker, and where they are gone (m). */
  glass: { floors: 6, dark: 0.12, gone: [500, 1300] },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** The vertex stage's part: the tower's height, and how steeply the eye looks up at the vertex. */
export const MOONLIT_VERTEX = /* glsl */ `
#ifdef MOONLIT
varying float vTop;
varying float vRise;
void moonlit(vec3 p, float h) {
  vTop = h;
  vRise = (p.y - eye.y) / max(length(p - eye), 1.0);
}
#endif
`;

const MOONLIT_GLSL = /* glsl */ `
#ifdef MOONLIT
varying float vTop;
varying float vRise;
uniform vec3 moonDir;
uniform vec3 moonColor;
uniform vec3 cityGlow;

float softNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** 1 on a wall the moon shines on, 0 on one turned from it, by the wall alone: the same wherever the eye stands. */
float moonSide(vec3 n) {
  return n.y > 0.5 ? 1.0 : smoothstep(-0.03, 0.03, dot(n.xz, normalize(moonDir.xz)));
}

/** How much of the mist lies over a point y metres up a tower h metres tall. */
float mistOver(float y, float h) {
  return 1.0 - smoothstep(${f(MOONLIT_LOOK.mist.solid)}, ${f(MOONLIT_LOOK.mist.clear)} + ${f(MOONLIT_LOOK.mist.share)} * h, y);
}

/**
 * The lights of a wall in one grid of cells (m): whole floors in bands, whole blocks of rooms, a few windows on their own.
 * far 0 windows .. 1 whole floors three cells high, whose light is that of their windows on the whole.
 */
vec3 towerWindows(vec2 at, vec2 cell, float seed, float shade, float far) {
  vec2 g = at / cell;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float inWin = step(0.16, f.x) * step(f.x, 0.84) * step(0.3, f.y) * step(f.y, 0.78);
  // A band of light every so many floors, some of them broken off part of the way.
  float every = 9.0 + floor(7.0 * hash(vec2(seed * 31.0, 3.0)));
  float floorNo = id.y + floor(seed * 40.0);
  float band = step(mod(floorNo, every), 0.5) * step(0.4, hash(vec2(floor(floorNo / every), floor(id.x / 9.0) + seed * 19.0)));
  float bandIn = max(step(0.34, f.y) * step(f.y, 0.7) * step(0.05, f.x), step(0.5, far));
  // Rooms rented by the block: a patch some seven windows across and eleven floors high is lit or dark.
  float cluster = step(mix(0.75, 0.66, shade), softNoise(id / vec2(6.0, 10.0) + seed * 57.0));
  float r = hash(id + seed * 137.0);
  float block = cluster * step(0.3, r);
  float lone = step(mix(0.992, 0.98, shade), r);
  float kind = hash(vec2(floor(id.x / 14.0) + seed * 11.0, floor(id.y / 19.0)));
  vec3 colour = kind > 0.86 ? vec3(0.42, 0.86, 1.0) : kind > 0.76 ? vec3(1.0, 0.46, 0.8) : vec3(1.0, 0.7, 0.4);
  vec3 near = colour * inWin * max(block, lone) * (0.62 + 0.38 * step(0.5, hash(id.yx + seed * 71.0)));
  // Far off a floor of lit rooms is one stroke, a floor's width of dark over it.
  float stroke = step(mod(id.y, 3.0), 0.5) * step(0.2, hash(vec2(floor(id.y / 3.0), floor(id.x / 8.0) + seed * 23.0)));
  vec3 lit = mix(near, colour * cluster * stroke * 0.65, far);
  return max(lit, mix(vec3(1.0, 0.78, 0.5), vec3(0.5, 0.85, 1.0), step(0.6, hash(vec2(seed, 9.0)))) * band * bandIn * 0.75);
}
#endif
`;

/** Cel silhouettes: darker up high, a lighter side, lit windows in whole floors, haze from the true distance. */
export const TOWER_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec4 vColor;
varying float vSeed;
varying float vDist;
uniform vec3 silhouette;
uniform vec3 fogColor;
uniform float fogDensity;
uniform float lit;
// Night 0 .. day 1: by day the towers take the aerial perspective (their colours paled towards the haze's grey-blue),
// their windows dark glass with the sky in it instead of warm lit dots.
uniform float day;
#define BODY_GLOW ${BODY_GLOW.toFixed(1)}
${TRAFFIC_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${MOONLIT_GLSL}${DUSK_NEON_GLSL}
void main(void) {
  vec3 n = normalize(vNormal);
  float seed = fract(vSeed);
  float grey = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 body = mix(vColor.rgb, vec3(grey) * vec3(0.92, 0.97, 1.06), 0.8 * day);
  vec3 col = silhouette * body * (abs(n.x) > 0.5 ? 1.5 : 1.15);
  if (n.y > 0.5) col *= 0.7;
#ifdef MOONLIT
  float moon = moonSide(n);
  // The two walls of a side are not quite alike: the one turned further to the moon, or from it, by a little.
  vec3 paint = silhouette * body * (0.9 + 0.2 * abs(n.x));
  vec3 cold = moonColor * 0.05 * (1.0 - day);
  col = mix(paint * mix(${f(MOONLIT_LOOK.side.night[1])}, ${f(MOONLIT_LOOK.side.day[1])}, day), paint * mix(${f(MOONLIT_LOOK.side.night[0])}, ${f(MOONLIT_LOOK.side.day[0])}, day) + cold, moon);
#endif
  vec3 glow = vec3(0.0);
  if (vSeed > ${(TRAFFIC - 0.05).toFixed(2)}) {
    // A skybridge's underside: its glow with pods running along it (ADR-0067 stage 2).
    col = vColor.rgb * 0.3;
    glow = lit * mix(vColor.rgb * 0.85, vec3(1.0, 0.95, 0.85) * 1.6, traffic(vColor.a, vSeed - ${TRAFFIC.toFixed(2)}));
  } else if (vSeed > BODY_GLOW - 0.5) {
    // A megatower's band of light (ADR-0063): its own colour, dim by day.
    col = vColor.rgb * 0.3;
    glow = lit * vColor.rgb * 0.85;
  } else if (vSeed > -0.5 && vSeed < 1.5 && abs(n.y) < 0.5) {
#ifdef MOONLIT
    vec2 at = vec2(abs(n.x) > 0.5 ? vLocal.z : vLocal.x, vLocal.y);
    vec2 cell = vec2(${MOONLIT_LOOK.cell.map(f).join(", ")});
    float far = smoothstep(${MOONLIT_LOOK.far.map(f).join(", ")}, vDist);
    // Pilasters every six windows and a floor's ledge every sixteen give the wall its bones at night.
    float bones = max(step(fract(at.x / (cell.x * 6.0)), 0.08), step(fract(at.y / (cell.y * 16.0)), 0.05));
    col *= 1.0 - 0.25 * bones * (1.0 - far) * (1.0 - day);
    if (day < 1.0) glow = lit * (1.0 - day) * towerWindows(at, cell, seed, 1.0 - moon, far);
    // By day a calm wall: broad bands of glass several floors high, a shade darker, and none of them far off.
    float glass = step(fract(at.y / (cell.y * ${f(MOONLIT_LOOK.glass.floors)})), 0.5) * (1.0 - smoothstep(${MOONLIT_LOOK.glass.gone.map(f).join(", ")}, vDist));
    col *= 1.0 - ${f(MOONLIT_LOOK.glass.dark)} * glass * day;
#else
    float u = abs(n.x) > 0.5 ? vLocal.z : vLocal.x;
    vec2 g = vec2(u / 4.0, vLocal.y / 4.2);
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float inWin = step(0.2, f.x) * step(f.x, 0.8) * step(0.3, f.y) * step(f.y, 0.75);
    float band = step(0.35, hash(vec2(floor(cell.y / 6.0), seed * 91.0)));
    float r = hash(cell + seed * 137.0 + n.xz * 17.0);
    float on = step(0.55, r) * band;
    vec3 wc = r > 0.95 ? vec3(0.45, 0.9, 1.0) : r > 0.9 ? vec3(1.0, 0.5, 0.82) : vec3(1.0, 0.72, 0.42);
    // Far off the grid would shimmer: its average glow instead.
    float detail = 1.0 - smoothstep(900.0, 1800.0, vDist);
    // Far off: the floors' average glow in one warm colour (single windows would alias into blotches).
    vec3 avg = vec3(1.0, 0.7, 0.45) * 0.09 * band * (0.6 + 0.4 * step(0.5, fract(vLocal.y / 25.0)));
    glow = lit * (1.0 - day) * mix(avg, wc * inWin * on, detail);
    // By day the panes are dark glass with the haze in them, in whole floors as the lit ones at night.
    col = mix(col, fogColor * 0.7, inWin * band * detail * day * 0.55);
#endif
  }
#ifdef DUSK
  glow = districtNeon(glow);
#endif
  float fog = clamp(1.0 - exp(-pow(vDist * fogDensity * 0.045, 2.0)), 0.0, 0.82);
#ifdef MOONLIT
  // The feet stand in the mist of the sky behind them, so no tower is cut off at the horizon.
  vec3 haze = fogColor + cityGlow * pow(1.0 - clamp(vRise, 0.0, 1.0), 6.0);
${DUSK_MIST_GLSL}  float mist = vSeed < -0.5 ? 0.0 : mistOver(vLocal.y, vTop) * mix(${f(MOONLIT_LOOK.mist.near)}, 1.0, smoothstep(${f(MOONLIT_LOOK.mist.from)}, ${f(MOONLIT_LOOK.mist.to)}, vDist));
  float veil = max(fog * mix(0.7, 1.0, day), ${f(MOONLIT_LOOK.veil.share)} * smoothstep(${f(MOONLIT_LOOK.veil.from)}, ${f(MOONLIT_LOOK.veil.to)}, vDist));
  col = mix(mix(col, fogColor * mix(1.0, 1.15, day), veil), haze, mist) + glow * (1.0 - 0.6 * max(fog, veil)) * (1.0 - mist);
#else
  col = mix(col, fogColor * 1.15, fog) + glow * (1.0 - 0.6 * fog);
#endif
  gl_FragColor = vec4(col, 1.0);
#ifdef PAINTED_INK
  // The brush goes lightly over the towers, or it would put their windows out (ADR-0143 P1d-1).
  gl_FragColor.a = ${PAINT_MARK.thin.toFixed(5)};
#endif
}
`;
