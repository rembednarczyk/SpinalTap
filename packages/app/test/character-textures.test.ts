// @vitest-environment jsdom
import { DEFAULT_SETTINGS, type SettingsVm } from "@seki/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as FileRetry from "../../engine/src/file-retry";
import { loadCast } from "../src/boot-cast";
import { SETTINGS_KEY, SETTINGS_REV, loadSettings, needsReload, sanitizeSettings, saveSettings, settingsInForce, settingsToSave } from "../src/settings";

/** The characters' textures, as they are or lighter (ADR-0076): the setting, the address over it, and the files both scenes take. */

/** What the page's start gave its parts, up to the session: `main.tsx` itself runs, on a renderer that only listens. */
const page = vi.hoisted(() => ({ calls: [] as [string, ...unknown[]][], session: null as unknown }));

vi.mock("@seki/engine", async () => {
  const { FileGone, fetchFile } = await vi.importActual<typeof FileRetry>("../../engine/src/file-retry");
  const listens = (name: string) => (...args: unknown[]) => void page.calls.push([name, ...args]);
  class Stage {
    engine = {};
    scene = {};
    constructor(_: unknown, options: unknown) {
      page.calls.push(["stage", options]);
    }
  }
  return {
    FileGone,
    fetchFile,
    Stage,
    BabylonRenderer: class {
      constructor(_: unknown, options: unknown) {
        page.calls.push(["renderer", options]);
      }
      // The start asks nothing again within a test: what failed waits.
      loading = { loadCharacterModels: listens("loadCharacterModels"), setWeaponModels: listens("setWeaponModels"), retries: { failed: () => 5, again: () => new Promise(() => undefined) } };
    },
    PreviewStage: class {
      constructor(_engine: unknown, _canvas: unknown, options: unknown) {
        page.calls.push(["preview", options]);
      }
      setModels = listens("setModels");
      warm = listens("warm");
    },
    BrowserInput: class {},
    SynthAudio: class {
      setVolume = () => undefined;
    },
    PerfProbe: class {},
  };
});
// The start reaches neither the simulation, the story nor the map, and loading them took 20 s on a busy machine: whatever
// a module asks of the simulation while it loads is a stand-in that takes any call and holds nothing.
vi.mock("@seki/sim", () => {
  const standIn: object = new Proxy(() => undefined, {
    has: () => true,
    get: (_, key) => (key === "then" ? undefined : key === Symbol.iterator ? () => [][Symbol.iterator]() : key === Symbol.toPrimitive ? () => 0 : standIn),
    apply: () => standIn,
    construct: () => standIn,
  });
  return new Proxy({}, { has: (_, key) => key !== "then", get: (_, key) => (key === "then" ? undefined : standIn) });
});
vi.mock("@seki/narrative", () => ({ STORY_SOURCES: [] }));
vi.mock("../src/boot-tiles", () => ({ bootTiles: () => null, bootMapUpdated: false }));
vi.mock("../src/presenters/car-audio", () => ({ CarAudio: class {} }));
vi.mock("../src/game-session", () => ({
  GameSession: class {
    constructor(deps: unknown) {
      page.session = deps;
      throw new Error("far enough");
    }
  },
}));

type SessionSettings = { settings: { applied: SettingsVm; save(next: SettingsVm): void } };

let starts = 0;
/** Opens the page at `search` with `saved` in its storage. */
const open = async (search: string, saved: Partial<SettingsVm> | null = null) => {
  localStorage.clear();
  if (saved) saveSettings(localStorage, { ...DEFAULT_SETTINGS, ...saved });
  history.replaceState(null, "", `/gra/${search}`);
  page.calls.length = 0;
  // Another query is another run of `main.tsx` alone: its parts stay loaded.
  await expect(import(/* @vite-ignore */ `../src/main.tsx?start=${++starts}`)).rejects.toThrow("far enough");
  const { settings } = page.session as SessionSettings;
  return { decoder: page.calls.find(([name]) => name === "loadCharacterModels")?.[2], quality: (page.calls[0]?.[1] as { quality: string }).quality, settings, stored: () => loadSettings(localStorage) };
};

const DECODER = { decoder: `${location.origin}/gra/ktx2/` };

describe("the page's start", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["a player's first start", "", null, null],
    ["the setting", "", "light", DECODER],
    ["the address over the setting", "?tekstury=zwykle", "light", null],
    ["the address with nothing saved", "?tekstury=ktx2", null, DECODER],
    ["a measurement of the crowd", "?tlum=panel", "light", null],
    ["a measurement on the lighter ones", "?tlum=panel&tekstury=ktx2", "standard", DECODER],
  ] as const)("takes the textures of %s", async (_, search, characterTextures, decoder) => {
    const start = await open(search, characterTextures && { characterTextures });
    expect(start.decoder).toEqual(decoder);
    expect(start.settings.applied.characterTextures).toBe(decoder ? "light" : "standard");
  });

  it("keeps the saved textures while the address holds others, until the player picks", async () => {
    const { settings, stored } = await open("?tlum=panel", { characterTextures: "light" });
    settings.save({ ...settings.applied, volume: 0.2 });
    expect(stored()).toMatchObject({ volume: 0.2, characterTextures: "light" });
    const other = await open("?tekstury=ktx2");
    other.settings.save({ ...other.settings.applied, characterTextures: "standard" });
    expect(other.stored().characterTextures).toBe("standard");
  });

  it("hands the stage the share of pixels the address names, and not so much as a key without it (ADR-0079 K2)", async () => {
    await open("?piksele=0.85");
    expect(page.calls[0]).toEqual(["stage", { reference: false, quality: "high", pixels: { share: 0.85, way: "upscale" } }]);
    for (const today of ["", "?piksele=0.5", "?reference&piksele=0.85"]) {
      await open(today);
      expect(Object.keys(page.calls[0]![1] as object), today).toEqual(["reference", "quality"]);
    }
  });

  it("takes the quality as before: the address's, else the saved one", async () => {
    expect((await open("", { quality: "low" })).quality).toBe("low");
    const forced = await open("?quality=medium", { quality: "low" });
    expect([forced.quality, forced.settings.applied.quality]).toEqual(["medium", "medium"]);
  });

  it("shades the heroine in the menu as in the street, at either setting (G-2378)", async () => {
    const shadings = async (search: string) => {
      await open(search);
      return ["renderer", "preview"].map((part) => (page.calls.find(([name]) => name === part)![1] as { sheetShading?: boolean }).sheetShading ?? true);
    };
    expect([await shadings(""), await shadings("?shading=dawne"), await shadings("?shading=sheet")]).toEqual([[true, true], [false, false], [true, true]]);
  });
});

describe("the setting", () => {
  it("is the textures as they are for an entry without it and for a value it does not know", () => {
    const old: Partial<SettingsVm> = { ...DEFAULT_SETTINGS, volume: 0.3 };
    delete (old as { characterTextures?: unknown }).characterTextures;
    const storage = { getItem: (key: string) => (key === SETTINGS_KEY ? JSON.stringify({ ...old, rev: SETTINGS_REV }) : null), setItem: () => undefined };
    expect(loadSettings(storage)).toEqual({ ...DEFAULT_SETTINGS, volume: 0.3 });
    for (const bad of ["ktx2", "", null, 1, true]) expect(sanitizeSettings({ characterTextures: bad }).characterTextures, String(bad)).toBe("standard");
    expect(sanitizeSettings({ characterTextures: "light" }).characterTextures).toBe("light");
  });

  it("needs a reload both ways, and none where nothing changed", () => {
    const light: SettingsVm = { ...DEFAULT_SETTINGS, characterTextures: "light" };
    expect([needsReload(DEFAULT_SETTINGS, light), needsReload(light, DEFAULT_SETTINGS), needsReload(light, { ...light, volume: 0 })]).toEqual([true, true, false]);
  });

  it("gives way to the address, field by field", () => {
    const saved: SettingsVm = { ...DEFAULT_SETTINGS, quality: "low", characterTextures: "light", volume: 0.1 };
    expect(settingsInForce({ quality: null, textures: null }, saved)).toEqual(saved);
    expect(settingsInForce({ quality: "high", textures: "standard" }, saved)).toEqual({ ...saved, quality: "high", characterTextures: "standard" });
  });

  it("is written down as the player picked it when no address holds it", () => {
    for (const characterTextures of ["light", "standard"] as const) {
      const next: SettingsVm = { ...DEFAULT_SETTINGS, characterTextures };
      expect(settingsToSave(next, DEFAULT_SETTINGS, DEFAULT_SETTINGS)).toEqual(next);
    }
  });

  it("is written down with whatever else the player changed under the address's own textures", () => {
    const saved: SettingsVm = { ...DEFAULT_SETTINGS, characterTextures: "standard" };
    const inForce: SettingsVm = { ...saved, characterTextures: "light" };
    const next: SettingsVm = { ...inForce, musicVolume: 0.35 };
    expect(settingsToSave(next, inForce, saved)).toEqual({ ...saved, musicVolume: 0.35 });
    expect(settingsToSave({ ...next, characterTextures: "standard" }, inForce, saved)).toEqual({ ...saved, musicVolume: 0.35 });
    expect(settingsToSave({ ...saved, characterTextures: "light", musicVolume: 0.35 }, saved, saved)).toEqual({ ...saved, characterTextures: "light", musicVolume: 0.35 });
  });
});

describe("loadCast", () => {
  it("sets the textures on the shared downloads before the preview may ask for a file, and dresses it from the same manifest", async () => {
    const calls: unknown[][] = [];
    const listens = (name: string) => (...args: unknown[]) => void calls.push([name, ...args]);
    const scenes = { renderer: { loading: { loadCharacterModels: listens("cast"), setCharacterModels: listens("late"), setWeaponModels: listens("weapons"), retries: undefined as never } }, preview: { setModels: listens("preview"), warm: listens("warm") } };
    const asked = vi.fn(() => Promise.resolve({ ok: true, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify({ heroine: { url: "seki.vrm" } })).buffer }));
    vi.stubGlobal("fetch", asked);
    loadCast(scenes, "https://x.pl/gra/models/manifest.json", "light", "https://x.pl/gra/index.html");
    const cast = { heroine: { url: "https://x.pl/gra/models/seki.vrm" } };
    await expect(calls[0]?.[1]).resolves.toEqual(cast);
    vi.unstubAllGlobals();
    expect(asked).toHaveBeenCalledTimes(1);
    expect(calls.map(([name]) => name)).toEqual(["cast", "weapons", "preview", "preview", "warm"]);
    expect(calls[0]).toEqual(["cast", expect.any(Promise), { decoder: "https://x.pl/gra/ktx2/" }]);
    const weapons = calls[1]![1] as Record<string, string>;
    expect(weapons.pistol).toBe("https://x.pl/gra/weapons/pistol.glb");
    expect(Object.keys(weapons)).toHaveLength(7);
    expect(calls.slice(2, 4)).toEqual([["preview", {}, weapons], ["preview", cast, weapons]]);
  });
});
