import { describe, expect, it } from "vitest";
import { type BarrierKind, type StreetPropItem, barrierVariant } from "../../../packages/core/src";
import { lampsBesideLowWalls, lampsInLowWalls, lampsOnMonuments } from "./lamp-walls";

/**
 * The glitch scan's check `lamp-in-low-wall` (G-1122) on a wall along x from -4 to 4 m: a lamp
 * 0.2 m off its line where the wall gives way round it (the castle steps' candelabra before the
 * fix), the same lamp on the ground by an unbroken wall, a lamp on the crown, and the cases it
 * leaves alone: a fence, a wall of 1.5 m, a lamp 2 m off, a wall lantern, a wall cut away for
 * metres either side.
 */
const lamp = (prop: StreetPropItem["prop"], x: number, y: number, z: number): StreetPropItem => ({ prop, x, y, z, yaw: 0, variant: 0 });
const piece = (kind: BarrierKind, from: number, to: number, height = 1): StreetPropItem => ({
  prop: "barrier",
  x: (from + to) / 2,
  y: 0,
  z: 0,
  yaw: Math.PI / 2,
  variant: barrierVariant({ kind, length: to - from, height, rise: 0, material: "plain" }),
});
const wall = (kind: BarrierKind, height = 1) => ({ kind, height, line: [-4, 4].map((x) => ({ x, z: 0 })) });

describe("lamp-in-low-wall (G-1122)", () => {
  it("finds the low wall broken at a lamp on its line, and a lamp standing in it, not one on its crown", () => {
    const broken = lampsInLowWalls([lamp("lamp-candelabra", 0, 0, 0.2)], [wall("wall")], [piece("wall", -4, -0.8), piece("wall", 0.8, 4)]);
    expect(broken.map((f) => f.at)).toEqual(["0.0,0.2"]);
    expect(broken[0]!.what).toContain("broken");
    const inside = lampsInLowWalls([lamp("lamp-pastoral", 0, 0, 0.2)], [wall("retaining-wall")], [piece("retaining-wall", -4, 4)]);
    expect(inside.map((f) => f.what)).toEqual(["lamp-pastoral: its foot -1.00 m off the low wall's crown"]);
    expect(lampsInLowWalls([lamp("lamp-pastoral", 0, 1, 0)], [wall("wall")], [piece("wall", -4, 0.1), piece("wall", 0.1, 4)])).toEqual([]);
  });

  it("leaves a fence, a high wall, a lamp off the line, a wall lantern and a wall cut away for metres alone", () => {
    const gap = [piece("wall", -4, -0.8), piece("wall", 0.8, 4)];
    expect(lampsInLowWalls([lamp("lamp-road", 0, 0, 0.2)], [wall("fence", 1.6)], [piece("fence", -4, -0.8, 1.6), piece("fence", 0.8, 4, 1.6)])).toEqual([]);
    expect(lampsInLowWalls([lamp("lamp-park", 0, 0, 0.2)], [wall("wall", 1.5)], [piece("wall", -4, -0.8, 1.5), piece("wall", 0.8, 4, 1.5)])).toEqual([]);
    expect(lampsInLowWalls([lamp("lamp-park", 0, 0, 2)], [wall("wall")], gap)).toEqual([]);
    expect(lampsInLowWalls([lamp("lamp-wall-lantern", 0, 0, 0.2)], [wall("wall")], gap)).toEqual([]);
    expect(lampsInLowWalls([lamp("lamp-park", 0, 0, 0.2)], [wall("wall")], [piece("wall", -4, -2.5), piece("wall", 2.5, 4)])).toEqual([]);
  });
});

describe("lamp-near-low-wall (G-1122)", () => {
  it("finds a lamp just out of the rule's reach by a low wall, not one in reach, far off, by a fence or a high wall", () => {
    // A pastoral's post is 0.2 m in radius: out of reach past 0.25 + 0.15 + 0.2 = 0.6 m off the axis.
    expect(lampsBesideLowWalls([lamp("lamp-pastoral", 0, 0, 0.65)], [wall("wall")]).map((f) => f.what)).toEqual(["lamp-pastoral: 0.65 m off a low wall's axis, by it, not on it"]);
    expect(lampsBesideLowWalls([lamp("lamp-pastoral", 0, 0, 0.5)], [wall("wall")])).toEqual([]);
    expect(lampsBesideLowWalls([lamp("lamp-pastoral", 0, 0, 1.2)], [wall("wall")])).toEqual([]);
    expect(lampsBesideLowWalls([lamp("lamp-pastoral", 0, 0, 0.65)], [wall("fence", 1.6)])).toEqual([]);
    expect(lampsBesideLowWalls([lamp("lamp-pastoral", 0, 0, 0.65)], [wall("wall", 2)])).toEqual([]);
    expect(lampsBesideLowWalls([lamp("lamp-wall-lantern", 0, 0, 0.65)], [wall("wall")])).toEqual([]);
  });
});

describe("lamp-on-monument-wall (G-1122)", () => {
  const ruins = new Set(["w-ruin"]);
  it("finds a lamp on the crown of a low city wall and of a ruin's foundations, not of a garden wall", () => {
    expect(lampsOnMonuments([lamp("lamp-park", 0, 1, 0)], [wall("city-wall")], [piece("city-wall", -4, 4)], ruins).map((f) => f.what)).toEqual(["lamp-park: on a monument's wall"]);
    const ruin = { ...wall("wall", 0.5), id: "w-ruin" };
    expect(lampsOnMonuments([lamp("lamp-pastoral", 0, 0.5, 0)], [ruin], [piece("wall", -4, 4, 0.5)], ruins).map((f) => f.at)).toEqual(["0.0,0.0"]);
    expect(lampsOnMonuments([lamp("lamp-pastoral", 0, 0.5, 0)], [{ ...ruin, id: "w-garden" }], [piece("wall", -4, 4, 0.5)], ruins)).toEqual([]);
  });

  it("leaves a lamp beside a monument's wall, and a wall lantern on it, alone", () => {
    const ruin = { ...wall("wall", 0.5), id: "w-ruin" };
    expect(lampsOnMonuments([lamp("lamp-pastoral", 0, 0, 0.8)], [ruin], [piece("wall", -4, 4, 0.5)], ruins)).toEqual([]);
    expect(lampsOnMonuments([lamp("lamp-pastoral", 0, 0, 0)], [ruin], [piece("wall", -4, 4, 0.5)], ruins)).toEqual([]);
    expect(lampsOnMonuments([lamp("lamp-wall-lantern", 0, 2, 0)], [wall("city-wall", 2)], [piece("city-wall", -4, 4, 2)], ruins)).toEqual([]);
  });
});
