/**
 * The decoder the game serves itself (`packages/app/public/ktx2`): Babylon asks its CDN for these by default. The
 * package's modules as one script with the global `KTX2DECODER`, which Babylon's worker imports, and the transcoders of
 * the two formats the game takes (ASTC 4 × 4 and BC7) with the Zstandard one that unpacks UASTC.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "vite";
import { DECODER_ENTRY, WASM } from "./decode.ts";

export const DECODER_DIR = resolve(import.meta.dirname, "../../../../packages/app/public/ktx2");
export const DECODER_WASM = ["uastc_astc.wasm", "uastc_bc7.wasm", "zstddec.wasm"] as const;

export const buildDecoder = async (out: string): Promise<void> => {
  mkdirSync(out, { recursive: true });
  await build({
    configFile: false,
    publicDir: false,
    logLevel: "error",
    root: import.meta.dirname,
    build: {
      target: "es2022",
      outDir: out,
      emptyOutDir: false,
      lib: { entry: DECODER_ENTRY, name: "KTX2DECODER", formats: ["iife"], fileName: () => "decoder.js" },
    },
  });
  copyFileSync(join(WASM, "license.md"), join(out, "license.md"));
  for (const f of DECODER_WASM) copyFileSync(join(WASM, f), join(out, f));
};
