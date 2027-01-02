import { type AppearanceDescriptor, GARMENT_CATALOG } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { FILE_RETRY_S, fileRetriesOf } from "../src/file-retry";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, buildCivilian } from "../src/renderer/characters";
import { GARMENT_ASSETS, GarmentAssets } from "../src/renderer/garment-assets";
import { Loadouts } from "../src/renderer/loadout";
import { type ModelInstance, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { HumanoidRetarget } from "../src/renderer/model-rig";
import { PreviewStage } from "../src/renderer/preview-stage";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { disposeModelScenes, modelScene, serveModels } from "./game-models";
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
    const { scene, library } = preview as unknown as { scene: Scene; library: { work: { jobs: unknown[] } } };
    const left = () => library.work.jobs.length;
    const frames = async (seconds: number) => {
      await settle();
      for (let s = 0; s < seconds; s += 5) {
        preview.render(5);
        await settle();
        // What came is worked out on the menu's frames too, a slice of each (G-2387).
        for (; left() > 0; await settle()) preview.render(0);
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
  /** The jacket's file served from disk, lost `fails` times: the asks for it and the most under way at once. */
  const serveJacket = (fails: number, held: Promise<void> | null = null) => {
    serveModels();
    const disk = globalThis.fetch;
    const net = { asked: 0, now: 0, peak: 0 };
    vi.stubGlobal("fetch", async (url: string) => {
      if (!url.includes("jacket-techwear")) return disk(url);
      net.asked++;
      net.peak = Math.max(net.peak, ++net.now);
      await (held ?? new Promise((ok) => setTimeout(ok, 0)));
      net.now--;
      if (fails-- > 0) throw new TypeError("Failed to fetch");
      return disk(url);
    });
    return net;
  };
  /** Characters of one file dressed over their rigs, in the jacket, its file lost `fails` times. */
  const street = async (fails: number, people: number, held: Promise<void> | null = null) => {
    const net = serveJacket(fails, held);
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    const library = new ModelLibrary(scene, materials);
    const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => undefined);
    const rigs: CharacterRig[] = [];
    const models: ModelInstance[] = [];
    for (let i = 0; i < people; i++) {
      const model = await library.instantiate({ url: "ganger.vrm" }, `c${i}`);
      const rig = buildCivilian(scene, materials, `r${i}`, false);
      loadouts.set(rig, JACKET, `c${i}`);
      loadouts.setModel(rig, { retarget: HumanoidRetarget.create(rig, model.root, model.prefix)!, meshes: model.meshes });
      rigs.push(rig);
      models.push(model);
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
    return { scene, materials, library, loadouts, rigs, models, seconds, jackets, asked: () => net.asked };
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

  it("the look set in the very frame its clock lets go puts it on once", async () => {
    const s = await street(1, 1);
    await s.seconds(0);
    let made = 0;
    s.scene.onNewMeshAddedObservable.add((m) => void (m.name === "c0-jacket-techwear" && made++));
    fileRetriesOf(s.scene.getEngine()).update(5);
    s.loadouts.set(s.rigs[0]!, JACKET, "c0");
    await s.seconds(0);
    expect(s.jackets()).toHaveLength(1);
    expect(made).toBe(1);
  });

  /** One character with the jacket's file on its way till `come`, lost `fails` times: what changes on it meanwhile. */
  const onItsWay = async (fails = 0) => {
    let come = (): void => undefined;
    const s = await street(fails, 1, new Promise((ok) => (come = ok)));
    const rig = s.rigs[0]!;
    const wearModel = (who: CharacterRig, model: ModelInstance) => s.loadouts.setModel(who, { retarget: HumanoidRetarget.create(who, model.root, model.prefix)!, meshes: model.meshes });
    /** A model's tops: whether each is drawn. */
    const tops = (model: ModelInstance) => model.meshes.filter((m) => toonSourceOf(m)?.source.garment === "torso").map((m) => m.isEnabled(false));
    /** The model whose skeleton the only jacket follows. */
    const jacketOn = (...models: ModelInstance[]) => {
      const worn = s.scene.meshes.filter((m) => m.name.endsWith("-jacket-techwear"));
      expect(worn).toHaveLength(1);
      return models.findIndex((model) => model.meshes.some((m) => m.skeleton === worn[0]!.skeleton));
    };
    return { ...s, rig, come, wearModel, tops, jacketOn, model: (url: string, name: string) => s.library.instantiate({ url }, name) };
  };

  it("its character changing models meanwhile, twice or there and back, wears it on the last one, for one ask (G-2141)", async () => {
    for (const back of [false, true]) {
      const s = await onItsWay();
      const first = s.models[0]!;
      const others = [await s.model("kaito.vrm", "k"), await s.model("ganger.vrm", "g")];
      const last = back ? first : others[1]!;
      s.wearModel(s.rig, others[0]!);
      expect(s.loadouts.dress.firstComing(s.rig)).toBe(true);
      s.wearModel(s.rig, last);
      s.come();
      await s.seconds(0);
      expect(s.jacketOn(last), back ? "back" : "twice").toBe(0);
      expect(new Set(s.tops(last))).toEqual(new Set([false]));
      for (const m of [first, ...others]) if (m !== last) expect(new Set(s.tops(m))).toEqual(new Set([true]));
      expect(s.asked()).toBe(1);
      expect(s.loadouts.dress.firstComing(s.rig)).toBe(false);
    }
  });

  it("changing models once while it comes, or while it is lost, the character wears it on the new one (G-2141)", async () => {
    for (const fails of [0, 1]) {
      const s = await onItsWay(fails);
      const next = await s.model("kaito.vrm", "k");
      s.wearModel(s.rig, next);
      s.come();
      await s.seconds(0);
      // A start waits for the first try alone.
      expect(s.loadouts.dress.firstComing(s.rig)).toBe(false);
      expect(s.jackets()).toHaveLength(1 - fails);
      await s.seconds(5 * fails);
      expect(s.jacketOn(next)).toBe(0);
      expect(s.asked()).toBe(1 + fails);
    }
  });

  it("the model gone while it comes: nobody wears it, and the next model does without another ask (G-2141)", async () => {
    const s = await onItsWay();
    s.loadouts.setModel(s.rig, null);
    s.come();
    await s.seconds(0);
    expect(s.jackets()).toEqual([]);
    const next = await s.model("kaito.vrm", "k");
    s.wearModel(s.rig, next);
    await s.seconds(0);
    expect(s.jacketOn(next)).toBe(0);
    expect(s.asked()).toBe(1);
  });

  it("the look changed while it comes: on once if wanted at the end, else not at all (G-2141)", async () => {
    for (const wanted of [true, false]) {
      const s = await onItsWay();
      for (const look of [BARE, JACKET, BARE]) s.loadouts.set(s.rig, look, "c0");
      if (wanted) s.loadouts.set(s.rig, JACKET, "c0");
      s.come();
      await s.seconds(0);
      expect(s.jackets()).toHaveLength(wanted ? 1 : 0);
      expect(new Set(s.tops(s.models[0]!))).toEqual(new Set([!wanted]));
      expect(s.asked()).toBe(1);
    }
  });

  it("its character gone, its model handed to another in the jacket: that one alone wears it, over no top (G-2141)", async () => {
    const s = await onItsWay();
    const model = s.models[0]!;
    s.loadouts.dispose(s.rig);
    const next = buildCivilian(s.scene, s.materials, "next", false);
    s.loadouts.set(next, JACKET, "next");
    s.wearModel(next, model);
    s.come();
    await s.seconds(0);
    expect(s.jacketOn(model)).toBe(0);
    expect(s.loadouts.dress.garments(next)).toEqual(["jacket-techwear"]);
    expect(new Set(s.tops(model))).toEqual(new Set([false]));
    expect(s.asked()).toBe(1);
  });

  /** The game's scene and the menu's preview on one engine: each with its own garments, the jacket's file one for both. */
  const twoScenes = (fails: number) => {
    const net = serveJacket(fails);
    const engine = modelScene().getEngine();
    const scenes = [new Scene(engine), new Scene(engine)].map((scene) => new GarmentAssets(scene, new ToonMaterials(scene)));
    const came = [false, false];
    /** Wants the jacket as `GarmentWear` does: now, or once its clock lets it. */
    const want = async (i: number): Promise<void> => {
      const again = scenes[i]!.again("jacket-techwear");
      if (again) return again.then(() => want(i));
      if (await scenes[i]!.template("jacket-techwear")) came[i] = true;
      else return want(i);
    };
    const seconds = async (n: number) => {
      await settle();
      for (let s = 0; s < n; s += 5) {
        fileRetriesOf(engine).update(5);
        await settle();
      }
    };
    return { net, came, want: (i: number) => void want(i), seconds, retries: fileRetriesOf(engine) };
  };

  it("never coming, it is asked for as often for the game and the menu as for one, never twice at once", async () => {
    const s = twoScenes(Number.POSITIVE_INFINITY);
    s.want(0);
    s.want(1);
    await s.seconds(75);
    expect(s.net).toMatchObject({ asked: 5, peak: 1 });
    await s.seconds(60);
    expect(s.net).toMatchObject({ asked: 6, peak: 1 });
    expect(s.came).toEqual([false, false]);
  });

  it("lost once, one download brings it to the game and the menu, and a later failure waits the short wait again", async () => {
    const s = twoScenes(1);
    s.want(0);
    s.want(1);
    await s.seconds(5);
    expect(s.came).toEqual([true, true]);
    expect(s.net).toMatchObject({ asked: 2, peak: 1 });
    expect(s.retries.failed(GARMENT_ASSETS["jacket-techwear"].url)).toBe(FILE_RETRY_S);
  });
});
