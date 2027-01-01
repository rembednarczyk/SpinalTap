import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { activityJoints, propsOf } from "../src/renderer/activity-poses";
import { buildCivilian } from "../src/renderer/characters";
import { activityFrame } from "../src/renderer/clips/activity-clips";

/*
 * ADR-0128 stage 3: the market's trade from the Gestures Pack Basic clips. A seller (`sell`) and a
 * shopper at the stall (`browse`) go through gestures of their own one after another, each figure in
 * its own order, not the talk's list; the far crowd stands in with a pose of its own; no prop.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);

/** The head's turn and the arms at `t`, flattened. */
const sample = (name: string, activity: "sell" | "browse" | "talk", t: number): number[] => {
  const f = activityFrame(buildCivilian(scene, materials, name), activity, t);
  expect(f, activity).not.toBeNull();
  return [...f!.head.asArray(), ...f!.arms];
};

describe("the market's trade from gestures (ADR-0128 stage 3)", () => {
  it("selling and browsing are clips of gestures, one after another, not one pose held", () => {
    for (const a of ["sell", "browse"] as const) {
      const heads = Array.from({ length: 24 }, (_, i) => sample("trader", a, i * 1.5));
      const spread = Math.max(...heads.map((h) => Math.max(...h.map((v, j) => Math.abs(v - heads[0]![j]!)))));
      expect(spread, a).toBeGreaterThan(0.05);
    }
  });

  it("each has its own gestures: a seller, a shopper and a talker of one figure move apart", () => {
    const at = (a: "sell" | "browse" | "talk") => Array.from({ length: 12 }, (_, i) => sample("stallholder", a, i * 2.3));
    expect(at("sell")).not.toEqual(at("browse"));
    expect(at("sell")).not.toEqual(at("talk"));
    expect(at("browse")).not.toEqual(at("talk"));
  });

  it("the far crowd's stand-in: the seller's hand offers, the shopper looks down at the goods; no prop", () => {
    expect(activityJoints("sell", 1).armRX ?? 0).toBeLessThan(-0.3);
    expect(activityJoints("browse", 1).headX ?? 0).toBeGreaterThan(0.1);
    expect(propsOf("sell")).toEqual([]);
    expect(propsOf("browse")).toEqual([]);
  });
});
