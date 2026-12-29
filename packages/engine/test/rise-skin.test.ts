import { beforeAll, describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import type { BodyFrame } from "../src/renderer/clips/body-sample";
import { legsOnGround } from "../src/renderer/clips/death-feet";
import { bodyAt } from "../src/renderer/clips/lay-frame";
import { solesOf, wearSoles } from "../src/renderer/soles";
import { toesUp, turnToes } from "../src/renderer/toes-up";
import { armScene } from "./arm-scene";
import { RISES, rising } from "./skin-low";
import { figure } from "./stance-rig";

/*
 * G-2211: getting up, woken after a takedown or after a knockdown, a figure went 34 cm into the ground with its boots and
 * hands: the clips' hips were told for the rig's own legs, not the model's, and nothing stood its feet on the ground.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

const CAST = ["seki", "tomo", "goro", "kurosawa", "genzo", "ganger", "fixer", "hana", "ume", "hina", "kaito", "sabu"] as const;

describe("the skin of one getting up is on the ground (G-2211)", () => {
  it.each(CAST.flatMap((cast) => RISES.map((way) => [cast, way] as const)))("%s, %s", async (cast, way) => {
    const { rest, all, over, jump, hang, reel, said } = await rising(s, cast, way);
    // Lying knocked out, before the clip has the arms, the left hand of a broad figure is in it by the thumb (`lying-skin.test.ts`).
    expect(rest, `into it, ${said}`).toBeGreaterThan(-0.05);
    expect(all, "any of it").toBeGreaterThan(-0.05);
    expect(hang, "over it, staggering back before it falls").toBeLessThan(0.02);
    expect(reel, "the hips in a frame as its feet come down").toBeLessThan(0.04);
    expect(over, "over it, standing").toBeLessThan(0.02);
    expect(jump, "the hips in a frame").toBeLessThan(0.06);
  });
});

describe("where a clip puts the body (G-2211)", () => {
  const lain = (chest: Quaternion, x: number, y: number, z: number) => ({ chest, hips: new Vector3(x, y, z) }) as BodyFrame;
  /** Dressed in a model whose hips are `more` higher than the rig's. */
  const tall = (more: number) => {
    const { rig } = figure("man", 0, "nothing", 0.1);
    const { feet, wide } = solesOf(rig);
    wearSoles(rig, { feet: feet.map((f) => ({ ...f, hip: f.hip.add(new Vector3(0, more, 0)) })) as [typeof feet[0], typeof feet[1]], wide });
    return rig;
  };

  it("carries it along the ground by the figure's legs, 0.86 m to 0.92 m of standing hips", () => {
    const rig = tall(0);
    const leg = (0.86 * rig.legL.position.y) / 0.92;
    const at = bodyAt(rig, lain(Quaternion.Identity(), 0.5, 0, -0.25));
    expect(at.x).toBeCloseTo(0.5 * leg, 6);
    expect(at.y).toBeCloseTo(0, 6);
    expect(at.z).toBeCloseTo(-0.25 * leg, 6);
  });

  it.each([0, 0.3])("on its back the hips of a model %s m longer in the leg are over the same place, as high as any", (more) => {
    const rig = tall(more);
    const stand = rig.legL.position.y;
    const back = Quaternion.RotationAxis(Vector3.Right(), -Math.PI / 2);
    // As deep as the clips lie: 0.81 m under standing hips of 0.92.
    const at = bodyAt(rig, lain(back, 0, -0.81 / 0.86, 0));
    expect(at.y).toBeCloseTo(0.11, 6);
    expect(at.z).toBeCloseTo(stand, 6);
  });

  it("the feet go over from how they were turned as far as the clip has the figure", () => {
    const { rig } = figure("man", 0, "nothing", 0.1);
    const turned = (w: number): number => {
      turnToes(rig, -0.8, -0.8);
      legsOnGround(rig, w);
      return toesUp(rig)[0];
    };
    const [none, half, all] = [turned(0), turned(0.5), turned(1)];
    expect(none).toBeCloseTo(-0.8, 6);
    expect(all).toBeGreaterThan(-0.3);
    expect(half).toBeGreaterThan(none + 0.2);
    expect(half).toBeLessThan(all - 0.2);
  });
});
