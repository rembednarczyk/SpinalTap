/**
 * A model file with the images of its kept textures swapped for KTX2 ones (KHR_texture_basisu), and nothing else in it
 * touched: the meshes, morph targets, material names and the VRM extensions are the same bytes and the same JSON.
 * `gltfpack -tc` would repack the meshes and drop the VRM extensions, and its npm build encodes no textures.
 */
const GLB = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
export const BASISU = "KHR_texture_basisu";
const WEBP = "EXT_texture_webp";

export interface Gltf {
  readonly asset: object;
  readonly materials?: readonly { readonly name?: string; readonly pbrMetallicRoughness?: { readonly baseColorTexture?: { readonly index: number } } }[];
  readonly samplers?: readonly { readonly minFilter?: number }[];
  readonly textures?: readonly { readonly source?: number; readonly sampler?: number; readonly extensions?: Readonly<Record<string, unknown>> }[];
  readonly images?: readonly { readonly name?: string; readonly bufferView?: number; readonly mimeType?: string }[];
  readonly bufferViews?: readonly { readonly byteOffset?: number; readonly byteLength: number }[];
  readonly buffers?: readonly { readonly byteLength: number }[];
  readonly extensionsUsed?: readonly string[];
  readonly extensionsRequired?: readonly string[];
}

export interface Glb {
  readonly gltf: Gltf;
  readonly bin: Uint8Array;
}

export const readGlb = (file: Uint8Array): Glb => {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.byteLength < 28 || view.getUint32(0, true) !== GLB || view.getUint32(4, true) !== 2) throw new Error("to nie jest glTF 2.0 w jednym pliku (.glb, .vrm)");
  const json = view.getUint32(12, true);
  if (view.getUint32(16, true) !== JSON_CHUNK || view.getUint32(24 + json, true) !== BIN_CHUNK) throw new Error("plik bez części JSON albo BIN");
  const gltf = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + json))) as Gltf;
  return { gltf, bin: file.subarray(28 + json, 28 + json + view.getUint32(20 + json, true)) };
};

const padded = (n: number): number => (n + 3) & ~3;

export const writeGlb = ({ gltf, bin }: Glb): Uint8Array => {
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const [j, b] = [padded(json.length), padded(bin.length)];
  const out = new Uint8Array(28 + j + b);
  const view = new DataView(out.buffer);
  [GLB, 2, out.length, j, JSON_CHUNK].forEach((n, i) => view.setUint32(4 * i, n, true));
  out.fill(0x20, 20, 20 + j);
  out.set(json, 20);
  view.setUint32(20 + j, b, true);
  view.setUint32(24 + j, BIN_CHUNK, true);
  out.set(bin, 28 + j);
  return out;
};

export const viewOf = ({ gltf, bin }: Glb, index: number): Uint8Array => {
  const { byteOffset = 0, byteLength } = gltf.bufferViews![index]!;
  return bin.subarray(byteOffset, byteOffset + byteLength);
};

type Texture = NonNullable<Gltf["textures"]>[number];
/** The image of a texture: a PNG, or the WebP of the generator's characters (ADR-0132), which hangs on an extension. */
export const imageOf = (t: Texture | undefined): number | undefined => (t?.extensions?.[WEBP] as { readonly source?: number } | undefined)?.source ?? t?.source;

/**
 * The images the game keeps in the card's memory (ADR-0076 §4): the base colours, without the hidden "EyeExtra" layer
 * the loader frees. The normal maps, matcaps and the thumbnail are never decoded, so they stay as they are.
 */
export const keptImages = (gltf: Gltf): number[] => {
  const kept = new Set<number>();
  for (const m of gltf.materials ?? []) {
    const texture = m.pbrMetallicRoughness?.baseColorTexture;
    const image = texture && imageOf(gltf.textures?.[texture.index]);
    if (image !== undefined && !/eyeextra/i.test(m.name ?? "")) kept.add(image);
  }
  return [...kept].sort((a, b) => a - b);
};

/** Whether a texture of the image is drawn with mipmaps: its sampler asks for them (from NEAREST_MIPMAP_NEAREST up). */
export const mipmapped = (gltf: Gltf, image: number): boolean =>
  (gltf.textures ?? []).some((t) => imageOf(t) === image && t.sampler !== undefined && (gltf.samplers?.[t.sampler]?.minFilter ?? 0) >= 9984);

/** The file with the given images (by index) as KTX2: required, as no PNG or WebP of them stays beside. */
export const withKtx2 = (glb: Glb, encoded: ReadonlyMap<number, Uint8Array>): Glb => {
  const { gltf } = glb;
  const swapped = new Map([...encoded].map(([image, bytes]) => [gltf.images![image]!.bufferView!, bytes]));
  const parts = gltf.bufferViews!.map((_, i) => swapped.get(i) ?? viewOf(glb, i));
  let at = 0;
  const views = gltf.bufferViews!.map((v, i) => {
    const view = { ...v, byteOffset: at, byteLength: parts[i]!.length };
    at += padded(view.byteLength);
    return view;
  });
  const bin = new Uint8Array(at);
  views.forEach((v, i) => bin.set(parts[i]!, v.byteOffset));
  const images = gltf.images!.map((image, i) => (encoded.has(i) ? { ...image, mimeType: "image/ktx2" } : image));
  const webp = images.some((image) => image.mimeType === "image/webp");
  const withName = (list: readonly string[] | undefined): string[] => [...new Set([...(list ?? []).filter((name) => webp || name !== WEBP), BASISU])];
  return {
    bin,
    gltf: {
      ...gltf,
      extensionsUsed: withName(gltf.extensionsUsed),
      extensionsRequired: withName(gltf.extensionsRequired),
      images,
      textures: gltf.textures!.map((t) => {
        const image = imageOf(t);
        if (image === undefined || !encoded.has(image)) return t;
        const { source: _, extensions: { [WEBP]: _webp, ...extensions } = {}, ...own } = t;
        return { ...own, extensions: { ...extensions, [BASISU]: { source: image } } };
      }),
      bufferViews: views,
      buffers: [{ ...gltf.buffers![0]!, byteLength: at }],
    },
  };
};
