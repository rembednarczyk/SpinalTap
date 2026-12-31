import { describe, expect, it } from "vitest";
import { lanePath } from "../src/world/police-lanes";
import { goRound } from "../src/world/police-round";
import type { overIsClear } from "../src/world/police-solids";
import { carOn } from "./police-corner-scene";

/*
 * A unit on a call goes round somebody on its way only where the map has nothing standing (G-2234): it read the ones on its way, not the lamp by
 * Szkolna's corner it went round them into.
 */

const NORTH = lanePath(Array.from({ length: 61 }, (_, k): [number, number] => [4000, 4000 + k]), Array(61).fill(12));
/** Somebody `lat` m right of its way 5.7 m before its middle: as far aside as it goes for them from `aside`, the map clear where `clear` says so. */
const target = (lat: number, clear: ((over: number, from: number, to: number) => boolean) | null, aside = 0): number => {
  const st = { aside, blocked: 3 };
  const map: typeof overIsClear = (_path, along, ahead, over) => clear!(over, along - 20, along + ahead - 20);
  goRound(st, carOn(NORTH, 20, 0), NORTH, 20, [{ x: 4000 + lat, z: 4025.7, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true }], 10, clear && map);
  return st.aside;
};

describe("round somebody on its way by what the map has there (G-2234)", () => {
  it("away from them, else on their other side, else nearer to them, else not at all", () => {
    // Its half width, theirs and 0.9 m.
    expect([target(-0.2, null), target(-0.2, () => true)]).toEqual([expect.closeTo(2.12, 6), expect.closeTo(2.12, 6)]);
    expect(target(-0.2, (over) => over < 2)).toBeCloseTo(-2.52, 6);
    // Never farther than 2.8 m on the other side: 0.6 m left to them there.
    expect(target(-0.5, (over) => over < 1.5)).toBeCloseTo(-2.52, 6);
    expect(target(-0.47, (over) => over < 1.5)).toBeCloseTo(-2.79, 6);
    // 0.6 m left to them, on the same side first.
    expect(target(-0.2, (over) => Math.abs(over) < 1.95)).toBeCloseTo(1.82, 6);
    expect(target(-0.2, (over) => over > -2.3 && over < 1.75)).toBeCloseTo(-2.22, 6);
    expect(target(-0.2, (over) => Math.abs(over) < 1.75)).toBe(0);
    // On the hunt as ever.
    expect(target(-0.2, null)).toBeCloseTo(2.12, 6);
  });

  it("aside already it keeps that side, and its place where there is no more room", () => {
    expect(target(-0.2, (over) => over < 1.75, 1)).toBe(1);
    expect(target(-0.2, () => true, 1)).toBeCloseTo(2.12, 6);
  });

  it("till its tail is past them, and on its way back into its lane as it nears it", () => {
    // Past them 8.3 m on; there on it is 0.1 m nearer to its line each third of a metre.
    const post = (at: number, edge: number) => (over: number, from: number, to: number): boolean => over < edge || to <= at || from > at;
    expect([8.2, 8.4].map((at) => target(-0.2, post(at, 2.05)) > 0)).toEqual([false, true]);
    expect([9.2, 9.7].map((at) => target(-0.2, post(at, 1.75)) > 0)).toEqual([false, true]);
  });
});
