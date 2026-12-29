import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { encodeRgb } from "../../character-preview/src/image.ts";
import { bakeModels, blockBytes, sha256 } from "../src/ktx2/bake.ts";
import { decodeRgba } from "../src/ktx2/decode.ts";
import { DECODER_DIR, DECODER_WASM, buildDecoder } from "../src/ktx2/decoder.ts";
import { encodeTexture, psnrOf } from "../src/ktx2/encode.ts";
import { type Gltf, keptImages, mipmapped, readGlb, viewOf, withKtx2, writeGlb } from "../src/ktx2/glb.ts";
import { OPTIONS, encoderVersion, encodingSha } from "../src/ktx2/options.ts";

const MODELS = new URL("../../../packages/app/public/models/", import.meta.url);
const files = readdirSync(MODELS).filter((f) => f.endsWith(".vrm"));
const made = mkdtempSync(join(tmpdir(), "ktx2-"));
afterAll(() => rmSync(made, { recursive: true, force: true }));

/** A gradient of skin tones with one hard edge, as on a face. */
const face = (size: number): Uint8Array => {
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) rgb.set(x === y ? [40, 20, 20] : [236 - x / 2, 201 - y / 2, 173], (y * size + x) * 3);
  return encodeRgb({ width: size, height: size, rgb });
};

describe("the character files with KTX2 textures (ADR-0076)", () => {
  it.each(files)("%s: only the kept images change, the rest is the same JSON and the same bytes", (file) => {
    const before = readGlb(readFileSync(new URL(file, MODELS)));
    const kept = keptImages(before.gltf);
    // One picture under the whole of the generator's file (ADR-0132), a WebP that hangs on its extension.
    const webp = before.gltf.images!.some((image) => image.mimeType === "image/webp");
    if (webp) expect(kept).toEqual([0]);
    else expect(kept.length).toBeGreaterThan(8);
    // Lengths off the multiple of 4, so a view after them must move and stay aligned.
    const after = readGlb(writeGlb(withKtx2(before, new Map(kept.map((image, i) => [image, new Uint8Array(101 + i).fill(i + 1)])))));
    const plain = ({ images: _i, textures: _t, bufferViews: _v, buffers: _b, extensionsUsed: _u, extensionsRequired: _r, ...rest }: Gltf) => rest;
    expect(plain(after.gltf)).toEqual(plain(before.gltf));
    expect(after.gltf.extensionsUsed).toEqual([...before.gltf.extensionsUsed!.filter((name) => name !== "EXT_texture_webp"), "KHR_texture_basisu"]);
    expect(after.gltf.extensionsRequired).toEqual(["KHR_texture_basisu"]);
    const views = new Map(kept.map((image, i) => [before.gltf.images![image]!.bufferView!, i]));
    before.gltf.bufferViews!.forEach((view, i) => {
      const { byteOffset, byteLength, ...own } = after.gltf.bufferViews![i]!;
      expect(byteOffset! % 4).toBe(0);
      expect(own).toEqual((({ byteOffset: _o, byteLength: _l, ...v }) => v)(view));
      const n = views.get(i);
      if (n === undefined) expect(Buffer.compare(viewOf(after, i), viewOf(before, i)), `view ${i}`).toBe(0);
      else expect([byteLength, viewOf(after, i)[0]]).toEqual([101 + n, n + 1]);
    });
    before.gltf.textures!.forEach(({ source: png, extensions, ...t }, i) => {
      const source = webp ? (extensions!.EXT_texture_webp as { source: number }).source : png!;
      expect(after.gltf.textures![i]).toEqual(kept.includes(source) ? { ...t, extensions: { KHR_texture_basisu: { source } } } : { ...t, source });
    });
    before.gltf.images!.forEach((image, i) => expect(after.gltf.images![i]).toEqual({ ...image, mimeType: kept.includes(i) ? "image/ktx2" : "image/png" }));
  });

  it("keeps the hidden EyeExtra layer, the normal maps and the thumbnail as they are", () => {
    const { gltf } = readGlb(readFileSync(new URL("seki.vrm", MODELS)));
    const names = keptImages(gltf).map((i) => gltf.images![i]!.name);
    expect(names.some((n) => /Face_00$/.test(n!))).toBe(true);
    expect(names.filter((n) => /eyeextra|nml|matcap|thumbnail|shader_none/i.test(n!))).toEqual([]);
  });

  it("refuses a file that is no glTF in one piece", () => {
    expect(() => readGlb(new TextEncoder().encode("<!doctype html><html><body></body></html>"))).toThrow(/nie jest glTF/);
  });

  it("encodes a texture the game's decoder reads back close to the PNG, without mipmaps", async () => {
    const { ktx2, width, height, psnr } = await encodeTexture({ png: face(64), format: "uastc" });
    expect([width, height]).toEqual([64, 64]);
    const view = new DataView(ktx2.buffer, ktx2.byteOffset);
    // KTX 2.0 header: levelCount at 40, supercompressionScheme (2 = Zstandard) at 44.
    expect([view.getUint32(40, true), view.getUint32(44, true)]).toEqual([1, 2]);
    // The data format descriptor at 48, its transfer function 14 bytes in: 2 is sRGB, as the PNGs are.
    expect(view.getUint8(view.getUint32(48, true) + 14)).toBe(2);
    expect(psnr).toBeGreaterThan(38);
    expect((await decodeRgba(ktx2)).data.length).toBe(64 * 64 * 4);
  });

  it("fingerprints the options of the formats used and the encoder's version, not their order (G-2067)", () => {
    const now = encodingSha(["uastc"]);
    expect(now).toMatch(/^[0-9a-f]{64}$/);
    for (const [name, value] of Object.entries(OPTIONS.uastc)) {
      const { [name]: _, ...without } = OPTIONS.uastc as Record<string, unknown>;
      expect(encodingSha(["uastc"], { ...OPTIONS, uastc: { ...without, [name]: value } }), name).toBe(now);
      expect(encodingSha(["uastc"], { ...OPTIONS, uastc: { ...without, [name]: typeof value === "number" ? value + 1 : !value } }), name).not.toBe(now);
    }
    expect(encodingSha(["uastc"], OPTIONS, `${encoderVersion()}-next`)).not.toBe(now);
    // A format no texture of the file has does not count, and each counts once.
    expect(encodingSha(["uastc", "uastc"], { ...OPTIONS, etc1s: {} })).toBe(now);
    expect(encodingSha(["etc1s", "uastc"])).not.toBe(now);
    expect(encodingSha(["etc1s", "uastc"])).toBe(encodingSha(["uastc", "etc1s"]));
  });

  it("takes the encoder's version from the package that is installed", () => {
    const installed = readFileSync(new URL("../node_modules/ktx2-encoder/package.json", import.meta.url), "utf8");
    expect(encoderVersion()).toBe((JSON.parse(installed) as { version: string }).version);
  });

  it("encodes the smaller copies down to a pixel for a picture whose file asks for them, and for no other (G-2149)", async () => {
    const { ktx2 } = await encodeTexture({ png: face(64), format: "uastc", mipmaps: true });
    expect(new DataView(ktx2.buffer, ktx2.byteOffset).getUint32(40, true)).toBe(7);
    // glTF's filters: 9729 LINEAR, 9984 to 9987 with mipmaps.
    const samplers = [{ minFilter: 9729 }, { minFilter: 9983 }, { minFilter: 9984 }, { minFilter: 9987 }, {}];
    const gltf: Gltf = { asset: {}, samplers, textures: [...samplers.map((_, i) => ({ source: i, sampler: i })), { source: 5 }] };
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => mipmapped(gltf, i))).toEqual([false, false, true, true, false, false, false]);
    expect(mipmapped({ asset: {} }, 0)).toBe(false);
  });

  it("writes in the report what the file was and how its textures were encoded (G-2067)", async () => {
    const png = face(128);
    const gltf: Gltf = { asset: {}, materials: [{ name: "Top_CLOTH", pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], textures: [{ source: 0 }], images: [{ name: "top", bufferView: 0, mimeType: "image/png" }], bufferViews: [{ byteLength: png.length }], buffers: [{ byteLength: png.length }] };
    const [source, out] = [writeGlb({ gltf, bin: png }), join(made, "bake")];
    writeFileSync(join(made, "one.vrm"), source);
    await bakeModels([join(made, "one.vrm")], out, "etc1s", 1);
    const [row, ...more] = JSON.parse(readFileSync(join(out, "raport.json"), "utf8")) as Record<string, unknown>[];
    // 128 × 128 texels: 64 KiB as RGBA, 16 KiB in blocks.
    expect(row).toMatchObject({ file: "one.vrm", sha256: sha256(source), encoding: encodingSha(["etc1s"]), before: source.length, rgbaMiB: 0.06, blockMiB: 0.02, textures: [{ format: "etc1s", width: 128, height: 128 }] });
    expect(more).toEqual([]);
  });

  it("counts the noise only where the texture shows", () => {
    const image = { width: 2, height: 1, data: Uint8Array.of(100, 100, 100, 9, 100, 100, 100, 8) };
    expect(psnrOf(image, Uint8Array.of(100, 100, 100, 9, 0, 0, 0, 8))).toBe(Infinity);
    expect(psnrOf(image, Uint8Array.of(110, 100, 100, 9, 100, 100, 100, 8))).toBeCloseTo(10 * Math.log10((255 ** 2 * 3) / 100));
  });

  it("takes 16 bytes a block of 4 × 4, a started block whole", () => {
    expect([blockBytes(1024, 1024), blockBytes(4, 4), blockBytes(5, 4)]).toEqual([2 ** 20, 16, 32]);
  });
});

describe("the decoder the game serves", () => {
  it("is the one the pinned package builds", async () => {
    await buildDecoder(made);
    for (const f of ["decoder.js", ...DECODER_WASM]) expect(Buffer.compare(readFileSync(join(made, f)), readFileSync(join(DECODER_DIR, f))), `${f}: pnpm wypiek:ktx2 --dekoder`).toBe(0);
  });
});
