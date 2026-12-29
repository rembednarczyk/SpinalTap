import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CharacterModels } from "../src/renderer/character-models";
import { upperShown } from "../src/renderer/clips/upper-clips";
import { STRIDES, WALK, WHO, unarmed } from "./arm-clip-cast";
import { armScene } from "./arm-scene";
import { clothLeft } from "./cloth-left";

/* The whole cast in a walk, a run and a sprint with the gait's own torso and arms (G-2110): next to none of an arm left in the clothes. */

const scene = armScene();
beforeAll(() => scene.warm(), 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
const modelsOf = (): CharacterModels => (scene.stage.views as unknown as { models: CharacterModels }).models;
/** One of each file, the children and the long skirts are looked at in every frame of a stride, who else wears the same in every fourth. */
const WHOLE: ReadonlySet<string> = new Set(["seki", "kaito", "kurosawa", "mori", "mei", "hina", "hana", "ume", "sachiko", "kiku", "setsuko"]);
/** How far an arm may still be in clothes that have given way (m): 18 mm in Sachiko's, 17 in Kurosawa's trousers, 11 and less in the others'. */
const LEFT = 0.02;
/** Hana's wide skirt is thrown ahead of the hand by its springs, by 65 mm in a frame of these: one to three frames of a stride. */
const HEM: Readonly<Record<string, number>> = { hana: 0.07 };

describe("the cast by the gait's clip", () => {
  // Those looked at in every frame have a case of their own for each gait: all three in one take over half a test's time in CI.
  const GAITS = WHO.flatMap((who) =>
    WHOLE.has(who) ? STRIDES.map((gait) => ({ who, at: `at ${gait[0]} m/s`, gaits: [gait] })) : [{ who, at: "in every gait", gaits: [...STRIDES] }],
  );
  it.each(GAITS)("$who $at: the clothes give way to the arms", async ({ who, gaits }) => {
    const d = await unarmed(scene, who);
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
});
