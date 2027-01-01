import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Logger } from "@babylonjs/core/Misc/logger";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type BaseTexture, LoadAssetContainerAsync, Scene, loadGltfPlugin } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { modelBytesOf } from "../src/renderer/model-bytes";
import { fetchModelBytes } from "../src/renderer/model-fetch";
import { ModelLibrary } from "../src/renderer/model-library";
import { serveModels } from "./game-models";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const SEKI = { url: "seki.vrm" };

/**
 * The game's scene and the menu's preview both dress Seki on one engine (ADR-0015); her textures lay in the card twice, 33 MiB
 * each time (G-2041).
 */
const twoScenes = () => {
  serveModels();
  const engine = new NullEngine();
  modelBytesOf(engine).share([SEKI.url]);
  const library = () => {
    const scene = new Scene(engine);
    return { scene, library: new ModelLibrary(scene, new ToonMaterials(scene), modelBytesOf(engine)) };
  };
  // The textures in the card: the test's engine keeps those let go of in its list.
  const gone = new Set<unknown>();
  vi.spyOn(engine, "_releaseTexture").mockImplementation((t) => void gone.add(t));
  const card = () => engine.getLoadedTexturesCache().filter((t) => t.url.startsWith("data:") && !gone.has(t));
  return { engine, card, game: library(), menu: library() };
};
const inCard = (textures: readonly BaseTexture[]) => textures.map((t) => t.getInternalTexture());
/** Whether two scenes' textures are the same ones in the card (compared by identity: a texture leads to its whole engine). */
const same = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((t, i) => t === b[i]);

describe("Seki's textures in the game and in the menu (G-2041)", () => {
  it.each([
    ["asked for at once", false],
    ["the menu's after the game's are in", true],
  ])("are in the card once, %s", async (_, later) => {
    const { engine, card, game, menu } = twoScenes();
    const first = game.library.texturesOf(SEKI);
    if (later) await first;
    const [a, b] = await Promise.all([first, menu.library.texturesOf(SEKI)]);
    expect(a.length).toBeGreaterThan(4);
    expect(same(inCard(b), inCard(a))).toBe(true);
    expect(new Set(inCard(a)).size).toBe(a.length);
    expect(card().length).toBe(a.length);
    engine.dispose();
  });

  it.each(["game", "menu"] as const)("stay for the other scene when the %s's goes", async (goes) => {
    const s = twoScenes();
    const [a, b] = await Promise.all([s.game.library.texturesOf(SEKI), s.menu.library.texturesOf(SEKI)]);
    const cards = inCard(a);
    const held = () => cards.filter((t) => s.card().includes(t!)).length;
    s[goes].library.release(SEKI.url);
    expect(held()).toBe(cards.length);
    expect(same(inCard(goes === "game" ? b : a), cards)).toBe(true);
    s[goes === "game" ? "menu" : "game"].library.release(SEKI.url);
    expect(held(), "and go with it").toBe(0);
    s.engine.dispose();
  });

  it("a texture that fails for the game's leaves the menu to load its own, not waiting for ever", async () => {
    const { engine, game, menu } = twoScenes();
    const create = engine.createTexture.bind(engine);
    let failed = false;
    vi.spyOn(engine, "createTexture").mockImplementation((...asked) => {
      if (failed || !String(asked[0]).includes("#image")) return create(...asked);
      failed = true;
      const texture = create(...(asked.slice(0, 5) as Parameters<typeof create>));
      texture.isReady = false;
      setTimeout(() => {
        texture._loadError = {};
        asked[6]?.("not decoded", new Error("not decoded"));
      }, 20);
      return texture;
    });
    const first = game.library.texturesOf(SEKI);
    const second = menu.library.texturesOf(SEKI).then(() => "loaded");
    await expect(first).rejects.toThrow();
    // Its own load, once it has its turn, is a fraction of this.
    const waits = new Promise((r) => setTimeout(r, 8_000, "waits for ever"));
    expect(await Promise.race([second, waits])).toBe("loaded");
    engine.dispose();
  });

  it("another download of the file, or bytes from elsewhere, are a file of their own", async () => {
    const { engine, game, menu } = twoScenes();
    const [a] = await Promise.all([game.library.texturesOf(SEKI), menu.library.texturesOf(SEKI)]);
    const scene = new Scene(engine);
    const own = await new ModelLibrary(scene, new ToonMaterials(scene)).texturesOf(SEKI);
    expect(own.length).toBe(a.length);
    expect(inCard(own).some((t) => inCard(a).includes(t))).toBe(false);
    engine.dispose();
  });

  it("two files one folder is named for keep their own textures", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    await loadGltfPlugin();
    const warned = vi.spyOn(Logger, "Warn");
    await loadGltfPlugin();
    const read = async (url: string) => (await LoadAssetContainerAsync(new Uint8Array(await fetchModelBytes(url)), scene, { rootUrl: "models/", pluginExtension: ".glb" })).textures;
    const [a, b] = [await read("seki.vrm"), await read("mori.vrm")];
    expect(b.length).toBeGreaterThan(5);
    expect(inCard(b).some((t) => inCard(a).includes(t))).toBe(false);
    // The loader's part that names files was put in once: Babylon warns of a second.
    expect(warned.mock.calls.flat().filter((m) => String(m).includes("already"))).toEqual([]);
    scene.getEngine().dispose();
  });
});
