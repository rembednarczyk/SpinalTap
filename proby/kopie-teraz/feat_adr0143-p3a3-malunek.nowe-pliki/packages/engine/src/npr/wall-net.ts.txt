import { INSERT, NET_FIELD } from "./worn-mark";

/**
 * Lublin's net in relief on the fronts of 2077 (ADR-0143 P3a-3): whole fields of it in a frame, between the windows or under
 * their sills, on a wall that is clean else. A rib stands 2-3 cm out of the plaster, and the drawing says so: one flat lighter
 * face, a bright edge to the light, a dark one from it and its shade on the plaster, all with an edge of a pixel or two, no
 * glow and no second line. The light is the sun's way along the wall by day and from over it by night, from the lanterns.
 */
export const WALL_NET = {
  /** What is seen of the plaster under the ribs, of their face, of its edge to the light and from it, and of the plaster in their shade. */
  ground: 0.76,
  face: 1.16,
  bright: 1.55,
  dark: 0.72,
  cast: 0.42,
  /** The lit and the dark edge's width, how far the shade falls (m), and no less than so much of a pixel. */
  edge: 0.013,
  fall: 0.026,
  least: 0.9,
  /** Over how many pixels a rib is drawn whole, and under how many it is gone into the field's mean; that mean. */
  sight: [0.7, 1.5],
  mean: 1.0,
  /** How much of all of it the calm houses have. */
  calm: 0.7,
  /** The tracks: their steel, how bright, a node's ring (m). */
  steel: [0.72, 0.8, 0.9],
  track: 2.4,
  node: 0.03,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const N = WALL_NET;
const F = NET_FIELD;
const T = INSERT.tracks;

/** `sampler`: the wear's texture, the net in its alpha. */
export const wallNetGlsl = (sampler: string, lite: string): string => /* glsl */ `
/** The way to the light along the wall and up it, as long as 1: from the lanterns over the street by night and in the shade, from the sun by day. */
vec2 wearLamp(vec3 n, float night) {
  vec3 sun = normalize(sunDir);
  vec2 way = vec2(dot(sun, vec3(-n.z, 0.0, n.x)), max(sun.y, 0.25));
  return normalize(mix(vec2(0.0, 1.0), way, (1.0 - night) * smoothstep(0.02, 0.1, dot(sun, n))));
}

/** 1 on what stands out of a field: its frame and the ribs in it. p = metres from its middle, hs = its halves, motif (m), way = where in the net it begins. */
float netRaised(vec2 p, vec2 hs, float motif, vec2 way, float px, vec2 dx, vec2 dy) {
  vec2 e = hs - abs(p);
  float d = min(e.x, e.y);
  float s = 0.6 * px;
  float inner = d - ${f(F.frame)};
  float frame = smoothstep(-s, s, d) * (1.0 - smoothstep(-s, s, inner));
  float soft = clamp(s / (0.085 * motif), 0.03, 0.5);
  float rib = smoothstep(0.5 - soft, 0.5 + soft, textureGrad(${sampler}, p / (2.0 * motif) + way, dx, dy).a);
  return max(frame, rib * smoothstep(-s, s, inner - ${f(F.gap)}));
}

/** A field at p: x what is seen of the plaster's light there, y 1 in it and in the shade it throws. */
vec2 netField(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy) {
  vec2 out2 = abs(p) - hs;
  if (max(out2.x, out2.y) > ${f(N.fall + 0.02)}) return vec2(1.0, 0.0);
  float px = max(px2.x, px2.y);
  vec2 dx = qx / (2.0 * motif);
  vec2 dy = qy / (2.0 * motif);
  float s = 0.6 * px;
  float inside = smoothstep(-s, s, -max(out2.x, out2.y));
  float seen = smoothstep(${two(N.sight)}, 0.085 * motif / px);
  float here = netRaised(p, hs, motif, way, px, dx, dy);
  float over = netRaised(p + lamp * max(${f(N.fall)}, 1.2 * px), hs, motif, way, px, dx, dy);
  float tone = mix(mix(${f(N.ground)}, 1.0, 1.0 - inside), ${f(N.cast)}, over);
#ifdef ${lite}
  tone = mix(tone, ${f(N.face)}, here);
#else
  float edge = max(${f(N.edge)}, ${f(N.least)} * px);
  float lit = 1.0 - netRaised(p + lamp * edge, hs, motif, way, px, dx, dy);
  float dim = 1.0 - netRaised(p - lamp * edge, hs, motif, way, px, dx, dy);
  tone = mix(tone, mix(mix(${f(N.face)}, ${f(N.dark)}, dim * (1.0 - lit)), ${f(N.bright)}, lit), here);
#endif
  return vec2(mix(mix(1.0, ${f(N.mean)}, inside), tone, seen), max(inside, over * seen));
}

/** Which field of a wall is the nearest: p = metres from its middle, hs = its halves; motif 0 where there is none. rows = the storeys that have them, a bit each. */
float wearField(vec2 q, vec4 pane, float bay, float bays, float storey, float ground, float rows, bool under, out vec2 p, out vec2 hs, out vec2 way) {
  p = vec2(9.0); hs = vec2(0.0); way = vec2(0.0);
  float up = (q.y - ground) / storey;
  float row; float at; float motif; float count;
  if (under) {
    row = floor(up + 0.5);
    at = floor(q.x / bay);
    if (row < 0.5 || at < -0.5 || at > bays - 0.5) return 0.0;
    float y1 = pane.y * storey - ${f(F.sill)};
    float y0 = (pane.z - 1.0) * storey + ${f(F.head)};
    motif = y1 - y0 - ${f(2 * (F.frame + F.gap))};
    count = max(1.0, floor(${f(F.share)} * bay / motif + 0.5));
    p = vec2(q.x - (at + 0.5) * bay, q.y - ground - row * storey - 0.5 * (y0 + y1));
    hs = 0.5 * motif * vec2(count, 1.0);
    way = vec2(0.25 * count, 0.25 + 0.5 * mod(at, 2.0));
  } else {
    row = floor(up);
    at = floor(q.x / bay + 0.5);
    if (row < -0.5 || at < 0.5 || at > bays - 0.5) return 0.0;
    float high = (pane.z - pane.y) * storey;
    count = max(1.0, floor(high / ${f(F.least)}));
    motif = min(high / count, (1.0 - 2.0 * pane.x) * bay - ${f(F.off)});
    p = vec2(q.x - at * bay, q.y - ground - (row + 0.5 * (pane.y + pane.z)) * storey);
    hs = 0.5 * motif * vec2(1.0, count);
    way = vec2(0.25 + 0.5 * mod(at, 2.0), 0.25 * count + 0.5 * mod(row, 2.0));
  }
  hs += ${f(F.frame + F.gap)};
  if (row > 2.5 || mod(floor(rows / pow(2.0, row) + 0.001), 2.0) < 0.5) return 0.0;
  return motif;
}

/** 1 on a metal track or its node: x = metres from the pier's middle, t = from the field's edge. */
float netTracks(float x, float t, float px) {
  float s = 0.6 * px;
  float on = 0.0;
  for (int i = 0; i < 3; i++) {
    float o = (float(i) - 1.0) * ${f(T.apart)};
    float c = t - ${f(T.at)} - o;
    float step2 = clamp(c, ${f(-T.bend / 2)}, ${f(T.bend / 2)});
    float d = abs(x - o + step2) * (abs(c) < ${f(T.bend / 2)} ? 0.707 : 1.0);
    on = max(on, 1.0 - smoothstep(${f(T.line)} - s, ${f(T.line)} + s, d));
    float ring = length(vec2(x - o + step2, i == 1 ? t - 0.02 : c - sign(float(i) - 0.5) * ${f(T.bend / 2)}));
    on = max(on, 1.0 - smoothstep(${f(N.node)} - s, ${f(N.node)} + s, ring));
    on *= smoothstep(0.009 - s, 0.009 + s, ring);
  }
  return on;
}
`;
