import { describe, expect, it } from "vitest";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { DT, type Held, figure, shoes, went } from "./stance-rig";

/*
 * A badly wounded man on his way behind a low cover: the way in's clip took his legs out of the stoop at once, a
 * foot 26 cm along the ground in its second frame (G-2075).
 */

const JUMP = 0.15;
/** Seconds the simulation takes to have him in cover and out of it, and down (`cover-system.ts`, `ganger-cover.ts`). */
const IN = 0.5;
const OUT = 0.4;
const DOWN = 0.3;

describe("a wounded man goes behind a cover (G-2075)", () => {
  it.each(["nothing", "pistol", "rifle", "fists", "baton"] as const)("%s: neither the head nor a leg jumps on the way in, from a stand, a walk or a run, nor on the way out", (held: Held) => {
    for (const hurt of [0.8, 1])
      for (const idle of [0, 1, 2, 3, 4])
        for (const [speed, more] of [[0, 0], [0, 12], [0, 30], [0, 84], [1.6, 0], [1.6, 12], [5, 0], [5, 20]] as const) {
          const f = figure("man", idle, held, 0.3);
          f.rig.hurt = hurt;
          for (let k = 0; k < 60 + more; k++) f.frame(speed);
          let [amount, crouch] = [0, 0];
          went(f, 80, (k) => {
            const way = k < 40 ? 1 : -1;
            amount = Math.min(1, Math.max(0, amount + (way * DT) / (way > 0 ? IN : OUT)));
            crouch = Math.min(1, Math.max(0, crouch + (way * DT) / DOWN));
            f.rig.cover = amount > 0 ? { amount, lateral: 0, low: true } : null;
            f.frame(0, stepCover(f.rig, crouch, DT));
          }, (k, w) => expect(Math.max(w.head, w.legs), `hurt ${hurt}, idle ${idle}, from ${speed} m/s after ${more} frames, frame ${k}`).toBeLessThan(JUMP));
          f.rig.root.dispose();
        }
  });
  it.each([0.3, 1])("%s of the way in, a gun goes up as fast as it is aimed (G-2120)", (amount) => {
    const f = figure("man", 0, "pistol", 0.5);
    f.rig.cover = { amount, lateral: 0, low: true };
    const frame = (aimed: number): void => f.frame(0, stepCover(f.rig, 1, DT), {}, aimed);
    for (let k = 0; k < 90; k++) frame(0);
    expect(went(f, 1, () => frame(1))[0]!.arms).toBeGreaterThan(0.6);
  });
  it("run in behind it, his feet are down within 0.15 s: the change that is under way goes on, it does not begin anew every frame", () => {
    for (const more of [12, 24]) {
      const f = figure("man", 0, "nothing", 0.3);
      for (let k = 0; k < 60 + more; k++) f.frame(5);
      for (let k = 1; k <= 9; k++) {
        f.rig.cover = { amount: (k * DT) / IN, lateral: 0, low: true };
        f.frame(0, stepCover(f.rig, (k * DT) / DOWN, DT));
      }
      expect(Math.max(...shoes(f.rig)), `after ${more} frames`).toBeLessThan(0.045);
    }
  });
});
