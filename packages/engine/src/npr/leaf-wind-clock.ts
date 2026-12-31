import type { Effect, GeometryBufferRenderer, SubMesh, ShaderMaterial } from "../babylon";
import { GeometryBufferUniforms, ShaderStore, Vector3, geometryVertexShader } from "../babylon";
import { LEAF_WIND, LEAF_WIND_GLSL } from "./leaf-wind";

/* The wind in the leaves (`leaf-wind.ts`): its clock, and the ink's depth that follows it. Apart from the wind itself, which the city's scan reads without Babylon. */

const W = LEAF_WIND;
const STANDS = "vec4 worldPos=vec4(finalWorld*vec4(positionUpdated,1.0));";
const PLACED = "gl_Position=viewProjection*finalWorld*vec4(positionUpdated,1.0);";
const BLOWN = "defined(HAS_NORMAL_ATTRIBUTE) && NUM_BONE_INFLUENCERS==0";
const DEFINITIONS = "#define CUSTOM_VERTEX_DEFINITIONS";
const told = new WeakSet<GeometryBufferRenderer>();

/** Babylon's depth and normals of the picture with the wind in them: in what they hold, and in where on the screen they hold it. */
export const windyDepthVertex = (source: string): string => {
  if (source.includes("leafWind(")) return source;
  for (const part of [STANDS, PLACED, DEFINITIONS]) if (source.split(part).length !== 2) throw new Error(`Babylon's geometry shader has no single "${part}"`);
  return source
    .replace(DEFINITIONS, () => `${DEFINITIONS}\n#ifdef HAS_NORMAL_ATTRIBUTE\n${LEAF_WIND_GLSL}#endif\n`)
    .replace(STANDS, () => `${STANDS}\n#if ${BLOWN}\nworldPos.xyz+=leafWind(worldPos.xyz,normal);\n#endif\n`)
    .replace(PLACED, () => `#if ${BLOWN}\ngl_Position=viewProjection*worldPos;\n#else\n${PLACED}\n#endif\n`);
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

  /** Goes on by `dt` s; none at all for null (a still picture, a game stepped by hand). */
  update(dt: number | null): void {
    if (dt === null ? this.value.lengthSquared() === 0 : dt <= 0) return;
    if (dt === null) this.value.setAll(0);
    else this.blow(dt);
    for (const m of this.materials.values()) this.apply(m);
  }

  private blow(dt: number): void {
    this.seconds = (this.seconds + dt) % W.round;
    const now = this.strength ?? this.rain;
    this.strength = now + Math.min(Math.max(this.rain - now, -W.gain * dt), W.gain * dt);
    const swing = W.swing[0] + (W.swing[1] - W.swing[0]) * this.strength;
    this.value.set(W.to[0] * swing, W.to[1] * swing, this.seconds);
  }
}

/** The leaves are painted things of the street (`DRESS_FLAGS`): no other program has the wind. */
const moved = (m: ShaderMaterial): boolean => m.options.defines.includes("DRESS_FLAGS");
