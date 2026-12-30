import { INSERT_UV, TEETH } from "./worn-mark";

/**
 * The net of Lublin as a lattice of light over the clinic's roof (ADR-0143 P3a-3): one sheet before the comb's posts, a star and
 * hearts by turns as in the net on the walls. A rib is a broad band of turquoise lacquer with a thread of light along its middle;
 * only the thread counts as light (`facade2077/ornament.ts` keeps its share). Between the ribs a dark ground with a breath of it.
 */
export const LATTICE = {
  /** How deep in a rib of the net's texture the lacquer and the thread begin, 0.5 on its edge, 1 in its middle. */
  band: 0.66,
  thread: 0.905,
  /** The share of a tile the thread covers. */
  share: 0.081,
  /** How high the sheet is, its rails with it (m). */
  high: 1.15,
  /** The rail round it, how far in from the edge the thread in it lies, and that thread along its top, the only one: a front has a fiftieth of its face to light (m). The ink of its upper edge is drawn on the comb's rail right behind (`combLayout`): on the sheet it took the thread. */
  rail: 0.1,
  core: 0.055,
  line: 0.055,
  /** The lacquer's light by night and by day, of the thread's, as the screen has it: half of its luminance; and how much of the paler hue is in it, the vision's icy one; the ground's hue by day, and by night how much of the light is on it and how little of the street's own: the lamps made it as light as the ribs. */
  lacquer: [0.86, 0.72],
  pale: 0.6,
  ice: [0.8, 1, 1.02],
  ground: "#1a2638",
  haze: 0.09,
  /** How much of the sky is seen through it, by day and by night, so it is no slab; and how much of that is in its breath by day. */
  through: [0.7, 0.62],
  breath: [0.82, 0.7],
  /** How dark a rib's shade on the ground is and how far it falls (m). */
  shade: 0.45,
  fall: 0.05,
  /** Over how many pixels a rib is drawn whole, and under how many it is its mean; that mean. */
  sight: [0.8, 1.6],
  mean: 0.38,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const L = LATTICE;
const ground = [1, 3, 5].map((i) => f(parseInt(L.ground.slice(i, i + 2), 16) / 255)).join(", ");

export const wallLatticeGlsl = (sampler: string): string => /* glsl */ `
/** The lattice at p, metres from its middle, hs = its halves, one motif as high as it is; c its light. Returns the ground's paint and sets the light over it. */
vec3 wearLattice(vec2 p, vec2 hs, vec3 c, vec2 lamp, float px, vec2 qx, vec2 qy, float night) {
  float motif = 2.0 * (hs.y - ${f(L.rail)});
  float s = 0.6 * px;
  float soft = clamp(s / (0.085 * motif), 0.03, 0.45);
  vec2 dx = qx / (2.0 * motif);
  vec2 dy = qy / (2.0 * motif);
  // From one end, a whole number of motifs on: a star first.
  vec2 at = vec2(p.x + hs.x, p.y + 0.5 * motif) / (2.0 * motif);
  float rib = textureGrad(${sampler}, at, dx, dy).a;
  float over = textureGrad(${sampler}, at + lamp * ${f(L.fall)} / (2.0 * motif), dx, dy).a;
  float seen = smoothstep(${f(L.sight[0])}, ${f(L.sight[1])}, 0.085 * motif / px);
  float band = mix(${f(L.mean)}, smoothstep(${f(L.band)} - soft, ${f(L.band)} + soft, rib), seen);
  float thread = smoothstep(${f(L.thread)} - soft, ${f(L.thread)} + min(soft, 0.05), rib) * seen;
  float edge = min(hs.x - abs(p.x), hs.y - abs(p.y));
  float rail = 1.0 - smoothstep(-s, s, edge - ${f(L.rail)});
  float core = 1.0 - smoothstep(-s, s, abs(hs.y - p.y - ${f(L.core)}) - ${f(L.line / 2)});
  band = max(band, rail);
  thread = mix(thread, core, rail);
  float lacquer = mix(${f(L.lacquer[1])}, ${f(L.lacquer[0])}, night);
  vec3 lit = mix(mix(c, vec3(${L.ice.map(f).join(", ")}), ${f(L.pale)}) * lacquer, mix(c, vec3(1.0), 0.36), thread);
  float breath = mix(${f(L.breath[1])}, ${f(L.breath[0])}, night);
  vec3 sky = mix(fogColor * 0.95 + vec3(0.08, 0.1, 0.13), fogColor * 1.35 + vec3(0.06, 0.066, 0.11), night);
  vec3 air = mix(c * ${f(L.haze)}, sky, mix(${f(L.through[0])}, ${f(L.through[1])}, night));
  wearGlow = vec4(mix(air, lit, band), max(band, breath));
  return vec3(${ground}) * (1.0 - ${f(L.shade)} * smoothstep(${f(L.band)} - soft, ${f(L.band)} + soft, over));
}

/** An insert's own metres from its middle. */
vec2 wearOwnAt(vec2 q) {
  return q - vec2(${f(INSERT_UV.step)} * (floor(q.x / ${f(INSERT_UV.step)}) + 0.5), ${f(INSERT_UV.high)});
}

/** The teeth under a cornice: a lit face over a dark gap, from afar their mean; x along the wall, y from the row's middle. */
float wearTeeth(float x, float y, float px) {
  float gapT = abs(fract(x / ${f(TEETH.step)}) - 0.5) - ${f(TEETH.share / 2)};
  float softT = 0.6 * max(px, 0.0005) / ${f(TEETH.step)};
  float toothT = (1.0 - smoothstep(-softT, softT, gapT)) * step(${f(-TEETH.high / 2 + 0.02)}, y);
  float toneT = mix(${f(0.42)}, mix(1.05, 1.35, smoothstep(-0.2, 0.2, y / ${f(TEETH.high)})), toothT);
  toneT = mix(0.8, toneT, smoothstep(1.6, 3.2, ${f(TEETH.step)} / px));
  return toneT;
}
`;
