import { describe, expect, it } from "vitest";
import { ROOMS, ROOMS_GLSL, ROOM_LOOK } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { SHOP_KINDS, type ShopKind } from "../src/npr/toon-shops";
import { functionText, glslProgram } from "./glsl-functions";

/**
 * The fine patterns in the rooms behind the glass (ADR-0143, `?look=okna`): goods, books, folds, slats. Thinner than two
 * pixels they crawled as the eye moved, so there each is its mean, and from four pixels on it is all there.
 */

type V3 = [number, number, number];
const LIGHT: V3 = [1, 0.72, 0.42];
const glsl = glslProgram(functionText(TOON_FRAGMENT, "float hash(") + ROOMS_GLSL, [ROOMS]);
const luma = (v: unknown): number => {
  const c = v as number[];
  return 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
};
const hash = (x: number, y: number) => glsl.call("hash", [[x, y]]).value as number;
/** How much wider than `facadeRoom`'s px a pixel is across the wall, the eye `side` metres off per metre away. */
const leaning = (side: number): number => {
  const facing = 1 / Math.hypot(side, 1);
  return (1 - ROOM_LOOK.slant + ROOM_LOOK.slant * facing) / facing;
};
/** Between the lightest and the darkest of `n` samples over from..to. */
const contrast = (from: number, to: number, sample: (x: number) => number, n = 60): number => {
  const row = Array.from({ length: n }, (_, i) => sample(from + ((to - from) * i) / (n - 1)));
  return Math.max(...row) - Math.min(...row);
};
/** A shop's wall along x at y metres up. */
const wall = (kind: ShopKind, y: number, side = false) => (x: number, px: number) => luma(glsl.call("shopWall", [LIGHT, LIGHT, [x, y], [px, 0.002], 5, SHOP_KINDS.indexOf(kind), side]).value);
/** The eye far off, so a pixel is as wide in the room as on the pane. */
const FAR = 1e6;
const shop = (from: [number, number], s: [number, number], size: [number, number], px: number) =>
  luma(glsl.call("shopRoom", [from, s, size, [0.1, 0.45, size[0] - 0.1, 2.6], LIGHT, 5, SHOP_KINDS.indexOf("goods"), px, FAR]).value);
const home = (id: number, from: [number, number], s: [number, number], px: number) => luma(glsl.call("homeRoom", [from, s, [3, 3.2], [0.9, 0.77, 2.1, 2.56], LIGHT, id, px, FAR]).value);
/** A home with nobody in it, by what hangs in its window and whether it has a bookcase. */
const homeWith = (hangs: (roll: number) => boolean, books: boolean): number =>
  Array.from({ length: 400 }, (_, id) => id).find((id) => hash(id, 13) < 1 - ROOM_LOOK.somebody && hangs(hash(id, 23)) && hash(id, 7) > 1 - ROOM_LOOK.books === books)!;

const BLIND = homeWith((h) => h < ROOM_LOOK.blind, false);
const CURTAIN = homeWith((h) => h > ROOM_LOOK.blind && h < ROOM_LOOK.blind + ROOM_LOOK.curtains, false);
const BOOKS = homeWith((h) => h > ROOM_LOOK.blind + ROOM_LOOK.curtains, true);

/** Each pattern: its narrowest part (m), the stretch it is read over, and its picture at x with pixels px metres wide. */
const PATTERNS: readonly (readonly [name: string, narrow: number, from: number, to: number, at: (x: number, px: number) => number])[] = [
  ["the shop's goods", 0.8 * 0.24, 0.05, 4, wall("goods", 0.4)],
  ["the clinic's boxes", 0.8 * 0.17, 1.2, 2.9, wall("clinic", 1.2)],
  ["the cabinets' doors", 0.1, 0.05, 2, wall("clinic", 2.3)],
  ["the bar's bottles", 0.1, 0.05, 3, wall("bar", 1.25)],
  ["the garments", 0.2, 0.05, 4, wall("clothes", 1.3)],
  ["the machines", 0.46, 0.05, 4, wall("machines", 0.9)],
  ["the office's papers", 0.1, 0.55, 1.75, wall("office", 2.1)],
  ["a price list's lines", 0.042, -0.34, 0, (y, px) => glsl.call("printed", [[-0.2, y], 0, px]).value as number],
  ["the floor's squares", 0.3, 1.4, 2.2, (y, px) => shop([2, y], [0, -1], [6, 4.2], px)],
  ["the tubes on the ceiling", 0.12 * 1.2, 1.4, 2.6, (y, px) => shop([0.75, y], [0, 1], [6, 4.2], px)],
  ["a blind's slats", 0.07, 1.6, 2.3, (y, px) => home(BLIND, [1.5, y], [0, 0], px)],
  ["a curtain's folds", 0.45 * 0.13, 0.91, 1.15, (x, px) => home(CURTAIN, [x, 1.6], [0, 0], px)],
  ["the books on a side wall", 0.075 / leaning(1), 0.6, 2, (x, px) => home(BOOKS, [x, 1.15], [1, 0], px)],
];

describe("the fine patterns in the rooms", () => {
  it.each(PATTERNS)("draws %s from four pixels on and their mean under two", (_, narrow, from, to, at) => {
    const whole = contrast(from, to, (x) => at(x, 0.002));
    expect(whole).toBeGreaterThan(0.05);
    expect(contrast(from, to, (x) => at(x, narrow / 4.05))).toBeGreaterThan(0.7 * whole);
    expect(contrast(from, to, (x) => at(x, narrow / 1.99))).toBeLessThan(0.01 * whole);
  });

  it("goes over from the mean to the pattern between two pixels and four", () => {
    const calm = (narrow: number) => glsl.call("calm", [1, 0.4, narrow]).value as number;
    expect(calm(2)).toBeCloseTo(0.4, 9);
    expect(calm(2.3)).toBeGreaterThan(0.41);
    expect(calm(3)).toBeCloseTo(0.7, 9);
    expect(calm(3.7)).toBeLessThan(0.99);
    expect(calm(4)).toBeCloseTo(1, 9);
  });

  it("goes by how wide a pixel is across the wall at a slant, in the goods and in the folds", () => {
    for (const side of [0, 0.5, 1.5, 3]) expect(glsl.call("leaning", [[side, 0]]).value).toBeCloseTo(leaning(side), 9);
    const goods = (px: number) => contrast(1, 4, (x) => shop([x, 2.16], [2, 0], [40, 4.2], px));
    expect(goods(0.192 / 4.05 / leaning(2))).toBeGreaterThan(0.8 * goods(0.002));
    expect(goods(0.192 / 1.99 / leaning(2))).toBeLessThan(0.05 * goods(0.002));
    const folds = (px: number) => contrast(0.91 - 0.27, 1.15 - 0.27, (x) => home(CURTAIN, [x, 1.6], [3, 0], px));
    expect(folds(0.0585 / 1.99 / leaning(3))).toBeLessThan(0.4 * folds(0.002));
  });
});
