import { beforeAll, describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { CAST, armScene, worldOf } from "./arm-scene";

/*
 * The game's cast in their models, a child to an old woman, stopped from a run and from a sprint 30 times a second
 * (G-2070): the ankles and the head of the model go no faster than 9 m/s, 15 cm in a frame at 60.
 */

const MOST = 0.3;
const scene = armScene();
beforeAll(scene.warm, 20_000);

describe("the cast comes to a stand in steps (G-2070)", () => {
  it.each(CAST)("%s: neither ankle jumps, from a run or a sprint, whichever foot is up", async (cast) => {
    const d = await scene.dressed(cast);
    const at = (): Vector3[] => {
      const nodes = d.legs.map((leg) => leg[2]!);
      return [...nodes, d.rig.head].map((n) => {
        const world = worldOf(n);
        return Vector3.TransformCoordinates(world, d.rig.root.getWorldMatrix().clone().invert());
      });
    };
    const most = [0, 0, 0];
    for (const [speed, frames] of [[5, 30], [5, 37], [6.6, 34], [6.6, 41]] as const) {
      scene.go(d, { speed }, frames);
      let was = at();
      for (let k = 0; k < 14; k++) {
        scene.go(d, {}, 1);
        const now = at();
        now.forEach((p, i) => (most[i] = Math.max(most[i]!, Vector3.Distance(p, was[i]!))));
        was = now;
      }
    }
    scene.leave(d);
    for (const [i, part] of ["the left ankle", "the right ankle", "the head"].entries()) expect(most[i], part).toBeLessThan(MOST);
    // It went a stride's way in it all the same.
    for (const i of [0, 1]) expect(most[i]).toBeGreaterThan(0.1);
  });
});
