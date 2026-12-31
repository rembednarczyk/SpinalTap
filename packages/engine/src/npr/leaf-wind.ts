import type { Effect, GeometryBufferRenderer, SubMesh, ShaderMaterial } from "../babylon";
import { GeometryBufferUniforms, ShaderStore, Vector3, geometryVertexShader } from "../babylon";

/**
 * The wind in the leaves of the generator's plants (ADR-0143 P3g-2, the user's order of 31.12): the graphics card moves
 * them, the crowns swaying with the gusts that cross the town and every leaf trembling, more in the rain. Trunks and
 * branches stand. How much a leaf gives way is told by the length of its normal, which every pass normalises and every
 * pass has: so the ink's depth and normals (`leafWindInDepth`) move with the picture (`toon-shader-vertex.ts`).
 */
export const LEAF_WIND = {
  /** Where to (x, z; one long). */
  to: [0.8, 0.6],
  /** How far the leaves that give way most swing (m), in dry weather and in the rain. */
  swing: [0.03, 0.09],
  /** The seconds after which it all comes round: every pace below is a whole number of tenths. */
  round: 20 * Math.PI,
  /** How fast the wind picks up as the rain comes, a share a second. */
  gain: 0.25,
} as const;

const W = LEAF_WIND;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5))));

/** A leaf's normal so long that it gives way by `sway` (0 stands, 1 swings the most). */
export const swayLength = (sway: number): number => 1 - 0.5 * Math.min(Math.max(sway, 0), 1);

/** `wind`: where to and how far (x, z in m), and the clock. A normal of full length, or none, stands: every thing but a leaf. */
export const LEAF_WIND_GLSL = /* glsl */ `uniform vec3 wind;
vec3 leafWind(vec3 at, vec3 marked) {
  float len = length(marked);
  float sway = len > 0.4 && len < 0.98 ? 2.0 * (1.0 - len) : 0.0;
  float along = dot(at.xz, vec2(${f(W.to[0])}, ${f(W.to[1])}));
  float gust = 0.65 + 0.35 * sin(0.7 * wind.z - 0.09 * along);
  float swing = 0.75 * sin(1.3 * wind.z - 0.45 * along + 0.25 * at.y) + 0.25 * sin(2.9 * wind.z + 0.8 * at.x - 0.6 * at.z);
  float tremble = sin(7.1 * wind.z + dot(at, vec3(5.3, 3.7, 6.1)));
  vec2 by = wind.xy * sway * gust * (0.35 + 0.65 * swing + 0.25 * tremble);
  return vec3(by.x, 0.3 * length(wind.xy) * sway * tremble, by.y);
}
`;

const STANDS = "vec4 worldPos=vec4(finalWorld*vec4(positionUpdated,1.0));";
const DEFINITIONS = "#define CUSTOM_VERTEX_DEFINITIONS";
const told = new WeakSet<GeometryBufferRenderer>();

/** Babylon's depth and normals of the picture with the wind in them. */
export const windyDepthVertex = (source: string): string => {
  if (source.includes("leafWind(")) return source;
  for (const part of [STANDS, DEFINITIONS]) if (source.split(part).length !== 2) throw new Error(`Babylon's geometry shader has no single "${part}"`);
  return source
    .replace(DEFINITIONS, () => `${DEFINITIONS}\n#ifdef HAS_NORMAL_ATTRIBUTE\n${LEAF_WIND_GLSL}#endif\n`)
    .replace(STANDS, () => `${STANDS}\n#if defined(HAS_NORMAL_ATTRIBUTE) && NUM_BONE_INFLUENCERS==0\nworldPos.xyz+=leafWind(worldPos.xyz,normal);\n#endif\n`);
};

/** The ink's depth and normals of `gbuffer` follow the wind: its programs get it as they are bound. */
export const leafWindInDepth = (gbuffer: GeometryBufferRenderer, wind: LeafWind): void => {
  if (told.has(gbuffer)) return;
  told.add(gbuffer);
  ShaderStore.ShadersStore[geometryVertexShader.name] = windyDepthVertex(geometryVertexShader.shader);
  if (!GeometryBufferUniforms.includes("wind")) GeometryBufferUniforms.push("wind");
  const fed = new WeakSet<Effect>();
  const ready = gbuffer.isReady.bind(gbuffer);
  gbuffer.isReady = (subMesh: SubMesh, instanced: boolean): boolean => {
    const is = ready(subMesh, instanced);
    const effect = subMesh.effect;
    if (is && effect && !fed.has(effect)) {
      fed.add(effect);
      effect.onBindObservable.add((e) => e.setVector3("wind", wind.value));
    }
    return is;
  };
};

/** The wind's clock and strength, pushed to the materials whose leaves it moves. */
export class LeafWind {
  /** As `wind` in the shaders; still until the first update, so a reference frame has none. */
  readonly value = new Vector3(0, 0, 0);
  private rain = 0;
  private strength: number | null = null;
  private seconds = 0;

  constructor(private readonly materials: ReadonlyMap<string, ShaderMaterial>) {}

  /** How hard it rains, 0..1. */
  setRain(rain: number): void {
    this.rain = Math.min(Math.max(rain, 0), 1);
  }

  apply(m: ShaderMaterial): void {
    if (moved(m)) m.setVector3("wind", this.value);
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.seconds = (this.seconds + dt) % W.round;
    const now = this.strength ?? this.rain;
    this.strength = now + Math.min(Math.max(this.rain - now, -W.gain * dt), W.gain * dt);
    const swing = W.swing[0] + (W.swing[1] - W.swing[0]) * this.strength;
    this.value.set(W.to[0] * swing, W.to[1] * swing, this.seconds);
    for (const m of this.materials.values()) this.apply(m);
  }
}

/** The leaves are painted things of the street (`DRESS_FLAGS`): no other program has the wind. */
const moved = (m: ShaderMaterial): boolean => m.options.defines.includes("DRESS_FLAGS");
