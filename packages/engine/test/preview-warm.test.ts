import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { ToonMaterials } from "../src/npr/toon-material";
import { modelBytesOf } from "../src/renderer/model-bytes";
import { ModelLibrary } from "../src/renderer/model-library";
import { PREVIEW_SLICE, PreviewStage } from "../src/renderer/preview-stage";
import { readModelFile, serveModels } from "./game-models";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The game's file from disk, as `serveModels` answers it. */
const serveFile = (url: string) => {
  const b = readModelFile(url);
  return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) });
};

const MENU = { x: 0, y: 0, width: 400, height: 600 };

const settle = async () => {
  for (let i = 0; i < 10; i++) await new Promise((ok) => setTimeout(ok, 0));
};

/** The menu's next frame. Babylon numbers them, a null engine does not: with one number for all, each passes for the first after the game's and is drawn, on low quality too. */
const nextFrame = (preview: PreviewStage, dt: number) => {
  (preview as unknown as { engine: { _frameId: number } }).engine._frameId++;
  preview.render(dt);
};

/** The preview warmed, Seki's file lost `times` times. */
const lost = async (times: number, quality: "high" | "low" = "high", sheetShading = false) => {
  const fetch = vi.fn((url: string) => (times-- > 0 ? Promise.reject(new TypeError("Failed to fetch")) : serveFile(url)));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const engine = new NullEngine();
  const preview = new PreviewStage(engine, canvas, { quality, sheetShading });
  if (times > 0) {
    preview.setModels({ heroine: { url: "seki.vrm" } });
    preview.warm();
    await vi.waitFor(() => expect(preview.state.waiting).toBe(false));
  }
  /** Seconds of the menu's frames, one a second. */
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s++) {
      nextFrame(preview, 1);
      await settle();
    }
  };
  return { engine, preview, fetch, seconds, settle };
};

/** The open menu's frames till she is dressed (the work of her file goes over them); how many they were. */
const framesTillDressed = async (preview: PreviewStage) => {
  let frames = 0;
  await vi.waitFor(
    () => {
      nextFrame(preview, 0);
      frames++;
      expect(preview.state.dressed).toBe(true);
    },
    { timeout: 20_000, interval: 5 },
  );
  return frames;
};

const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) } as unknown as HTMLCanvasElement;

/**
 * The menu's preview dresses Seki before the menu first opens (the user's decision of 13.11: her
 * model loads with the first loading, in every view), and never shows the stand-in rig meanwhile.
 */
describe("the character menu's preview", () => {
  it("dresses Seki once warmed, before the menu opens, with no stand-in drawn while she loads", async () => {
    serveModels();
    const preview = new PreviewStage(new NullEngine(), canvas);
    preview.setModels({ heroine: { url: "seki.vrm" } });
    preview.warm();
    expect(preview.state.waiting).toBe(true);
    expect(preview.state.dressed).toBe(false);
    await vi.waitFor(() => expect(preview.state.dressed).toBe(true), { timeout: 20_000 });
    expect(preview.state.waiting).toBe(false);
    preview.dispose();
  });

  it("works her file out over the menu's frames, a slice of each, with nothing on the disc till all of it is done (G-2387)", async () => {
    const m = await lost(0, "high", true);
    m.preview.setViewport(MENU);
    m.preview.render(0);
    m.preview.render(0);
    m.preview.setModels({ heroine: { url: "seki.vrm" } });
    const scene = (m.preview as unknown as { scene: Scene }).scene;
    const shown = vi.spyOn(scene, "render").mockImplementation(() => {
      expect(scene.getTransformNodeByName("preview-turntable")!.isEnabled()).toBe(m.preview.state.dressed);
    });
    const { work } = (m.preview as unknown as { library: ModelLibrary }).library;
    const left = () => (work as unknown as { jobs: unknown[] }).jobs.length;
    await vi.waitFor(() => expect(left()).toBe(1), { timeout: 20_000 });
    await settle();
    // No frame, no work: she waits for the menu's.
    expect([left(), m.preview.state.waiting, m.preview.state.dressed]).toEqual([1, true, false]);
    const run = vi.spyOn(work, "run");
    m.preview.render(1 / 60);
    expect(run.mock.calls).toEqual([[PREVIEW_SLICE]]);
    await framesTillDressed(m.preview);
    expect(shown).toHaveBeenCalled();
    expect([PREVIEW_SLICE > 2, PREVIEW_SLICE < 8]).toEqual([true, true]);
    m.preview.dispose();
  });

  it("works her file out on low quality too, where no frame asks for a picture till she is done, and then draws her once (G-2387)", async () => {
    const m = await lost(0, "low", true);
    m.preview.setViewport(MENU);
    nextFrame(m.preview, 0);
    m.preview.setModels({ heroine: { url: "seki.vrm" } });
    nextFrame(m.preview, 0);
    const { work } = (m.preview as unknown as { library: ModelLibrary }).library;
    await vi.waitFor(() => expect((work as unknown as { jobs: unknown[] }).jobs.length).toBe(1), { timeout: 20_000 });
    nextFrame(m.preview, 0);
    const { renders } = m.preview.state;
    for (let i = 0; i < 600 && !m.preview.state.dressed; i++) {
      nextFrame(m.preview, 0);
      await settle();
    }
    await m.seconds(3);
    expect([m.preview.state.dressed, m.preview.state.renders - renders]).toEqual([true, 1]);
    m.preview.dispose();
  });

  it("shows the procedural heroine when her model fails to load", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    const preview = new PreviewStage(new NullEngine(), canvas);
    preview.setModels({ heroine: { url: "missing.vrm" } });
    preview.warm();
    await vi.waitFor(() => expect(preview.state.waiting).toBe(false));
    expect(preview.state.dressed).toBe(false);
    preview.dispose();
  });

  it("dresses Seki when the menu opens after her first download failed and its clock ran out (G-807)", async () => {
    const m = await lost(1);
    fileRetriesOf(m.engine).update(5);
    expect(m.fetch).toHaveBeenCalledTimes(1);
    m.preview.setViewport(MENU);
    await framesTillDressed(m.preview);
    expect(m.fetch).toHaveBeenCalledTimes(2);
    m.preview.dispose();
  });

  it.each(["high", "low"] as const)("dresses Seki in the menu left open, once the connection is back, on %s quality (G-2140)", async (quality) => {
    const m = await lost(2, quality);
    m.preview.setViewport(MENU);
    await m.seconds(4);
    expect(m.fetch).toHaveBeenCalledTimes(1);
    await m.seconds(1);
    expect(m.fetch).toHaveBeenCalledTimes(2);
    await m.seconds(9);
    expect(m.fetch).toHaveBeenCalledTimes(2);
    const { renders } = m.preview.state;
    await m.seconds(1);
    await framesTillDressed(m.preview);
    await m.seconds(100);
    const drawn = m.preview.state.renders - renders;
    expect(quality === "low" ? drawn === 1 : drawn > 100, `she is drawn once dressed, on low one picture: ${drawn}`).toBe(true);
    expect(m.fetch).toHaveBeenCalledTimes(3);
    m.preview.dispose();
  });

  it("opened ten times while her file waits, the menu asks as often as opened once (G-2140)", async () => {
    const m = await lost(Number.POSITIVE_INFINITY);
    for (let i = 0; i < 10; i++) {
      m.preview.setViewport(MENU);
      await m.seconds(1);
      m.preview.setViewport(null);
    }
    // After 5 s of the ten.
    expect(m.fetch).toHaveBeenCalledTimes(2);
    m.preview.dispose();
  });

  it("asks once for the game that lost her file too and the open menu (G-2140)", async () => {
    const m = await lost(1);
    const scene = new Scene(m.engine);
    const game = new ModelLibrary(scene, new ToonMaterials(scene), modelBytesOf(m.engine));
    let came = false;
    // As `CharacterModels.again` waits, its frames standing still under the menu.
    void game.retries.due(["seki.vrm"]).then(() => game.preload({ url: "seki.vrm" })).then(() => (came = true));
    m.preview.setViewport(MENU);
    await m.seconds(5);
    await framesTillDressed(m.preview);
    await vi.waitFor(() => expect(came).toBe(true), { timeout: 20_000 });
    expect(m.fetch).toHaveBeenCalledTimes(2);
    expect(modelBytesOf(m.engine).held).toBe(0);
    m.preview.dispose();
  });

  it("closed, menu or scene, it asks for her no more (G-2140)", async () => {
    const m = await lost(Number.POSITIVE_INFINITY);
    m.preview.setViewport(MENU);
    await m.seconds(2);
    m.preview.setViewport(null);
    await m.seconds(100);
    expect(m.fetch).toHaveBeenCalledTimes(1);
    m.preview.setViewport(MENU);
    await m.seconds(1);
    expect(m.fetch).toHaveBeenCalledTimes(2);
    m.preview.dispose();
    fileRetriesOf(m.engine).update(100);
    (m.preview as unknown as { dressAgain: () => void }).dressAgain();
    await m.settle();
    expect(m.fetch).toHaveBeenCalledTimes(2);
  });

  it("a file that came but makes no heroine is tried by the clock too, not every frame (G-2140)", async () => {
    const m = await lost(0);
    const made = vi.spyOn(ModelLibrary.prototype, "instantiate").mockRejectedValue(new Error("no root node"));
    m.preview.setModels({ heroine: { url: "other.vrm" } });
    m.preview.warm();
    m.preview.setViewport(MENU);
    await m.settle();
    const { length } = made.mock.calls;
    await m.seconds(4);
    expect(made).toHaveBeenCalledTimes(length);
    await m.seconds(1);
    expect(made).toHaveBeenCalledTimes(length + 1);
    m.preview.dispose();
  });

  it("dresses Seki once the manifest comes, late, after the start went on without it (G-2129)", async () => {
    serveModels();
    const preview = new PreviewStage(new NullEngine(), canvas);
    preview.setModels({});
    preview.warm();
    expect(preview.state.waiting).toBe(false);
    preview.setModels({ heroine: { url: "seki.vrm" } });
    await vi.waitFor(() => expect(preview.state.dressed).toBe(true), { timeout: 20_000 });
    preview.dispose();
  });

  it("has nothing to wait for without a model manifest", () => {
    const preview = new PreviewStage(new NullEngine(), canvas);
    preview.setModels({});
    preview.warm();
    expect(preview.state.waiting).toBe(false);
    preview.dispose();
  });
});
