import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { footUnder, treadGround } from "../src/renderer/clips/ground";
import { legLengths, solesOf, wearSoles, withBlade } from "../src/renderer/soles";
import { at, figure } from "./stance-rig";

/* A figure with a blade in place of one foot (body mods, `noga-ploza`), under way: the blade comes down to the ground, a figure with two boots stays as its clips have it. */

/** Where the blade touches: 6 cm ahead of the ankle, 9 cm long. */
const CONTACT = [0.015, 0.105] as const;
const jointsOf = (rig: ReturnType<typeof walker>): number[] =>
  [rig.body, rig.legL, rig.legR, rig.kneeL, rig.kneeR].flatMap((n) => {
    n.computeWorldMatrix(true);
    return [...n.getWorldMatrix().asArray()];
  });
/** A man with both legs `lean` behind him (radians) and his knees bent, the lower foot `over` the ground. */
const walker = (lean: number, over: number) => {
  const { rig } = figure("man", 0, "nothing", 0.1);
  for (const n of [rig.body, rig.legL, rig.legR, rig.kneeL, rig.kneeR]) {
    n.rotationQuaternion = null;
    n.rotation.setAll(0);
  }
  rig.body.position.setAll(0);
  for (const leg of [rig.legL, rig.legR]) leg.rotation.x = lean - 0.4;
  for (const knee of [rig.kneeL, rig.kneeR]) knee.rotation.x = 0.4;
  rig.body.position.y += footUnder(rig) + over;
  return rig;
};
/** Puts a blade on the left shin, as `HumanoidRetarget.soles` does for a file of one. */
const wearBlade = (rig: ReturnType<typeof walker>): void => {
  const { feet: [left, right], wide } = solesOf(rig);
  const { ankle } = legLengths(rig);
  const points = Float32Array.from(CONTACT.flatMap((z) => [-0.03, -ankle, z, 0.03, -ankle, z]));
  wearSoles(rig, { feet: withBlade([{ ...left, points }, right], 0), wide });
};
/** How high the blade's lowest point is (m). */
const blade = (rig: ReturnType<typeof walker>): number => {
  const { shin, ankle } = legLengths(rig);
  return Math.min(...CONTACT.map((z) => at(rig, rig.kneeL, new Vector3(0, -shin - ankle, z)).y));
};

describe("a figure with a blade under way", () => {
  it.each([0, 1])("with two boots nothing of the legs or the hips moves, walking or in a run (%s)", (run) => {
    const rig = walker(0.5, 0.04);
    const before = jointsOf(rig);
    treadGround(rig, run, 1);
    expect(jointsOf(rig)).toEqual(before);
  });

  it.each([[0.3, 0.05], [0.5, 0.09]])("walking, the blade behind (%s rad), the ankle going up (%s m), comes down to within 2 cm of the ground, where it hung over it", (lean, up) => {
    const rig = walker(lean, up);
    wearBlade(rig);
    const hung = blade(rig);
    treadGround(rig, 0, 1);
    expect(hung).toBeGreaterThan(0.02);
    expect(blade(rig)).toBeLessThan(0.02);
    expect(blade(rig)).toBeGreaterThan(-0.005);
  });

  it("in a run it comes down from the 4 cm the clip's boots pass over the ground", () => {
    const rig = walker(0.2, 0.04);
    wearBlade(rig);
    treadGround(rig, 1, 1);
    expect(Math.abs(blade(rig))).toBeLessThan(0.02);
  });

  it.each([0, 1] as const)("the blade on side %s reaches as far as the other boot, which mirrored is the boot in its place", (side) => {
    const [left, right] = solesOf(walker(0, 0)).feet;
    const pair = [{ ...left, toe: 0.3, points: Float32Array.of(1, 2, 3) }, { ...right, toe: 0.2, heel: 0.1, points: Float32Array.of(-4, 5, 6) }] as const;
    const feet = withBlade(pair, side);
    expect([...feet[side].boot!]).toEqual(side === 0 ? [4, 5, 6] : [-1, 2, 3]);
    expect([feet[side].toe, feet[side].heel]).toEqual([pair[1 - side]!.toe, pair[1 - side]!.heel]);
    expect(feet[side].points).toBe(pair[side].points);
    expect(feet[1 - side]).toBe(pair[1 - side]);
    expect(withBlade(pair)).toEqual(pair);
  });
});
