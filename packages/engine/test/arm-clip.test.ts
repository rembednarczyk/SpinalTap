import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import type { CharacterModels } from "../src/renderer/character-models";
import type { CharacterRig } from "../src/renderer/characters";
import { upperShown } from "../src/renderer/clips/upper-clips";
import { toonSourceOf } from "../src/renderer/model-library";
import { ArmClearance } from "./arm-clearance";
import { type Doing, ROLES, armScene, worldOf } from "./arm-scene";
import { clothLeft } from "./cloth-left";
import { GAME } from "./finger-measure";

/*
 * The whole cast in a walk, a run and a sprint with the gait's own torso and arms (G-2110): no hand in the body but for a known fault of three, next to none
 * left in the clothes, and no jump on the way from one gait to another. The arms a clip does not have are told in the other `arm-*` tests.
 */

const scene = armScene();
beforeAll(() => scene.warm(), 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
const modelsOf = (): CharacterModels => (scene.stage.views as unknown as { models: CharacterModels }).models;
/** The passers-by come from the same files as the cast. */
const WHO = ["seki", ...Object.keys(GAME.cast!), ...ROLES];
const [WALK, RUN, SPRINT] = [1.4, 3.5, 5.5];
/** Each gait and its stride in frames of 1/30 s. */
const STRIDES = [[WALK, 34], [RUN, 22], [SPRINT, 20]] as const;
const FRAME = 1 / 60;
/**
 * A known fault: in a walk these three put a hand into the skin for a few sixtieths of a second of a stride, this deep (m). Their rig is a man's as
 * built, so `fitUpper` tells their arms by the men's clip; it tells the others' by the women's, which keeps a man's arms further out.
 */
const INTO: Readonly<Record<string, number>> = { ganger: 0.0033, fixer: 0.0058, ripperdoc: 0.0055 };
/** One of each file, the children and the long skirts are looked at in every frame of a stride, who else wears the same in every fourth. */
const WHOLE: ReadonlySet<string> = new Set(["seki", "kaito", "kurosawa", "mori", "mei", "hina", "hana", "ume", "sachiko", "kiku", "setsuko"]);
/** How far an arm may still be in clothes that have given way (m): 18 mm in Sachiko's, 17 in Kurosawa's trousers, 11 and less in the others'. */
const LEFT = 0.02;
/** Hana's wide skirt is thrown ahead of the hand by its springs, by 65 mm in a frame of these: one to three frames of a stride. */
const HEM: Readonly<Record<string, number>> = { hana: 0.07 };

const unarmed = async (who: string) => {
  const d = await scene.dressed(who);
  setWeaponDrawn(d.rig, false, true);
  return d;
};

describe("the cast by the gait's clip", () => {
  it.each(WHO)("%s: no hand is in the body in any sixtieth of a second of a stride", async (who) => {
    const d = await unarmed(who);
    const skin = ArmClearance.of(d.meshes.filter((m) => toonSourceOf(m)?.source.part === "skin"), d.bones[0].wrist.name.replace("J_Bip_L_Hand", ""));
    const [walk, ...faster] = STRIDES.map(([speed, stride]) => {
      scene.go(d, { speed }, 33);
      let deepest = 0;
      for (let i = 0; i < 2 * stride; i++) {
        scene.go(d, { speed, dt: FRAME }, 1);
        deepest = Math.max(deepest, ...skin.read().hand.map((hand) => hand.depth));
      }
      return deepest;
    }) as [number, number, number];
    expect(faster).toEqual([0, 0]);
    const known = INTO[who];
    if (known === undefined) expect(walk).toBe(0);
    else {
      // Within a millimetre: neither worse nor mended with its line left here.
      expect(Math.abs(walk - known)).toBeLessThan(0.001);
    }
    scene.leave(d);
  });

  // Those looked at in every frame have a case of their own for each gait: all three in one take over half a test's time in CI.
  const GAITS = WHO.flatMap((who) =>
    WHOLE.has(who) ? STRIDES.map((gait) => ({ who, at: `at ${gait[0]} m/s`, gaits: [gait] })) : [{ who, at: "in every gait", gaits: [...STRIDES] }],
  );
  it.each(GAITS)("$who $at: the clothes give way to the arms", async ({ who, gaits }) => {
    const d = await unarmed(who);
    const { model, worn } = modelsOf().of(d.rig)!;
    const cloth = [...model.meshes, ...worn.meshes].filter((m) => m.isEnabled());
    let caught = 0;
    for (const [speed, stride] of gaits) {
      scene.go(d, { speed }, 33);
      expect(upperShown(d.rig), `${speed} m/s`).toBe(1);
      // The hem is on the hand's way in one or two frames of a stride.
      for (let i = 0; i < stride; i++) {
        scene.go(d, { speed }, 1);
        if (i % (WHOLE.has(who) ? 1 : 4) > 0) continue;
        const at = `${speed} m/s, frame ${i}`;
        // Trousers and the end of a top give way no more than the legs leave room.
        const { left, points, into } = clothLeft(cloth);
        expect(left, `${at}, into ${into}`).toBeLessThan(HEM[who] ?? LEFT);
        expect(points, `${at}, into ${into}`).toBeLessThanOrEqual(6);
        if (left > LEFT) caught++;
      }
    }
    // Hana's hem is caught in a walk only.
    expect(caught).toBeLessThanOrEqual(who in HEM && gaits[0]![0] === WALK ? 3 : 0);
    scene.leave(d);
  });

  it.each(WHO)("%s: no wrist goes 15 cm in a sixtieth of a second and no head 8 between any two gaits", async (who) => {
    const d = await unarmed(who);
    let chest = d.bones[0].shoulder as TransformNode;
    while (!/C_UpperChest$/.test(chest.name)) chest = chest.parent as TransformNode;
    const head = (chest.getDescendants(false) as TransformNode[]).find((n) => /C_Head$/.test(n.name))!;
    const inRig = (n: TransformNode): Vector3 => Vector3.TransformCoordinates(worldOf(n), d.rig.root.getWorldMatrix().clone().invert());
    const [wrists, joints] = [d.bones.map((b) => b.wrist), [d.bones[0].wrist, d.bones[1].wrist, head]];
    scene.go(d, {}, 30);
    let was = joints.map(inRig);
    for (const [from, speed] of [[0, WALK], [WALK, 0], [0, RUN], [RUN, WALK], [WALK, SPRINT], [SPRINT, RUN], [RUN, 0], [0, SPRINT], [SPRINT, 0]] as const)
      for (let i = 0; i < 25; i++) {
        scene.go(d, { speed, dt: FRAME }, 1);
        const now = joints.map(inRig);
        now.forEach((p, k) => expect(Vector3.Distance(p, was[k]!), `${k < wrists.length ? "wrist" : "head"}, ${from} to ${speed} m/s, frame ${i}`).toBeLessThan(k < wrists.length ? 0.15 : 0.08));
        was = now;
      }
    scene.leave(d);
  });
});

describe("the clip's arms, by what the figure does", () => {
  /** How far the arms are the clip's after a second of it. */
  const shown = async (doing: Doing, change: Partial<Record<keyof CharacterRig, unknown>> = {}): Promise<number> => {
    const d = await unarmed("mei");
    Object.assign(d.rig, change);
    scene.go(d, doing, 45);
    const is = upperShown(d.rig);
    scene.leave(d);
    return is;
  };
  it("are there ahead and aside, and not backwards, standing, crouched, hurt or with a gun out: those keep the arms they had", async () => {
    expect(await shown({ speed: WALK })).toBeCloseTo(1, 6);
    expect(await shown({ speed: WALK, way: [1, 0] })).toBeCloseTo(1, 6);
    expect(await shown({ speed: WALK, way: [0, -1] })).toBe(0);
    expect(await shown({})).toBe(0);
    expect(await shown({ speed: WALK, with: { hurt: 1 } })).toBe(0);
    expect(await shown({ speed: WALK, with: { crouch: 1 } as never })).toBe(0);
    expect(await shown({ speed: WALK }, { handsBusy: true })).toBe(0);
  });

  it("come back from a drawn gun and go to it with no jump", async () => {
    const d = await unarmed("kaito");
    const inRig = (n: TransformNode): Vector3 => Vector3.TransformCoordinates(worldOf(n), d.rig.root.getWorldMatrix().clone().invert());
    scene.go(d, { speed: WALK }, 45);
    let was = d.bones.map((b) => inRig(b.wrist));
    for (const busy of [true, false])
      for (let i = 0; i < 40; i++) {
        d.rig.handsBusy = busy;
        scene.go(d, { speed: WALK, dt: FRAME }, 1);
        const now = d.bones.map((b) => inRig(b.wrist));
        now.forEach((p, k) => expect(Vector3.Distance(p, was[k]!), `${busy}, frame ${i}`).toBeLessThan(0.15));
        was = now;
        if (i === 39) expect(upperShown(d.rig)).toBe(busy ? 0 : 1);
      }
    scene.leave(d);
  });

  it("goes with one killed in a run in a quarter of a second: he falls with a straight back", async () => {
    const d = await scene.dressed("kurosawa");
    scene.go(d, { speed: RUN }, 60);
    const turned = (): number => 2 * Math.acos(Math.min(1, Math.abs(d.rig.chest!.rotationQuaternion!.w)));
    expect([turned() > 0.1, upperShown(d.rig)]).toEqual([true, 1]);
    const dead = { with: { unconscious: true, dead: true } } as unknown as Doing;
    scene.go(d, dead, 5);
    expect(turned()).toBeGreaterThan(0.01);
    scene.go(d, dead, 4);
    expect([turned() < 1e-3, upperShown(d.rig)]).toEqual([true, 0]);
    scene.leave(d);
  });
});
