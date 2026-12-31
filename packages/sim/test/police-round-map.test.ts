import { describe, expect, it } from "vitest";
import { lanePath } from "../src/world/police-lanes";
import { goRound } from "../src/world/police-round";
import type { overIsClear } from "../src/world/police-solids";
import { carOn } from "./police-corner-scene";
import { way } from "./police-way-scene";

/*
 * A unit on a call goes round somebody on its way only where the map has nothing standing (G-2234): it read the ones on its way, not the lamp by
 * Szkolna's corner it went round them into.
 */

const NORTH = lanePath(Array.from({ length: 61 }, (_, k): [number, number] => [4000, 4000 + k]), Array(61).fill(12));
/** One step long enough to go as far aside as it does (s). */
const STEP = 2.4;
/** Somebody `lat` m right of its way 5.7 m before its middle: as far aside as it goes for them from `aside`, held up by them `held` s, the map clear where `clear` says so. */
const target = (lat: number, clear: ((over: number, from: number, to: number) => boolean) | null, aside = 0, held = 3): number => {
  const st = { aside, blocked: held - STEP };
  const map: typeof overIsClear = (_path, along, ahead, over) => clear!(over, along - 20, along + ahead - 20);
  goRound(st, carOn(NORTH, 20, 0), NORTH, 20, [{ x: 4000 + lat, z: 4025.7, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true }], STEP, clear && map);
  return st.aside;
};

describe("round somebody on its way by what the map has there (G-2234)", () => {
  it("away from them, else on their other side, else nearer to them, else not at all", () => {
    // Its half width, theirs and 0.9 m.
    expect([target(-0.2, null), target(-0.2, () => true)]).toEqual([expect.closeTo(2.12, 6), expect.closeTo(2.12, 6)]);
    expect(target(-0.2, (over) => over < 2)).toBeCloseTo(-2.52, 6);
    expect([target(0.2, () => true), target(0.2, (over) => over > -2)]).toEqual([expect.closeTo(-2.12, 6), expect.closeTo(2.52, 6)]);
    // Never farther than 2.8 m on the other side: 0.6 m left to them there.
    expect(target(-0.5, (over) => over < 1.5)).toBeCloseTo(-2.52, 6);
    expect(target(-0.47, (over) => over < 1.5)).toBeCloseTo(-2.79, 6);
    // 0.6 m left to them, on the same side first.
    expect(target(-0.2, (over) => Math.abs(over) < 1.95)).toBeCloseTo(1.82, 6);
    expect(target(-0.2, (over) => over > -2.3 && over < 1.75)).toBeCloseTo(-2.22, 6);
    expect(target(-0.2, (over) => Math.abs(over) < 1.75)).toBe(0);
    // The map read each 0.1 m aside: at 2.2 m for 2.16 m.
    expect(target(-0.16, (over) => over < 2.17)).toBeCloseTo(-2.48, 6);
    // On the hunt as ever.
    expect(target(-0.2, null)).toBeCloseTo(2.12, 6);
  });

  it("aside already it keeps that side, and its place where there is no more room", () => {
    expect(target(-0.2, (over) => over < 1.75, 1)).toBe(1);
    expect(target(-0.2, () => true, 1)).toBeCloseTo(2.12, 6);
  });

  it("held up 10 s with no place free there it goes round them all the same, as on the hunt; else where the map has it free", () => {
    const none = (): boolean => false;
    expect([9.9, 10.1].map((held) => target(-0.2, none, 0, held))).toEqual([0, expect.closeTo(2.12, 6)]);
    expect([9.9, 10.1].map((held) => target(-0.2, none, 1, held))).toEqual([1, expect.closeTo(2.12, 6)]);
    expect(target(0.2, none, 0, 10.1)).toBeCloseTo(-2.12, 6);
    // Never farther than 2.8 m.
    expect(target(-1, none, 0, 10.1)).toBeCloseTo(1.32, 6);
    expect(target(0.9, none, 1.9, 10.1)).toBeCloseTo(2.8, 6);
    expect(target(-0.2, (over) => over < 2, 0, 10.1)).toBeCloseTo(-2.52, 6);
  });

  it("till its tail is past them, not farther on", () => {
    // Past them 8.3 m on.
    const post = (at: number) => (over: number, from: number, to: number): boolean => over < 2.05 || to <= at || from > at;
    expect([8.2, 8.4].map((at) => target(-0.2, post(at)) > 0)).toEqual([false, true]);
  });

  it("back into its lane past them it drives off only with the map clear a metre further out for 30 m, at 2 m/s till then; on the hunt as ever", () => {
    const grafa = way(190);
    const most = (aside: number, at: number, clear: typeof overIsClear | null): number => goRound({ aside, blocked: 0 }, carOn(grafa, at, 5, aside), grafa, at, [], 1 / 60, clear);
    // A straight of it with the carriageway wide enough to its left.
    const at = Array.from({ length: Math.floor(grafa.length) - 60 }, (_, s) => s).find((s) => most(-1.5, s, null) === Infinity)!;
    const post = (over: number, s: number): typeof overIsClear => (_path, along, ahead, c) => c > over || along + ahead < s || along > s;
    expect([-2.55, -2.45].map((over) => most(-1.5, at, post(over, at + 20)))).toEqual([Infinity, 2]);
    expect([29.5, 30.5].map((ahead) => most(-1.5, at, post(-2, at + ahead)))).toEqual([2, Infinity]);
    // Nor one behind it, on from its way's start.
    const on = Array.from({ length: 30 }, (_, k) => at + 15 + k).find((s) => most(-1.5, s, null) === Infinity)!;
    expect([on - 1, on + 1].map((s) => most(-1.5, on, post(-2, s)))).toEqual([Infinity, 2]);
    // In its lane nothing holds it.
    expect(most(0, at, () => false)).toBe(Infinity);
  });
});
