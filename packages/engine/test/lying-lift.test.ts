import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, it } from "vitest";
import { Scene, TransformNode } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import * as lying from "../src/renderer/clips/lying-lift";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";

it("a lying figure's lift comes on from a little over half of its standing hips down, and as Seki rises goes before she bows her head, hers alone (ADR-0132 E8s)", () => {
  const scene = new Scene(new NullEngine());
  /** How far up (mm) the figure lying `way` is put with its hips so high, as a share of where they are standing. */
  const raised = (way: lying.LyingWay, high: number, who = "heroine"): number => {
    const [body, legL] = [new TransformNode("body", scene), new TransformNode("leg", scene)];
    legL.position.y = 0.9;
    body.position.y = (high - 1) * 0.9;
    const rig = { body, legL } as unknown as CharacterRig;
    lying.wearLying(rig, who);
    const was = body.position.y;
    lying.raiseLying(rig, way);
    return (body.position.y - was) * 1000;
  };
  const whole = (way: lying.LyingWay, who = "heroine"): number => LYING_LIFTS[who]![lying.LYING_WAYS.indexOf(way)]!;
  for (const way of ["down", "knocked"] as const) expect(raised(way, 0.25), way).toBeCloseTo(whole(way), 3);
  expect(raised("down", 0.4)).toBeCloseTo(whole("down") / 2, 3);
  expect(raised("down", 0.56)).toBe(0);
  for (const way of ["woken", "knocked"] as const) {
    expect(raised(way, 0.305), way).toBeCloseTo(whole(way) / 2, 3);
    expect(raised(way, 0.35), way).toBeGreaterThan(0);
    expect(raised(way, 0.37), way).toBe(0);
    expect(raised(way, 0.4, "mori"), way).toBeCloseTo(whole(way, "mori") / 2, 3);
    expect(raised(way, 0.54, "mori"), way).toBeGreaterThan(0);
    expect(raised(way, 0.56, "mori"), way).toBe(0);
  }
});
