import type { EntityId } from "@seki/core";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import { ditherOf, fadeFigure } from "../src/npr/body-dither";
import { FILE_RETRY_S, fileRetriesOf } from "../src/file-retry";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { PACK_URL } from "../src/renderer/backpack";
import type { CharacterModels } from "../src/renderer/character-models";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { resolveModel } from "../src/renderer/model-cast";
import { backgroundVariantOf, variantOf } from "../src/renderer/model-variant";
import { GAME, STAND } from "./finger-measure";
import { disposeModelScenes, modelScene, serveModels } from "./game-models";

/* Who of the game's characters stands with the backpack from the generator, and what goes with it: shadow, fade, scanner (G-2149). */

afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(disposeModelScenes);

const ID = 1 as EntityId;
const cast = (name: string): CharacterDescriptor => ({ kind: "npc", preset: "civilian", cast: name }) as CharacterDescriptor;
/** A resident in this file whose look has a pack, by its number. */
const passerBy = (url: string): CharacterDescriptor => {
  for (let look = 1; look < 4000; look++)
    if (resolveModel(GAME, { fallback: "civilian", pool: "civilian", look } as never)?.url === url && variantOf(backgroundVariantOf(look)).accessories.some((a) => a.id === "bag")) return { kind: "npc", preset: "civilian", look } as CharacterDescriptor;
  throw new Error(url);
};

const street = () => {
  serveModels();
  const disk = globalThis.fetch;
  const net = { asked: 0, let: () => undefined as void, hold: false, lost: false };
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === PACK_URL) {
      net.asked++;
      if (net.hold) await new Promise<void>((ok) => (net.let = ok));
      if (net.lost) throw new TypeError("Failed to fetch");
    }
    return disk(url);
  });
  const scene: Scene = modelScene();
  const casters: AbstractMesh[] = [];
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: (m: AbstractMesh) => void casters.push(m) } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 999,
    lift: () => 0,
  });
  const models = (views as unknown as { models: CharacterModels }).models;
  const turns = async (n: number): Promise<void> => {
    for (let i = 0; i < n; i++) await new Promise((ok) => setTimeout(ok, 0));
  };
  const ready = async (): Promise<void> => {
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await turns(1);
    expect(views.modelCounts.loading).toBe(0);
  };
  const dressed = async (view: CharacterDescriptor, id = ID) => {
    views.spawn(id, view, STAND);
    await ready();
    return models.of(views.rigOf(id)!)!;
  };
  const scanned = (): readonly AbstractMesh[] => {
    let out: readonly AbstractMesh[] = [];
    views.scanTargets((who, _scan, meshes) => who === ID && (out = meshes()));
    return out;
  };
  return { net, scene, casters, views, models, ready, turns, dressed, scanned };
};

describe("a character with the backpack (G-2149)", () => {
  it.each([
    ["Hina, a child", cast("hina"), "child", 2],
    ["Nao, a child, in graphite", cast("nao"), "child", 4],
    ["a woman of the street", passerBy("civilian.vrm"), "civilian", null],
    ["a man", passerBy("ganger.vrm"), "ganger", null],
    ["a man in kaito's", passerBy("kaito.vrm"), "kaito", null],
  ] as const)("%s, has that of their own body and colour", async (_, view, body, row) => {
    const s = street();
    s.views.setCharacterModels(GAME);
    const { worn } = await s.dressed(view);
    expect(worn.pack!.mesh!.geometry!.id).toMatch(new RegExp(`^backpack-${body}-L\\d-${row ?? "[0-5]"}-`));
  });

  it("nobody of the street has one on the body of mori.vrm", async () => {
    const s = street();
    s.views.setCharacterModels(GAME);
    const { worn, url } = (await s.dressed(passerBy("mori.vrm"))) as unknown as { worn: { pack: unknown }; url: string };
    expect([url, worn.pack]).toEqual(["mori.vrm", null]);
  });

  it("casts a shadow, fades and lights up in the scanner with the rest of the figure, once each", async () => {
    const s = street();
    s.views.setCharacterModels(GAME);
    const { worn } = await s.dressed(cast("hina"));
    const pack = worn.pack!.mesh!;
    expect(s.casters.filter((m) => m === pack)).toHaveLength(1);
    expect(s.scanned().filter((m) => m === pack)).toHaveLength(1);
    fadeFigure(s.views.rigOf(ID)!.root, 0.5);
    expect(ditherOf(pack)).toBe(0.5);
  });

  it("stands as the figure of parts till the file has come, and in the model at once with it on", async () => {
    const s = street();
    s.net.hold = true;
    s.views.setCharacterModels(GAME);
    s.views.spawn(ID, cast("hina"), STAND);
    s.views.spawn(2 as EntityId, cast("setsuko"), STAND);
    await vi.waitFor(() => expect(s.models.of(s.views.rigOf(2 as EntityId)!)).toBeDefined(), { timeout: 10_000 });
    await s.turns(20);
    expect([s.net.asked, s.models.of(s.views.rigOf(ID)!)]).toEqual([1, undefined]);
    s.net.let();
    await s.ready();
    expect(s.models.of(s.views.rigOf(ID)!)!.worn.pack!.mesh).not.toBeNull();
  });

  it("a model back from the pool waits for the file too, when that is still on its way", async () => {
    const s = street();
    s.net.hold = s.net.lost = true;
    s.views.setCharacterModels(GAME);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    s.views.spawn(ID, cast("hina"), STAND);
    await vi.waitFor(() => expect(s.net.asked).toBe(1));
    s.net.let();
    await s.ready();
    const first = s.models.of(s.views.rigOf(ID)!)!;
    expect(first.worn.pack!.mesh).toBeNull();
    s.views.despawn(ID, false);
    s.net.lost = false;
    fileRetriesOf(s.scene.getEngine()).update(FILE_RETRY_S + 1);
    s.views.spawn(ID, cast("hina"), STAND);
    await vi.waitFor(() => expect(s.net.asked).toBe(2));
    expect(s.models.of(s.views.rigOf(ID)!)).toBeUndefined();
    s.net.let();
    await s.ready();
    const again = s.models.of(s.views.rigOf(ID)!)!;
    expect([again.model === first.model, again.worn.pack!.mesh === null]).toEqual([true, false]);
    vi.restoreAllMocks();
  });

  it("a model back from the pool is put on at once when the file is in", async () => {
    const s = street();
    s.net.hold = true;
    s.views.setCharacterModels(GAME);
    s.views.spawn(ID, cast("hina"), STAND);
    await vi.waitFor(() => expect(s.net.asked).toBe(1));
    s.net.let();
    await s.ready();
    const first = s.models.of(s.views.rigOf(ID)!)!;
    s.views.despawn(ID, false);
    expect(first.worn.pack!.mesh).toBeNull();
    s.views.spawn(ID, cast("hina"), STAND);
    const again = s.models.of(s.views.rigOf(ID)!)!;
    expect(again.model).toBe(first.model);
    expect(again.worn.pack!.mesh).not.toBeNull();
    expect(s.net.asked).toBe(1);
  });

  it("is asked for with the start's files, and not where there are no models", async () => {
    const s = street();
    s.models.preload([]);
    await s.turns(5);
    expect(s.net.asked).toBe(0);
    s.views.setCharacterModels(GAME);
    await Promise.all(s.models.preload([]));
    await s.turns(5);
    expect(s.net.asked).toBe(1);
  });
});
