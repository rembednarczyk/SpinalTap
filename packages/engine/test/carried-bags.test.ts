import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, it } from "vitest";
import { Scene, TransformNode } from "../src/babylon";
import { hasBag, leaveBag, takeBag } from "../src/renderer/carried-bags";
import { hangBag } from "../src/renderer/carried-load";
import type { CharacterRig } from "../src/renderer/character-rig";

/* Whose right hand is taken by a bag: a gait asks it before it swings the arms (`arms-free.ts`). */

const scene = new Scene(new NullEngine());
const node = (name: string): TransformNode => new TransformNode(name, scene);

it("a hand is free once its own bag is let go of, not another's", () => {
  const rig = {} as CharacterRig;
  const [bag, other] = [node("bag"), node("other")];
  takeBag(rig, bag);
  leaveBag(rig, other);
  expect(hasBag(rig)).toBe(true);
  leaveBag(rig, bag);
  expect(hasBag(rig)).toBe(false);
});

it("a bag no longer drawn leaves the hand free", () => {
  const rig = {} as CharacterRig;
  const bag = node("gone");
  takeBag(rig, bag);
  bag.dispose();
  hangBag(rig);
  expect(hasBag(rig)).toBe(false);
});
