import { GARMENT_CATALOG } from "@seki/core";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { Bone, MeshClass, Skeleton, VertexData } from "../src/babylon";
import { clad, readArmsOut } from "../src/renderer/arm-room";
import type { BodyRoom } from "../src/renderer/body-room";
import type { CharacterModels } from "../src/renderer/character-models";
import type { CharacterRig } from "../src/renderer/character-rig";
import { type HumanoidRetarget, armBoneOf, isHeadBone } from "../src/renderer/model-rig";
import { toonSourceOf } from "../src/renderer/model-library";
import { givesAlways, pressCloth } from "../src/renderer/upper-fit";
import { type Doing, armScene } from "./arm-scene";

/* Seki in wide trousers on the skeleton of a figure in a skirt (ADR-0132 E8s): her arms hang as beside trousers, not out past a skirt. */

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

const modelsOf = () => (scene.stage.views as unknown as { models: CharacterModels }).models;
const retargetOf = (rig: CharacterRig) => (modelsOf() as unknown as { dressed: Map<CharacterRig, { retarget: HumanoidRetarget }> }).dressed.get(rig)!.retarget;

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
  expect(worn.flare).toBeCloseTo(0.928, 2); // her hips stand 4.6 cm a side further out than her waist, a skirt's from 5 on is a whole one
  beside(worn).forEach((v, i) => expect(v, `${i}`).toBeCloseTo(still[i]!, 5));
  scene.stage.views.setAppearance(d.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] });
  for (let i = 0; i < 400 && d.rig.armsOut.room!.flare === 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(d.rig.armsOut.room!.flare).toBe(1);
  scene.leave(d);
});

/** How far the clothes of one give way to her arms now, 0..1. */
const pressed = (d: Awaited<ReturnType<typeof scene.dressed>>): number => d.meshes.find((m) => toonSourceOf(m)?.source.part === "torso")!.skeleton!.bones.find((b) => b.name === "dent-left")!.getLocalMatrix().m[15]!;

it("her clothes give way to her arms in every pose, in a jacket too, another's to a gait's clip alone, and hers to none as she rolls or falls dead", async () => {
  const [seki, mei] = [await scene.dressed("seki"), await scene.dressed("mei", 2)];
  const poses: readonly Doing[] = [{}, { with: { hurt: 1 } }, { activity: "sit" }];
  for (const pose of poses) {
    scene.go(seki, pose, 40);
    scene.go(mei, pose, 40);
    expect([pressed(seki), pressed(mei)]).toEqual([1, 0]);
  }
  scene.leave(mei);
  scene.stage.views.setAppearance(seki.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] });
  for (let i = 0; i < 400 && !givesAlways(seki.rig)!.under; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(givesAlways(seki.rig)).toBe(seki.rig.upper);
  scene.go(seki, {}, 40);
  expect(pressed(seki)).toBe(1);
  for (const key of ["roll", "dying"] as const) {
    const was = seki.rig[key];
    seki.rig[key] = 0.5;
    pressCloth(seki.rig, retargetOf(seki.rig), 1);
    expect(pressed(seki), key).toBe(0);
    seki.rig[key] = was;
    pressCloth(seki.rig, retargetOf(seki.rig), 1);
    expect(pressed(seki), key).toBe(1);
  }
  scene.leave(seki);
});

it("only she has no skin under her trousers; the others' bodies are read off their own", async () => {
  for (const [i, who] of ["seki", "mei", "hana", "ume", "tetsu", "kaito", "kurosawa"].entries()) {
    const d = await scene.dressed(who, 10 + i);
    const { meshes } = (scene.stage.views as unknown as { models: CharacterModels }).models.of(d.rig)!.model;
    expect(clad(meshes, meshes.filter((m) => toonSourceOf(m)?.source.part === "skin")), who).toBe(who === "seki");
    scene.leave(d);
  }
});

it("cloth is a skirt's from half of its weight on the skirt's bones, not by a touch of it", () => {
  const { scene: on } = scene.stage;
  const clothWith = (share: number): boolean => {
    const cloth = new MeshClass(`cloth-${share}`, on);
    const data = new VertexData();
    data.positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    data.indices = [0, 1, 2];
    data.matricesIndices = [0, 1, 2].flatMap(() => [0, 1, 0, 0]);
    data.matricesWeights = [0, 1, 2].flatMap(() => [share, 1 - share, 0, 0]);
    data.applyToMesh(cloth);
    cloth.skeleton = new Skeleton("bones", "bones", on);
    for (const name of ["J_Sec_L_Skirt", "J_Bip_C_Hips"]) new Bone(name, cloth.skeleton);
    const bare = clad([cloth], []);
    cloth.skeleton.dispose();
    cloth.dispose();
    return bare;
  };
  expect([0.45, 0.55].map(clothWith)).toEqual([true, false]);
});
