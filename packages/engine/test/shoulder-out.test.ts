import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { type ShoulderOut, shoulderBetween, shoulderPart } from "../src/renderer/shoulder-out";

/* ADR-0132 E14j: a shoulder that goes along with the hand goes over to another way, or to rest, by its share. */

const out = (x: number, angle: number): ShoulderOut => ({ turn: Quaternion.RotationAxis(Vector3.Up(), angle), slide: new Vector3(x, 0, 0) });
const read = (o: ShoulderOut | null): [number, number] | null => o && [o.slide.x, 2 * Math.asin(o.turn.y)];
const near = ([x, a]: [number, number]) => [expect.closeTo(x, 5), expect.closeTo(a, 5)];

describe("a shoulder between two places", () => {
  it("goes from one to the other, rest at either end", () => {
    expect(read(shoulderBetween(out(0.04, 0.8), out(0.08, 0.4), 0.25))).toEqual(near([0.05, 0.7]));
    expect(read(shoulderBetween(out(0.04, 0.8), null, 0.25))).toEqual(near([0.03, 0.6]));
    expect(read(shoulderBetween(null, out(0.04, 0.8), 0.25))).toEqual(near([0.01, 0.2]));
    expect(shoulderBetween(null, null, 0.5)).toBeNull();
  });

  it("shows so much of itself", () => {
    expect(read(shoulderPart(out(0.04, 0.8), 0.5))).toEqual(near([0.02, 0.4]));
    expect(read(shoulderPart(out(0.04, 0.8), 1))).toEqual(near([0.04, 0.8]));
  });
});
