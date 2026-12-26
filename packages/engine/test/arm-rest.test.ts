import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { type Doing, armScene } from "./arm-scene";

/*
 * Hands that rest on the thighs, seated and hurt, and the way there and back (G-2097): over the whole of a clip, as
 * its worst is a few frames long, and no wrist jumps in it.
 */

const [HAND, FORE] = [0.005, 0.0055];
const HURT: Doing = { with: { hurt: 1 } };

const scene = armScene();
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

describe("hurt, standing, the whole of its clip", () => {
  /** The frames of the clip each id gets: two bend to the knees, one stands calm. */
  const CLIPS = { 1: 181, 7: 153, 2: 280 } as const;
  /** The most a wrist goes in a frame (m): on main 58, 110 and 13 mm. */
  const JUMP = { 1: 0.045, 7: 0.075, 2: 0.03 } as const;
  /** Deeper than that without an ugly pose, for a frame or a few, hand and forearm: at the deepest bend the hoodie's sleeve in its own front and Ume's hand by her knee (main: 31 mm for 11 frames), hers in the skirt as she comes up. */
  const BUT: Readonly<Record<string, readonly [number, number]>> = { "kurosawa 1": [HAND, 0.034], "kurosawa 7": [HAND, 0.034], "ume 1": [0.022, 0.012], "hana 7": [HAND, 0.045], "mei 7": [HAND, 0.014] };
  it.each([
    ["kaito", 1], ["kurosawa", 1], ["tetsu", 1], ["hana", 1], ["seki", 1], ["ume", 1],
    ["kaito", 7], ["kurosawa", 7], ["tetsu", 7], ["hana", 7], ["mei", 7],
    ["kaito", 2], ["hana", 2],
  ] as const)("%s, id %d: no hand in the body, no wrist jumps", async (who, id) => {
    const d = await scene.dressed(who, id);
    scene.go(d, HURT, 30);
    const seen = scene.watch(d, HURT, CLIPS[id], id === 2 ? 14 : 4);
    for (const side of [0, 1] as const) {
      const [hand, fore] = BUT[`${who} ${id}`] ?? [HAND, FORE];
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
      expect(seen.jump[side]).toBeLessThan(who === "ume" ? 0.06 : JUMP[id]);
    }
    scene.leave(d);
  });

  it.each(["kaito", "kurosawa", "tetsu"])("%s: in trousers both hands lie on the thighs and hold the body up", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, HURT, 30);
    const seen = scene.watch(d, HURT, CLIPS[1], 6);
    // 6 and 9 cm off them on main, the right one in the air.
    for (const mean of seen.mean) expect(mean).toBeLessThan(0.028);
    scene.leave(d);
  });
});

describe("seated", () => {
  /** How far off the thighs a hand is at most (m): on the cloth of trousers, over a stiff skirt, over bare thighs. On main 9 to 12 cm, in the air. */
  it.each([["kaito", 0.012], ["kurosawa", 0.014], ["tetsu", 0.016], ["hana", 0.034], ["mei", 0.042], ["seki", 0.055]] as const)("%s: both hands lie on the thighs", async (who, off) => {
    const d = await scene.dressed(who);
    const sit: Doing = { activity: "sit" };
    scene.go(d, sit, 45);
    const seen = scene.watch(d, sit, 20, 5);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(FORE);
      expect(seen.far[side]).toBeLessThan(off);
    }
    scene.leave(d);
  });

  // Left behind on the way up the hands went 11 cm in a frame; on main 98 mm hers, 46 the others'. Hana's come through her stiff skirt for two frames (main: 72 mm, for six).
  it.each([["seki", 0.115, HAND, FORE], ["hana", 0.09, 0.036, 0.045], ["kaito", 0.07, HAND, FORE], ["tetsu", 0.08, HAND, FORE], ["kurosawa", 0.095, HAND, 0.026]] as const)("%s getting up: the hands come along", async (who, jump, hand, fore) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "sit" }, 60);
    const seen = scene.watch(d, {}, 20, 1);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
      expect(seen.jump[side]).toBeLessThan(jump);
    }
    scene.leave(d);
  });
});

describe("smoking", () => {
  // The left hand dropped from the hip where the clip starts over, 10 to 12 cm in a frame.
  it.each(["mei", "kaito", "hana"])("%s: no wrist jumps where the clip starts over", async (who) => {
    const d = await scene.dressed(who);
    const smoke: Doing = { activity: "smoke" };
    scene.go(d, smoke, 20);
    let most = 0;
    // Past its seam wherever this id starts, once round.
    for (const jump of scene.watch(d, smoke, 330, 330).jump) most = Math.max(most, jump);
    expect(most).toBeLessThan(0.05);
    scene.leave(d);
  });
});
