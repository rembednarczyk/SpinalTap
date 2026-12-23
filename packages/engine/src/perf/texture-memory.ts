import type { BaseTexture, Engine } from "../babylon";

type OnCard = NonNullable<ReturnType<BaseTexture["getInternalTexture"]>>;

/** Bytes of a texture on the card: four a texel, a third more with mipmaps. */
const bytesOf = (t: OnCard): number => t.width * t.height * 4 * (t.isCube ? 6 : 1) * (t.generateMipMaps ? 4 / 3 : 1);

/**
 * Bytes of the textures on the card: `cast` of the model files of characters and weapons (`RendererLoading.castTextures`; an image two
 * textures share counts once), `all` of every one. The variants' dyed copies are only in `all`.
 */
export const textureMemory = (engine: Pick<Engine, "getLoadedTexturesCache">, castTextures: readonly Pick<BaseTexture, "getInternalTexture">[]): { readonly cast: number; readonly all: number } => {
  const cast = new Set(castTextures.map((t) => t.getInternalTexture()).filter((t): t is OnCard => t !== null));
  const sum = (textures: Iterable<OnCard>): number => [...textures].reduce((n, t) => n + bytesOf(t), 0);
  return { cast: sum(cast), all: sum(engine.getLoadedTexturesCache()) };
};
