import type { Engine } from "../babylon";

/** Textures of the character model files, by the name glTF's loader gives them: the file and the image in it. */
const CAST_FILE = /\.vrm/i;

/** Bytes of the textures on the card, four a texel and a third more with mipmaps: of the character models, and all of them. */
export const textureMemory = (engine: Pick<Engine, "getLoadedTexturesCache">): { readonly cast: number; readonly all: number } => {
  let cast = 0;
  let all = 0;
  for (const t of engine.getLoadedTexturesCache()) {
    const bytes = t.width * t.height * 4 * (t.isCube ? 6 : 1) * (t.generateMipMaps ? 4 / 3 : 1);
    all += bytes;
    if (CAST_FILE.test(t.url) || CAST_FILE.test(t.label ?? "")) cast += bytes;
  }
  return { cast, all };
};
