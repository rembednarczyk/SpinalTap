import { clinicWall, INSERT, NET_BELT, NET_FIELD } from "./worn-mark";

/**
 * Lublin's net in relief on the fronts of 2077 (ADR-0143 P3a-3): whole fields of it in a frame, between the windows or under
 * their sills, on a wall that is clean else. A rib stands 2-3 cm out of the plaster, and the drawing says so: one flat lighter
 * face, a bright edge to the light, a dark one from it and its shade on the plaster, all with an edge of a pixel or two, no
 * glow and no second line. The light is the sun's way along the wall by day and from over it by night, from the lanterns.
 */
export const WALL_NET = {
  /** What is seen of the plaster under the ribs, of their face, of its edge to the light and from it, and of the plaster in their shade. */
  ground: 0.7,
  face: 1.24,
  bright: 1.6,
  dark: 0.72,
  cast: 0.42,
  /** The lit and the dark edge's width, how far the shade falls (m), and no less than so much of a pixel. */
  edge: 0.013,
  fall: 0.026,
  least: 0.9,
  /** From how many metres to a pixel its two edges go, and are gone: from 12 m off the face alone is left. */
  fine: [0.019, 0.032],
  /** Over how many pixels a rib is drawn whole, and under how many it is gone into the field's mean; that mean. */
  sight: [0.7, 1.5],
  mean: 1.0,
  /** The belt over the shop fronts, by metres to a pixel of its middle, all of it at once: until when its ribs are whole and when they are gone, and the same of its frame, which is no thinner than so many pixels; and from where to where its drawing gets how much bolder, for the pixels wash it out. */
  belt: { sight: [0.062, 0.085], frame: [0.07, 0.1], least: 1.3, from: [0.02, 0.042], bold: 2.1 },
  /** How deep in a rib its edge is on the clinic, 0.5 on the drawing's own, 1 in its middle: its threads are a sixth thinner. */
  thin: 0.585,
  /** How much of all of it the calm houses have. */
  calm: 1.75,
  /** And by night from where its ribs lose their edges: red on red, they were lost from across the square. */
  calmFar: 2.5,
  /** The tracks: their steel, how bright, a node's ring (m). */
  steel: [0.72, 0.8, 0.9],
  track: 2.4,
  node: 0.032,
  hole: 0.012,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");
const N = WALL_NET;
const F = NET_FIELD;
const T = INSERT.tracks;
const STEP = T.from - T.to;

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
  float lip = ${clinicWall("vWorldPos")} ? ${f(N.thin)} : 0.5;
  float rib = smoothstep(lip - soft, lip + soft, textureGrad(${sampler}, p / (2.0 * motif) + way, dx, dy).a);
  return max(frame, rib * smoothstep(-s, s, inner - ${f(F.gap)}));
}

/** A field at p, so much of its ribs and of its frame seen, its edges gone from px0 metres to a pixel on: x what is seen of the plaster's light there, y 1 in it and in the shade it throws. */
vec2 netSeen(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy, float px0, float seen, float framed) {
  vec2 out2 = abs(p) - hs;
  if (max(out2.x, out2.y) > ${f(N.fall + 0.02)}) return vec2(1.0, 0.0);
  float px = max(px2.x, px2.y);
  vec2 dx = qx / (2.0 * motif);
  vec2 dy = qy / (2.0 * motif);
  float s = 0.6 * px;
  float inside = smoothstep(-s, s, -max(out2.x, out2.y));
  float here = netRaised(p, hs, motif, way, px, dx, dy);
  float over = netRaised(p + lamp * max(${f(N.fall)}, 1.2 * px), hs, motif, way, px, dx, dy);
  float tone = mix(mix(${f(N.ground)}, 1.0, 1.0 - inside), ${f(N.cast)}, over);
#ifdef ${lite}
  tone = mix(tone, ${f(N.face)}, here);
#else
  float cut = 1.0 - smoothstep(${two(N.fine)}, px0);
  float face = ${f(N.face)};
  if (cut > 0.0) {
    float edge = max(${f(N.edge)}, ${f(N.least)} * px);
    float lit = 1.0 - netRaised(p + lamp * edge, hs, motif, way, px, dx, dy);
    float dim = 1.0 - netRaised(p - lamp * edge, hs, motif, way, px, dx, dy);
    face = mix(face, mix(mix(face, ${f(N.dark)}, dim * (1.0 - lit)), ${f(N.bright)}, lit), cut);
  }
  tone = mix(tone, face, here);
#endif
  // The frame outlives the ribs.
  float band = max(${f(F.frame)}, ${f(N.belt.least)} * px0);
  float rim = inside * (1.0 - smoothstep(-s, s, -max(out2.x, out2.y) - band));
  float plain = mix(mix(1.0, ${f(N.mean)}, inside), ${f(N.face)}, rim * framed);
  return vec2(mix(plain, tone, seen), max(inside, over * seen));
}

/** A field between the windows, by its own pixels. */
vec2 netField(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy) {
  float px = max(px2.x, px2.y);
  return netSeen(p, hs, motif, way, lamp, px2, qx, qy, px, smoothstep(${two(N.sight)}, 0.085 * motif / px), 0.0);
}

/** Which field of a wall is the nearest: p = metres from its middle, hs = its halves; motif 0 where there is none. rows = the storeys that have them, a bit each. On a stretch of tracks a field over a panel is the one of its storey still from under it, and one under a panel has lost its uppermost motif. */
float wearField(vec2 q, vec4 pane, float bay, float bays, float storey, float ground, float rows, bool under, bool tracks, out vec2 p, out vec2 hs, out vec2 way) {
  p = vec2(9.0); hs = vec2(0.0); way = vec2(0.0);
  bool hung = rows > 1.5 && rows < 2.5;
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
    row = tracks && hung ? 1.0 : floor(up);
    at = floor(q.x / bay + 0.5);
    if (row < -0.5 || at < 0.5 || at > bays - 0.5) return 0.0;
    float high = (pane.z - pane.y) * storey;
    count = max(1.0, floor(high / ${f(F.least)}));
    motif = min(high / count, (1.0 - 2.0 * pane.x) * bay - ${f(F.off)});
    p = vec2(q.x - at * bay, q.y - ground - (row + 0.5 * (pane.y + pane.z)) * storey);
    if (tracks && !hung && count > 1.5) {
      count -= 1.0;
      p.y += 0.5 * motif;
    }
    hs = 0.5 * motif * vec2(1.0, count);
    way = vec2(0.25 + 0.5 * mod(at, 2.0), 0.25 * count + 0.5 * mod(row, 2.0));
  }
  hs += ${f(F.frame + F.gap)};
  if (row > 2.5 || mod(floor(rows / pow(2.0, row) + 0.001), 2.0) < 0.5) return 0.0;
  return motif;
}

/** 1 on a metal track or a node of it: x = metres along from the pier's middle, t = from the field's edge. Three lines, each over at half a right angle and on to the panel, a node to each by the field and one on a short branch. */
float netTracks(float x, float t, float px) {
  float s = 0.6 * px;
  float line = 9.0;
  float node = 9.0;
  for (int i = 0; i < 3; i++) {
    float o = (float(i) - 1.0) * ${f(T.apart)};
    float c = t - ${f(T.at)} + 0.414 * o;
    float over = clamp(c, 0.0, ${f(STEP)});
    float d = abs(x - ${f(T.from)} - o + over) * (c > 0.0 && c < ${f(STEP)} ? 0.707 : 1.0);
    float from = i == 1 ? 0.13 : 0.05;
    // It comes out of the frame.
    line = min(line, max(d, -0.02 - t));
    node = min(node, length(vec2(x - ${f(T.from)} - o, t - from)));
  }
  // The branch off the last line, up and out to a node of its own.
  vec2 b = vec2(x - ${f(T.to + T.apart)}, t - ${f(T.at + STEP + 0.06)});
  float along = clamp(0.5 * (b.x + b.y), 0.0, 0.11);
  line = min(line, length(b - along));
  node = min(node, length(b - 0.11));
  float on = 1.0 - smoothstep(${f(T.line)} - s, ${f(T.line)} + s, line);
  on = max(on, 1.0 - smoothstep(${f(N.node)} - s, ${f(N.node)} + s, node));
  return on * smoothstep(${f(N.hole)} - s, ${f(N.hole)} + s, node);
}

/** The belt over the shop fronts: p = metres from its middle, count = its motifs, px0 = metres to a pixel there. */
vec2 netBelt(vec2 p, float count, vec2 lamp, vec2 px, vec2 qx, vec2 qy, float px0) {
  return netSeen(p, 0.5 * ${f(NET_BELT.motif)} * vec2(count, 1.0) + ${f(F.frame + F.gap)}, ${f(NET_BELT.motif)}, vec2(0.25 * count, 0.25), lamp, px, qx, qy, px0, 1.0 - smoothstep(${two(N.belt.sight)}, px0), 1.0 - smoothstep(${two(N.belt.frame)}, px0));
}
`;
