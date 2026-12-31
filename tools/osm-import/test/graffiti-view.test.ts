import { describe, expect, it } from "vitest";
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { MASONRY_NEAR, hiddenBy, masonryBefore } from "../src/graffiti-clear.ts";
import { VIEWS, seenFrom } from "../src/graffiti-seen.ts";
import { MAIN_WAY, WAY_NEAR, seenOnWay, wayAway } from "../src/graffiti-way.ts";
import { stretch } from "./graffiti-street.ts";

/** What one sees of a wall (ADR-0143 P3i): over the houses before it, past the poles and fences, from the way of the main jobs. */

const NONE: readonly LublinChunkData[] = [];
const chunk = (o: object): LublinChunkData => ({ buildings: [], barriers: [], ...o }) as unknown as LublinChunkData;
/** A house 20 m wide from z = 12 to 14, `height` high, before a wall at z = 0 that looks along +z. */
const house = (height: number) => chunk({ buildings: [{ x: 0, z: 13, y: 0, plinth: 0, height, outline: [-10, -1, 10, -1, 10, 1, -10, 1] }] });

describe("seen over the houses before it", () => {
  const [at, n] = [{ x: 0, z: 0 }, { x: 0, z: 1 }];
  const near = { far: [10], turn: [0] };
  const over = { far: [30], turn: [0] };

  it("counts the eyes that see it, all of them where nothing is in the way", () => {
    expect([VIEWS, seenFrom(NONE)(at, n, 0, 2), seenFrom(NONE)(at, n, 0, 2, near)]).toEqual([49, 49, 1]);
  });

  it("loses those behind a house higher than their sight line, and those in it", () => {
    const see = (height: number, y: number, eyes: typeof near) => seenFrom([house(height)])(at, n, 0, y, eyes);
    expect([see(9, 2, near), see(9, 2, over)]).toEqual([1, 0]);
    // The line from 1.65 m at 30 m to 11.65 m at the wall is 7 to 8 m high over the house.
    expect([see(6.8, 11.65, over), see(8, 11.65, over)]).toEqual([1, 0]);
    expect(see(0.1, 11.65, { far: [13], turn: [0] })).toBe(0);
    expect(seenFrom([house(9)])(at, n, 0, 2)).toBeLessThan(35);
  });
});

describe("hidden by poles, trees and fences", () => {
  const item = (prop: StreetPropKind, x: number, z: number): StreetPropItem => ({ prop, x, y: 0, z, yaw: 0 }) as StreetPropItem;
  const piece = { at: { x: 0, z: 0 }, along: { x: 1, z: 0 }, n: { x: 0, z: 1 }, half: 2, bottom: 0.5, top: 2.5 };
  const hidden = (items: readonly StreetPropItem[], away = 10, turn = 0, chunks: readonly LublinChunkData[] = NONE): number => hiddenBy(items, chunks)(piece, 0, away, turn);

  it("counts the share a pole takes: more the nearer it is, none beside the view or behind the eye", () => {
    expect(hidden([])).toBe(0);
    expect(hidden([item("lamp-road", 0, 1)])).toBeCloseTo(2 / 12, 6);
    expect(hidden([item("lamp-road", 0, 8)])).toBeGreaterThan(0.3);
    expect([hidden([item("lamp-road", 3, 1)]), hidden([item("lamp-road", 0, 11)]), hidden([item("waste-bin", 0, 5)])]).toEqual([0, 0, 0]);
  });

  it("finds what stands west and south of the map's middle", () => {
    const far = { ...piece, at: { x: -100, z: -200 } };
    expect(hiddenBy([item("lamp-road", -100, -199)], NONE)(far, 0, 10, 0)).toBeCloseTo(2 / 12, 6);
  });

  it("looks from aside too", () => {
    const pole = [item("lamp-road", 3.3, 5.6)];
    expect(hidden(pole, 10, 0)).toBe(0);
    expect(hidden(pole, 10, 30)).toBeGreaterThan(0);
    expect(hidden(pole, 10, -30)).toBe(0);
  });

  it("takes a thing's height: a cabinet's foot, a tree's crown over it", () => {
    expect(hidden([item("street-cabinet", 0, 1)])).toBeGreaterThan(0.05);
    expect(hidden([item("street-cabinet", 0, 1)])).toBeLessThan(0.3);
    expect(hidden([item("tree", 0, 5)])).toBeLessThan(0.45);
  });

  it("counts a fence up to its height, across the view alone", () => {
    const fence = (height: number, line: readonly number[]) => [chunk({ barriers: [{ height, line }] })];
    expect(hidden([], 10, 0, fence(5, [-10, 5, 10, 5]))).toBe(1);
    expect(hidden([], 10, 0, fence(1.5, [-10, 5, 10, 5]))).toBeGreaterThan(0.2);
    expect(hidden([], 10, 0, fence(1.5, [-10, 5, 10, 5]))).toBeLessThan(0.8);
    // Half way from an eye 1.65 m high the sight lines to the piece's four rows are 1.2 to 1.95 m high.
    expect(hidden([], 10, 0, fence(1.5, [-10, 5, 10, 5]))).toBe(0.5);
    expect(hidden([], 10, 0, fence(5, [4, 5, 10, 5]))).toBe(0);
  });
});

describe("a masonry wall before a house's", () => {
  /** A house's wall along +x at z = 0 that looks along +z, a piece on it from 1 to 3 m, a wall of the map with its axis `off` before it. */
  const behind = (off: number, o: { kind?: string; height?: number; from?: number; to?: number; lift?: number } = {}): boolean => {
    const { kind = "wall", height = 2, from = -5, to = 10, lift = 0.5 } = o;
    return masonryBefore([chunk({ barriers: [{ id: "w1", kind, height, line: [from, off, to, off] }] })])((u) => ({ x: u, z: 0 }), 1, 3, { x: 0, z: 1 }, lift);
  };

  it("hides what is painted within 0.3 m behind it, also where its axis runs in the house; not farther off nor behind the front", () => {
    expect(MASONRY_NEAR).toBe(0.3);
    // A wall is 0.3 m thick: its near face lies 0.15 m before its axis.
    expect([-0.2, -0.1, 0, 0.3, 0.44, 0.46].map((off) => behind(off))).toEqual([false, true, true, true, true, false]);
    expect([behind(0.7, { kind: "city-wall" }), behind(0.49, { kind: "retaining-wall" }), behind(0.51, { kind: "retaining-wall" })]).toEqual([true, true, false]);
  });

  it("is of masonry, as high as the piece's foot and somewhere along the piece", () => {
    expect(["fence", "hedge", "gate", "lift-gate"].map((kind) => behind(0.1, { kind }))).toEqual([false, false, false, false]);
    expect([behind(0.1, { height: 0.49 }), behind(0.1, { height: 0.51 })]).toEqual([false, true]);
    expect([behind(0.1, { from: 3.2 }), behind(0.1, { from: 2.9 }), behind(0.1, { to: 0.8 }), behind(0.1, { to: 1.1 })]).toEqual([false, true, false, true]);
    // A thin end of a wall in the middle of the piece.
    expect(behind(0.1, { from: 2.02, to: 2.04 })).toBe(true);
    expect(masonryBefore([chunk({ barriers: undefined })])((u) => ({ x: u, z: 0 }), 1, 3, { x: 0, z: 1 }, 0.5)).toBe(false);
  });
});

describe("the way of the main jobs", () => {
  it("runs from the clinic to the castle without a hole, and is as far as its nearest stretch", () => {
    MAIN_WAY.slice(1).forEach((b, i) => expect(Math.hypot(b.x - MAIN_WAY[i]!.x, b.z - MAIN_WAY[i]!.z)).toBeLessThan(28));
    expect(wayAway({ x: 878, z: 290 })).toBeCloseTo(0, 9);
    expect(wayAway({ x: 878, z: 300 })).toBeCloseTo(10, 9);
  });

  it("sees whole what is within 45 m of it, not aslant nor behind a pole", () => {
    const wall = (z: number, patch = {}) => stretch([], "a", 860, z, 20, 4, patch);
    const r = { u: 10, width: 4, bottom: 1, top: 3 };
    expect(WAY_NEAR).toBe(45);
    expect(seenOnWay(wall(270), r)).toBeGreaterThan(5);
    const south = { front: { x: 0, z: -1 } };
    expect([seenOnWay(wall(331, south), r), seenOnWay(wall(337, south), r), seenOnWay(wall(337, south), r, 0.15, 60)].map((n) => n > 0)).toEqual([true, false, true]);
    expect(seenOnWay(wall(270, { front: { x: 0, z: -1 } }), r)).toBe(0);
    expect([seenOnWay(wall(270, { hidden: () => 0.14 }), r) > 0, seenOnWay(wall(270, { hidden: () => 0.16 }), r)]).toEqual([true, 0]);
    expect(seenOnWay(wall(270, { seen: (u: number) => (u > 11 ? 0 : 1) }), r)).toBe(0);
  });
});
