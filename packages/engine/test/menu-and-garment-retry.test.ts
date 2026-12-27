import { type AppearanceDescriptor, GARMENT_CATALOG } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Scene } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { ToonMaterials } from "../src/npr/toon-material";
import { buildCivilian } from "../src/renderer/characters";
import { Loadouts } from "../src/renderer/loadout";
import { ModelLibrary } from "../src/renderer/model-library";
import { HumanoidRetarget } from "../src/renderer/model-rig";
import { PreviewStage } from "../src/renderer/preview-stage";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { disposeModelScenes, modelScene, serveModels, skipSkinnedBounds } from "./game-models";
import { weaponUrl } from "./weapon-files";

/** The weapon in the menu's preview and the skinned garment, lost to the connection, come back by their files' clocks (G-2130). */

const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((ok) => setTimeout(ok, 0));
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  disposeModelScenes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the weapon in the menu's preview (G-2130)", () => {
  const PISTOL: AppearanceDescriptor = { weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" }, garments: {}, implants: [] };
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) } as unknown as HTMLCanvasElement;
  const menu = (fails: number) => {
    const bytes = Uint8Array.from(atob(weaponUrl("blade").split(",")[1]!), (c) => c.charCodeAt(0));
    const fetch = vi.fn((_: string) => (fails-- > 0 ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(bytes.slice().buffer) })));
    vi.stubGlobal("fetch", fetch);
    const preview = new PreviewStage(new NullEngine(), canvas);
    preview.setModels({}, { pistol: "pistol.glb" });
    preview.warm();
    preview.setAppearance(PISTOL);
    const { scene } = preview as unknown as { scene: Scene };
    const frames = async (seconds: number) => {
      await settle();
      for (let s = 0; s < seconds; s += 5) {
        preview.render(5);
        await settle();
      }
    };
    return { preview, fetch, frames, pistol: () => scene.transformNodes.some((n) => /^preview-seki.*-pivot$/.test(n.name)) };
  };

  it.each([
    [1, 5],
    [3, 35],
  ])("lost %i times: it is in her hand after %i s of the menu's frames, the game's standing still", async (times, after) => {
    const m = menu(times);
    await m.frames(after - 5);
    expect(m.pistol()).toBe(false);
    await m.frames(5);
    expect(m.pistol()).toBe(true);
    expect(m.fetch).toHaveBeenCalledTimes(times + 1);
    m.preview.dispose();
  });

  it("is asked for no more once the preview is closed", async () => {
    const m = menu(Number.POSITIVE_INFINITY);
    await m.frames(5);
    expect(m.fetch).toHaveBeenCalledTimes(2);
    m.preview.dispose();
    await m.frames(100);
    expect(m.fetch).toHaveBeenCalledTimes(2);
  });
});

describe("the skinned garment (G-2130)", () => {
  const JACKET: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] };
  const BARE: AppearanceDescriptor = { ...JACKET, garments: {} };
  /** Characters of one file dressed over their rigs, in the jacket, its file lost `fails` times. */
  const street = async (fails: number, people: number) => {
    skipSkinnedBounds();
    serveModels();
    const disk = globalThis.fetch;
    let asked = 0;
    vi.stubGlobal("fetch", (url: string) => {
      if (!url.includes("jacket-techwear")) return disk(url);
      asked++;
      return fails-- > 0 ? Promise.reject(new TypeError("Failed to fetch")) : disk(url);
    });
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    const library = new ModelLibrary(scene, materials);
    const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => undefined);
    const rigs = [];
    for (let i = 0; i < people; i++) {
      const model = await library.instantiate({ url: "ganger.vrm" }, `c${i}`);
      const rig = buildCivilian(scene, materials, `r${i}`, false);
      loadouts.set(rig, JACKET, `c${i}`);
      loadouts.setModel(rig, { retarget: HumanoidRetarget.create(rig, model.root, model.prefix)!, meshes: model.meshes });
      rigs.push(rig);
    }
    const seconds = async (n: number) => {
      await loadouts.dress.settled();
      await settle();
      for (let s = 0; s < n; s += 5) {
        fileRetriesOf(scene.getEngine()).update(5);
        await settle();
        await loadouts.dress.settled();
      }
    };
    const jackets = () => scene.meshes.filter((m) => /^c\d-jacket-techwear$/.test(m.name)).map((m) => m.name).sort();
    return { scene, loadouts, rigs, seconds, jackets, asked: () => asked };
  };

  it("lost twice: two characters stand in their own cloth, then both wear it, one ask for both", async () => {
    const s = await street(2, 2);
    await s.seconds(10);
    expect(s.jackets()).toEqual([]);
    expect(s.asked()).toBe(2);
    // The look set again in the meantime asks for nothing.
    for (let i = 0; i < 5; i++) s.loadouts.set(s.rigs[0]!, i % 2 ? BARE : JACKET, "c0");
    await s.seconds(0);
    expect(s.asked()).toBe(2);
    await s.seconds(5);
    expect(s.jackets()).toEqual(["c0-jacket-techwear", "c1-jacket-techwear"]);
    expect(s.asked()).toBe(3);
  });

  it("comes to nobody who took it off or left, and is asked for no more", async () => {
    const s = await street(1, 2);
    await s.seconds(0);
    s.loadouts.set(s.rigs[0]!, BARE, "c0");
    s.loadouts.setModel(s.rigs[1]!, null);
    await s.seconds(100);
    expect(s.jackets()).toEqual([]);
    expect(s.asked()).toBe(1);
  });

  it("is asked for once a minute at most while it never comes", async () => {
    const s = await street(Number.POSITIVE_INFINITY, 1);
    await s.seconds(75);
    expect(s.asked()).toBe(5);
    await s.seconds(60);
    expect(s.asked()).toBe(6);
  });
});
