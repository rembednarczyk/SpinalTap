import { beforeAll, describe, expect, it } from "vitest";
import { armScene } from "./arm-scene";
import { RISES, rising } from "./skin-low";

/*
 * G-2211: getting up, woken after a takedown or after a knockdown, a figure went 34 cm into the ground with its boots and
 * hands: the clips' hips were told for the rig's own legs, not the model's, and nothing stood its feet on the ground.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

const CAST = ["seki", "tomo", "goro", "kurosawa", "genzo", "ganger", "fixer", "hana", "ume", "hina", "kaito", "sabu"] as const;

describe("the skin of one getting up is on the ground (G-2211)", () => {
  it.each(CAST.flatMap((cast) => RISES.map((way) => [cast, way] as const)))("%s, %s", async (cast, way) => {
    const { rest, all, over, jump, said } = await rising(s, cast, way);
    // Lying knocked out, before the clip has the arms, the left hand of a broad figure is in it by the thumb (`lying-skin.test.ts`).
    expect(rest, `into it, ${said}`).toBeGreaterThan(-0.05);
    expect(all, "any of it").toBeGreaterThan(-0.05);
    expect(over, "over it, standing").toBeLessThan(0.02);
    expect(jump, "the hips in a frame").toBeLessThan(0.06);
  });
});
