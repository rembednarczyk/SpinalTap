import { LONG, type P3, add, cross, dot, fins, half, mix, patched, skin, sub, unit, whiskers } from "./carp-shape";
import { NODES, NODE_STEP } from "./carp-flight";

/**
 * The hologram that swims out of the carp over Neon Koi (ADR-0143 P4): the sculpture's shape as a skin of light, in the
 * fish's own coordinates; the shader lays it along the spine of the moment (`carp-flight.ts`) and takes it apart scale by
 * scale at the end. One draw call, without a light of the scene, and none while it does not swim.
 */
type Rgb = P3;
const rgb = (n: number): Rgb => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const COLOR = { red: rgb(0xff5a2a), ice: rgb(0x8fe8ff), gold: rgb(0xff9a4a) } as const;

export interface HoloPlan {
  readonly position: number[];
  readonly normal: number[];
  /** The colour, and 1 for a line of light, 0 for skin. */
  readonly color: number[];
  /** The middle of the vertex's scale, and the scale's own share of chance. */
  readonly mid: number[];
  readonly index: number[];
}

export const planHologram = (): HoloPlan => {
  const plan: HoloPlan = { position: [], normal: [], color: [], mid: [], index: [] };
  let scale = 0;
  const face = (pts: readonly P3[], normals: readonly P3[] | null, away: P3, c: Rgb, line: 0 | 1, both = false): void => {
    let n: P3 = cross(sub(pts[1]!, pts[0]!), sub(pts[pts.length - 1]!, pts[0]!));
    if (Math.hypot(...n) < 1e-7) n = cross(sub(pts[2]!, pts[1]!), sub(pts[0]!, pts[1]!));
    n = unit(n);
    if (dot(n, away) < 0) n = [-n[0], -n[1], -n[2]];
    const mid = pts.reduce<P3>((a, p) => add(a, p, 1 / pts.length), [0, 0, 0]);
    const chance = (Math.sin(scale++ * 78.233) * 43758.5453) % 1;
    for (const side of both ? [1, -1] : [1]) {
      const base = plan.position.length / 3;
      pts.forEach((p, i) => {
        const m = normals?.[i] ?? n;
        plan.position.push(...p);
        plan.normal.push(m[0] * side, m[1] * side, m[2] * side);
        plan.color.push(...c, line);
        plan.mid.push(...mid, Math.abs(chance));
      });
      for (let i = 1; i + 1 < pts.length; i++) {
        // The axes the shader lays it on (tail, back, side) are the other hand of these: the winding turns over.
        const front = dot(cross(sub(pts[i]!, pts[0]!), sub(pts[i + 1]!, pts[0]!)), n) * side < 0;
        plan.index.push(base, base + (front ? i + 1 : i), base + (front ? i : i + 1));
      }
    }
  };
  const [n, m] = [22, 14];
  const smooth = (t: number, f: number): P3 => {
    const a = (f * Math.PI) / 180;
    return unit([(-(half(t + 0.01) - half(t - 0.01)) / (0.02 * LONG)) * 0.8, Math.sin(a), Math.cos(a) / 0.7]);
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const at = ([[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]] as const).map(([a, b]) => [a / n, (b / m) * 360] as const);
    const f = ((k + 0.5) / m) * 360;
    const a = (f * Math.PI) / 180;
    face(at.map(([t, g]) => skin(t, g)), at.map(([t, g]) => smooth(t, g)), [0, Math.sin(a), Math.cos(a)], patched((i + 0.5) / n, f > 180 ? f - 360 : f) ? COLOR.red : COLOR.ice, 0);
  }
  const other = (p: P3): P3 => [p[0], p[1], -p[2]];
  for (const fin of fins()) for (const turn of fin.name === "breast" || fin.name === "belly" ? [(p: P3) => p, other] : [(p: P3) => p]) {
    const [root, edge] = [fin.root.map(turn), fin.edge.map(turn)];
    for (let i = 0; i + 1 < root.length; i++) face([root[i]!, root[i + 1]!, edge[i + 1]!, edge[i]!], null, [0, 0, 1], i % 2 ? COLOR.red : COLOR.gold, 0, true);
    for (let i = 0; i + 1 < edge.length; i++) ribbon(face, [edge[i]!, edge[i + 1]!], 0.05, [1.5, 0.62, 0.3]);
  }
  for (const side of [(p: P3) => p, other]) lines(face, side);
  return plan;
};

type Face = (pts: readonly P3[], normals: readonly P3[] | null, away: P3, c: Rgb, line: 0 | 1, both?: boolean) => void;

/** A flat line of light, seen from both of its sides. */
const ribbon = (face: Face, line: readonly P3[], r: number, c: Rgb): void => {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const t = unit(sub(b, a));
    const s = unit(cross(t, Math.abs(t[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
    face([add(a, s, -r), add(b, s, -r), add(b, s, r), add(a, s, r)], null, [0, 0, 1], c, 1, true);
  }
};

/** Its eye, the edge of its gill and its whiskers on one side of it. */
const lines = (face: Face, side: (p: P3) => P3): void => {
  const [t, f] = [0.105, 14];
  const o = skin(t, f, 0.06);
  const n = unit(sub(skin(t, f, 0.3), skin(t, f)));
  const x = unit(cross(n, [0, 1, 0]));
  const y = cross(x, n);
  const ring = (r: number, k: number): P3[] => Array.from({ length: k + 1 }, (_, i) => side(add(add(o, x, Math.cos((i / k) * 6.283) * r), y, Math.sin((i / k) * 6.283) * r)));
  ribbon(face, ring(0.21, 10), 0.035, [1.7, 1.5, 1]);
  ribbon(face, ring(0.08, 6), 0.04, [1.7, 1.5, 1]);
  ribbon(face, Array.from({ length: 9 }, (_, i) => side(skin(0.232 + 0.018 * Math.cos(((-80 + i * 21) * Math.PI) / 180), -80 + i * 21, 0.05))), 0.035, [1, 1.7, 1.8]);
  for (const w of whiskers()) ribbon(face, w.map((p, i) => side(i ? p : mix(p, w[1]!, 0.05))), 0.03, [1.7, 0.6, 0.3]);
};

const f1 = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

export const HOLO_VERTEX = /* glsl */ `precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec4 mid;
uniform mat4 viewProjection;
uniform vec3 spineAt[${NODES}];
uniform vec3 spineUp[${NODES}];
uniform vec3 spineOut[${NODES}];
/** How far it is out of the neon and gone apart, 0..1. */
uniform vec2 stage;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
varying float vShare;

void frame(float s, out vec3 p, out vec3 t, out vec3 up, out vec3 side) {
  float q = s / ${f1(Number(NODE_STEP.toFixed(5)))};
  int i = int(clamp(floor(q), 0.0, ${f1(NODES - 2)}));
  float k = q - float(i);
  p = mix(spineAt[i], spineAt[i + 1], k);
  up = normalize(mix(spineUp[i], spineUp[i + 1], k));
  side = normalize(mix(spineOut[i], spineOut[i + 1], k));
  t = normalize(spineAt[i + 1] - spineAt[i]);
}

void main() {
  vec3 p; vec3 t; vec3 up; vec3 side;
  float share = clamp(mid.x / ${f1(Number((1.28 * LONG).toFixed(4)))}, 0.0, 1.0);
  // From its tail on each scale of it leaves its place, shrinks to a spark and rises.
  float from = 0.46 * (1.0 - share) + 0.2 * mid.w;
  float apart = smoothstep(from, from + 0.34, stage.y);
  frame(position.x, p, t, up, side);
  vec3 at = p + up * position.y + side * position.z;
  if (apart > 0.0) {
    vec3 mp; vec3 mt; vec3 mup; vec3 mside;
    frame(mid.x, mp, mt, mup, mside);
    vec3 middle = mp + mup * mid.y + mside * mid.z;
    float turn = 6.283 * mid.w;
    at = mix(at, middle, 0.72 * apart) + apart * apart * (vec3(cos(turn) * 0.9, 0.5 + 1.3 * mid.w, sin(turn) * 0.9) + mt * 0.8);
  }
  vPos = at;
  vNormal = up * normal.y + side * normal.z + t * normal.x;
  vColor = color;
  // Out of the neon it comes as the wave goes, from the tail to the nose.
  vShare = (1.0 - apart) * smoothstep(0.0, 0.35, stage.x * 1.35 - (1.0 - share)) * (1.0 + 1.1 * smoothstep(0.0, 0.3, apart));
  gl_Position = viewProjection * vec4(at, 1.0);
}`;

/** \`lite\` leaves out the lines across it and the ink of its scales. */
export const holoFragment = (lite: boolean): string => /* glsl */ `precision highp float;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
varying float vShare;
uniform vec3 cameraPosition;
/** How strong it is, and how thick the haze. */
uniform vec2 power;
void main() {
  vec3 v = cameraPosition - vPos;
  float dist = length(v);
  float facing = abs(dot(normalize(vNormal), v / dist));
  float rim = smoothstep(0.62, 0.12, facing);
  float a = mix(0.36 + 0.95 * rim, 1.0, vColor.a);
${lite ? "  a *= mix(0.78, 1.0, vColor.a);" : `  float px = dist * 0.0016;
  float bar = mix(0.72, step(0.3, fract(vPos.y / 0.11)), smoothstep(0.06, 0.02, px));
  a *= mix(bar, 1.0, vColor.a);`}
  a *= power.x * vShare * exp(-power.y * dist * 0.5);
  gl_FragColor = vec4(vColor.rgb * vColor.rgb * a * 1.25 + vColor.rgb * a * 0.12, 0.0);
}`;
