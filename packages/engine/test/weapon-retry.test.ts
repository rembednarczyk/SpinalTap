import type { AppearanceDescriptor, WeaponLook } from "@seki/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, TransformNode } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterKit } from "../src/renderer/character-kit";
import { buildHeroine } from "../src/renderer/characters";
import { ModelLibrary } from "../src/renderer/model-library";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { disposeModelScenes, modelScene } from "./game-models";
import { weaponUrl } from "./weapon-files";

/** A weapon file that failed to download (G-1946) is asked for again by the file's own clock, as the characters' models (G-1940). */

const PLAYER = 1;
const holding = (primary: WeaponLook): AppearanceDescriptor => ({
  weapons: { primary, secondary: null, melee: null, active: "primary" },
  garments: {},
  implants: [],
});
const tick = () => new Promise((ok) => setTimeout(ok, 0));
const settle = async () => {
  for (let i = 0; i < 30; i++) await tick();
};
const drawn = (node: TransformNode): AbstractMesh[] => node.getChildMeshes(false).filter((m) => m.isEnabled() && m.getTotalVertices() > 0);

/** Every weapon file under a plain name; `fails` says how many more asks of a name fail. */
const serve = (fails: Record<string, number>) => {
  const asked: string[] = [];
  const bytes = Uint8Array.from(atob(weaponUrl("blade").split(",")[1]!), (c) => c.charCodeAt(0));
  vi.stubGlobal("fetch", (url: string) => {
    asked.push(url);
    const left = fails[url] ?? 0;
    fails[url] = left - 1;
    if (left > 0) return Promise.reject(new Error(`${url}: offline`));
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(bytes.slice().buffer) });
  });
  return { times: (url: string) => asked.filter((u) => u === url).length };
};

const stage = () => {
  const scene = modelScene();
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  /** `n` seconds of frames in steps of 5 s, as every wait is a multiple of them. */
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s += 5) {
      library.retries.update(5);
      await settle();
    }
  };
  return { scene, materials, library, seconds };
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  disposeModelScenes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a weapon after a failed download (G-1946)", () => {
  it.each([1, 3])("failed %i times: it comes into the view and into the hand once the file does", async (times) => {
    const net = serve({ "rifle.glb": times });
    const { scene, materials, library, seconds } = stage();
    const camera = new CameraRig(scene, materials, () => false);
    const casters: AbstractMesh[] = [];
    const kit = new CharacterKit({ scene, materials, shadow: { addCaster: (m: AbstractMesh) => casters.push(m) } as unknown as MoonShadow, camera, cameraTarget: () => PLAYER, library });
    kit.setWeaponModels({ rifle: "rifle.glb" });
    const rig = buildHeroine(scene, materials, "hero");
    kit.arm(PLAYER, rig, "hero", holding("rifle"));
    await settle();
    expect(drawn(camera.weaponMount).map((m) => m.name)).toEqual(["vm-gun"]);
    await seconds(times === 1 ? 5 : 35);
    expect(drawn(camera.weaponMount).some((m) => m.name.startsWith("vm-rifle"))).toBe(true);
    expect(drawn(camera.weaponMount).some((m) => m.name === "vm-gun")).toBe(false);
    // In the hands and across the back (drawn where it is), once each, in the moon shadow too.
    const held = scene.transformNodes.filter((n) => /^hero-.*rifle-pivot$/.test(n.name));
    expect(held.map((n) => n.name).sort()).toEqual(["hero-back-rifle-pivot", "hero-long-rifle-pivot"]);
    for (const n of held) {
      const meshes = n.getChildMeshes(false).filter((m) => m.getTotalVertices() > 0);
      expect(meshes.length).toBeGreaterThan(0);
      for (const m of meshes) expect(casters).toContain(m);
    }
    expect(net.times("rifle.glb")).toBe(times + 1);
  });

  it("a file that never comes is asked for by one clock, however many hold the weapon", async () => {
    const net = serve({ "rifle.glb": Number.POSITIVE_INFINITY });
    const { scene, library, seconds } = stage();
    const mounts = new WeaponMounts(library, { rifle: "rifle.glb" });
    for (let i = 0; i < 6; i++) void mounts.mount(new TransformNode(`hand${i}`, scene), "rifle", `w${i}`, "hand");
    await settle();
    // At 0, 5, 15, 35 and 75 s, then once a minute.
    await seconds(75);
    expect(net.times("rifle.glb")).toBe(5);
    await seconds(60);
    expect(net.times("rifle.glb")).toBe(6);
  });

  it("asks no more for a hand that is gone nor for a file the manifest no longer names", async () => {
    const net = serve({ "rifle.glb": Number.POSITIVE_INFINITY });
    const { scene, library, seconds } = stage();
    const mounts = new WeaponMounts(library, { rifle: "rifle.glb" });
    const hand = new TransformNode("hand", scene);
    const gone = mounts.mount(hand, "rifle", "gone", "hand");
    await settle();
    hand.dispose();
    await seconds(5);
    expect(net.times("rifle.glb")).toBe(1);
    expect(await gone).toBeNull();
    const left = mounts.mount(new TransformNode("other", scene), "rifle", "left", "hand");
    await settle();
    mounts.setManifest({ rifle: "newer.glb" });
    await seconds(10);
    expect(net.times("rifle.glb")).toBe(2);
    expect(await left).toBeNull();
  });
});
