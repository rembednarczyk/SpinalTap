import type { CastKey, ViewDescriptor } from "@seki/core";
import { afterEach, expect, it, vi } from "vitest";
import { FreeCamera, Vector3 } from "../src/babylon";
import { QUALITY_TIERS } from "../src/npr/quality";
import type { CharacterModels } from "../src/renderer/character-models";
import { NO_PARTS, readFileParts } from "../src/renderer/file-parts";
import { modelChoiceOf, resolveModel } from "../src/renderer/model-cast";
import { GAME, STAND, fingerStage } from "./finger-measure";
import { GAME_MODEL_FILES, readModelFile } from "./game-models";
import { glbWith } from "./glb-with";
import { TISSUE } from "./tissue-figure";

/** The game's own cast on files with soft tissue as the generator writes it (ADR-0132 E3d): grown people get its movement, near the camera; children and Seki never do. */

type Stage = ReturnType<typeof fingerStage>;
type Id = Parameters<Stage["views"]["move"]>[0];

/** Every file of the game as if the generator had made it, with bones of soft tissue. */
const withTissue = (url: string): Uint8Array<ArrayBuffer> =>
  glbWith(readModelFile(url), (json) => {
    for (const b of TISSUE.bones) {
      const parent = json.nodes.find((n) => n.name === (b.at === "tors" ? "J_Bip_C_Spine" : "J_Bip_C_Hips"));
      if (!parent) return;
      (parent.children ??= []).push(json.nodes.length);
      json.nodes.push({ name: b.bone, translation: [0, 0, 0] });
    }
    json.extras = { ...json.extras, tissue: TISSUE };
  });

/** These people, each 4 m from the camera. */
const staged = async (people: readonly ViewDescriptor[], reach: number) => {
  const stage = fingerStage(() => 1 as Id, GAME, reach);
  vi.stubGlobal("fetch", (url: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(withTissue(url).buffer) }));
  people.forEach((p, i) => stage.views.spawn((i + 1) as Id, p as Parameters<Stage["views"]["spawn"]>[1], STAND));
  await stage.ready();
  stage.scene.activeCamera = new FreeCamera("eye", new Vector3(0, 0, -4), stage.scene);
  stage.scene.activeCamera.computeWorldMatrix();
  const models = (stage.views as unknown as { models: CharacterModels }).models;
  const of = (i: number) => models.of(stage.views.rigOf((i + 1) as Id)!)!;
  /** A run on the spot for a second: the farthest any layer of each goes (mm). */
  const run = (): number[] => {
    const most = people.map(() => 0);
    for (let k = 0; k < 60; k++) {
      people.forEach((_, i) => stage.views.move((i + 1) as Id, { ...STAND, speed: 5 }));
      stage.views.update(1 / 30);
      people.forEach((_, i) => (most[i] = Math.max(most[i]!, ...(of(i).tissue?.swings ?? []).map((s) => s * 1000))));
    }
    return most;
  };
  return { stage, of, run };
};

const cast = (key: string): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, cast: key as CastKey });
const passerBy = (look: number, body?: "child"): ViewDescriptor => ({ kind: "npc", preset: "civilian", umbrella: false, look, ...(body ? { body } : {}) });

afterEach(() => void vi.unstubAllGlobals());

it("gives no soft tissue to Hina, Nao, a child of the crowd or Seki, and gives it to a grown one", { timeout: 20_000 }, async () => {
  const pool = GAME.pools!.child!;
  const looks = pool.map((spec) => Array.from({ length: 200 }, (_, l) => l).find((l) => resolveModel(GAME, modelChoiceOf(passerBy(l, "child") as Parameters<typeof modelChoiceOf>[0])) === spec)!);
  const still = [{ kind: "heroine" } as ViewDescriptor, cast("hina"), cast("nao"), ...looks.map((l) => passerBy(l, "child"))];
  const { stage, of, run } = await staged([...still, cast("mei")], 12);
  // Their files have it all the same: what they wear is a grown person's file.
  for (let i = 0; i <= still.length; i++) expect(of(i).model.tissue, `${i}`).toEqual(TISSUE);
  expect(still.map((_, i) => of(i).tissue)).toEqual(still.map(() => null));
  const far = run();
  expect(far.slice(0, -1)).toEqual(still.map(() => 0));
  expect(far.at(-1)).toBeGreaterThan(1);
  stage.scene.getEngine().dispose();
});

it.each([
  ["4.1 m, past it", 4.1, true],
  ["3.9 m, short of it", 3.9, false],
  ["that of high", QUALITY_TIERS.high.sheetReach, true],
  ["that of low, a phone's", QUALITY_TIERS.low.sheetReach, false],
] as const)("moves it near the camera only, and never on a phone: 4 m away with a reach of %s", async (_, reach, moves) => {
  const { stage, run } = await staged([cast("mei")], reach);
  expect(run()[0]! > 1).toBe(moves);
  stage.scene.getEngine().dispose();
});

it("is told the time of each picture, how far the camera is and how far it reaches", async () => {
  const { stage, of } = await staged([cast("mei")], 12);
  const update = vi.spyOn(of(0).tissue!, "update");
  stage.views.update(1 / 30);
  expect(update.mock.calls).toEqual([[1 / 30, expect.closeTo(4, 6), 12]]);
  stage.scene.getEngine().dispose();
});

it("no file of the game has soft tissue yet, so nobody in it moves otherwise than before", () => {
  for (const url of GAME_MODEL_FILES) {
    const bytes = readModelFile(url);
    expect(readFileParts(bytes.slice().buffer as ArrayBuffer).tissue, url).toBeNull();
  }
});

it("reads all a file says of itself, and nothing where there is no JSON", () => {
  const parts = readFileParts(withTissue("mori.vrm").buffer);
  expect(parts.tissue).toEqual(TISSUE);
  expect([parts.vrm, parts.sheets.length, parts.springs !== null, parts.expressions !== null]).toEqual([true, 0, true, true]);
  expect(readFileParts(new ArrayBuffer(40))).toBe(NO_PARTS);
});
