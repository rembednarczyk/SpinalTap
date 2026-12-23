import { type BaseTexture, type Engine, loadKtx2Container } from "../babylon";
import { fetchModelBytes } from "./model-fetch";
import { readGlbJson } from "./vrm-meta";

/**
 * The character files with their textures compressed in the graphics card (`?tekstury=ktx2`, the trial before ADR-0076
 * stage 5b): KTX2 in UASTC, which the card keeps as blocks of 4 × 4 texels (ASTC on a phone, BC7 on a computer), a
 * quarter of today's RGBA8. The files lie in a `ktx2/` folder beside today's (`pnpm wypiek:ktx2`), and whatever goes
 * wrong with one, the game takes today's file and says so in the console.
 */
export interface Ktx2Source {
  /** Folder of the decoder the game serves itself (`public/ktx2`): Babylon's own default is its CDN. */
  readonly decoder: string;
}

const ASTC_4X4 = 37808;
const BC7 = 36492;
const FORMATS: ReadonlyMap<number, string> = new Map([
  [ASTC_4X4, "ASTC 4x4"],
  [BC7, "BC7"],
]);

/** The files Babylon's decoder takes, by their name in its configuration; the ones the game's folder has are `SERVED`. */
const DECODER_FILES = {
  jsDecoderModule: "decoder.js",
  wasmUASTCToASTC: "uastc_astc.wasm",
  wasmUASTCToBC7: "uastc_bc7.wasm",
  wasmUASTCToRGBA_UNORM: "uastc_rgba8_unorm_v2.wasm",
  wasmUASTCToRGBA_SRGB: "uastc_rgba8_srgb_v2.wasm",
  wasmUASTCToR8_UNORM: "uastc_r8_unorm.wasm",
  wasmUASTCToRG8_UNORM: "uastc_rg8_unorm.wasm",
  jsMSCTranscoder: "msc_basis_transcoder.js",
  wasmMSCTranscoder: "msc_basis_transcoder.wasm",
  wasmZSTDDecoder: "zstddec.wasm",
} as const;
type DecoderFile = keyof typeof DECODER_FILES;

/** The transcoder of the format Babylon picks for UASTC (ASTC first); null for a card with neither, which would get RGBA8. */
export const transcoderFor = (caps: { readonly astc?: unknown; readonly bptc?: unknown }): DecoderFile | null => (caps.astc ? "wasmUASTCToASTC" : caps.bptc ? "wasmUASTCToBC7" : null);

export const ktx2UrlOf = (url: string): string | null => (/^data:|\/ktx2\/[^/]*$/.test(url) ? null : /\.vrm(\?|#|$)/i.test(url) ? url.replace(/([^/]*)$/, "ktx2/$1") : null);

const isCompressed = (bytes: ArrayBuffer): boolean => {
  const json = readGlbJson(bytes) as { extensionsRequired?: readonly string[] } | null;
  return json?.extensionsRequired?.includes("KHR_texture_basisu") ?? false;
};

const reason = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/**
 * Starts the decoder's script in a worker of its own and lets it go. Babylon waits for ever for a worker whose script
 * does not start (a page in place of the script, a policy against workers), so the first one is tried here.
 */
const tryScript = async (address: string): Promise<void> => {
  if (typeof Worker === "undefined") return;
  const trial = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(address)}); postMessage(typeof KTX2DECODER);`], { type: "text/javascript" }));
  const worker = new Worker(trial);
  try {
    await new Promise<void>((done, fail) => {
      worker.onmessage = (m: MessageEvent<string>) => (m.data === "object" ? done() : fail(new Error("the decoder's script defines no KTX2DECODER")));
      worker.onerror = (e) => {
        e.preventDefault();
        fail(new Error(`the decoder's script does not start: ${e.message}`));
      };
    });
  } finally {
    worker.terminate();
    URL.revokeObjectURL(trial);
  }
};

/** Fetches what the decoder needs for this card, checks it and gives Babylon its addresses, all before any texture asks. */
const prepareDecoder = async (engine: Engine, source: Ktx2Source): Promise<void> => {
  const transcoder = transcoderFor(engine.getCaps());
  if (!transcoder) throw new Error("the graphics card has neither ASTC nor BC7");
  const container = await loadKtx2Container();
  const address = (file: DecoderFile): string => `${source.decoder}${DECODER_FILES[file]}`;
  // The files the game does not serve point into its folder too, so nothing ever goes to the CDN.
  for (const file of Object.keys(DECODER_FILES) as DecoderFile[]) container.URLConfig[file] = address(file);
  const needed: DecoderFile[] = ["jsDecoderModule", transcoder, "wasmZSTDDecoder"];
  await Promise.all(
    needed.map(async (file) => {
      const script = file === "jsDecoderModule";
      const bytes = await fetchModelBytes(address(file));
      if (!script && !WebAssembly.validate(bytes)) throw new Error(`${address(file)} is not a WebAssembly module`);
      const local = URL.createObjectURL(new Blob([bytes], { type: script ? "text/javascript" : "application/wasm" }));
      if (script) await tryScript(local);
      container.URLConfig[file] = local;
    }),
  );
};

/** The model files' bytes for `ModelBytes`: the compressed character files where the card takes them, else today's. */
export const compressedModelBytes = (engine: Engine, source: Ktx2Source): ((url: string) => Promise<ArrayBuffer>) => {
  let ready: Promise<boolean> | null = null;
  const decoderReady = (): Promise<boolean> =>
    (ready ??= prepareDecoder(engine, source).then(
      () => true,
      (err: unknown) => {
        console.warn(`[ktx2] ${reason(err)}; today's textures stay`);
        return false;
      },
    ));
  return async (url) => {
    const compressed = ktx2UrlOf(url);
    if (compressed && (await decoderReady())) {
      try {
        const bytes = await fetchModelBytes(compressed);
        // A server may answer a missing file with the game's page and status 200.
        if (!isCompressed(bytes)) throw new Error("not a model with KTX2 textures");
        return bytes;
      } catch (err) {
        console.warn(`[ktx2] ${compressed}: ${reason(err)}; today's file instead`);
      }
    }
    return fetchModelBytes(url);
  };
};

/** Reads a model file with `read`; a compressed one that fails (a texture the decoder refused) is read again as today's. */
export const readOrToday = async <T>(url: string, bytes: ArrayBuffer, read: (bytes: ArrayBuffer) => Promise<T>): Promise<T> => {
  // Babylon's loader keeps the bytes it is given, so they are checked first.
  if (!isCompressed(bytes)) return read(bytes);
  try {
    return await read(bytes);
  } catch (err) {
    console.warn(`[ktx2] ${url}: ${reason(err)}; today's file instead`);
    return read(await fetchModelBytes(url));
  }
};

/** What a file's textures take in the card, for the console: the format the card got, and MiB without mipmaps (the VRoid samplers ask for none). */
export const textureFacts = (textures: readonly BaseTexture[]): { readonly format: string; readonly mib: number } => {
  let bytes = 0;
  const formats = new Set<string>();
  for (const t of textures) {
    const inner = t.getInternalTexture();
    if (!inner) continue;
    const block = FORMATS.get(inner.format);
    formats.add(block ?? "RGBA8");
    bytes += block ? Math.ceil(inner.width / 4) * Math.ceil(inner.height / 4) * 16 : inner.width * inner.height * 4;
  }
  return { format: [...formats].sort().join(" + "), mib: bytes / 2 ** 20 };
};

/** A line in the console for a file with compressed textures: whoever tries `?tekstury=ktx2` sees what the card took. */
export const reportTextures = (url: string, textures: readonly BaseTexture[]): void => {
  const { format, mib } = textureFacts(textures);
  if ([...FORMATS.values()].some((f) => format.includes(f))) console.info(`[ktx2] ${url}: ${textures.length} textures, ${mib.toFixed(1)} MiB, ${format}`);
};
