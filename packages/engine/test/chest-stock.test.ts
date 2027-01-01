import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import type { BodyRoom } from "../src/renderer/body-room";
import type { ArmReach, TwoHandGrip } from "../src/renderer/two-hand-grip";
import { type GunPose, stockOut, twoHandTargets } from "../src/renderer/two-hand-hold";

/* A long gun from the hip goes round the chest it would lie in (ADR-0132 E8s), on bodies made of one distance. */

const REACH: ArmReach = { shoulderL: new Vector3(-0.14, 0, 0), shoulderR: Vector3.Zero(), upper: 0.25, fore: 0.25, palm: Vector3.Zero() };
const AT = { x: 0, y: 0 };
const GUN = { grip: AT, fist: AT, fore: { x: 0.3, y: 0 }, mag: AT, butt: AT, shouldered: true, pitch: 0, yaw: 0 } as TwoHandGrip;
/** The butt at the shoulder joint, the barrel ahead: every point of the stock at x 0. */
const POSE: GunPose = { origin: Vector3.Zero(), barrel: new Vector3(0, 0, 1), top: new Vector3(0, 1, 0) };
/** A body `of` this distance at a point aside, down and ahead. */
const body = (of: (x: number, y: number, z: number) => number, upper = 0.25): BodyRoom => ({ arm: { upper }, distance: of }) as unknown as BodyRoom;
const off = (of: (x: number, y: number, z: number) => number, upper?: number): number => stockOut(POSE, GUN, REACH, body(of, upper));

describe("how far a gun from the hip is held off the chest", () => {
  it("stays where it is 16 mm off the clothes, and not at 15", () => {
    expect(off((x) => 0.0161 + x)).toBe(0);
    expect(off((x) => 0.0151 + x)).toBeGreaterThan(0);
  });

  it("goes as far as it has to, to half a millimetre, and no further than 8 cm", () => {
    // 0.8 of the way is aside.
    expect(off((x) => x)).toBeGreaterThanOrEqual(0.02);
    expect(off((x) => x)).toBeLessThan(0.0205);
    expect(off(() => -1)).toBe(0.08);
  });

  it("looks 15 cm along the stock and under the butt to its heel, 6 cm down", () => {
    expect(off((_, __, z) => (z > 0.145 ? -1 : 1))).toBe(0.08);
    expect(off((_, __, z) => (z > 0.17 ? -1 : 1))).toBe(0);
    expect(off((_, __, z) => (z > 0.045 && z < 0.055 ? -1 : 1))).toBeGreaterThan(0);
    expect(off((_, __, z) => (z > 0.095 && z < 0.105 ? -1 : 1))).toBeGreaterThan(0);
    expect(off((_, y) => (y > 0.055 ? -1 : 1))).toBeGreaterThan(0);
    expect(off((_, y) => (y > 0.065 ? -1 : 1))).toBe(0);
  });

  it("asks a body of another size in its own measures", () => {
    // Half as big: what is 15 cm along the gun is 7.5 on it.
    expect(off((_, __, z) => (z > 0.08 ? -1 : 1), 0.125)).toBe(0);
    expect(off((_, __, z) => (z > 0.07 ? -1 : 1), 0.125)).toBe(0.08);
  });

  it("takes the gun aside, up and ahead of the bust, and back to the shoulder only late in the aim", () => {
    const at = (aim: number, room: BodyRoom | null): Vector3 => twoHandTargets(GUN, REACH, aim, 0, 0, 1, 0, null, 0, room).pose.origin;
    const inChest = body(() => -1);
    const moved = (aim: number): Vector3 => at(aim, inChest).subtract(at(aim, null));
    for (const [aim, share] of [[0, 1], [0.5, 0.9375], [0.9, 0.3439], [1, 0]] as const) {
      const by = moved(aim);
      [0.8, 0.45, 0.4].forEach((way, i) => expect(by.asArray()[i], `${aim} ${i}`).toBeCloseTo(0.08 * way * share, 6));
    }
    expect(Vector3.Distance(at(0, body(() => 1)), at(0, null))).toBe(0);
  });
});
