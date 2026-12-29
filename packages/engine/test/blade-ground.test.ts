import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { footUnder, treadGround } from "../src/renderer/clips/ground";
import { legLengths, solesOf, wearSoles, withBlade } from "../src/renderer/soles";
import { ankles, at, figure, joints, shoes } from "./stance-rig";

/* A figure with a blade in place of one foot (body mods, `noga-ploza`), under way: the blade comes down to the ground, a figure with two boots stays as its clips have it. */

/** Where the blade touches: 6 cm ahead of the ankle, 9 cm long. */
const CONTACT = [0.015, 0.105] as const;
const jointsOf = (rig: ReturnType<typeof walker>): number[] =>
  [rig.body, rig.legL, rig.legR, rig.kneeL, rig.kneeR].flatMap((n) => {
    n.computeWorldMatrix(true);
    return [...n.getWorldMatrix().asArray()];
  });
/** A man with both legs `lean` behind him and his knees bent (radians), the lower foot `over` the ground. */
const walker = (lean: number, over: number, knees = 0.4) => {
  const { rig } = figure("man", 0, "nothing", 0.1);
  for (const n of [rig.body, rig.legL, rig.legR, rig.kneeL, rig.kneeR]) {
    n.rotationQuaternion = null;
    n.rotation.setAll(0);
  }
  rig.body.position.setAll(0);
  for (const leg of [rig.legL, rig.legR]) leg.rotation.x = lean - knees;
  for (const knee of [rig.kneeL, rig.kneeR]) knee.rotation.x = knees;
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

  it("bent knees straighten for it and the hips stay; at the end of its reach the blade is within a millimetre of the ground", () => {
    const rig = walker(0.5, 0.08, 0.9);
    wearBlade(rig);
    const hips = rig.body.position.y;
    treadGround(rig, 1, 1);
    expect(hips - rig.body.position.y).toBeLessThan(0.002);
    expect(Math.abs(blade(rig))).toBeLessThan(0.001);
  });

  it.each([[0.4, 0.8, 0.08, 0.02, 0.03], [0.05, -0.9, 0.05, 0.079, 0.081]])("knees bent %s, the leg %s behind: the hips give way for a leg too short, 8 cm at the most", (knees, lean, over, least, most) => {
    const rig = walker(lean, over, knees);
    wearBlade(rig);
    const hips = rig.body.position.y;
    treadGround(rig, 1, 1);
    expect(hips - rig.body.position.y).toBeGreaterThan(least);
    expect(hips - rig.body.position.y).toBeLessThan(most);
  });

  it.each([[0.04, 0.035, 0.045], [0.13, -0.001, 0.001]])("in a run a boot %s m up comes down to the ground from 4.5 cm, and one swung over 12 cm goes on", (over, least, most) => {
    const rig = walker(0, over, 0.9);
    wearBlade(rig);
    const [, was] = ankles(rig);
    treadGround(rig, 1, 1);
    expect(was.y - ankles(rig)[1].y).toBeGreaterThan(least);
    expect(was.y - ankles(rig)[1].y).toBeLessThan(most);
  });

  it.each([[0.05, 0.018, 0.021], [0.17, 0.005, 0.02], [0.21, -0.001, 0.001]])("walking, a blade %s m up comes down where the boot in its place would be, less the higher it swings, not at all over 16 cm", (over, least, most) => {
    const rig = walker(0.3, over, 0.9);
    wearBlade(rig);
    const was = blade(rig);
    treadGround(rig, 0, 1);
    expect(was - blade(rig)).toBeGreaterThan(least);
    expect(was - blade(rig)).toBeLessThan(most);
  });

  // The boot 14 cm over the ground, and 43 cm.
  it.each([[1.25, -0.05, 0.05], [1.6, 0.95, 1.05]])("the hips give way 5 cm for the blade: the other foot, its leg folded %s rad each way, stays as it was low over the ground and goes down with them high over it", (folded, least, most) => {
    const rig = walker(-0.9, 0.02, 0.05);
    rig.legR.rotation.x = -folded;
    rig.kneeR.rotation.x = 2 * folded;
    wearBlade(rig);
    const [hips, was] = [rig.body.position.y, ankles(rig)[1].y];
    treadGround(rig, 0, 1);
    const dip = hips - rig.body.position.y;
    expect(dip).toBeGreaterThan(0.05);
    expect((was - ankles(rig)[1].y) / dip).toBeGreaterThan(least);
    expect((was - ankles(rig)[1].y) / dip).toBeLessThan(most);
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

describe("a figure with a blade walking and running on its clips", () => {
  const man = (bladed: boolean) => {
    const f = figure("man", 0, "nothing", 0.5);
    if (bladed) wearBlade(f.rig);
    return f;
  };

  it("in a run the blade is down on the ground, where the clip's boot passes 4 cm over it", () => {
    const f = man(true);
    let low = Infinity;
    for (let k = 0; k < 240; k++) {
      f.frame(5.5);
      if (k >= 60) low = Math.min(low, blade(f.rig));
    }
    expect(low).toBeLessThan(0.006);
    expect(low).toBeGreaterThan(-0.005);
  });

  /** How high the boot beside the blade passes the ground at `speed`, a share of how high it does with two boots, over `frames`. */
  const beside = (speed: number, [from, to]: readonly [number, number], over: number): number => {
    const [boots, bladed] = [man(false), man(true)];
    const shares: number[] = [];
    for (let k = 0; k < to; k++) {
      boots.frame(speed);
      bladed.frame(speed);
      const high = shoes(boots.rig)[1];
      if (k >= from && high > over && high < 0.045) shares.push(shoes(bladed.rig)[1] / high);
    }
    return shares.reduce((a, b) => a + b, 0) / shares.length;
  };
  it.each([[1.9, 0.95, 1.01], [2.6, 0.45, 0.7], [3.3, 0, 0.3]])("at %s m/s the boot beside it comes down as far as he runs", (speed, least, most) => {
    const share = beside(speed, [120, 260], 0.01);
    expect(share).toBeGreaterThan(least);
    expect(share).toBeLessThan(most);
  });

  it("starting to run it comes down over the first steps, not at once: a third of the way in a sixth of a second", () => {
    const share = beside(3.4, [9, 10], 0);
    expect(share).toBeGreaterThan(0.5);
    expect(share).toBeLessThan(0.8);
  });

  it("dying, the death has the legs: the blade moves nothing", () => {
    const [boots, bladed] = [man(false), man(false)];
    for (const f of [boots, bladed]) for (let k = 0; k < 90; k++) f.frame(3.4);
    wearBlade(bladed.rig);
    for (const f of [boots, bladed]) {
      f.rig.dying = f.rig.time;
      f.frame(3.4);
    }
    expect(joints(bladed.rig)).toEqual(joints(boots.rig));
  });
});
