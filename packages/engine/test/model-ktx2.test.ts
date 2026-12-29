import { PACK_URL, PackShelf } from "../src/renderer/backpack";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keptImages, readGlb, withKtx2, writeGlb } from "../../../tools/mesh-tools/src/ktx2/glb";
import { type BaseTexture, Scene, loadKtx2Container } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { modelBytesOf } from "../src/renderer/model-bytes";
import { compressedModelBytes, ktx2UrlOf, readOrToday, textureFacts, transcoderFor } from "../src/renderer/model-ktx2";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { PreviewStage } from "../src/renderer/preview-stage";
import { fetchModelBytes } from "../src/renderer/model-fetch";
import { RendererLoading } from "../src/renderer/renderer-loading";
import { readModelFile } from "./game-models";

/** The characters' files with textures compressed in the card (ADR-0076, the trial before 5b), and today's whenever that fails. */

const DECODER = "https://gra/ktx2/";
const buffer = (b: Uint8Array): ArrayBuffer => b.slice().buffer;

/** Seki's file as the bake leaves it; the null engine draws nothing, so the textures' bytes may be anything. */
const compressedSeki = (): ArrayBuffer => {
  const glb = readGlb(readModelFile("seki.vrm"));
  return buffer(writeGlb(withKtx2(glb, new Map(keptImages(glb.gltf).map((i) => [i, new Uint8Array(64)])))));
};

/** A network of these files; everything else answers 404, or the game's page with `page`. */
const serve = (files: Record<string, ArrayBuffer>, page = false) => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", (url: string) => {
    asked.push(url);
    const body = files[url] ?? (page ? buffer(new TextEncoder().encode("<!doctype html><html></html>")) : null);
    return Promise.resolve(body ? { ok: true, arrayBuffer: () => Promise.resolve(body.slice(0)) } : { ok: false, status: 404, statusText: "Not Found" });
  });
  return asked;
};
/** The smallest WebAssembly module: the magic word and the version. */
const WASM = buffer(Uint8Array.of(0, 0x61, 0x73, 0x6d, 1, 0, 0, 0));
const decoder = { [`${DECODER}decoder.js`]: new ArrayBuffer(4), [`${DECODER}uastc_astc.wasm`]: WASM, [`${DECODER}uastc_bc7.wasm`]: WASM, [`${DECODER}zstddec.wasm`]: WASM };
const today = { "models/seki.vrm": buffer(readModelFile("seki.vrm")) };

const card = (caps: object) => {
  const engine = new NullEngine();
  Object.assign(engine.getCaps(), { astc: null, bptc: null }, caps);
  return engine;
};

interface FakeWorker {
  onmessage: ((m: { data: string }) => void) | null;
  onerror: ((e: { message: string; preventDefault: () => void }) => void) | null;
}

let warned: string[];
beforeEach(() => {
  warned = [];
  vi.spyOn(console, "warn").mockImplementation((m: string) => void warned.push(m));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("which file the characters get", () => {
  it("looks for the twin of a .vrm and of the backpack in the ktx2 folder beside it, and for no other file's", () => {
    expect(ktx2UrlOf("https://gra/models/seki.vrm")).toBe("https://gra/models/ktx2/seki.vrm");
    expect(ktx2UrlOf("seki.vrm?v=2")).toBe("ktx2/seki.vrm?v=2");
    expect(ktx2UrlOf(PACK_URL)).toBe("./garments/ktx2/backpack.glb");
    for (const none of ["weapons/pistol.glb", "./garments/jacket-techwear.glb", "./weapons/backpack.glb", "./garments/ktx2/backpack.glb", "models/ktx2/seki.vrm", "data:model/gltf-binary;base64,AA.vrm"]) expect(ktx2UrlOf(none)).toBeNull();
  });

  it("takes the transcoder of the format Babylon picks: ASTC first, then BC7, none for a card without both", () => {
    expect([transcoderFor({ astc: {}, bptc: {} }), transcoderFor({ bptc: {} }), transcoderFor({})]).toEqual(["wasmUASTCToASTC", "wasmUASTCToBC7", null]);
  });

  it("takes the compressed file and only the decoder's files this card needs, once", async () => {
    const twin = compressedSeki();
    const asked = serve({ ...decoder, ...today, "models/ktx2/seki.vrm": twin });
    const bytes = compressedModelBytes(card({ bptc: {} }), { decoder: DECODER });
    expect((await bytes("models/seki.vrm")).byteLength).toBe(twin.byteLength);
    await bytes("models/seki.vrm");
    expect(asked.filter((u) => u.startsWith(DECODER)).sort()).toEqual([`${DECODER}decoder.js`, `${DECODER}uastc_bc7.wasm`, `${DECODER}zstddec.wasm`]);
    expect(asked).not.toContain("models/seki.vrm");
    const { URLConfig } = await loadKtx2Container();
    for (const [name, url] of Object.entries(URLConfig)) expect(url, name).toMatch(/^(blob:|https:\/\/gra\/ktx2\/)/);
    expect(warned).toEqual([]);
  });

  it.each([
    ["the card has neither format", {}, decoder, false, /neither ASTC nor BC7/],
    ["the decoder is not there", { astc: {} }, {}, false, /HTTP 404/],
    ["a page stands in for a transcoder", { astc: {} }, { ...decoder, [`${DECODER}uastc_astc.wasm`]: new ArrayBuffer(8) }, false, /uastc_astc\.wasm is not a WebAssembly module/],
    ["the compressed file is not there", { astc: {} }, decoder, false, /models\/ktx2\/seki\.vrm: .*HTTP 404/],
    ["the server answers with the game's page", { astc: {} }, decoder, true, /not a model with KTX2 textures/],
  ])("takes today's file and says why when %s", async (_, caps, files, page, why) => {
    serve({ ...files, ...today }, page);
    const got = await compressedModelBytes(card(caps), { decoder: DECODER })("models/seki.vrm");
    expect(got.byteLength).toBe(today["models/seki.vrm"].byteLength);
    expect(warned.join("\n")).toMatch(why);
  });

  it.each([
    ["does not start", (w: FakeWorker) => w.onerror?.({ message: "Unexpected token '<'", preventDefault: () => undefined }), /does not start: Unexpected token/],
    ["defines no decoder", (w: FakeWorker) => w.onmessage?.({ data: "undefined" }), /defines no KTX2DECODER/],
    ["starts", (w: FakeWorker) => w.onmessage?.({ data: "object" }), null],
  ])("tries the decoder's script in a worker first: one that %s", async (_, answer, why) => {
    const twin = compressedSeki();
    serve({ ...decoder, ...today, "models/ktx2/seki.vrm": twin });
    const ended = vi.fn();
    vi.stubGlobal("Worker", class implements FakeWorker {
      onmessage: FakeWorker["onmessage"] = null;
      onerror: FakeWorker["onerror"] = null;
      terminate = ended;
      constructor() {
        setTimeout(() => answer(this));
      }
    });
    const got = await compressedModelBytes(card({ astc: {} }), { decoder: DECODER })("models/seki.vrm");
    expect(got.byteLength).toBe(why ? today["models/seki.vrm"].byteLength : twin.byteLength);
    if (why) expect(warned.join()).toMatch(why);
    else expect(warned).toEqual([]);
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it("reads today's file when the decoder refuses a texture, and passes on a failure of today's own", async () => {
    serve(today);
    const twin = compressedSeki();
    const read = vi.fn((b: ArrayBuffer) => (b.byteLength === twin.byteLength ? Promise.reject(new Error("bad texture")) : Promise.resolve(b.byteLength)));
    await expect(readOrToday("models/seki.vrm", twin, read)).resolves.toBe(today["models/seki.vrm"].byteLength);
    expect(warned.join()).toMatch(/models\/seki\.vrm: bad texture; today's file/);
    const fails = vi.fn(() => Promise.reject(new Error("broken")));
    await expect(readOrToday("models/seki.vrm", today["models/seki.vrm"], fails)).rejects.toThrow("broken");
    expect(fails).toHaveBeenCalledTimes(1);
  });
});

describe("a model from the compressed file", () => {
  const look = async (compressed: ArrayBuffer | null) => {
    const engine = card({ astc: {} });
    serve({ ...decoder, ...today, ...(compressed && { "models/ktx2/seki.vrm": compressed }) });
    if (compressed) modelBytesOf(engine).source = compressedModelBytes(engine, { decoder: DECODER });
    const scene = new Scene(engine);
    const library = new ModelLibrary(scene, new ToonMaterials(scene), modelBytesOf(engine));
    const spec = { url: "models/seki.vrm" };
    const model = await library.instantiate(spec, "m");
    const cloth = await library.clothOf(spec);
    const facts = {
      meshes: model.meshes.map((m) => {
        const source = toonSourceOf(m)?.source;
        return { name: m.name, vertices: m.getTotalVertices(), morphs: (m as { morphTargetManager?: { numTargets: number } | null }).morphTargetManager?.numTargets ?? 0, ...source, texture: source?.texture?.name };
      }),
      textures: (await library.texturesOf(spec)).map((t) => t.name),
      cloth: { ...cloth, torso: cloth.torso?.name, legs: cloth.legs?.name },
      springs: model.springs,
      face: model.face !== null,
    };
    model.dispose();
    return facts;
  };

  it("has the same meshes, morphs, materials, springs and lent cloth (G-560), without EyeExtra", async () => {
    const [before, after] = [await look(null), await look(compressedSeki())];
    expect(after).toEqual(before);
    expect(after.meshes.some((m) => m.morphs > 0)).toBe(true);
    expect(after.textures.some((t) => /eyeextra/i.test(t))).toBe(false);
  });

  it("ends as today's file when the loader refuses the compressed one", async () => {
    // A texture with no image behind it: the file looks compressed and the loader rejects it.
    const glb = readGlb(new Uint8Array(compressedSeki()));
    const broken = { ...glb, gltf: { ...glb.gltf, textures: glb.gltf.textures!.map((t) => (t.extensions ? { ...t, extensions: { KHR_texture_basisu: { source: 999 } } } : t)) } };
    const before = await look(null);
    const after = await look(buffer(writeGlb(broken)));
    expect(after).toEqual(before);
    expect(warned.join("\n")).toMatch(/\[ktx2\] models\/seki\.vrm: .*; today's file instead/);
  });
});

describe("the backpack from the compressed file (G-2149)", () => {
  it("is today's, picture and all, when the loader refuses the compressed one", async () => {
    const TWIN = "./garments/ktx2/backpack.glb";
    const glb = readGlb(readModelFile("../garments/ktx2/backpack.glb"));
    const broken = { ...glb, gltf: { ...glb.gltf, textures: glb.gltf.textures!.map((t) => ({ ...t, extensions: { KHR_texture_basisu: { source: 999 } } })) } };
    const asked = serve({ ...decoder, ...today, [TWIN]: buffer(writeGlb(broken)), [PACK_URL]: buffer(readModelFile("../garments/backpack.glb")) });
    const engine = card({ astc: {} });
    modelBytesOf(engine).source = compressedModelBytes(engine, { decoder: DECODER });
    const scene = new Scene(engine);
    const materials = new ToonMaterials(scene);
    const shelf = new PackShelf(scene);
    await shelf.load();
    expect(asked.filter((url) => url.endsWith("backpack.glb"))).toEqual([TWIN, PACK_URL]);
    expect(warned.join("\n")).toMatch(/\[ktx2\] \.\/garments\/backpack\.glb: .*; today's file instead/);
    const on = await new ModelLibrary(scene, materials, modelBytesOf(engine)).instantiate({ url: "models/seki.vrm" }, "m");
    const { mesh } = shelf.wear(materials, { name: "p", meshes: on.meshes, body: "civilian", color: "#5a1f2a", onMesh: () => undefined });
    expect(mesh!.getTotalIndices()).toBeGreaterThan(0);
    expect(mesh!.material!.name).toMatch(/^toon-imp:pack:#FFFFFF:\d+/);
  });
});

describe("where the renderer takes the files from", () => {
  const heroine = "models/seki.vrm";
  const loadingOn = (engine: NullEngine) => new RendererLoading({ stage: { engine, scene: new Scene(engine) }, characters: { setCharacterModels: () => undefined } } as unknown as ConstructorParameters<typeof RendererLoading>[0]);

  it("stays with today's download without the address's parameter", async () => {
    const asked = serve(today);
    const engine = card({ astc: {} });
    loadingOn(engine).loadCharacterModels(Promise.resolve({}), null);
    expect(modelBytesOf(engine).source).toBe(fetchModelBytes);
    await modelBytesOf(engine).get(heroine);
    expect(asked).toEqual([heroine]);
  });

  it("asks for the compressed twins once a decoder is given", async () => {
    const twin = compressedSeki();
    serve({ ...decoder, ...today, "models/ktx2/seki.vrm": twin });
    const engine = card({ astc: {} });
    loadingOn(engine).loadCharacterModels(Promise.resolve({}), { decoder: DECODER });
    expect((await modelBytesOf(engine).get(heroine)).byteLength).toBe(twin.byteLength);
    // Another engine's downloads stay as they are.
    expect(modelBytesOf(card({ astc: {} })).source).toBe(fetchModelBytes);
  });

  it("dresses the menu's preview from the file the game took, downloaded once (G-808, G-2041)", async () => {
    const asked = serve({ ...decoder, ...today, "models/ktx2/seki.vrm": compressedSeki() });
    const engine = card({ astc: {} });
    loadingOn(engine).loadCharacterModels(Promise.resolve({}), { decoder: DECODER });
    const scene = new Scene(engine);
    const game = new ModelLibrary(scene, new ToonMaterials(scene), modelBytesOf(engine));
    const preview = new PreviewStage(engine, {} as HTMLCanvasElement);
    preview.setModels({ heroine: { url: heroine } });
    preview.warm();
    await game.preload({ url: heroine });
    await vi.waitFor(() => expect(preview.state.dressed).toBe(true), { timeout: 10_000 });
    expect(asked.filter((url) => url.endsWith("seki.vrm"))).toEqual(["models/ktx2/seki.vrm"]);
    preview.dispose();
  });
});

describe("what the textures take in the card", () => {
  const texture = (format: number, width: number, height: number) => ({ getInternalTexture: () => ({ format, width, height }) }) as unknown as BaseTexture;
  it("counts a block of 16 bytes for ASTC 4x4 and BC7, 4 bytes a texel for the rest", () => {
    expect(textureFacts([texture(37808, 1024, 1024), texture(37808, 5, 4)])).toEqual({ format: "ASTC 4x4", mib: 1 + 32 / 2 ** 20 });
    expect(textureFacts([texture(36492, 1024, 512), texture(5, 512, 512)])).toEqual({ format: "BC7 + RGBA8", mib: 1.5 });
  });
});
