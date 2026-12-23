/** A KTX2 texture back to RGBA with the game's own decoder (`@babylonjs/ktx2decoder`): what a card would show of it. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { KTX2Decoder, LiteTranscoder_UASTC_RGBA_SRGB, LiteTranscoder_UASTC_RGBA_UNORM, ZSTDDecoder } from "@babylonjs/ktx2decoder";
import type { Rgba } from "../../../../packages/engine/test/png-rgba.ts";

export const DECODER_ENTRY = createRequire(import.meta.url).resolve("@babylonjs/ktx2decoder");
/** The package's own transcoders, which the game serves from its public folder (`decoder.ts`). */
export const WASM = join(dirname(DECODER_ENTRY), "wasm");

const binary = (name: string): ArrayBuffer => new Uint8Array(readFileSync(join(WASM, name))).buffer;

let decoder: KTX2Decoder | undefined;

export const decodeRgba = async (ktx2: Uint8Array): Promise<Rgba> => {
  if (!decoder) {
    LiteTranscoder_UASTC_RGBA_UNORM.WasmBinary = binary("uastc_rgba8_unorm_v2.wasm");
    LiteTranscoder_UASTC_RGBA_SRGB.WasmBinary = binary("uastc_rgba8_srgb_v2.wasm");
    // It only knows how to fetch its module.
    ZSTDDecoder.WasmModuleURL = `data:application/wasm;base64,${Buffer.from(binary("zstddec.wasm")).toString("base64")}`;
    decoder = new KTX2Decoder();
  }
  const decoded = await decoder.decode(ktx2, { astc: false, bptc: false, s3tc: false, pvrtc: false, etc2: false, etc1: false }, { forceRGBA: true });
  const top = decoded.mipmaps[0];
  if (!top?.data) throw new Error(`tekstura bez obrazu: ${decoded.errors ?? "pusta"}`);
  return { width: top.width, height: top.height, data: top.data };
};
