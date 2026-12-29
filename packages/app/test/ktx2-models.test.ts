import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Glb, keptImages, readGlb, viewOf, withKtx2, writeGlb } from "../../../tools/mesh-tools/src/ktx2/glb";
import { encodingSha } from "../../../tools/mesh-tools/src/ktx2/options";

/**
 * The baked twins of the character files (`?tekstury=ktx2`, ADR-0076) lie in the repository, and nothing bakes them in
 * CI: a model that changes without its twin fails here. Here and not beside the bake, since CI runs this package's
 * tests on every change under `public` (`tools/ci-scope`).
 */
const MODELS = new URL("../public/models/", import.meta.url);
const BAKED = new URL("ktx2/", MODELS);
const files = readdirSync(MODELS).filter((f) => f.endsWith(".vrm"));
const report = JSON.parse(readFileSync(new URL("raport.json", BAKED), "utf8")) as readonly { readonly file: string; readonly sha256: string; readonly encoding: string; readonly textures: readonly { readonly format: string }[] }[];
const AGAIN = "run pnpm wypiek:ktx2";

const imagesOf = (glb: Glb, kept: readonly number[]) => new Map(kept.map((i) => [i, viewOf(glb, glb.gltf.images![i]!.bufferView!)]));
/** The transfer function in the texture's data format descriptor (KTX 2.0 §3.10): 1 linear, 2 sRGB. */
const transferOf = (ktx2: Uint8Array): number => {
  const view = new DataView(ktx2.buffer, ktx2.byteOffset, ktx2.byteLength);
  return view.getUint8(view.getUint32(48, true) + 14);
};

describe("the baked character files (ADR-0076)", () => {
  it("are one for each model and no more", () => {
    expect(readdirSync(BAKED).filter((f) => f !== "raport.json").sort()).toEqual([...files].sort());
    expect(report.map((r) => r.file).sort()).toEqual([...files].sort());
  });

  // An option of the encoder leaves the source file as it was, so the twins stay the old ones unseen (G-2067).
  it.each(report)("$file: baked with today's options and version of the encoder", ({ encoding, textures }) => {
    expect(encoding, `the encoding changed: ${AGAIN}`).toBe(encodingSha(textures.map((t) => t.format)));
  });

  it.each(files)("%s: baked from today's file, in sRGB, nothing but its images changed", (file) => {
    const source = readFileSync(new URL(file, MODELS));
    expect(createHash("sha256").update(source).digest("hex"), `${file} changed: ${AGAIN}`).toBe(report.find((r) => r.file === file)?.sha256);
    expect(existsSync(new URL(file, BAKED)), AGAIN).toBe(true);
    const [before, twin] = [readGlb(source), readFileSync(new URL(file, BAKED))];
    const images = imagesOf(readGlb(twin), keptImages(before.gltf));
    // Babylon takes the texture's colour space from it (`_gammaSpace`).
    expect([...images.values()].map(transferOf)).toEqual([...images].map(() => 2));
    expect(Buffer.compare(writeGlb(withKtx2(before, images)), twin), AGAIN).toBe(0);
  });
});

describe("the baked backpack (G-2149)", () => {
  const GARMENTS = new URL("../public/garments/", import.meta.url);

  it("is baked from today's file, with the smaller copies of its picture, nothing but it changed", () => {
    const [source, twin] = ["backpack.glb", "ktx2/backpack.glb"].map((f) => readFileSync(new URL(f, GARMENTS))) as [Buffer, Buffer];
    const [row] = JSON.parse(readFileSync(new URL("ktx2/raport.json", GARMENTS), "utf8")) as typeof report;
    const again = `${AGAIN} packages/app/public/garments/backpack.glb --out packages/app/public/garments/ktx2`;
    expect([row!.file, row!.sha256], again).toEqual(["backpack.glb", createHash("sha256").update(source).digest("hex")]);
    expect(row!.encoding, again).toBe(encodingSha(row!.textures.map((t) => t.format)));
    const before = readGlb(source);
    const images = imagesOf(readGlb(twin), keptImages(before.gltf));
    expect(images.size).toBe(1);
    const [picture] = images.values();
    expect(transferOf(picture!)).toBe(2);
    // 512 pixels, halved to one: ten levels (KTX 2.0 header, at 40).
    expect(new DataView(picture!.buffer, picture!.byteOffset).getUint32(40, true)).toBe(10);
    expect(Buffer.compare(writeGlb(withKtx2(before, images)), twin), again).toBe(0);
  });
});
