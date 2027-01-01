import type { CastKey, ViewDescriptor } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterModels } from "../src/renderer/character-models";
import { CharacterViews } from "../src/renderer/character-views";
import { hasStillBody, modelChoiceOf, resolveModel } from "../src/renderer/model-cast";
import type { CharacterModelManifest, CharacterModelSpec } from "../src/renderer/model-library";
import { SpringBones } from "../src/renderer/spring-bones";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/**
 * A child's body has no springs, nor has Seki's (G-2005): the files are grown women's, and their
 * VRM body groups swung on every character who wore one. Hair and cloth still swing.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
/** A child stands under this part of a file's grown height, a grown character over it. */
const CHILD_SCALE = 0.8;

const cast = (key: string): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, cast: key as CastKey });
const passerBy = (look: number, body?: "child"): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, look, ...(body ? { body } : {}) });
const still = (manifest: CharacterModelManifest, view: ViewDescriptor): boolean => {
  const choice = modelChoiceOf(view as Parameters<typeof modelChoiceOf>[0]);
  return hasStillBody(resolveModel(manifest, choice)!, choice);
};

afterEach(() => {
  vi.unstubAllGlobals();
  disposeModelScenes();
});

/** How far the nodes named `which` turn from rest while their character is shaken from side to side, in radians. */
const swayOf = async (manifest: CharacterModelManifest, views: readonly ViewDescriptor[], which: RegExp): Promise<number[]> => {
  serveModels();
  const scene: Scene = modelScene();
  const characters = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  });
  characters.setCharacterModels(manifest);
  const stand = (x: number) => ({ position: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
  views.forEach((v, i) => characters.spawn(i + 1, v as Parameters<CharacterViews["spawn"]>[1], stand(0)));
  await vi.waitFor(() => expect(characters.modelCounts).toEqual({ dressed: views.length, loading: 0 }), { timeout: 20_000, interval: 5 });
  return views.map((_, i) => {
    const model = (characters as unknown as { models: CharacterModels }).models.of(characters.rigOf(i + 1)!)!;
    const nodes = (model.model.root.getDescendants(false) as TransformNode[]).filter((n) => which.test(n.name) && "rotation" in n);
    const at = () => nodes.map((n) => n.rotationQuaternion?.clone() ?? n.rotation.toQuaternion());
    model.springs?.update(1 / 60);
    const rest = at();
    let most = 0;
    for (let f = 0; f < 20; f++) {
      model.model.root.position.x += f % 8 < 4 ? 0.04 : -0.04;
      model.springs?.update(1 / 60);
      at().forEach((q, k) => (most = Math.max(most, 2 * Math.acos(Math.min(1, Math.abs(q.x * rest[k]!.x + q.y * rest[k]!.y + q.z * rest[k]!.z + q.w * rest[k]!.w))))));
    }
    return most;
  });
};
const BODY = /J_Sec_[LR]_Bust/;

describe("the characters whose body stays still (G-2005)", () => {
  it("are every child of the game's manifest and Seki, and nobody grown", () => {
    const entries = Object.entries(GAME.cast!) as [CastKey, CharacterModelSpec][];
    for (const [key, spec] of entries) {
      expect(spec.child === true, `${key}: a named child is marked so in the manifest`).toBe((spec.scale ?? 1) < CHILD_SCALE);
      expect(still(GAME, cast(key)), key).toBe((spec.scale ?? 1) < CHILD_SCALE);
    }
    expect(entries.filter(([, s]) => s.child).map(([k]) => k).sort()).toEqual(["hina", "nao"]);
    for (let look = 0; look < 200; look++) {
      expect(still(GAME, passerBy(look, "child")), `child ${look}`).toBe(true);
      expect(still(GAME, passerBy(look)), `passer-by ${look}`).toBe(false);
    }
    for (const spec of Object.entries(GAME.pools!).flatMap(([role, pool]) => (role === "child" ? [] : pool))) expect(spec.scale ?? 1, spec.url).toBeGreaterThanOrEqual(CHILD_SCALE);
    expect(still(GAME, { kind: "heroine" })).toBe(true);
  });

  it("keep it at rest in motion on the game's own files, their hair and skirts swinging as before", { timeout: 60_000 }, async () => {
    const pool = GAME.pools!.child!;
    const looks = pool.map((spec) => Array.from({ length: 200 }, (_, l) => l).find((l) => resolveModel(GAME, modelChoiceOf(passerBy(l, "child") as Parameters<typeof modelChoiceOf>[0])) === spec)!);
    const people = [{ kind: "heroine" } as ViewDescriptor, cast("hina"), cast("nao"), ...looks.map((l) => passerBy(l, "child"))];
    expect(await swayOf(GAME, people, BODY)).toEqual(people.map(() => 0));
    for (const sway of await swayOf(GAME, people, /HairJoint|J_Sec_[LR]_Skirt/)) expect(sway).toBeGreaterThan(0.02);
  });

  it("covers a child put on any file with body springs, by its entry or by the children's pool", { timeout: 60_000 }, async () => {
    const files = ["mori.vrm", "civilian.vrm", "seki.vrm", "base-female.vrm"];
    for (const url of files) {
      const manifest: CharacterModelManifest = { heroine: { url }, cast: { nao: { url, scale: 0.76, child: true }, mei: { url, scale: 0.97 } }, pools: { child: [{ url, scale: 0.74 }] } };
      const [seki, nao, pooled, mei] = await swayOf(manifest, [{ kind: "heroine" }, cast("nao"), passerBy(3, "child"), cast("mei")], BODY);
      expect([seki, nao, pooled], url).toEqual([0, 0, 0]);
      // A grown woman on the same file is as she was.
      expect(mei, url).toBeGreaterThan(0.005);
      disposeModelScenes();
    }
  });

  it("only Seki's hair swings by the clock, everybody else's by the frame as before (ADR-0132 E8s)", { timeout: 60_000 }, async () => {
    const made = vi.spyOn(SpringBones, "create");
    await swayOf(GAME, [{ kind: "heroine" }, cast("hana"), cast("mei")], BODY);
    expect(made.mock.calls.map(([root, options]) => [root.name.split("-")[0], options!.steady]).sort()).toEqual([["e1", true], ["e2", false], ["e3", false]]);
    made.mockRestore();
  });
});
