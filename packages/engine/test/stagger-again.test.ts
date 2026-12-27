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

  it.each(["nothing", "pistol", "baton"] as const)("%s: nor does a hit weaker than the first, that ends sooner than it would have", (held) => {
    for (const [crouch, cover] of [[1, "low"], [1, null], [0, null], [0, "high"]] as const)
      for (const [first, second] of [[0.8, 0.3], [0.6, 0.45], [0.45, 0.2]] as const)
        for (const again of [4, 8, 14]) {
          const f = figure("man", 0, held, 0.5, crouch);
          f.rig.cover = cover ? { amount: 1, lateral: 0, low: cover === "low" } : null;
          for (let k = 0; k < 40; k++) f.frame(0, stepCover(f.rig, crouch, DT), {});
          const seen = went(f, 45, (k) => {
            if (k === 0 || k === again) hit(f, k === 0 ? first : second);
            f.frame(0, stepCover(f.rig, crouch, DT), {});
          });
          for (const [k, w] of seen.entries()) expect(Math.max(w.head, w.arms, w.legs), `${first} s, ${second} s after ${again}, crouch ${crouch}, cover ${cover}, frame ${k}`).toBeLessThan(JUMP);
        }
  });

  it.each(["nothing", "baton"] as const)("%s: hit on the way down behind a low cover no joint jumps", (held) => {
    for (const when of [5, 7, 9]) {
      const f = figure("man", 0, held, 0.8);
      let down = 0;
      const seen = went(f, 40, (k) => {
        f.rig.cover = { amount: Math.min(1, (k * DT) / 0.4), lateral: 0, low: true };
        down = Math.min(1, down + DT / 0.22);
        if (k === when) hit(f, 0.3);
        f.frame(0, stepCover(f.rig, down, DT));
      });
      for (const [k, w] of seen.entries()) expect(Math.max(w.head, w.arms, w.legs), `hit after ${when}, frame ${k}`).toBeLessThan(JUMP);
    }
  });

  it("a gunner on his knee is thrown out of it from where he is: hardly at all in the first frame", () => {
    for (const idle of [0, 2]) {
      const f = figure("man", idle, "pistol", 1.4, 1);
      hit(f, 0.3);
      const seen = went(f, 6, () => f.frame(0, 1));
      expect(seen[0]!.head, `idle ${idle}`).toBeLessThan(0.02);
      expect(Math.max(...seen.map((w) => w.head)), `idle ${idle}`).toBeGreaterThan(0.1);
    }
  });

  it("each hit is still seen: the head goes back at once, at least 5 cm in a frame within a tenth of a second", () => {
    for (const [crouch, cover] of [[1, "low"], [0, null]] as const) {
      const { seen } = twice("pistol", 0, crouch, cover, 20, 0, 0.45);
      for (const from of [0, 20]) expect(Math.max(...seen.slice(from, from + 7).map((w) => w.head)), `crouch ${crouch}, hit at frame ${from}`).toBeGreaterThan(0.05);
    }
  });
});
