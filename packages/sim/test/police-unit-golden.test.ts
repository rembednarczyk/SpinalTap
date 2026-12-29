import { beforeAll, describe, expect, it } from "vitest";
import { tenOClock } from "./police-crew-scene";
import { type Scene, TAKES, callScene, desertedScene, farScene, huntScene, noWayBackScene, pitScene, roadBlockScene, stuckScene, takeScene } from "./police-unit-scenes";

/*
 * The golden traces of Tessen's units on calls (ADR-0116, H4: the split of `police-call-system.ts` with no change of
 * behaviour). Each scene of `police-unit-scenes.ts`, traced step by step (`police-unit-trace.ts`): the
 * hash holds every field of every unit, its car, its crew and the events in their order; the stages with their steps
 * beside it say where two runs part. Recorded on main at c4d59e4e, before the split (the crew gone on its way: at 4a814778, after it), where seeds 2 and 3 agreed with it too;
 * seed 1 stays, three took three minutes of a CI shard, and the hunt on seed 2, the one run where a recalled unit is not at its way's start. A change of a rule of the police, of
 * the driving or of the lanes the scenes are on moves them: update by hand (`vitest -u`) and say in the commit which one did.
 */

const SCENES: Readonly<Record<string, (seed: number) => Scene>> = {
  "a call near her, watched on its way back": callScene,
  "a call far from her, in and out of her reach": farScene,
  "a call's unit stuck behind her back": (seed) => stuckScene(seed, false),
  "a call's unit stuck before her eyes": (seed) => stuckScene(seed, true),
  "a call with no way back from it": noWayBackScene,
  "a call's unit with its crew gone on its way": desertedScene,
  "the road block": roadBlockScene,
  "the PIT": pitScene,
  ...Object.fromEntries(TAKES.map((take) => [`a patrol taken off its beat: ${take}`, (seed: number) => takeScene(seed, take)])),
};

// A new game costs a second or two, a load a fraction: made once, before the tests' clocks start.
beforeAll(() => void tenOClock());

describe("the traces of Tessen's units on calls (ADR-0116, H4)", () => {
  for (const [name, scene] of Object.entries(SCENES))
    it(`${name} (seed 1)`, () => {
      expect(scene(1)).toMatchSnapshot();
    });

  // The longest scene, played in three cases: whole, it overran CI's 20 s on a slow runner (G-2183), and the
  // second half of two took 15.1 s with the engine's tests beside it (G-2248).
  describe.each([1, 2])("the hunt of seed %i", (seed) => {
    const hunt = huntScene(seed);
    it("brings both units to the place", () => {
      expect(hunt.next()).toEqual({ value: "engaged", done: false });
    });
    it("sends one of them on to where she is seen next, and is over for 25 s", () => {
      expect(hunt.next()).toEqual({ value: "called off", done: false });
    });
    it("goes on where she is seen next, and is called off", () => {
      let at = hunt.next();
      while (!at.done) at = hunt.next();
      expect(at.value).toMatchSnapshot();
    });
  });
});
