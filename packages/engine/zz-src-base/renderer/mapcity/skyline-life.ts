import type { MeshSink } from "../mesh-sink";

/**
 * The skyline's life (ADR-0067 stage 2): pods running along the skybridges and the megablocks' ads
 * changing designs, all in the shaders of the skyline's two meshes (no new draw calls). The phone's
 * layout is empty, so it has neither.
 */

/** uv2.x of a skybridge's lit underside: `TRAFFIC` plus the bridge's own seed below 0.9. */
export const TRAFFIC = 5.05;
/** uv2.y of an ad that cycles through the designs (ADR-0063's three), its colour through the neon pool. */
export const CYCLING_AD = 3;

/** Metres between pods (two streams, one each way) and their speeds (m/s). */
const STREAMS = [
  { spacing: 26, speed: 17 },
  { spacing: 41, speed: -12 },
] as const;

/**
 * A bridge's seed from its ends and height (a pair of towers can have more than one): no more dice,
 * so the towers and bridges after it stay put.
 */
export const bridgeSeed = (a: { x: number; z: number }, b: { x: number; z: number }, y: number): number => {
  const s = Math.sin(a.x * 12.9898 + a.z * 78.233 + b.x * 37.719 + b.z * 4.581 + y * 0.731) * 43758.5453;
  return (s - Math.floor(s)) * 0.9;
};

/**
 * Writes into the colour alpha of the vertices `from`..`to` how far along a→b they are (m), the
 * coordinate the pods run along.
 */
export const stampAlong = (sink: MeshSink, from: number, a: { x: number; z: number }, b: { x: number; z: number }, to = sink.vertexCount): void => {
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const ux = (b.x - a.x) / len;
  const uz = (b.z - a.z) / len;
  for (let i = from; i < to; i++) {
    const px = sink.positions[i * 3] ?? 0;
    const pz = sink.positions[i * 3 + 2] ?? 0;
    sink.colors[i * 4 + 3] = (px - a.x) * ux + (pz - a.z) * uz;
  }
};

const f = (n: number): string => n.toFixed(1);

/** `traffic(along, seed)`: 0..1 how lit a pod makes this point of a bridge's underside now. */
export const TRAFFIC_GLSL = /* glsl */ `
uniform float time;
float podHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float traffic(float along, float seed) {
  float lit = 0.0;
${STREAMS.map(
  (s, k) => `  {
    float g = (along - time * ${f(s.speed)}) / ${f(s.spacing)} + seed * ${f(7 + k * 5)};
    float there = step(0.35, podHash(vec2(floor(g), seed * 53.0 + ${f(k)})));
    float p = fract(g);
    lit = max(lit, there * step(p, 0.22) * (0.6 + 0.4 * smoothstep(0.0, 0.22, p)));
  }`,
).join("\n")}
  return lit;
}
`;

/**
 * `cycleAd(seed, color)`: a megablock's ad shows one design for 7–12 s, blinks (2.5 Hz, below the
 * flash limit; not with fewer flashes) for its last 12% and takes the next design and a neon colour
 * from the pool. At time 0 every ad is its first design, as built.
 */
export const AD_CYCLE_GLSL = /* glsl */ `
uniform float time;
uniform float reduce;
vec3 neonOf(float i) {
  if (i < 0.5) return vec3(1.0, 0.18, 0.533);
  if (i < 1.5) return vec3(0.0, 0.898, 1.0);
  if (i < 2.5) return vec3(1.0, 0.69, 0.0);
  if (i < 3.5) return vec3(0.224, 1.0, 0.541);
  return vec3(0.706, 0.424, 1.0);
}
float adHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void cycleAd(inout float seed, inout vec3 color) {
  float t = time / (7.0 + 5.0 * fract(seed * 13.0)) + 0.8 * fract(seed * 7.0);
  float slot = floor(t);
  float blink = step(0.88, fract(t)) * step(0.5, fract(time * 2.5)) * (1.0 - reduce);
  if (slot > 0.5) {
    color = neonOf(floor(adHash(vec2(slot, seed * 31.0)) * 4.999));
    seed = fract(seed + slot * 0.334);
  }
  color *= 1.0 - blink;
}
`;
