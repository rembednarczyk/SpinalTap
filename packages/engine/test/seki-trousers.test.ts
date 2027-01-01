import { GARMENT_CATALOG } from "@seki/core";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { clad, readArmsOut } from "../src/renderer/arm-room";
import type { BodyRoom } from "../src/renderer/body-room";
import type { CharacterModels } from "../src/renderer/character-models";
import { armBoneOf, isHeadBone } from "../src/renderer/model-rig";
import { toonSourceOf } from "../src/renderer/model-library";
import { armScene } from "./arm-scene";

/* Seki in wide trousers on the skeleton of a figure in a skirt (ADR-0132 E8s): her arms hang as beside trousers, not out past a skirt. */

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

const way = new Float64Array(3);
const beside = (room: BodyRoom): number[] => [0.3, 0.4, 0.5].map((down) => room.distance(0.2, down, 0, way));

it("her trousers are no skirt, a skirt drawn on the same bones is", async () => {
  const seki = await scene.dressed("seki");
  expect([seki.rig.armsOut.room!.flare, seki.rig.armsOut.room!.long]).toEqual([0, 0]);
  const mei = await scene.dressed("mei", 2);
  expect(mei.rig.armsOut.room!.flare).toBe(1);
  scene.leave(mei);
  scene.leave(seki);
});

it("her arms do not ask the bones of the skirt she has none of, a figure in a skirt asks hers", async () => {
  const [seki, hana] = [await scene.dressed("seki"), await scene.dressed("hana")];
  expect(seki.rig.armsOut.skirt).toBeUndefined();
  expect(hana.rig.armsOut.skirt).toBeDefined();
  scene.leave(seki);
  scene.leave(hana);
});

it("her clothes give way 1 mm under the arms, and not in a jacket, whose hem stands off as a skirt", async () => {
  const d = await scene.dressed("seki");
  const { meshes } = (scene.stage.views as unknown as { models: CharacterModels }).models.of(d.rig)!.model;
  const by = { armBoneOf, isHeadBone };
  const [now, still] = [beside(d.rig.armsOut.room!), beside(readArmsOut(meshes, by, true)!.room!)];
  now.forEach((v, i) => expect(v - still[i]!, `${i}`).toBeCloseTo(0.001, 5));
  const worn = readArmsOut(meshes, by, false, 0, true)!.room!;
  expect(worn.flare).toBe(1);
  beside(worn).forEach((v, i) => expect(v, `${i}`).toBeCloseTo(still[i]!, 5));
  scene.stage.views.setAppearance(d.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] });
  for (let i = 0; i < 400 && d.rig.armsOut.room!.flare === 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(d.rig.armsOut.room!.flare).toBe(1);
  scene.leave(d);
});

it("only she has no skin under her trousers; the others' bodies are read off their own", async () => {
  for (const [i, who] of ["seki", "mei", "hana", "ume", "tetsu", "kaito", "kurosawa"].entries()) {
    const d = await scene.dressed(who, 10 + i);
    const { meshes } = (scene.stage.views as unknown as { models: CharacterModels }).models.of(d.rig)!.model;
    expect(clad(meshes, meshes.filter((m) => toonSourceOf(m)?.source.part === "skin")), who).toBe(who === "seki");
    scene.leave(d);
  }
});
