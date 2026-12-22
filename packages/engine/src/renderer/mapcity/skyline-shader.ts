import { BODY_GLOW } from "./skyline-bodies";
import { TRAFFIC, TRAFFIC_GLSL } from "./skyline-life";

/** The define of the towers of the trial look (ADR-0143, `?look=wieze`); without it the program is today's. */
export const MOONLIT = "MOONLIT";

export const MOONLIT_LOOK = {
  /** The body's colour over the silhouette's on the moon's side and in the shadow, at night and by day. */
  side: { night: [3.3, 0.6], day: [1.35, 0.8] },
  /** The mist takes the feet: whole at `solid` metres over the ground, gone at `clear` plus a share of the height. */
  mist: { solid: 12, clear: 90, share: 0.16 },
  /** A window's cell (m) near, and twice as large past `far` metres: single windows would alias there. */
  cell: [7, 6],
  far: [620, 980],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/**
 * The vertex stage's part: which way across the picture the moon lies from this tower (a unit vector on the ground), and
 * how far to that side of the tower's middle the vertex is, in shares of the tower's height.
 */
export const MOONLIT_VERTEX = /* glsl */ `
#ifdef MOONLIT
uniform vec3 moonDir;
varying vec2 vMoon;
varying float vSide;
varying float vTop;
varying float vRise;
void moonlit(vec3 p, vec2 centre, float h) {
  vec2 view = normalize(centre - eye.xz + vec2(1e-4, 0.0));
  vec2 across = vec2(-view.y, view.x);
  vMoon = across * (dot(across, moonDir.xz) < 0.0 ? -1.0 : 1.0);
  vSide = dot(p.xz - centre, vMoon) / max(h, 1.0);
  vTop = h;
  vRise = (p.y - eye.y) / max(length(p - eye), 1.0);
}
#endif
`;

const MOONLIT_GLSL = /* glsl */ `
#ifdef MOONLIT
varying vec2 vMoon;
varying float vSide;
varying float vTop;
varying float vRise;
uniform vec3 cityGlow;

float softNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** 1 on the moon's half of a tower, 0 in the shadow: whole faces by their normal, a face turned to the eye split down its middle. */
float moonHalf(vec2 n, vec2 moon, float side) {
  float turned = dot(n, moon) * 0.35 + clamp(side * 14.0, -1.0, 1.0) * 0.2;
  float w = clamp(fwidth(turned), 1e-4, 0.1);
  return smoothstep(-w, w, turned);
}

/** How much of the mist lies over a point y metres up a tower h metres tall. */
float mistOver(float y, float h) {
  return 1.0 - smoothstep(${f(MOONLIT_LOOK.mist.solid)}, ${f(MOONLIT_LOOK.mist.clear)} + ${f(MOONLIT_LOOK.mist.share)} * h, y);
}

/** Lit windows in one grid of cells (m): rgb. Whole floors in bands, whole blocks of rooms, a few on their own. */
vec3 towerWindows(vec2 at, vec2 cell, float seed, float shade) {
  vec2 g = at / cell;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float inWin = step(0.16, f.x) * step(f.x, 0.84) * step(0.3, f.y) * step(f.y, 0.78);
  // A band of light every so many floors, some of them broken off part of the way.
  float every = 7.0 + floor(5.0 * hash(vec2(seed * 31.0, 3.0)));
  float floorNo = id.y + floor(seed * 40.0);
  float band = step(mod(floorNo, every), 0.5) * step(0.3, hash(vec2(floor(floorNo / every), floor(id.x / 6.0) + seed * 19.0)));
  float bandIn = step(0.34, f.y) * step(f.y, 0.7) * step(0.05, f.x);
  // Rooms rented by the block: a patch some five windows across and eight floors high is lit or dark.
  float patchy = softNoise(id / vec2(4.0, 7.0) + seed * 57.0);
  float r = hash(id + seed * 137.0);
  float block = step(mix(0.68, 0.5, shade), patchy) * step(0.16, r);
  float lone = step(mix(0.988, 0.965, shade), r);
  float kind = hash(vec2(floor(id.x / 9.0) + seed * 11.0, floor(id.y / 13.0)));
  vec3 colour = kind > 0.86 ? vec3(0.42, 0.86, 1.0) : kind > 0.76 ? vec3(1.0, 0.46, 0.8) : vec3(1.0, 0.7, 0.4);
  vec3 lit = colour * inWin * max(block, lone) * (0.72 + 0.28 * step(0.5, hash(id.yx + seed * 71.0)));
  return max(lit, mix(vec3(1.0, 0.78, 0.5), vec3(0.5, 0.85, 1.0), step(0.6, hash(vec2(seed, 9.0)))) * band * bandIn * 0.8);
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
${MOONLIT_GLSL}
void main(void) {
  vec3 n = normalize(vNormal);
  float seed = fract(vSeed);
  float grey = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 body = mix(vColor.rgb, vec3(grey) * vec3(0.92, 0.97, 1.06), 0.8 * day);
  vec3 col = silhouette * body * (abs(n.x) > 0.5 ? 1.5 : 1.15);
  if (n.y > 0.5) col *= 0.7;
#ifdef MOONLIT
  float moon = n.y > 0.5 ? 1.0 : moonHalf(n.xz, vMoon, vSide);
  vec3 paint = silhouette * body;
  col = mix(paint * mix(${f(MOONLIT_LOOK.side.night[1])}, ${f(MOONLIT_LOOK.side.day[1])}, day), paint * mix(${f(MOONLIT_LOOK.side.night[0])}, ${f(MOONLIT_LOOK.side.day[0])}, day) + vec3(0.02, 0.024, 0.045) * (1.0 - day), moon);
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
    float coarse = smoothstep(${MOONLIT_LOOK.far.map(f).join(", ")}, vDist);
    // Pilasters every four windows and a floor's ledge every twelve give the wall its bones.
    float pillar = step(fract(at.x / (cell.x * 4.0)), 0.09);
    float ledge = step(fract(at.y / (cell.y * 12.0)), 0.05);
    col *= 1.0 - 0.3 * max(pillar, ledge) * (1.0 - 0.5 * coarse);
    vec3 rooms = coarse >= 1.0 ? vec3(0.0) : towerWindows(at, cell, seed, 1.0 - moon);
    if (coarse > 0.0) rooms = mix(rooms, towerWindows(at, cell * 1.7, seed, 1.0 - moon), coarse);
    glow = lit * (1.0 - day) * rooms;
    // By day the panes are dark glass in rows between the pilasters.
    float pane = step(0.25, fract(at.y / cell.y)) * step(fract(at.y / cell.y), 0.75) * (1.0 - pillar);
    col = mix(col, mix(fogColor * 0.5, fogColor * 1.05, moon), pane * day * 0.5);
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
  float fog = clamp(1.0 - exp(-pow(vDist * fogDensity * 0.045, 2.0)), 0.0, 0.82);
#ifdef MOONLIT
  // The feet stand in the mist of the sky behind them, so no tower is cut off at the horizon.
  vec3 haze = fogColor + cityGlow * pow(1.0 - clamp(vRise, 0.0, 1.0), 6.0);
  float mist = vSeed < -0.5 ? 0.0 : mistOver(vLocal.y, vTop);
  col = mix(mix(col, fogColor * 1.15, fog * 0.7), haze, mist) + glow * (1.0 - 0.6 * fog) * (1.0 - mist);
#else
  col = mix(col, fogColor * 1.15, fog) + glow * (1.0 - 0.6 * fog);
#endif
  gl_FragColor = vec4(col, 1.0);
}
`;
