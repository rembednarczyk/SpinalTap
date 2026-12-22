import { BODY_GLOW } from "./skyline-bodies";
import { TRAFFIC, TRAFFIC_GLSL } from "./skyline-life";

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
void main(void) {
  vec3 n = normalize(vNormal);
  float seed = fract(vSeed);
  float grey = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 body = mix(vColor.rgb, vec3(grey) * vec3(0.92, 0.97, 1.06), 0.8 * day);
  vec3 col = silhouette * body * (abs(n.x) > 0.5 ? 1.5 : 1.15);
  if (n.y > 0.5) col *= 0.7;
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
  }
  float fog = clamp(1.0 - exp(-pow(vDist * fogDensity * 0.045, 2.0)), 0.0, 0.82);
  col = mix(col, fogColor * 1.15, fog) + glow * (1.0 - 0.6 * fog);
  gl_FragColor = vec4(col, 1.0);
}
`;
