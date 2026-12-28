import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { setWeaponDrawn } from "../src/renderer/characters";
import { CAST, armScene, worldOf } from "./arm-scene";
import { ownArms } from "./own-arms";

/*
 * G-2104 (the user, 25.12: "the hands are too far from the body"): a free arm hangs by the body as far out as it
 * needs at that place of the stride, and no further. Before, its angle was one for the whole walk and the hands
 * passed 4 to 9 cm off the clothes on average.
 */

/** In the clothes by no more than this (m): nothing, but for the reading's own error; standing they may lie on a trouser leg. */
const [IN, TOUCH] = [0.0005, 0.004];
/** Off the clothes on average (m). */
const MEAN = 0.031;
/** Standing, Ume's stoop has her hands before her long skirt, not beside it. */
const STOOP = 0.075;
/** At the farthest place of a stride (m): the swing takes the hand past the front of narrow trousers, 7 cm off them. */
const farthest = (cast: string): number => (["tetsu", "kaito", "kurosawa"].includes(cast) ? 0.07 : 0.06);
/**
 * How far out from straight down an upper arm may hang standing (degrees, seen from the front). Some 10 where the
 * clothes let it. The stand puts the weight on the right leg, and the left, out to the side, pushes the skirt
 * and the hoodie out under the left hand.
 */
const OUT: Readonly<Record<string, readonly [number, number]>> = { seki: [25, 11], mei: [26, 11], hina: [26, 11], hana: [27, 13], ume: [19, 9], tetsu: [16, 4], kaito: [16, 4], kurosawa: [25, 8] };

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

const figure = async (cast: string) => {
  const d = await scene.dressed(cast);
  if (cast === "seki") setWeaponDrawn(d.rig, false, true);
  return ownArms(d);
};

describe("a free arm hangs by the body (G-2104)", () => {
  it.each(CAST)("%s walking: both hands out of the clothes, 3 cm off them on average and never far", async (cast) => {
    const d = await figure(cast);
    scene.go(d, { speed: 1.4 }, 120);
    const seen = scene.watch(d, { speed: 1.4 }, 40, 2);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(IN);
      expect(seen.mean[side]).toBeLessThan(MEAN);
      expect(seen.far[side]).toBeLessThan(farthest(cast));
    }
    scene.leave(d);
  });

  it.each(CAST)("%s standing: both hands by the clothes, the upper arms down", async (cast) => {
    const d = await figure(cast);
    scene.go(d, {}, 60);
    const seen = scene.watch(d, {}, 100, 10);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(TOUCH);
      expect(seen.mean[side]).toBeLessThan(cast === "ume" ? STOOP : MEAN + 0.002);
      expect(seen.out[side]).toBeLessThan(OUT[cast]![side]);
      // Never over the hip, across the body.
      expect(seen.out[side]).toBeGreaterThan(-1);
    }
    scene.leave(d);
  });

  it.each(["seki", "kurosawa"].flatMap((cast) => [3.5, 5.95].map((speed) => [cast, speed] as const)))("%s at a run of %d m/s: the elbows stay by the body, and in a sprint a hand comes forward no further out than its elbow (G-2095)", async (cast, speed) => {
    const d = await figure(cast);
    scene.go(d, { speed }, 60);
    const seen = scene.watch(d, { speed }, 24, 2);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(IN);
      if (speed < 5) continue;
      const { hand, elbow, ahead } = seen.front[side];
      expect(ahead).toBeGreaterThan(0.1);
      expect(hand).toBeLessThan(elbow);
      // Forward, not across the chest.
      expect(hand).toBeGreaterThan(0.05);
    }
    scene.leave(d);
  });

  // The sleeve's room goes with the speed: gone later, only at a sprint, the forearms were 2 and 4 mm in his clothes.
  it("tetsu breaking into a run, 2.5 m/s: the forearms stay on his clothes", async () => {
    const d = await figure("tetsu");
    scene.go(d, { speed: 2.5 }, 60);
    const seen = scene.watch(d, { speed: 2.5 }, 48, 1);
    for (const side of [0, 1] as const) expect(seen.fore[side], seen.into[side]).toBeLessThan(0.0015);
    scene.leave(d);
  });

  // Her speed goes from nothing to a walk within a frame; the hand before the hip went back 7 to 8 cm with it.
  it.each(["seki", "hana"])("%s setting off: no hand jumps back from before the hip, and it is there again when she stands", async (cast) => {
    const d = await figure(cast);
    const ahead = (): number[] => d.bones.map(({ shoulder, wrist }) => worldOf(wrist).z - worldOf(shoulder).z);
    scene.go(d, {}, 60);
    const stand = ahead();
    const seen = scene.watch(d, { speed: 1.4 }, 8, 8);
    for (const side of [0, 1] as const) expect(seen.jump[side]).toBeLessThan(0.03);
    scene.go(d, {}, 60);
    for (const [side, z] of ahead().entries()) expect(Math.abs(z - stand[side]!)).toBeLessThan(0.02);
    scene.leave(d);
  });

  // Wherever in the stride: how far a wrist has to come depends on it. On main 80, 76 and 113 mm in a frame.
  it.each([["seki", 0.076], ["hana", 0.072], ["kaito", 0.108]] as const)("%s stopping: no wrist goes over %d m in a frame", async (who, most) => {
    const d = await scene.dressed(who);
    for (let k = 0; k < 14; k++) {
      scene.go(d, {}, 45);
      scene.go(d, { speed: 1.4 }, 60 + k * 3);
      for (const jump of scene.watch(d, {}, 25, 25).jump) expect(jump).toBeLessThan(most);
    }
    scene.leave(d);
  });

  // Out of the way of a thigh in one frame, the wrist went 87 to 110 mm hurt, and 205 in a sprint, 56 more than the swing itself.
  it.each([["tetsu", 1.4, 1, 0.075], ["hana", 1.4, 1, 0.06], ["hana", 3.5, 0, 0.075], ["kurosawa", 5.95, 0, 0.165]] as const)("%s at %d m/s, hurt %d: no wrist goes over %d m in a frame", async (cast, speed, hurt, most) => {
    const d = await figure(cast);
    const doing = { speed, with: { hurt } };
    scene.go(d, doing, 60);
    const seen = scene.watch(d, doing, 72, 3);
    for (const side of [0, 1] as const) {
      expect(seen.jump[side]).toBeLessThan(most);
      // Nor does it hang there out of the way for good.
      if (hurt) expect(seen.mean[side]).toBeLessThan(0.095);
    }
    scene.leave(d);
  });
});
