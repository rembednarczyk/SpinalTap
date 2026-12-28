import { beforeAll, describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { noteHit } from "../src/renderer/clips/death-clips";
import { armScene, worldOf } from "./arm-scene";
import { pressedIn } from "./dented";

/*
 * Shot as it walks, a figure's hand goes over from its swing to the fall round the thigh, not through it (G-2160):
 * Mori's right hand was up to 8 cm in his trousers for a frame or three. The other hands' tests go 30 frames a second
 * and saw 2 cm of it; a fault of one frame is told at the frame rates of the game.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

/** Moments of his walk (frames of 1/60 s in) when the right hand comes ahead past the thigh. */
const MOMENTS = [0, 5, 10];

describe("the hands of one shot as it walks (G-2160)", () => {
  it.each([30, 60, 120])("at %i frames a second they are not a centimetre in the clothes, and go no further in a frame than before", async (fps) => {
    const dt = 1 / fps;
    for (const cast of ["mori", "kaito"])
      for (const moment of MOMENTS) {
        const d = await s.dressed(cast);
        s.go(d, { speed: 1.4 }, 30);
        s.go(d, { speed: 1.4, dt: 1 / 60 }, moment);
        s.go(d, { speed: 1.4, dt }, 2);
        const { x, z } = d.rig.root.position;
        noteHit(d.rig, { x, y: 1.2, z: z + 0.3 }, false);
        let was = d.bones.map((b) => worldOf(b.wrist).clone());
        for (let k = 0; k < fps / 15; k++) {
          s.go(d, { dt, with: { unconscious: true, dead: true } }, 1);
          const at = `${cast}, ${moment} frames on, frame ${k}`;
          const { hand } = d.arms.read(pressedIn);
          expect(Math.max(hand[0].depth, hand[1].depth), at).toBeLessThan(0.01);
          const now = d.bones.map((b) => worldOf(b.wrist).clone());
          if (fps === 60) expect(Math.max(...now.map((p, i) => Vector3.Distance(p, was[i]!))), at).toBeLessThan(0.18);
          was = now;
        }
        s.leave(d);
      }
  });
});
