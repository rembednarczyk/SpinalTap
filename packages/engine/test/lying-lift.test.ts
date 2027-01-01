import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, it } from "vitest";
import { Scene, TransformNode } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import * as lying from "../src/renderer/clips/lying-lift";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";

it("a lying figure's lift comes on from a little over half of her standing hips down, and as she rises goes before she bows her head (ADR-0132 E8s)", () => {
  const scene = new Scene(new NullEngine());
  /** How far up (mm) the figure lying `way` is put with its hips so high, as a share of where they are standing. */
  const raised = (way: lying.LyingWay, high: number): number => {
    const [body, legL] = [new TransformNode("body", scene), new TransformNode("leg", scene)];
    legL.position.y = 0.9;
    body.position.y = (high - 1) * 0.9;
    const rig = { body, legL } as unknown as CharacterRig;
    lying.wearLying(rig, "heroine");
    const was = body.position.y;
    lying.raiseLying(rig, way);
    return (body.position.y - was) * 1000;
  };
  const whole = (way: lying.LyingWay): number => LYING_LIFTS.heroine![lying.LYING_WAYS.indexOf(way)]!;
  for (const way of ["down", "knocked"] as const) expect(raised(way, 0.25), way).toBeCloseTo(whole(way), 3);
  expect(raised("down", 0.4)).toBeCloseTo(whole("down") / 2, 3);
  expect(raised("down", 0.56)).toBe(0);
  expect(raised("knocked", 0.305)).toBeCloseTo(whole("knocked") / 2, 3);
  expect(raised("knocked", 0.37)).toBe(0);
});
