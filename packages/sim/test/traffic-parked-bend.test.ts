import { describe, expect, it } from "vitest";
import { bodySpec } from "@seki/core";
import { roomBeforePlayerCars } from "../src/systems/traffic-player-cars";
import type { SimContext } from "../src/world/context";

/*
 * The street's traffic before one of Tessen's cars parked round a bend of its lane (G-2136): read along the lane, not straight ahead of the
 * vehicle, where it was beside the way till a few metres short of it (Grafa's bend, a patrol into a parked unit: 10.5 kJ).
 */

const H = bodySpec("tessen-hover").half;
const HALF = { l: 2.3, w: 0.9 };
const STEP = 1;
const POSE = { x: 0, z: 0, tx: 0, tz: 1 };

/** The lane's points each metre round a bend of `r` m to the right, from the vehicle on. */
const bend = (r: number, n = 40): { x: number; z: number }[] => Array.from({ length: n }, (_, k) => ({ x: r - r * Math.cos(k / r), z: r * Math.sin(k / r) }));
/** A car standing on that lane `s` m on, `side` m to its right, lined up with it. */
const parked = (r: number, s: number, side = 0, tessens = true, v = 0): object => {
  const a = s / r;
  return { position: { x: r - r * Math.cos(a) + side * Math.cos(a), y: 0, z: r * Math.sin(a) - side * Math.sin(a) }, yaw: a, ...(tessens && { police: {} }), car: { model: "tessen-hover", vel: { x: Math.sin(a) * v, y: 0, z: Math.cos(a) * v } } };
};
/** Nobody after her, or Tessen where it last saw her. */
const CALM = { level: 0, faction: null, lastKnown: null };
const HUNT = { level: 1, faction: "tessen", lastKnown: { x: 0, y: 0, z: 0 } };
const room = (c: object, r: number, points = bend(r), step = STEP, heat: object = CALM): number =>
  roomBeforePlayerCars({ world: { with: () => [c] }, state: { domain: { heat } } } as unknown as SimContext, 0, POSE, HALF, 40, 6, 2.2, 0.35, 1, { points: () => points, step });

describe("the traffic before a unit parked round a bend of its lane (G-2136)", () => {
  it("slows down for it as for one as far on along a straight lane", () => {
    const straight = room(parked(1e6, 24), 1e6);
    expect(straight).toBeLessThan(12);
    expect(room(parked(40, 24), 40)).toBeCloseTo(straight, 1);
    expect(room(parked(40, 24), 40)).toBeLessThan(Infinity);
  });

  it("follows one driving on round the bend at the speed it would on a straight lane, faster than up to one standing", () => {
    const straight = room(parked(1e6, 24, 0, true, 8), 1e6);
    expect(straight).toBeGreaterThan(room(parked(1e6, 24), 1e6) + 1.5);
    expect(room(parked(40, 24, 0, true, 8), 40)).toBeCloseTo(straight, 1);
  });

  it("reads how far on it is between the lane's points too, not at the nearest", () => {
    // A point each 4 m: 21.8 and 22.2 m on lie nearest the ones at 20 and 24 m.
    const every4 = (r: number): { x: number; z: number }[] => bend(r).filter((_, k) => k % 4 === 0);
    const at = (s: number, r: number): number => room(parked(r, s), r, every4(r), 4);
    for (const s of [21.8, 22.2]) expect(Math.abs(at(s, 40) - at(s, 1e6))).toBeLessThan(0.15);
  });

  it("stops 2.2 m short of it, bumper to bumper along the lane", () => {
    const at = (gap: number): number => room(parked(40, HALF.l + H.z + gap), 40);
    expect(at(2.1)).toBe(0);
    expect(at(2.6)).toBeGreaterThan(0);
  });

  it("drives by one standing clear of the lane, and by one past the end of its way", () => {
    expect(room(parked(40, 24, 2.6), 40)).toBe(Infinity);
    expect(room(parked(40, 24, 2.2), 40)).toBeLessThan(Infinity);
    expect(room(parked(40, 24), 40, bend(40, 20))).toBe(Infinity);
  });

  it("only one of Tessen's: hers is read straight ahead, as before", () => {
    expect(room(parked(40, 24, 0, false), 40)).toBe(Infinity);
  });

  it("not on Tessen's hunt: there it is read straight ahead, as before; on another's hunt round the bend as on a call", () => {
    const on = (r: number, heat: object): number => room(parked(r, 24), r, bend(r), STEP, heat);
    expect(on(40, HUNT)).toBe(Infinity);
    expect(on(1e6, HUNT)).toBeLessThan(12);
    expect(on(40, { ...HUNT, faction: "hebi" })).toBeCloseTo(on(40, CALM), 9);
  });

  it("only where the lane leaves the straight line by a tenth of a metre", () => {
    // Its side 0.03 m out of the straight reading's room, 0.03 m and more in the bend's: `s`² / 2r off the straight line.
    const edge = HALF.w + H.x + 0.35 + 0.03;
    const off = (d: number): number => room(parked(400 / (2 * d), 20, edge - d), 400 / (2 * d));
    expect(off(0.07)).toBe(Infinity);
    expect(off(0.13)).toBeLessThan(Infinity);
  });
});
