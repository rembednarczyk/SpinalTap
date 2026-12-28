import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import { FRAME, RUN, SPRINT, WALK, WHO, inRig, unarmed } from "./arm-clip-cast";
import { armScene } from "./arm-scene";

/* The whole cast between a stand, a walk, a run and a sprint with the gait's own torso and arms (G-2110): no jump on the way from one to another. */

const scene = armScene();
beforeAll(() => scene.warm(), 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());

describe("the cast by the gait's clip", () => {
  it.each(WHO)("%s: no wrist goes 15 cm in a sixtieth of a second and no head 8 between any two gaits", async (who) => {
    const d = await unarmed(scene, who);
    let chest = d.bones[0].shoulder as TransformNode;
    while (!/C_UpperChest$/.test(chest.name)) chest = chest.parent as TransformNode;
    const head = (chest.getDescendants(false) as TransformNode[]).find((n) => /C_Head$/.test(n.name))!;
    const [wrists, joints] = [d.bones.map((b) => b.wrist), [d.bones[0].wrist, d.bones[1].wrist, head]];
    scene.go(d, {}, 30);
    let was = joints.map((n) => inRig(d, n));
    for (const [from, speed] of [[0, WALK], [WALK, 0], [0, RUN], [RUN, WALK], [WALK, SPRINT], [SPRINT, RUN], [RUN, 0], [0, SPRINT], [SPRINT, 0]] as const)
      for (let i = 0; i < 25; i++) {
        scene.go(d, { speed, dt: FRAME }, 1);
        const now = joints.map((n) => inRig(d, n));
        now.forEach((p, k) => expect(Vector3.Distance(p, was[k]!), `${k < wrists.length ? "wrist" : "head"}, ${from} to ${speed} m/s, frame ${i}`).toBeLessThan(k < wrists.length ? 0.15 : 0.08));
        was = now;
      }
    scene.leave(d);
  });
});
