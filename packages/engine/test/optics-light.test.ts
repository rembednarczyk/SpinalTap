import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, it } from "vitest";
import { Scene, TransformNode } from "../src/babylon";
import { opticsLight } from "../src/renderer/optics-light";

/** A head bone with an anchor on it, and nodes for the light under the bone or one deeper. */
const head = (deep: boolean) => {
  const scene = new Scene(new NullEngine());
  const bone = new TransformNode("J_Bip_C_Head", scene);
  const [anchor, lock] = ["anchor", "lock"].map((name) => Object.assign(new TransformNode(name, scene), { parent: bone })) as [TransformNode, TransformNode];
  for (const side of ["l", "r"]) new TransformNode(`e1-optics_${side}`, scene).parent = deep ? lock : bone;
  return { scene, anchor };
};
const parents = (deep: boolean, onModel: boolean): (string | undefined)[] => {
  const { scene, anchor } = head(deep);
  return opticsLight(scene, "e1", anchor, onModel, 1).map((m) => m.parent?.name);
};

it("the light of the optics goes to the places a model has for it on its head, else beside the eyes (ADR-0132 E8s)", () => {
  expect(parents(false, true)).toEqual(["e1-optics_l", "e1-optics_r"]);
  // Not to a place on something that hangs on the head, nor on the figure of parts.
  expect(parents(true, true)).toEqual(["anchor", "anchor"]);
  expect(parents(false, false)).toEqual(["anchor", "anchor"]);
});
