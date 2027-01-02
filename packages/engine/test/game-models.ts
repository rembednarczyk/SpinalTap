// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { readFileSync } from "node:fs";
// @ts-expect-error As above.
import { Buffer } from "node:buffer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, vi } from "vitest";
import { Scene } from "../src/babylon";

const read = readFileSync as (u: URL) => Uint8Array;

/** A file of the game's character models (packages/app/public/models). */
export const modelFileOf = (url: string): URL => new URL(`../../app/public/models/${url}`, import.meta.url);

export const readModelFile = (url: string): Uint8Array => read(modelFileOf(url));

const manifest = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as Record<string, unknown>;

const entriesOf = (v: unknown): { url: string }[] =>
  Array.isArray(v) ? (v as { url: string }[]) : typeof v === "object" && v !== null && "url" in v ? [v as { url: string }] : Object.values(v as object).flatMap(entriesOf);

/** Every file the game's manifest names, once: the role models, the cast and the pools (ADR-0076). */
export const GAME_MODEL_FILES: readonly string[] = [...new Set(Object.values(manifest).flatMap(entriesOf).map((e) => e.url))].sort();

const engines: NullEngine[] = [];

/**
 * A scene on a null engine for loading model files, freed by `disposeModelScenes`: Babylon keeps
 * every engine in `EngineStore`, and with its scenes the files' vertex data, so a test file
 * that loads the game's files over and over grew to 1.4 GB of heap and spent its time in the
 * garbage collector (G-620).
 */
export const modelScene = (): Scene => {
  const engine = new NullEngine();
  engines.push(engine);
  return new Scene(engine);
};

export const disposeModelScenes = (): void => {
  for (const engine of engines.splice(0)) engine.dispose();
};

const decode = (Buffer as { from(s: string, as: "base64"): Uint8Array }).from;
const stderr = (globalThis as unknown as { process: { stderr: { write(s: string): void } } }).process.stderr;
const here = (): string => expect.getState().testPath?.split("/").pop() ?? "";

/**
 * The game's own model files, and the garments' beside them (ADR-0086), served from disk to `fetch`; a `data:` address
 * gives its own bytes, as the real `fetch` does. A shared worker once kept this one for later files that read their models
 * from such addresses, in an order seen only on CI (#2201: `fpp-sight-clear`, `cover-boots`, `forearm-rings`): they pass
 * now, and the log names the file that left it.
 */
export const serveModels = (): void => {
  const owner = here();
  vi.stubGlobal("fetch", (url: string) => {
    if (url.startsWith("data:") && here() !== owner) stderr.write(`[game-models] ${here()} reads its models through the fetch ${owner} left\n`);
    const b = url.startsWith("data:") ? decode(url.slice(url.indexOf(",") + 1), "base64") : readModelFile(url.replace(/^\.\/garments\//, "../garments/"));
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) });
  });
};

interface Gltf {
  readonly nodes: readonly { readonly mesh?: number }[];
  readonly meshes: readonly { readonly primitives: readonly { readonly material?: number }[] }[];
  readonly materials: { readonly name: string; readonly pbrMetallicRoughness?: { readonly baseColorTexture?: { readonly index: number } } }[];
  readonly textures: { readonly source?: number; readonly extensions?: { readonly EXT_texture_webp?: { readonly source: number } } }[];
  readonly images: { readonly bufferView: number }[];
  readonly bufferViews: { readonly byteOffset?: number }[];
}

/** The JSON of a model file and the first byte of its data. */
const gltfOf = (b: Uint8Array): { gltf: Gltf; bin: number } => {
  const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  return { gltf: JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as Gltf, bin: 20 + length + 8 };
};

/** The materials the game draws: those of a mesh some node uses. The loader makes no other, nor its pictures: Seki's body waits in her file (`base-layer.test.ts`). */
const drawnMaterials = ({ nodes, meshes, materials }: Gltf): Gltf["materials"] => {
  const used = new Set(nodes.flatMap(({ mesh }) => (mesh === undefined ? [] : meshes[mesh]!.primitives.map((q) => q.material))));
  return materials.filter((_, i) => used.has(i));
};

/** Whether a file is one of the generator's (ADR-0132): at most five materials, the face's features painted on its skin or solid, no layers of VRoid's. */
export const isGenerated = (url: string): boolean => drawnMaterials(gltfOf(readModelFile(url)).gltf).length <= 5;

/** Pixels of a picture by its header: a PNG's IHDR follows the 8-byte signature and the chunk's own; a WebP is the generator's, lossy (VP8) or not (VP8L). */
const pixelsAt = (view: DataView, at: number): number => {
  if (view.getUint32(at) !== 0x52494646) return view.getUint32(at + 16) * view.getUint32(at + 20);
  const kind = view.getUint32(at + 12);
  if (kind === 0x56503820) return (view.getUint16(at + 26, true) & 0x3fff) * (view.getUint16(at + 28, true) & 0x3fff);
  const bits = view.getUint32(at + 21, true);
  if (kind !== 0x5650384c || view.getUint8(at + 20) !== 0x2f) throw new Error("a WebP of a kind the tests do not read");
  return ((bits & 0x3fff) + 1) * (((bits >> 14) & 0x3fff) + 1);
};

/**
 * Pixels of each drawn material's base texture, read from the pictures' headers in the file: the null engine
 * reports no real sizes. Babylon names a glTF base texture "<material> (Base Color)". `image`: which picture it is, as several may share one.
 */
export const basePixelsOf = (url: string): Map<string, { readonly pixels: number; readonly image: number }> => {
  const b = readModelFile(url);
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const { gltf, bin } = gltfOf(b);
  const out = new Map<string, { pixels: number; image: number }>();
  for (const m of drawnMaterials(gltf)) {
    const tex = m.pbrMetallicRoughness?.baseColorTexture;
    if (!tex) continue;
    const { source, extensions } = gltf.textures[tex.index]!;
    const image = (extensions?.EXT_texture_webp?.source ?? source)!;
    out.set(`${m.name} (Base Color)`, { image, pixels: pixelsAt(view, bin + (gltf.bufferViews[gltf.images[image]!.bufferView]!.byteOffset ?? 0)) });
  }
  return out;
};

/** GPU bytes of an RGBA8 texture with its mip chain. */
export const gpuMiB = (pixels: number): number => (pixels * 4 * 4) / 3 / 2 ** 20;

/**
 * GPU MiB a loaded file keeps (ADR-0076 §4): its base textures, once each, without the hidden
 * "EyeExtra" layer's, which the loader frees (`model-textures.test.ts` measures the same per file).
 */
export const fileGpuMiB = (url: string): number => {
  const kept = [...basePixelsOf(url)].filter(([name]) => !/eyeextra/i.test(name));
  return [...new Map(kept.map(([, p]) => [p.image, p.pixels])).values()].reduce((sum, p) => sum + gpuMiB(p), 0);
};
