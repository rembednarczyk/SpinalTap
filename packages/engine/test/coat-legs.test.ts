import { describe, expect, it } from "vitest";
import { HELD } from "../src/renderer/sheet-file";
import { SheetLegs } from "../src/renderer/sheet-legs";
import { FLAPS, PLACES } from "./coat-figure";

/** What a coat's flap knows of the legs that an apron does not (ADR-0132 E3f): a seat under him, one thigh raised alone, a calf thicker for the picture than for the cloth. */

const BONES = Object.keys(PLACES);
const DOWN = [0, -1, 0];
/** The left flap's legs, his thighs raised so far that they stand `own` and `other` square to the hips (0 hanging, 1 level), and the seat found. */
const legsAt = (own: number, other: number): SheetLegs => {
  const flap = FLAPS[0];
  const legs = new SheetLegs(flap, flap.legs.map((l) => [BONES.indexOf(l.bone), BONES.indexOf(l.over)] as const), BONES.length);
  BONES.forEach((name, b) => {
    const bend = name.includes("_L_") ? own : name.includes("_R_") ? other : 0;
    const [c, s] = [1 - bend, Math.sqrt(1 - (1 - bend) ** 2)];
    legs.bones.set([1, 0, 0, 0, c, s, 0, -s, c, ...PLACES[name]!], b * 12);
  });
  legs.place();
  legs.sit(DOWN);
  return legs;
};
/** The height of the seat, and the hips' middle ahead and behind. */
const SEAT = PLACES.J_Bip_L_UpperLeg![1] - FLAPS[0].loose!.seat;
const HIPS = PLACES.J_Bip_L_UpperLeg![2];

/** Millimetres by which a point `deep` under the seat and `behind` the thighs' joints (m) is taken up and ahead in a pass. */
const carried = (legs: SheetLegs, deep: number, behind: number): { up: number; ahead: number; faster: number } => {
  const side = 6 * 3;
  const points = new Float64Array(side * 2);
  // The second chain is the tail; its third point hangs.
  const i = side + HELD * 3;
  for (let p = 0; p < points.length; p += 3) points.set([0, SEAT - deep, HIPS + behind], p);
  const before = Float64Array.from(points);
  const was = Float64Array.from(points);
  legs.carry(points, before, side, side);
  // Neither the chains before the tail nor what the belt holds goes.
  for (let p = 0; p < points.length; p++) if (p < i) expect(points[p]).toBe(was[p]);
  const by = (n: number): number => Math.round((points[i + n]! - was[i + n]!) * 1e5) / 100;
  return { up: by(1), ahead: 0 - by(2), faster: Math.round(Math.hypot(...[0, 1, 2].map((k) => points[i + k]! - was[i + k]! - before[i + k]! + was[i + k]!)) * 1e6) };
};

describe("the seat under the tail of a coat", () => {
  it("is there from the moment both thighs are raised past 0.45, and whole at 0.8", () => {
    expect(legsAt(0.44, 0.44).seated).toBe(0);
    expect(legsAt(0.46, 0.46).seated).toBeCloseTo(0.01 / 0.35, 2);
    expect(legsAt(0.79, 0.79).seated).toBeCloseTo(0.34 / 0.35, 2);
    expect(legsAt(0.81, 0.81).seated).toBe(1);
    // The lower of the two says how much he sits.
    expect(legsAt(1, 0.625).seated).toBeCloseTo(0.5, 2);
    expect(legsAt(1, 0.3).seated).toBe(0);
  });

  it("takes up what is under it by 2 cm a pass at most, and forward twice as fast until it is under the thighs' joints", () => {
    const legs = legsAt(1, 1);
    expect(carried(legs, 0.05, 0.2)).toEqual({ up: 20, ahead: 40, faster: 0 });
    expect(carried(legs, 0.021, 0.2)).toEqual({ up: 20, ahead: 40, faster: 0 });
    expect(carried(legs, 0.01, 0.2)).toEqual({ up: 10, ahead: 20, faster: 0 });
    expect(carried(legs, 0.05, 0.039)).toMatchObject({ ahead: 39 });
    expect(carried(legs, 0.05, 0.041)).toMatchObject({ ahead: 40 });
    expect(carried(legs, 0.05, -0.05)).toMatchObject({ up: 20, ahead: 0 });
    expect(carried(legs, -0.001, 0.2)).toMatchObject({ up: 0, ahead: 0 });
  });

  it("rises from a quarter of a metre under its place while he sits down", () => {
    const half = legsAt(0.625, 0.625);
    expect(carried(half, 0.124, 0.2)).toMatchObject({ up: 0, ahead: 0 });
    expect(carried(half, 0.127, 0.2).up).toBeCloseTo(1, 0);
    expect(carried(half, 0.2, 0.2).up).toBeCloseTo(10, 1);
  });

  it("is none for an apron nor for one who stands", () => {
    expect(carried(legsAt(0.2, 0.2), 0.05, 0.2)).toEqual({ up: 0, ahead: 0, faster: 0 });
    const { loose: _, ...apron } = FLAPS[0];
    const legs = new SheetLegs(apron, apron.legs.map((l) => [BONES.indexOf(l.bone), BONES.indexOf(l.over)] as const), BONES.length);
    legs.bones.set(legsAt(1, 1).bones);
    legs.place();
    legs.sit(DOWN);
    expect(legs.seated).toBe(0);
  });

  it("lets the thighs' cones have the tail from 4 cm over it on, and wholly from 8", () => {
    const legs = legsAt(1, 1);
    const over = (high: number): number => legs.over(0, SEAT + high, HIPS);
    expect(over(0.039)).toBe(0);
    expect(over(0.041)).toBeCloseTo(0.025, 6);
    expect(over(0.06)).toBeCloseTo(0.5, 6);
    expect(over(0.079)).toBeCloseTo(0.975, 6);
    expect(over(0.081)).toBe(1);
  });
});

describe("a thigh raised alone", () => {
  it("carries the flap from 0.7 on and wholly from 0.95, on its own side only, and not on a seat", () => {
    expect(legsAt(0.69, 0).alone()).toBe(0);
    expect(legsAt(0.71, 0).alone()).toBeGreaterThan(0);
    expect(legsAt(0.825, 0).alone()).toBeCloseTo(0.5, 2);
    expect(legsAt(0.94, 0).alone()).toBeLessThan(1);
    expect(legsAt(0.96, 0).alone()).toBe(1);
    expect(legsAt(0, 1).alone()).toBe(0);
    expect(legsAt(1, 1).alone()).toBe(0);
    expect(legsAt(1, 0.625).alone()).toBeCloseTo(0.5, 2);
  });
});

it("a bent shin is as thick for the picture as he has it and thinner for the cloth, a straight one the same", () => {
  const flap = FLAPS[0];
  const shin = flap.legs.findIndex((l) => l.bone === "J_Bip_L_LowerLeg");
  /** Millimetres from the middle of the shin at its upper end to where it ends, sideways. */
  const thick = (bend: number, whole?: number): number => {
    const legs = new SheetLegs(flap, flap.legs.map(() => [1, 0] as const), 2);
    const [c, s] = [1 - bend, Math.sqrt(1 - (1 - bend) ** 2)];
    legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
    legs.place();
    expect(legs.shins).toContain(shin);
    return Array.from({ length: 200 }, (_, mm) => mm).filter((mm) => legs.pushOut(shin, -mm / 1000, 0, 0, new Float64Array(3), whole)).at(-1)!;
  };
  const calf = flap.loose!.calf!;
  // Bent square 32 mm of 105 and the 18 of its room; hanging both are the same.
  expect(thick(0, calf)).toBe(thick(0));
  expect(thick(1)).toBe(49);
  expect(thick(1, calf)).toBe(123);
});
