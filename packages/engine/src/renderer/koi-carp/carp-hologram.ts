import { LONG, type P3, SNOUT, TIP, add, cross, dot, fins, half, mix, patched, skin, snoutAt, sub, unit, whiskers } from "./carp-shape";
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
  /** The colour, and its `Kind`. */
  readonly color: number[];
  /** The middle of the vertex's scale, and the scale's own share of chance. */
  readonly mid: number[];
  readonly index: number[];
}

export const planHologram = (): HoloPlan => {
  const plan: HoloPlan = { position: [], normal: [], color: [], mid: [], index: [] };
  let scale = 0;
  const face = (pts: readonly P3[], normals: readonly P3[] | null, away: P3, c: Rgb, line: Kind, both = false): void => {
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
  snout(face, m, smooth(0, 0)[0]);
  return plan;
};

/** What a face is of: skin, a line of light, or its eye, which grows with the distance. */
type Kind = 0 | 1 | 2;
type Face = (pts: readonly P3[], normals: readonly P3[] | null, away: P3, c: Rgb, line: Kind, both?: boolean) => void;

/** A flat line of light, seen from both of its sides; where it goes from side to side of the fish it lies across `over`. */
const ribbon = (face: Face, line: readonly P3[], r: number, c: Rgb, over: P3 = [0, 1, 0], kind: Kind = 1): void => {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const t = unit(sub(b, a));
    const s = unit(cross(t, Math.abs(t[2]) > 0.9 ? over : [0, 0, 1]));
    face([add(a, s, -r), add(b, s, -r), add(b, s, r), add(a, s, r)], null, [0, 0, 1], c, kind, true);
  }
};

/** Where its eye is: the share of its length, the angle, and the middle of it on the street's side. */
const EYE = [0.105, 14] as const;
const EYE_AT = skin(...EYE, 0.06);

/** Its eye, the edge of its gill and its whiskers on one side of it. */
const lines = (face: Face, side: (p: P3) => P3): void => {
  const [t, f] = EYE;
  const o = EYE_AT;
  const n = unit(sub(skin(t, f, 0.3), skin(t, f)));
  const x = unit(cross(n, [0, 1, 0]));
  const y = cross(x, n);
  const ring = (r: number, k: number): P3[] => Array.from({ length: k + 1 }, (_, i) => side(add(add(o, x, Math.cos((i / k) * 6.283) * r), y, Math.sin((i / k) * 6.283) * r)));
  // The dark of its eye, on the near side of the head alone: without it a head far away was a bare ball of light.
  face(ring(0.25, 10).slice(0, -1), null, side(n), [0.05, 0.02, 0.08], 2);
  ribbon(face, ring(0.21, 10), 0.035, [1.7, 1.5, 1], [0, 1, 0], 2);
  ribbon(face, ring(0.08, 6), 0.04, [1.7, 1.5, 1], [0, 1, 0], 2);
  ribbon(face, Array.from({ length: 9 }, (_, i) => side(skin(0.232 + 0.018 * Math.cos(((-80 + i * 21) * Math.PI) / 180), -80 + i * 21, 0.05))), 0.035, [1, 1.7, 1.8]);
  for (const w of whiskers()) ribbon(face, w.map((p, i) => side(i ? p : mix(p, w[1]!, 0.05))), 0.03, [1.7, 0.6, 0.3]);
};

/** How far the skin looks forward on the snout's rings after its first. */
const FORWARD = [0, 1.3, 3] as const;

/** Closes the head with `m` sides as the skin has them, and draws the mouth across it from side to side, as the sculpture's. */
const snout = (face: Face, m: number, first: number): void => {
  const looks = (i: number, f: number): P3 => {
    const a = (f * Math.PI) / 180;
    return unit([i ? -FORWARD[i]! : first, Math.sin(a), Math.cos(a) / 0.7]);
  };
  const tip: P3 = [-TIP, 0, 0];
  for (let k = 0; k < m; k++) {
    const [f, g] = [(k / m) * 360, ((k + 1) / m) * 360];
    for (let i = 0; i + 1 < SNOUT.length; i++) {
      const [a, b] = [looks(i, (f + g) / 2), looks(i + 1, (f + g) / 2)];
      face([snoutAt(i, f), snoutAt(i, g), snoutAt(i + 1, g), snoutAt(i + 1, f)], [looks(i, f), looks(i, g), looks(i + 1, g), looks(i + 1, f)], add(a, b), COLOR.ice, 0);
    }
    const last = SNOUT.length - 1;
    face([snoutAt(last, f), snoutAt(last, g), tip], [looks(last, f), looks(last, g), [-1, 0, 0]], [-1, 0, 0], COLOR.ice, 0);
  }
  const side: P3[] = [snoutAt(1, -28, 0.02), ...Array.from({ length: 4 }, (_, i) => skin(0.012 + i * 0.02, -22 - i * 7, 0.04))];
  const mouth = [...side.map((p): P3 => [p[0], p[1], -p[2]]).reverse(), [-TIP - 0.02, -0.045, 0] as P3, ...side];
  ribbon(face, mouth, 0.03, [1.7, 0.75, 0.4], [1, 0, 0]);
};

const f1 = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/**
 * The coral it goes over to far away, where its ice would pass for the lanterns' and the rods' light: from its back down
 * (`line`: how far up its skin looks where the coral ends, close by and far away), so its throat and belly stay ice and it
 * is never the grey between the two. Its edge is weaker there (`rim`), and its eyes larger by `eye`: a few pixels were lost.
 */
const FAR = { from: 46, to: 68, coral: [1, 0.56, 0.42], line: [1.25, -0.4], soft: 0.2, more: 0.9, rim: 0.5, eye: 0.4 } as const;
/** No layer of its skin is lighter than this from `to` metres on, in its coral and in its ice: a head turned to us, all edge and one layer over another, was white. */
const HELD = { from: 38, to: 50, coral: [1, 0.68, 0.58], ice: [0.4, 0.8, 0.95] } as const;
const vec = (c: readonly number[]): string => `vec3(${c.map(f1).join(", ")})`;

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
uniform vec3 cameraPosition;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
varying float vShare;
/** How far this scale of it has become a spark. */
varying float vSpark;
/** Metres along it from its nose. */
varying float vAlong;
/** How far it lies along the way one looks, 0..1: 1 where it swims straight at one. */
varying float vTurn;
/** How far up its skin looks, -1..1. */
varying float vHigh;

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
  // From its tail on each scale of it leaves its place, shrinks by a half to a spark and slowly rises.
  float from = 0.36 * (1.0 - share) + 0.16 * mid.w;
  float apart = clamp((stage.y - from) / 0.48, 0.0, 1.0);
  vec3 own = position;
  if (color.a > 1.5) {
    vec3 eye = ${vec(EYE_AT)};
    eye.z *= sign(position.z);
    frame(eye.x, p, t, up, side);
    own = eye + (position - eye) * (1.0 + ${f1(FAR.eye)} * smoothstep(${f1(FAR.from)}, ${f1(FAR.to)}, distance(cameraPosition, p)));
  }
  frame(own.x, p, t, up, side);
  vec3 at = p + up * own.y + side * own.z;
  if (apart > 0.0) {
    vec3 mp; vec3 mt; vec3 mup; vec3 mside;
    frame(mid.x, mp, mt, mup, mside);
    vec3 middle = mp + mup * mid.y + mside * mid.z;
    float turn = 6.283 * mid.w;
    at = mix(at, middle, 0.52 * smoothstep(0.0, 0.4, apart)) + apart * apart * (vec3(cos(turn) * 1.1, 0.6 + 1.2 * mid.w, sin(turn) * 1.1) + mt * 0.8);
  }
  vPos = at;
  vNormal = up * normal.y + side * normal.z + t * normal.x;
  vColor = vec4(color.rgb, min(color.a, 1.0));
  vHigh = normal.y;
  // Out of the neon it comes as the wave goes, from the tail to the nose.
  vShare = (1.0 - smoothstep(0.45, 1.0, apart)) * smoothstep(0.0, 0.35, stage.x * 1.35 - (1.0 - share)) * (1.0 + 0.5 * smoothstep(0.0, 0.3, apart));
  vAlong = position.x;
  vTurn = abs(dot(t, normalize(cameraPosition - at)));
  vSpark = smoothstep(0.0, 0.3, apart);
  gl_Position = viewProjection * vec4(at, 1.0);
}`;

/**
 * How much of what is behind it its light covers: it stands out before a lit wall and is still seen through. `wall`: seen
 * from its own height or from above, with fronts behind it and not the sky; `edge`: more of it on its edge far away.
 */
const COVERS = { near: 0.25, wall: 0.5, far: 0.62, edge: 0.25 } as const;
/** Where it swims at one or away: the share of `vTurn` this begins and is whole at, the light of its skin there and how much less its edge has. */
const TURNED = { from: 0.5, to: 0.9, skin: 0.62, less: 0.75 } as const;
/** The lines across it: metres from one to the next, and how much darker they are. */
const LINES = { step: 0.17, dark: 0.75 } as const;

/** \`lite\` leaves out the lines across it and the ink of its scales. */
export const holoFragment = (lite: boolean): string => /* glsl */ `precision highp float;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
varying float vShare;
varying float vSpark;
varying float vAlong;
varying float vTurn;
varying float vHigh;
uniform vec3 cameraPosition;
/** How strong it is, how thick the haze, and the least it covers. */
uniform vec3 power;
void main() {
  vec3 v = cameraPosition - vPos;
  float dist = length(v);
  float far = smoothstep(${f1(FAR.from)}, ${f1(FAR.to)}, dist);
  vec3 n = normalize(vNormal);
  float facing = abs(dot(n, v / dist));
  float rim = smoothstep(0.62, 0.12, facing);
  // The skin of a head that comes at one is lit evenly: a bright edge round a dark middle was the mouth of a pipe.
  float turned = smoothstep(${f1(TURNED.from)}, ${f1(TURNED.to)}, vTurn) * smoothstep(0.2, 0.6, vColor.b) * (1.0 - far);
  float a = mix(mix(0.36, ${f1(TURNED.skin)}, turned) + 0.25 * far + mix(0.95 * (1.0 - ${f1(TURNED.less)} * turned), ${f1(FAR.rim)}, far) * rim, 1.0, max(vColor.a, vSpark));
${lite ? "  a *= mix(0.78, 1.0, vColor.a);" : `  // Fine lines across the fish, a step of its own length apart: level ones were the rings of a trunk on its flat belly.
  float px = dist * 0.0016;
  float bar = mix(0.7, smoothstep(0.1, 0.18, abs(fract(vAlong / ${f1(LINES.step)}) - 0.5)), smoothstep(0.09, 0.04, px));
  a *= 1.0 - ${f1(LINES.dark)} * (1.0 - bar) * smoothstep(0.15, 0.6, vAlong) * (1.0 - max(vColor.a, vSpark));`}
  a *= power.x * vShare * mix(exp(-power.y * dist * 0.5), 1.0, far) * (1.0 + ${f1(FAR.more)} * far);
  float coral = smoothstep(${f1(-FAR.soft)}, ${f1(FAR.soft)}, vHigh - mix(${f1(FAR.line[0])}, ${f1(FAR.line[1])}, far));
  vec3 c = mix(vColor.rgb, ${vec(FAR.coral)}, coral * (1.0 - 0.6 * vColor.a) * smoothstep(0.2, 0.6, vColor.b));
  vec3 light = c * c * a * 1.25 + c * a * 0.12;
  float held = smoothstep(${f1(HELD.from)}, ${f1(HELD.to)}, dist) * (1.0 - max(vColor.a, vSpark));
  light = mix(light, min(light, mix(${vec(HELD.ice)}, ${vec(HELD.coral)}, max(coral, 1.0 - smoothstep(0.2, 0.6, vColor.b)))), held);
  float near = max(power.z, mix(${f1(COVERS.near)}, ${f1(COVERS.wall)}, smoothstep(-0.2, 0.0, v.y / dist)));
  float covers = mix(near, ${f1(COVERS.far)} + ${f1(COVERS.edge)} * rim, far);
  gl_FragColor = vec4(light, min(a, 1.0) * covers * (1.0 - 0.6 * vSpark));
}`;
