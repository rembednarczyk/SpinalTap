/**
 * How the bake encodes a texture, and the fingerprint of it (G-2067): the options and the pinned encoder. Apart from
 * `encode.ts`, so the test of the baked files reads them without the encoder.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export type Format = "uastc" | "etc1s";

/**
 * UASTC at its default effort (2) without rate-distortion loss: 54-61 dB on Seki's face and top at the PNG's size, where
 * RDO takes 5-8 dB for a third of the size. Mipmaps only where the file's sampler asks for them (the backpack's): the VRoid
 * ones are LINEAR, so the game draws none today and a chain nobody samples would only take a third more memory. That is
 * the file's own, not an option here. The transfer function is sRGB, as the PNGs are.
 */
const SHARED = { isSetKTX2SRGBTransferFunc: true, isPerceptual: true } as const;
export const OPTIONS = {
  uastc: { isUASTC: true, uastcLDRQualityLevel: 2, needSupercompression: true, ...SHARED },
  etc1s: { isUASTC: false, qualityLevel: 255, compressionLevel: 2, ...SHARED },
} as const;

/** The encoder's version as the package of these tools pins it. */
export const encoderVersion = (): string =>
  (JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { devDependencies: Record<string, string> }).devDependencies["ktx2-encoder"]!;

/**
 * The fingerprint of the encoding in a row of the report: the options of the formats used and the encoder's version. A
 * test compares it with the code, so no option changes without a new bake. The order of the options does not count.
 */
export const encodingSha = (formats: readonly string[], options: Readonly<Record<string, object>> = OPTIONS, version = encoderVersion()): string => {
  const used = [...new Set(formats)].sort().map((f) => [f, Object.entries(options[f] ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))]);
  return createHash("sha256").update(JSON.stringify([`ktx2-encoder@${version}`, used])).digest("hex");
};
