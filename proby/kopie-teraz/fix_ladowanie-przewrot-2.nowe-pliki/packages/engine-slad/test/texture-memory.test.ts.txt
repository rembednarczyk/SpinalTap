import { describe, expect, it } from "vitest";
import { textureMemory } from "../src/perf";

type Engine = Parameters<typeof textureMemory>[0];
type Cast = Parameters<typeof textureMemory>[1];

/** The memory row of the crowd trial's panel (T0). */
describe("textures on the card", () => {
  const onCard = (width: number, height: number, generateMipMaps = false, isCube = false) => ({ width, height, generateMipMaps, isCube });
  const face = onCard(1024, 512);
  const cloth = onCard(300, 300, true);
  const sky = onCard(16, 16, false, true);
  const engine = { getLoadedTexturesCache: () => [face, cloth, sky] } as unknown as Engine;
  const texture = (t: unknown) => ({ getInternalTexture: () => t });

  it("count 16 bytes a block of 4 × 4 for the compressed ones (?tekstury=ktx2, ADR-0076), a started block whole", () => {
    const memory = (format: number, width: number, height: number) => {
      const t = { ...onCard(width, height), format };
      return textureMemory({ getLoadedTexturesCache: () => [t] } as unknown as Engine, [texture(t)] as unknown as Cast);
    };
    for (const compressed of [37808, 36492]) {
      expect(memory(compressed, 1024, 512)).toEqual({ cast: 512 * 1024, all: 512 * 1024 });
      expect(memory(compressed, 5, 4).cast).toBe(32);
    }
    expect(memory(5, 1024, 512).cast).toBe(4 * 512 * 1024);
  });

  it("count four bytes a texel, a third more with mipmaps, six faces of a cube", () => {
    expect(textureMemory(engine, []).all).toBeCloseTo(1024 * 512 * 4 + (300 * 300 * 4 * 4) / 3 + 16 * 16 * 4 * 6);
  });

  it("count the cast's images once each, and none of a texture already freed", () => {
    const cast = [texture(face), texture(face), texture(null)] as unknown as Cast;
    expect(textureMemory(engine, cast).cast).toBe(1024 * 512 * 4);
  });
});
