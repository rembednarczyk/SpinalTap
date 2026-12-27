import { type AppearanceDescriptor, type EntityId, GARMENT_CATALOG, type ViewDescriptor } from "@seki/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CharacterViews } from "../src/renderer/character-views";
import type { RendererLoading } from "../src/renderer/renderer-loading";
import { nullRenderer } from "./fixtures/null-renderer";
import { serveModels } from "./game-models";

/**
 * A start waits for the skinned garments (ADR-0086) of the characters in its scene (G-2132): since the city's detail
 * takes a few frames instead of seconds, the game was on screen before the jackets were on. It waits for the first try
 * of a file alone, and for nobody who comes later. The real `BabylonRenderer`, the files from disk.
 */

const JACKET: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] };
const GANGER = { kind: "enemy" } as ViewDescriptor;
const TETSU = { kind: "enemy", cast: "tetsu" } as ViewDescriptor;
/** In trousers from another file (`ganger.vrm`). */
const BORROWER = { kind: "enemy", cast: "ume" } as ViewDescriptor;
const AT = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

type Answer = "ok" | "lost";
/** The game's files at once, those named in `held` once they are answered. `second.vrm` is the ganger's file by another name. */
const serve = (held: readonly string[]) => {
  serveModels();
  const disk = globalThis.fetch;
  const waiting: { file: string; go: (a: Answer) => void }[] = [];
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    const file = held.find((h) => url.includes(h));
    if (file) {
      asked.push(file);
      if ((await new Promise<Answer>((go) => waiting.push({ file, go }))) === "lost") throw new TypeError("Failed to fetch");
    }
    return disk(url.replace("second.vrm", "ganger.vrm"));
  });
  return {
    asked: (file: string) => asked.filter((f) => f === file).length,
    answer: (file: string, a: Answer) => waiting.splice(0).forEach((w) => (w.file === file ? w.go(a) : waiting.push(w))),
  };
};

const start = (...held: string[]) => {
  const net = serve(held);
  // The phones' quality: without the line art, whose geometry buffer the fixture only stands in for.
  const renderer = nullRenderer({}, { quality: "low" });
  const { stage, characters, loading } = renderer as unknown as { loading: RendererLoading; stage: { scene: { whenReadyAsync: () => Promise<void>; isReady: () => boolean; dispose: () => void } }; characters: CharacterViews };
  // No shaders to compile without a GPU: the scene is ready at once.
  stage.scene.whenReadyAsync = async () => {};
  stage.scene.isReady = () => true;
  loading.setCharacterModels({ ganger: { url: "ganger.vrm" }, cast: { tetsu: { url: "second.vrm" }, ume: { url: "second.vrm", variant: 150, dress: { topFrom: null, bottomFrom: 0.99 } } } });
  const spawn = (id: number, view = GANGER, look: AppearanceDescriptor | null = JACKET) => {
    renderer.spawn(id as EntityId, view, AT);
    if (look) renderer.setAppearance(id as EntityId, look);
  };
  const run = { over: false };
  const prepare = () => {
    run.over = false;
    void renderer.prepare(AT.position, () => {}).then(() => (run.over = true));
  };
  /** Frames of `dt` seconds until `done`, each after what the files do between frames. */
  const frames = async (n: number, done = () => false, dt = 1 / 60) => {
    for (let f = 0; f < n && !done(); f++) {
      for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
      renderer.frame(dt);
    }
  };
  const over = () => run.over;
  const worn = () => (stage.scene as unknown as { meshes: { name: string }[] }).meshes.filter((m) => /-jacket-techwear$/.test(m.name)).length;
  return { net, renderer, characters, spawn, prepare, frames, over, worn, dressed: () => characters.modelCounts.dressed, dispose: () => stage.scene.dispose() };
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the garments of a start's characters (G-2132)", () => {
  it.each(["a new game", "a save loaded after it"])("the game shows once the jacket on its way is on: %s", async (which) => {
    const s = start("jacket-techwear");
    if (which !== "a new game") {
      s.prepare();
      await s.frames(60, s.over);
      expect(s.over()).toBe(true);
    }
    s.spawn(1);
    s.prepare();
    await s.frames(60, s.over);
    expect([s.over(), s.dressed(), s.net.asked("jacket-techwear")]).toEqual([false, 1, 1]);
    s.net.answer("jacket-techwear", "ok");
    await s.frames(60, s.over);
    expect([s.over(), s.worn()]).toEqual([true, 1]);
    s.dispose();
  });

  it("the model the jacket goes on is waited for with it", async () => {
    const s = start("ganger.vrm");
    s.spawn(1);
    s.prepare();
    await s.frames(20, s.over);
    expect([s.over(), s.dressed()]).toEqual([false, 0]);
    s.net.answer("ganger.vrm", "ok");
    await s.frames(60, s.over);
    expect([s.over(), s.worn()]).toEqual([true, 1]);
    s.dispose();
  });

  it.each(["jacket-techwear", "ganger.vrm"])("%s lost: the game shows after the first try, before its clock lets it be asked for again", async (file) => {
    const s = start(file);
    s.spawn(1);
    s.prepare();
    await s.frames(20, s.over);
    expect(s.over()).toBe(false);
    s.net.answer(file, "lost");
    // A sixth of a second; the clock waits 5 s.
    await s.frames(10, s.over);
    expect([s.over(), s.worn()]).toEqual([true, 0]);
    s.dispose();
  });

  it.each(["jacket-techwear", "ganger.vrm"])("%s lost and asked for again while another's model is on its way: the start waits for the other alone", async (file) => {
    const s = start(file, "second.vrm");
    s.spawn(1);
    s.spawn(2, TETSU);
    s.prepare();
    await s.frames(5);
    s.net.answer(file, "lost");
    // Past the first wait of the file's clock (`FILE_RETRY_S`): the second ask, never answered.
    await s.frames(5, s.over, 2);
    expect([s.over(), s.net.asked(file)]).toEqual([false, 2]);
    s.net.answer("second.vrm", "ok");
    await s.frames(60, s.over);
    expect([s.over(), s.dressed(), s.worn()]).toEqual(file === "ganger.vrm" ? [true, 1, 1] : [true, 2, 0]);
    s.dispose();
  });

  it.each(["an empty scene", "a scene with someone else in it"])("a character who comes after the start began is not waited for: %s", async (which) => {
    const s = start("jacket-techwear");
    if (which !== "an empty scene") s.spawn(2, TETSU, { ...JACKET, garments: {} });
    s.prepare();
    await s.frames(1);
    s.spawn(1);
    await s.frames(60, s.over);
    expect(s.over()).toBe(true);
    s.dispose();
  });

  it("asks only for the models a skinned garment goes on, while their character is there", async () => {
    const s = start("second.vrm");
    s.spawn(1, TETSU, { ...JACKET, garments: {} });
    s.spawn(2, TETSU, null);
    expect(s.characters.modelLoading.clothes()()).toBe(false);
    s.spawn(3, TETSU);
    const coming = s.characters.modelLoading.clothes();
    expect(coming()).toBe(true);
    s.renderer.despawn(3 as EntityId, "unloaded");
    expect([coming(), s.characters.modelCounts.loading]).toEqual([false, 3]);
    s.dispose();
  });

  it("a lost file that lends its cloth to the model is not waited for the second time either", async () => {
    const s = start("ganger.vrm");
    s.spawn(1, BORROWER);
    const coming = s.characters.modelLoading.clothes();
    await s.frames(5);
    expect([coming(), s.net.asked("ganger.vrm")]).toEqual([true, 1]);
    s.net.answer("ganger.vrm", "lost");
    await s.frames(5, () => false, 2);
    expect([coming(), s.net.asked("ganger.vrm"), s.characters.modelCounts.loading]).toEqual([false, 2, 1]);
    s.dispose();
  });
});
