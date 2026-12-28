import type { BaseTexture, Engine } from "../babylon";

/** The compressed formats the game uploads (`?tekstury=ktx2`, ADR-0076), by their WebGL number: 16 bytes a block of 4 × 4 texels. */
export const BLOCK_FORMATS: ReadonlyMap<number, string> = new Map([
  [37808, "ASTC 4x4"],
  [36492, "BC7"],
]);

type OnCard = NonNullable<ReturnType<BaseTexture["getInternalTexture"]>>;

/** Bytes of a texture on the card: four a texel or 16 a compressed block, a third more with mipmaps. */
export const bytesOnCard = (t: Pick<OnCard, "width" | "height" | "format" | "isCube" | "generateMipMaps">): number =>
  (BLOCK_FORMATS.has(t.format) ? Math.ceil(t.width / 4) * Math.ceil(t.height / 4) * 16 : t.width * t.height * 4) * (t.isCube ? 6 : 1) * (t.generateMipMaps ? 4 / 3 : 1);

/**
 * Bytes of the textures on the card: `cast` of the model files of characters and weapons (`RendererLoading.castTextures`; an image two
 * textures share counts once), `all` of every one. The variants' dyed copies are only in `all`.
 */
export const textureMemory = (engine: Pick<Engine, "getLoadedTexturesCache">, castTextures: readonly Pick<BaseTexture, "getInternalTexture">[]): { readonly cast: number; readonly all: number } => {
  const cast = new Set(castTextures.map((t) => t.getInternalTexture()).filter((t): t is OnCard => t !== null));
  const sum = (textures: Iterable<OnCard>): number => [...textures].reduce((n, t) => n + bytesOnCard(t), 0);
  return { cast: sum(cast), all: sum(engine.getLoadedTexturesCache()) };
};
