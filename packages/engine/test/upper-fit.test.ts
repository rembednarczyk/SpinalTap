import type { EntityId } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FreeCamera, type Mesh, MeshClass, Quaternion, Vector3, VertexBuffer } from "../src/babylon";
import { PRESETS } from "../src/npr/presets";
import { QUALITY_TIERS } from "../src/npr/quality";
import { readArmsOut } from "../src/renderer/arm-room";
import type { BodyRoom } from "../src/renderer/body-room";
import { armBoneOf, isHeadBone } from "../src/renderer/model-rig";
import type { CharacterModels } from "../src/renderer/character-models";
import { buildVest } from "../src/renderer/model-apron";
import { buildPlate } from "../src/renderer/plate-carrier";
import type { ModelVariant } from "../src/renderer/model-variant";
import { toonSourceOf } from "../src/renderer/model-library";
import { fitUpper, givesAlways, givesAt, keepOffBody, keptOff, pressCloth, readFigure, wearOver } from "../src/renderer/upper-fit";
import { startSwing } from "../src/renderer/characters";
import type { DentArm } from "../src/renderer/upper-rig";
import { EXTRA, fullShown } from "../src/renderer/clips/full-pose";
import { upperShown } from "../src/renderer/clips/upper-clips";
import { armScene } from "./arm-scene";
import { nullRenderer } from "./fixtures/null-renderer";
import { STAND, fingerStage } from "./finger-measure";

/* What a model asks of the arms of a gait's clip (G-2110): held out by one turn for its body, kept off it, and the clothes told where they are. */

const scene = armScene();
beforeAll(() => scene.warm(), 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
const modelsOf = (): CharacterModels => (scene.stage.views as unknown as { models: CharacterModels }).models;
const degrees = (v: number): number => Number(((v * 180) / Math.PI).toFixed(1));

describe("the clothes give way near the camera", () => {
  it("whole to three quarters of the reach, half way on to its end half, and not at all from there or without one", () => {
    expect([0, 11.9, 12, 14, 15, 16, 20].map((off) => givesAt(off, 16))).toEqual([1, 1, 1, 0.5, 0.25, 0, 0]);
    expect(givesAt(0, 0)).toBe(0);
  });

  it("on a computer 16 m round, on a phone nowhere", () => {
    expect([QUALITY_TIERS.low, QUALITY_TIERS.medium, QUALITY_TIERS.high].map((t) => t.dentReach)).toEqual([0, 16, 16]);
  });

  it("as the renderer was made: by its quality, and not at all when told so (`?ubranie=sztywne`)", () => {
    const reach = (options: Parameters<typeof nullRenderer>[0], quality: "low" | "medium"): number | undefined => {
      const r = nullRenderer(options, { quality });
      const { characters, stage } = r as unknown as { characters: { models: { deps: { dentReach?: number } } }; stage: { dispose(): void } };
      stage.dispose();
      return characters.models.deps.dentReach;
    };
    expect([reach({}, "medium"), reach({ clothGives: true }, "medium"), reach({ clothGives: false }, "medium"), reach({}, "low")]).toEqual([16, 16, 0, 0]);
  });

  it.each([[4, 16, 1], [14, 16, 0.5], [17, 16, 0], [4, 0, 0]] as const)("%s m off with a reach of %s: %s of the way, in the picture of the game", async (off, reach, gives) => {
    const stage = fingerStage(() => 1 as EntityId, undefined, 0, reach);
    stage.views.spawn(1 as EntityId, { kind: "npc", preset: "civilian", cast: "mei" } as never, STAND);
    await stage.ready();
    stage.scene.activeCamera = new FreeCamera("eye", new Vector3(0, 0, -off), stage.scene);
    stage.scene.activeCamera.computeWorldMatrix();
    for (let i = 0; i < 60; i++) {
      stage.views.move(1 as EntityId, { ...STAND, speed: 1.4 });
      stage.views.update(1 / 60);
    }
    const models = (stage.views as unknown as { models: CharacterModels }).models;
    const top = models.of(stage.views.rigOf(1 as EntityId)!)!.model.meshes.find((m) => toonSourceOf(m)?.source.part === "torso")!;
    const row = (name: string): number => top.skeleton!.bones.find((b) => b.name === name)!.getLocalMatrix().m[15]!;
    expect(row("dent-left")).toBeCloseTo(gives, 5);
    // The chest is turned at any distance: its light on edges does not come and go.
    expect(row("dent-right")).toBeCloseTo(1, 5);
    stage.scene.getEngine().dispose();
  });
});

describe("the arms of a figure", () => {
  /** One turn for a body: a woman's and a child's files share one, an old one's is bent, a man's is wider and has 2.2 cm of room to his trousers; Seki's own has shoulders of its own width and is read off her clothes, for it has no skin under them (ADR-0132 E8s); the collar bones and the pelvis of the grown ones go with the clip (G-2252). */
  it.each([
    ["seki", 5.7, 6.9],
    ["hina", 2.9, 5.2],
    ["ume", 6.3, -1.1],
    ["kurosawa", 1.1, -0.6],
  ] as const)("%s holds them out by %s degrees in a walk and %s in a run", async (who, walk, run) => {
    const d = await scene.dressed(who);
    const { out } = d.rig.upper!;
    expect([degrees(out.walk), degrees(out.run)]).toEqual([walk, run]);
    scene.leave(d);
  });

  it("with `?ruch=dawny` as before every bone of the clips showed (G-2252)", async () => {
    const plain = armScene(false);
    for (const [who, walk, run] of [["ume", 4, -2.9], ["kurosawa", -1.7, -2.3]] as const) {
      const d = await plain.dressed(who);
      const { out } = d.rig.upper!;
      expect([degrees(out.walk), degrees(out.run)], who).toEqual([walk, run]);
      plain.leave(d);
    }
    plain.stage.scene.getEngine().dispose();
  });

  it.each([[0.3, -0.11], [3, 0.45]])("to the body's side when it is thin, and never by more than 0.45: a build of %s, %s", async (build, out) => {
    const d = await scene.dressed("mei");
    const { model, retarget } = modelsOf().of(d.rig)!;
    const look = { figure: { stoop: 0, build }, accessories: [] } as unknown as ModelVariant;
    fitUpper(d.rig, { bare: readFigure(model.meshes)!, meshes: model.meshes, retarget, look, skirt: null, shells: [] });
    expect(d.rig.upper!.out.run).toBeCloseTo(out, 6);
    scene.leave(d);
  });

  /** How far a figure's arms are held out, dressed again with a pack or without, and how much of her clip's own collar bone shows in a walk. */
  const packed = async (on: typeof scene, who: string, pack: boolean): Promise<[walk: number, run: number, collar: number]> => {
    const d = await on.dressed(who);
    const { model, retarget } = (on.stage.views as unknown as { models: CharacterModels }).models.of(d.rig)!;
    const look = { figure: { stoop: 0, build: 1 }, accessories: pack ? [{ id: "bag" }] : [] } as unknown as ModelVariant;
    fitUpper(d.rig, { bare: readFigure(model.meshes)!, meshes: model.meshes, retarget, look, skirt: null, shells: [] });
    on.go(d, { speed: 1.4 }, 60);
    const { out } = d.rig.upper!;
    const collar = fullShown(d.rig)?.w[EXTRA.indexOf("clavicleR")] ?? 0;
    on.leave(d);
    return [degrees(out.walk) + 0, degrees(out.run) + 0, collar];
  };

  it("under a pack the straps hold the shoulders to the chest, and a running woman's arms, 5.2 degrees out as told so, are 8.6 further (G-2149)", async () => {
    expect(await packed(scene, "mei", false)).toEqual([5.2, 2.3, 1]);
    expect(await packed(scene, "mei", true)).toEqual([4.6, 13.8, 0]);
    expect(await packed(scene, "kurosawa", false)).toEqual([1.7, -1.7, 1]);
    expect(await packed(scene, "kurosawa", true)).toEqual([0, -2.9, 0]);
  });

  it("with `?ruch=dawny` a pack asks nothing of them", async () => {
    const plain = armScene(false);
    await plain.warm();
    expect(await packed(plain, "mei", true)).toEqual(await packed(plain, "mei", false));
    plain.stage.scene.getEngine().dispose();
  });

  it("are looked after in every frame of a gait, and no more once it stands", async () => {
    const d = await scene.dressed("kaito");
    expect(keptOff(d.rig)).toBeUndefined();
    scene.go(d, { speed: 3.5 }, 5);
    expect(Math.min(...keptOff(d.rig)!.gap)).toBeGreaterThan(0);
    scene.leave(d);
  });

  it("are kept out of the body: sixteen times faster out than a second, four times back", async () => {
    const d = await scene.dressed("mei");
    scene.go(d, { speed: 1.4 }, 60);
    const { rig } = d;
    const own = rig.armR.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(rig.armR.rotation.x, rig.armR.rotation.y, rig.armR.rotation.z);
    // Her hand is further off the body with the clip's own collar bones and pelvis: by 0.3 it was hardly in it.
    const INTO = 0.36;
    /** The right arm turned into the body, or as it was. */
    const lay = (into: number): void => {
      const q = Quaternion.RotationAxis(Vector3.Forward(), -into).multiply(own);
      if (rig.armR.rotationQuaternion) rig.armR.rotationQuaternion.copyFrom(q);
      else rig.armR.rotation.copyFrom(q.toEulerAngles());
    };
    const turned = (into: number, dt: number): number => (lay(into), keepOffBody(rig, dt), keptOff(rig)!.turn[1]);
    turned(0, 10);
    expect(turned(0, 10)).toBeCloseTo(0, 5);
    const whole = turned(INTO, 10);
    expect(whole).toBeGreaterThan(0.02);
    const deep = keptOff(rig)!.gap[1];
    expect(deep).toBeLessThan(-0.01);
    // Put out by it the hand is out of the body but for a rest, which the next frames take.
    lay(INTO - whole);
    keepOffBody(rig, 0);
    expect(keptOff(rig)!.gap[1]).toBeGreaterThan(deep / 2);
    turned(0, 10);
    expect(turned(INTO, 1 / 160) / whole).toBeCloseTo(0.1, 4);
    turned(INTO, 10);
    expect(turned(0, 1 / 160) / whole).toBeCloseTo(0.975, 4);
    // One who dies has his arms laid by the death.
    rig.dying = 0;
    expect(turned(INTO, 10) / whole).toBeCloseTo(0.975, 4);
    rig.dying = null;
    scene.leave(d);
  });

  it("press the clothes from the elbow to the palm, its middle 1.2 cm in and 3 cm on along the fingers", async () => {
    const d = await scene.dressed("mei");
    scene.go(d, { speed: 1.4 }, 60);
    const { rig } = d;
    const seen: { arms: readonly DentArm[]; strength: number; turned: number }[] = [];
    const told = { set: (arms: readonly [DentArm, DentArm], strength: number, turned: number) => void seen.push({ arms: arms.map((a) => ({ ...a, points: a.points.slice() })), strength, turned }) };
    rig.upper = { ...rig.upper!, cloth: { rows: told, skirt: null, fore: rig.upper!.cloth.fore, hand: rig.upper!.cloth.hand } };
    const models = modelsOf();
    const { retarget } = models.of(rig)!;
    pressCloth(rig, retarget, 0.5);
    const [{ arms, strength, turned }] = seen as [(typeof seen)[number]];
    expect([strength, turned]).toEqual([0.5, 1]);
    const { arm } = rig.upper.bare;
    for (const { points: p, hand, fore } of arms) {
      const [elbow, wrist, palm] = [0, 3, 6].map((i) => Vector3.FromArray(p, i)) as [Vector3, Vector3, Vector3];
      expect(hand).toBe(0.04);
      expect(fore).toBe(rig.upper.cloth.fore);
      expect(Vector3.Distance(elbow, wrist)).toBeCloseTo(Math.hypot(arm.fore.out, arm.fore.down, arm.fore.ahead), 3);
      expect(Vector3.Distance(wrist, palm)).toBeCloseTo(Math.hypot(0.75 * arm.hand + 0.03, 0.012), 4);
    }
    // Where the model's own wrists are.
    const torso = d.meshes.find((m) => toonSourceOf(m)?.source.part === "torso")!;
    const back = torso.computeWorldMatrix(true).clone().invert();
    d.bones.forEach((b, i) => expect(Vector3.Distance(Vector3.TransformCoordinates(b.wrist.computeWorldMatrix(true).getTranslation(), back), Vector3.FromArray(arms[i]!.points, 3))).toBeLessThan(0.012));
    // Nothing is told again to one who stands and was told so.
    seen.length = 0;
    scene.go(d, {}, 60);
    expect(upperShown(rig)).toBe(0);
    // The last it was told: no dent is left.
    expect(seen.at(-1)!.strength).toBe(0);
    seen.length = 0;
    pressCloth(rig, retarget, 1);
    expect(seen).toEqual([]);
    scene.leave(d);
  });

  it("are told of a kick, in and out of it, and of no other blow (G-2020)", async () => {
    const d = await scene.dressed("ganger");
    const { rig } = d;
    const seen: number[] = [];
    rig.upper = { ...rig.upper!, cloth: { ...rig.upper!.cloth, rows: { set: (_arms, _strength, _turned, kicked) => void seen.push(kicked ?? -1) }, skirt: null } };
    const told = (move?: "kick" | "heavy"): number[] => {
      scene.go(d, {}, 30);
      seen.length = 0;
      startSwing(rig, 1, 0.3, 0.3, move ? { move } : {});
      scene.go(d, {}, 30);
      return [...seen];
    };
    const kick = told("kick");
    // Within a tenth of a second whole, over the last 0.22 s back, and at the end told that it is over.
    expect(Math.max(...kick)).toBe(1);
    expect(kick[0]).toBeLessThan(0.5);
    expect(kick[4]).toBe(1);
    expect(kick.at(-1)).toBe(0);
    expect(kick.slice(1).every((v, i) => Math.abs(v - kick[i]!) < 0.55)).toBe(true);
    // ... and not again in every frame after it.
    expect(kick.filter((v) => v === 0)).toHaveLength(1);
    expect([Math.max(0, ...told("heavy")), Math.max(0, ...told())]).toEqual([0, 0]);
    scene.leave(d);
  });

  it("are held further out in a jacket as thick as its sleeve, and as before when it is off (G-2098)", async () => {
    const d = await scene.dressed("kaito");
    const own = d.rig.upper!;
    /** A sleeve so thick round the left forearm, on the model's skeleton. */
    const sleeve = (radius: number): Mesh => {
      const { skeleton } = d.meshes.find((m) => toonSourceOf(m)?.source.part === "torso")!;
      const [low, hand] = ["L_LowerArm", "L_Hand"].map((name) => skeleton!.bones.findIndex((b) => b.name.endsWith(name))) as [number, number];
      const [from, to] = [low, hand].map((i) => skeleton!.bones[i]!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation()) as [Vector3, Vector3];
      const along = to.subtract(from).normalize();
      const side = Vector3.Cross(along, Vector3.Forward()).normalize().scaleInPlace(radius);
      const mesh = new MeshClass("sleeve", scene.stage.scene);
      mesh.setVerticesData(VertexBuffer.PositionKind, [0.02, 0.1, 0.15].flatMap((t) => from.add(along.scale(t)).add(side).asArray()));
      mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, [0, 1, 2].flatMap(() => [low, 0, 0, 0]), false, 4);
      mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, [0, 1, 2].flatMap(() => [1, 0, 0, 0]), false, 4);
      mesh.setIndices([0, 1, 2]);
      mesh.skeleton = skeleton;
      return mesh;
    };
    const [thin, thick, thicker] = [own.cloth.fore - 0.002, own.cloth.fore + 0.01, own.cloth.fore + 0.02].map(sleeve) as [Mesh, Mesh, Mesh];
    wearOver(d.rig, [thin]);
    expect(d.rig.upper).toBe(own);
    wearOver(d.rig, [thick]);
    const once = d.rig.upper!;
    expect(givesAlways(d.rig)).toBeUndefined();
    expect(once.cloth.fore).toBeCloseTo(own.cloth.fore + 0.01, 4);
    expect(once.cloth.hand).toBeCloseTo(Math.max(0.04, own.cloth.fore + 0.01), 4);
    // A centimetre at the end of an arm of some 60 is a degree.
    expect(degrees(once.out.walk - own.out.walk)).toBeGreaterThan(0.5);
    expect(degrees(once.out.walk - own.out.walk)).toBeLessThan(2.5);
    expect(degrees(once.out.run - own.out.run)).toBeGreaterThan(0.5);
    expect(degrees(once.out.run - own.out.run)).toBeLessThan(5);
    // Another one over it is told from the file's own again.
    wearOver(d.rig, [thicker]);
    expect(d.rig.upper!.under).toBe(own);
    expect(d.rig.upper!.out.walk).toBeGreaterThan(once.out.walk);
    wearOver(d.rig, []);
    expect(d.rig.upper).toBe(own);
    for (const m of [thin, thick, thicker]) m.dispose();
    scene.leave(d);
  });

  it("press a long skirt too, in its own metres", async () => {
    const d = await scene.dressed("ume");
    const skirt = modelsOf().of(d.rig)!.worn.skirt!;
    const row = (name: string): ArrayLike<number> => skirt.skeleton!.bones.find((b) => b.name === name)!.getLocalMatrix().m;
    scene.go(d, { speed: 1.4 }, 60);
    expect([row("dent-left")[15], row("dent-right")[15]]).toEqual([expect.closeTo(1, 5), expect.closeTo(1, 5)]);
    // The wrists are where the rig's are.
    const back = d.rig.body.computeWorldMatrix(true).clone().invert();
    d.bones.forEach((b, i) => {
      const at = Vector3.TransformCoordinates(b.wrist.computeWorldMatrix(true).getTranslation(), back);
      const r = row(i === 0 ? "dent-left" : "dent-right");
      expect(Vector3.Distance(at, new Vector3(r[4], r[5], r[6]))).toBeLessThan(0.03);
    });
    scene.leave(d);
  });

  it.each(["mei", "seki"])("go back with %s's model: the rig has no chest of its own and nothing of the fit", async (who) => {
    const d = await scene.dressed(who);
    const models = modelsOf();
    const { chest } = d.rig;
    expect(chest && d.rig.upper).toBeTruthy();
    expect(givesAlways(d.rig)).toBe(who === "seki" ? d.rig.upper : undefined);
    models.release(d.rig);
    expect([d.rig.chest, d.rig.upper, givesAlways(d.rig), chest!.isDisposed()]).toEqual([undefined, undefined, undefined, true]);
    scene.leave(d);
  });
});

describe("the skin under a file's clothes", () => {
  /** The triangles of the skin drawn round the shoulders, on the back and right under the top's hem: next to none on a man in trousers (G-2238). */
  it.each([["mei", 61, 0, 50, 557], ["kaito", 24, 0, 5, 1496], ["hana", 49, 2, 433, 0]] as const)("%s has %i triangles of it left round the shoulders, %i on the back, %i at the waist, and %i of what is worn under the top", async (who, shoulders, back, waist, belt) => {
    const d = await scene.dressed(who);
    const skins = d.meshes.filter((m) => toonSourceOf(m)?.source.part === "skin");
    const joint = (name: string): Vector3 => skins[0]!.skeleton!.bones.find((b) => b.name.endsWith(name))!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
    const [arm, chest, hips] = [joint("L_UpperArm"), joint("C_UpperChest"), joint("C_Hips")];
    const left = [0, 0, 0];
    for (const m of skins) {
      const [at, ix] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getIndices()!];
      for (let i = 0; i < ix.length; i += 3) {
        const p = Vector3.FromArray(at, ix[i]! * 3);
        if (Vector3.Distance(p, new Vector3(Math.sign(p.x) * Math.abs(arm.x), arm.y, arm.z)) < 0.1) left[0]!++;
        else if (Math.abs(p.x) < 0.1 && Math.abs(p.y - chest.y) < 0.08) left[1]!++;
        else if (Math.abs(p.x) < 0.2 && Math.abs(p.y - hips.y) < 0.08) left[2]!++;
      }
    }
    const under = d.meshes.filter((m) => toonSourceOf(m)?.source.part === "legs").reduce((sum, m) => sum + m.getTotalIndices() / 3, 0);
    expect([...left, under]).toEqual([shoulders, back, waist, belt]);
    scene.leave(d);
  });
});

describe("the body a file's arms keep off", () => {
  it("is its skin where it has one under the clothes, and the clothes less 12 mm where it has none; no trouser leg is a skirt (ADR-0132 E8s)", async () => {
    const by = { armBoneOf, isHeadBone };
    const out = new Float64Array(3);
    const beside = (room: BodyRoom): number[] => [0.16, 0.2].flatMap((x) => [0.3, 0.45, 0.55].map((y) => room.distance(x, y, 0, out)));
    for (const who of ["mei", "seki"] as const) {
      const d = await scene.dressed(who);
      const parts = (of: readonly string[]) => d.meshes.filter((m) => of.includes(toonSourceOf(m)?.source.part ?? ""));
      const { room } = readFigure(d.meshes)!;
      const clothes = beside(readArmsOut(parts(["skin", "torso", "legs"]), by, true, who === "seki" ? 0.012 : 0)!.room!);
      if (who === "seki") expect(beside(room)).toEqual(clothes);
      else beside(room).forEach((off, i) => expect(off, `${who} ${i}`).toBeGreaterThan(clothes[i]! + 0.015));
      expect([room.flare, room.long], who).toEqual([0, 0]);
      scene.leave(d);
    }
  });
});

describe("the clothes of a look", () => {
  const sums = (m: Mesh): number[] => {
    const w = m.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    return Array.from({ length: w.length / 4 }, (_, v) => w[v * 4]! + w[v * 4 + 1]! + w[v * 4 + 2]! + w[v * 4 + 3]!);
  };
  it("a vest and an apron give way as the top they are cut of, a long skirt too", async () => {
    const models = modelsOf();
    for (const [who, which] of [["sachiko", "shells"], ["barman", "shells"], ["ume", "skirt"]] as const) {
      const d = await scene.dressed(who);
      const { worn } = models.of(d.rig)!;
      const cloth = which === "skirt" ? [worn.skirt!] : worn.shells;
      expect(cloth.length, who).toBeGreaterThan(0);
      for (const m of cloth) {
        const all = sums(m as Mesh);
        expect(Math.min(...all), who).toBeGreaterThanOrEqual(1.999);
        expect(Math.max(...all), who).toBeGreaterThan(2.1);
        expect(m.skeleton!.bones.slice(-2).map((b) => b.name), who).toEqual(["dent-left", "dent-right"]);
      }
      scene.leave(d);
    }
  });

  it("a plate does not: it keeps its shape", async () => {
    const d = await scene.dressed("mei");
    const own = d.meshes.filter((m) => toonSourceOf(m)?.source.part === "torso") as Mesh[];
    const body = modelsOf().of(d.rig)!.model.root;
    const shell = (make: () => Mesh | null): number[] => {
      const mesh = make()!;
      const all = sums(mesh);
      mesh.dispose();
      return all;
    };
    const [plate, vest] = [shell(() => buildPlate(scene.stage.scene, "plate", own, body)), shell(() => buildVest(scene.stage.scene, "vest", own, body, "#333333"))];
    expect([Math.min(...plate), Math.max(...plate)]).toEqual([expect.closeTo(1, 4), expect.closeTo(1, 4)]);
    expect(Math.min(...vest)).toBeGreaterThan(1.999);
    scene.leave(d);
  });

  it("a child has one pack, on its own bones, little lit on its edges, which leans with the back", async () => {
    const d = await scene.dressed("hina");
    const { worn } = modelsOf().of(d.rig)!;
    const pack = worn.pack!.mesh!;
    expect(worn.meshes.filter((m) => /-chest$/.test(m.name))).toHaveLength(0);
    expect(d.meshes.some((m) => m.skeleton === pack.skeleton)).toBe(true);
    expect(PRESETS.pack.rimStrength).toBeLessThan(PRESETS.importedCharacter.rimStrength / 2);
    const chest = pack.skeleton!.bones.find((b) => b.name.endsWith("C_UpperChest"))!.getTransformNode()!;
    const lean = (): Quaternion => chest.computeWorldMatrix(true) && chest.absoluteRotationQuaternion.clone();
    scene.go(d, {}, 30);
    const still = lean();
    scene.go(d, { speed: 5.5 }, 60);
    expect(Math.abs(Quaternion.Dot(still, lean()))).toBeLessThan(0.9995);
    scene.leave(d);
    expect(worn.pack!.mesh).toBeNull();
  });

  it("draws the whole of a pack's level, near again after far (G-2149)", async () => {
    const d = await scene.dressed("hina");
    const { scene: s } = scene.stage;
    const pack = modelsOf().of(d.rig)!.worn.pack!.mesh!;
    const was = s.activeCamera;
    const camera = new FreeCamera("eye", Vector3.Zero(), s);
    s.activeCamera = camera;
    const drawn = [3, 20, 40, 90, 3].map((metres) => {
      camera.position.set(pack.getAbsolutePosition().x + metres, 1, pack.getAbsolutePosition().z);
      camera.computeWorldMatrix();
      s.onBeforeRenderObservable.notifyObservers(s);
      expect(pack.subMeshes.map((m) => m.indexCount)).toEqual([pack.getTotalIndices()]);
      return pack.getTotalIndices();
    });
    s.activeCamera = was;
    camera.dispose();
    expect(drawn[4]).toBe(drawn[0]);
    for (const i of [1, 2, 3]) expect(drawn[i]).toBeLessThan(drawn[i - 1]!);
    scene.leave(d);
  });
});
