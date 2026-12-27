import { describe, expect, it } from "vitest";
import { startStagger } from "../src/renderer/characters";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { DT, type Figure, type Held, figure, went } from "./stance-rig";

/*
 * Hit again while still staggered, behind a low cover or not: the second stagger began from upright, and the head
 * went 58 cm in a frame, a foot half as far (G-2074, G-2075). A hit still throws the figure back.
 */

const JUMP = 0.15;
const hit = (f: Figure, seconds: number): void => {
  startStagger(f.rig, seconds);
  f.rig.flinch = 1;
};
/** A gunner or a wounded man crouched behind a cover (`cover`), hit at 0 and again `again` frames after. */
const twice = (held: Held, hurt: number, crouch: number, cover: "low" | "high" | null, again: number, idle: number, seconds: number) => {
  const f = figure("man", idle, held, 0.5, crouch);
  f.rig.hurt = hurt;
  f.rig.cover = cover ? { amount: 1, lateral: 0, low: cover === "low" } : null;
  const frame = (): void => f.frame(0, stepCover(f.rig, crouch, DT), {});
  for (let k = 0; k < 50; k++) frame();
  hit(f, seconds);
  return { f, seen: went(f, again + 45, (k) => {
    if (k === again) hit(f, seconds);
    frame();
  }) };
};

describe("hit again in a stagger (G-2074, G-2075)", () => {
  it.each([["pistol", 0], ["rifle", 0], ["nothing", 1], ["pistol", 1], ["fists", 0]] as const)("%s, hurt %s: neither the head nor a foot jumps, whenever the second hit comes", (held, hurt) => {
    for (const [crouch, cover] of [[1, "low"], [1, null], [0, null], [0, "high"]] as const)
      for (const again of [4, 9, 16, 24])
        for (const [idle, seconds] of [[0, 0.45], [2, 0.8]] as const)
          for (const [k, w] of twice(held, hurt, crouch, cover, again, idle, seconds).seen.entries())
            expect(Math.max(w.head, w.arms, w.legs), `crouch ${crouch}, cover ${cover}, again after ${again}, idle ${idle}, frame ${k}`).toBeLessThan(JUMP);
  });

  it("each hit is still seen: the head goes back at once, at least 5 cm in a frame within a tenth of a second", () => {
    for (const [crouch, cover] of [[1, "low"], [0, null]] as const) {
      const { seen } = twice("pistol", 0, crouch, cover, 20, 0, 0.45);
      for (const from of [0, 20]) expect(Math.max(...seen.slice(from, from + 7).map((w) => w.head)), `crouch ${crouch}, hit at frame ${from}`).toBeGreaterThan(0.05);
    }
  });
});
