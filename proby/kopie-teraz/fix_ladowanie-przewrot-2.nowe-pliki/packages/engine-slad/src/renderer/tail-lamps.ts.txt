import { type CityKitData, KIT_TEXTURE } from "./city-kit-data";

/**
 * The rear lamps' glass in a vehicle's geometry (ADR-0134 stage 2): its vertices on the kit's `taillight` swatch, and
 * how bright they glow, written into their vertex alpha. The kit's shader mixes a self-lit texel's glow by it (1 as
 * every vertex of the kit has: as before; 0 the lamp's glass lit by the scene as any red plastic). Pure data, no Babylon.
 */

/** The palette swatch a kit UV points at, or -1 below the palette (the sign atlas). */
const swatchOf = (data: CityKitData, u: number, v: number): number => {
  const row = (v * KIT_TEXTURE.height) / KIT_TEXTURE.paletteHeight;
  if (row >= 1 || row < 0 || u < 0 || u >= 1) return -1;
  return Math.floor(u * data.grid) + data.grid * Math.floor(row * data.grid);
};

/** The vertices of a template's kit UVs `uvs` (u v each) on the `taillight` swatch, in order. */
export const tailVertices = (uvs: Float32Array, data: CityKitData): Uint32Array => {
  const lamp = data.swatches.findIndex((s) => s.name === "taillight");
  if (lamp < 0) return new Uint32Array(0);
  const out: number[] = [];
  for (let v = 0; v * 2 < uvs.length; v++) if (swatchOf(data, uvs[v * 2] ?? 0, uvs[v * 2 + 1] ?? 0) === lamp) out.push(v);
  return Uint32Array.from(out);
};

/** Writes `level` (0..1) into the vertex alpha of a template's `tail` vertices placed from vertex `offset` of `colors` (r g b a each). */
export const writeTailLevel = (colors: Float32Array, offset: number, tail: Uint32Array | undefined, level: number): void => {
  if (!tail) return;
  for (const v of tail) colors[(offset + v) * 4 + 3] = level;
};

/** A car's rear lamps as drawn: its `taillight` glass's level (0..1) and whether its reversing lamps are lit. */
export interface RearLamps {
  readonly tail: number;
  readonly backwards: boolean;
}

/** The rear lamps of a car nothing is known of (a parked one): the glass as built, the reversing lamps out. */
export const REAR_AS_BUILT: RearLamps = { tail: 1, backwards: false };
