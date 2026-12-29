import { inflateSync } from "node:zlib";
import { encodeToKTX2 } from "ktx2-encoder";
import { type Rgba, decodePng } from "../../../../packages/engine/test/png-rgba.ts";
import { decodeRgba } from "./decode.ts";
import { type Format, OPTIONS } from "./options.ts";

export interface EncodeJob {
  readonly png: Uint8Array;
  readonly format: Format;
  /** With the smaller copies, for a texture its file asks to be drawn with them: the card cannot make them of its blocks. */
  readonly mipmaps?: boolean;
}

export interface Encoded {
  readonly ktx2: Uint8Array;
  readonly width: number;
  readonly height: number;
  /** Peak signal to noise against the PNG in dB, over the texels that show (alpha over 8); null for ETC1S. */
  readonly psnr: number | null;
}

/** Alpha a texel needs to count: under it the cut-out materials draw nothing. */
const SHOWS = 8;

export const psnrOf = (a: Rgba, b: Uint8Array): number => {
  let [error, count] = [0, 0];
  for (let i = 0; i < a.data.length; i += 4) {
    if (a.data[i + 3]! <= SHOWS) continue;
    for (let c = 0; c < 3; c++) error += (a.data[i + c]! - b[i + c]!) ** 2;
    count += 3;
  }
  return error === 0 ? Infinity : 10 * Math.log10((255 ** 2 * count) / error);
};

export const encodeTexture = async ({ png, format, mipmaps = false }: EncodeJob): Promise<Encoded> => {
  const image = decodePng(png, (bytes) => inflateSync(bytes));
  const ktx2 = await encodeToKTX2(png, { ...OPTIONS[format], generateMipmap: mipmaps, imageDecoder: () => Promise.resolve(image) });
  return { ktx2, width: image.width, height: image.height, psnr: format === "uastc" ? psnrOf(image, (await decodeRgba(ktx2)).data) : null };
};
