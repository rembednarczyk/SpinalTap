import { describe, expect, it } from "vitest";
import { DUSK_LOOK, DUSK, DUSK_GLSL, DUSK_WALL_GLSL, MONUMENT_MARK } from "../src/npr/dusk-look";
import { NEON } from "../src/npr/neon-look";
import { shopLight } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { PAINTED } from "../src/npr/wall-paint";
import { plainMeta, trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { functionText, glslProgram } from "./glsl-functions";
import { type Rgb, around, hexOf, house, known, lit, monument, seenOf, shareOf, stucco } from "./neon-wall";
import { toonCost, toonPixel } from "./toon-pixel";

/** The neons' light on the walls (ADR-0143 P1d-2, `?look=neony`): the accepted picture's numbers, each from both sides, its GLSL run on the CPU. */

const near = (v: number, digits = 3) => expect.closeTo(v, digits) as number;
const ease = (a: number, b: number, v: number): number => { const t = (v - a) / (b - a); return t * t * (3 - 2 * t); };
/** A colour in linear light, as the wall adds it up. */
const linear = (c: readonly number[]): number[] => c.map((x) => Math.max(x, 0) ** 2.2);

describe("where the light in the air is read", () => {
  it("is known to 96 m from the eye, gone at 112 and not there before it has come up", () => {
    expect([95.9, 104, 112.1].map((x) => known([x, 12, 0]))).toEqual([1, near(0.5), 0]);
    expect([95.9, 104, 112.1].map((z) => known([3, 12, -z]))).toEqual([1, near(0.5), 0]);
    expect(known([1096, 12, -500], [1000, 12, -500, 1])).toBe(1);
    // It comes up from the eye outwards: 0.3 of the way is 33.6 m.
    expect([17, 34].map((z) => known([0, 12, z], [0, 12, 0, 0.3]))).toEqual([1, 0]);
    expect(known([0, 12, 0], [0, 12, 0, 0])).toBe(0);
  });

  it("is known to 15 m over and under the grid's middle and gone at 19, a metre short of its edge", () => {
    for (const s of [-1, 1]) expect([14.9, 17, 19.1].map((y) => known([0, 12 + s * y, 0]))).toEqual([1, near(0.5), 0]);
  });

  it("lies in a grid of 256 by 40 by 256 m, its values the roots of their share of 12", () => {
    const at: number[][] = [];
    const l = around([64, 10, -128], (p) => (at.push([...p]), [0.5, 0.25, 1, 0.1]));
    expect(at[0]).toEqual([near(0.25, 4), near(0.25, 4), near(-0.5, 4)]);
    expect(l).toEqual([3, 0.75, 12, 0.12].map((v) => near(v, 5)));
  });
});

describe("the steps of the light on a wall", () => {
  /** What a light of a strength adds to a black wall of a mid grey paint, over what the sky gives it, in linear light. */
  const added = (strength: number, o: Partial<Parameters<typeof lit>[0]> = {}): number => linear(lit({ strength, ...o }))[1]! - linear(lit({ strength: 0, ...o }))[1]!;
  /** What the evenly growing part of it alone adds: the steps are over that. */
  const even = (strength: number): number => {
    const l = 0.75 * strength;
    return ((l / (1 + 0.3 * l)) * 0.55 * 0.16) * UNIT;
  };
  /** One of the light on that paint. */
  const UNIT = 1.15 * 0.5 ** 2.2 * (0.55 * (0.9 + 0.1 * 0.74) + 0.45 * 1.15 * (0.3 * (0.9 + 0.08) + 0.5 * (0.9 + 0.074) + 0.2 * (0.9 + 0.078)));
  const stepsOf = (l: number, o: Partial<Parameters<typeof lit>[0]> = {}): number => (added(l / 0.75, o) - even(l / 0.75)) / (0.84 * UNIT);

  it.each([[0.18, 0, 0.06], [0.46, 0.06, 0.3], [1.18, 0.3, 0.76], [3.4, 0.76, 1.56]])("has a step at %f that goes from %f to %f", (from, before, after) => {
    // On a bare wall its edge is 22% of it to a side, under the brush 8%.
    for (const [painted, w] of [[false, 0.22], [true, 0.08]] as const) {
      expect(stepsOf(from * (1 - w - 0.01), { painted })).toBeCloseTo(before, 3);
      expect(stepsOf(from, { painted })).toBeCloseTo((before + after) / 2, 3);
      expect(stepsOf(from * (1 + w + 0.01), { painted })).toBeCloseTo(after, 3);
      expect(stepsOf(from * (1 + w * 0.7), { painted })).toBeLessThan(after - 0.02 * (after - before));
      expect(stepsOf(from * (1 - w * 0.7), { painted })).toBeGreaterThan(before + 0.02 * (after - before));
    }
  });

  it("has an edge at least two and a half pixels wide to a side, and never wider than half the light", () => {
    // 0.12 a pixel is 0.3 to a side of the step at 0.46, where the wall's own edge would be 0.1.
    expect(stepsOf(0.75, { px: 0.12 })).toBeLessThan(0.3);
    expect(stepsOf(0.77, { px: 0.12 })).toBeCloseTo(0.3, 3);
    expect(stepsOf(0.7, { px: 0.12 })).toBeCloseTo(0.06 + 0.24 * (() => { const t = (0.7 - 0.16) / 0.6; return t * t * (3 - 2 * t); })(), 3);
    // Half of 0.2: the first step's edge ends at 0.28, the second's begins at 0.36.
    expect(stepsOf(0.2, { px: 5 })).toBeCloseTo(0.06 * (() => { const t = 0.12 / 0.2; return t * t * (3 - 2 * t); })(), 3);
  });

  it("goes on evenly between them, and the brush carries its strokes into it", () => {
    expect(added(8)).toBeCloseTo(even(8) + 0.84 * 1.56 * UNIT, 4);
    expect(added(0.1)).toBeCloseTo(even(0.1), 5);
    expect(added(0.1)).toBeGreaterThan(0);
    for (const brush of [-0.5, 0.5]) expect(added(1, { painted: true, brush })).toBeCloseTo(added(1 + 0.8 * brush, { painted: true }), 5);
  });

  it("is a tenth of the pale light, and 55% of it in the wall's own colour", () => {
    // A red light on a green wall: the paint's product and the paint only brighter.
    const paint: Rgb = [0.2, 0.6, 0.3];
    const [on, off] = [linear(lit({ strength: 1, hue: [1, 0, 0], paint })), linear(lit({ strength: 0, paint }))];
    const l = 0.84 * 0.3 + even(1) / UNIT;
    const hue = [0.98, 0.074, 0.078];
    const grey = 0.3 * hue[0]! + 0.5 * hue[1]! + 0.2 * hue[2]!;
    for (const i of [0, 1, 2]) expect(on[i]! - off[i]!).toBeCloseTo(1.15 * l * paint[i]! ** 2.2 * (0.55 * hue[i]! + 0.45 * 1.15 * grey), 4);
  });

  it("comes up with what is known of it", () => {
    expect(lit({ strength: 2, known: 0, color: [0.2, 0.1, 0.1] })).toEqual([0.2, 0.1, 0.1].map((v) => near(v, 6)));
    const half = linear(lit({ strength: 2, known: 0.5 }));
    linear(lit({ strength: 2 })).forEach((v, i) => expect(half[i]).toBeCloseTo(v / 2, 6));
  });
});

describe("the lit sky on a wall in the shade", () => {
  const sky = (green: number): number[] => linear(lit({ strength: 0, paint: [0.5, 0.5 * green, 0.5] })).map((v, i) => v / (0.5 * [1, green, 1][i]!) ** 2.2);

  it("is a quarter of a violet, and four times that on a cold paint", () => {
    const violet = linear(hexOf("#443c66")).map((v) => 0.25 * v);
    expect(sky(0.99)).toEqual(violet.map((v) => near(v, 5)));
    expect(sky(1.04)).toEqual(violet.map((v) => near(2.5 * v, 5)));
    expect(sky(1.081)).toEqual(violet.map((v) => near(4 * v, 5)));
    expect(sky(1.07)[0]).toBeLessThan(3.95 * violet[0]!);
  });
});

const WARM: Rgb = [0.5, 0.48, 0.46];
const COLD: Rgb = [0.46, 0.5, 0.5];
const MAUVE: Rgb = [0.5, 0.42, 0.5];
const WINE: Rgb = [0.5, 0.4, 0.35];
const OCHRE: Rgb = [0.6, 0.48, 0.25];
const HOUSES = { slate: "#2f2e52", violet: "#2c2559", wine: "#502033", berry: "#501f40", plum: "#542a52", brushed: "#0d3a4e" } as const;

describe("the colour of a house at night", () => {
  /** A wall in the shade is 88% in its house's colour. */
  const isOf = (wall: readonly number[], to: keyof typeof HOUSES): void => {
    const [mine, its] = [wall, hexOf(HOUSES[to])].map((c) => c.map((x) => x / seenOf(c) - 1)) as [number[], number[]];
    its.forEach((x, i) => expect(mine[i], to).toBeCloseTo(0.88 * x, 3));
  };

  it("goes by the hue of its plaster", () => {
    isOf(house(WARM, 0.05), "slate");
    isOf(house(MAUVE, 0.05), "violet");
    isOf(house(WINE, 0.05), "wine");
    isOf(house(OCHRE, 0.05), "berry");
    // Of the cold ones every other, by the seed of the house.
    isOf(house(COLD, 0.05, { seed: 0.49 }), "plum");
    isOf(house(COLD, 0.05, { seed: 0.51 }), "slate");
    isOf(house(WARM, 0.05, { seed: 0.49 }), "slate");
  });

  it("is cold from a green 8% over the red", () => {
    isOf(house([0.5, 0.539, 0.53], 0.05, { seed: 0.2 }), "slate");
    isOf(house([0.5, 0.541, 0.53], 0.05, { seed: 0.2 }), "plum");
  });

  it("is a tan's from a red 8.5% over the green, wholly from 13%, and a mauve's from a blue of 80%, wholly from 88%", () => {
    // Between two colours: how far it went over from the one to the other.
    const over = (wall: readonly number[], from: keyof typeof HOUSES, to: keyof typeof HOUSES): number => {
      const [m, a, b] = [wall, hexOf(HOUSES[from]), hexOf(HOUSES[to])].map((c) => c[0]! / seenOf(c) - 1) as [number, number, number];
      return (m / 0.88 - a) / (b - a);
    };
    const tan = (ratio: number): number => over(house([0.5, 0.5 / ratio, 0.35], 0.05), "slate", "wine");
    expect([1.084, 1.1075, 1.131].map(tan)).toEqual([near(0), near(0.5), near(1)]);
    expect(tan(1.095)).toBeGreaterThan(0.05);
    expect(tan(1.12)).toBeLessThan(0.95);
    const mauve = (ratio: number): number => over(house([0.5, 0.4, 0.5 * ratio], 0.05), "wine", "violet");
    expect([0.799, 0.84, 0.881].map(mauve)).toEqual([near(0), near(0.5), near(1)]);
    expect(mauve(0.815)).toBeGreaterThan(0.05);
    expect(mauve(0.865)).toBeLessThan(0.95);
  });

  it("keeps the paint of an awning clearer than 35 to 50%, and none of a tan's", () => {
    const share = (clear: number): number => shareOf(house([0.5 * (1 - clear), 0.5, 0.5 * (1 - clear)], 0.05, { seed: 0.9 }), hexOf(HOUSES.slate));
    expect([0.349, 0.425, 0.501].map(share)).toEqual([near(0.88), near(0.44), near(0)]);
    expect(share(0.37)).toBeLessThan(0.87);
    expect(share(0.48)).toBeGreaterThan(0.01);
    expect(shareOf(house([0.6, 0.2, 0.15], 0.05), hexOf(HOUSES.wine))).toBeCloseTo(0.88, 3);
  });

  it("is in it by 88% in the shade and by half in the full light, a tan one by 72%", () => {
    const grey = (seen: number): number => shareOf(house(WARM, seen), hexOf(HOUSES.slate));
    expect([0.05, 0.099, 0.22, 0.341, 0.6].map(grey)).toEqual([0.88, 0.88, 0.69, 0.5, 0.5].map((v) => near(v)));
    expect(grey(0.13)).toBeLessThan(0.875);
    expect(grey(0.31)).toBeGreaterThan(0.505);
    expect(shareOf(house(WINE, 0.4), hexOf(HOUSES.wine))).toBeCloseTo(0.72, 3);
  });

  it("is colder under the brush for a grey one in its shade, from a brightness of 14 to 36%, and for no other", () => {
    // The two greys differ in their red: in the shade the one, in the light the other.
    const share = (seen: number, wall: number): number => {
      const [m, a, b] = [house(WARM, seen, { painted: true }), hexOf(HOUSES.brushed), hexOf(HOUSES.slate)].map((c) => c[0]! / seenOf(c) - 1) as [number, number, number];
      return (m / wall - a) / (b - a);
    };
    expect([share(0.05, 0.88), share(0.099, 0.88), share(0.361, 0.5)]).toEqual([near(0), near(0), near(1)]);
    const at = (seen: number): number => { const t = (seen - 0.1) / 0.24; return 0.88 - 0.38 * t * t * (3 - 2 * t); };
    expect(share(0.139, at(0.139))).toBeCloseTo(0, 3);
    expect(share(0.25, at(0.25))).toBeCloseTo(0.5, 3);
    expect(share(0.17, at(0.17))).toBeGreaterThan(0.02);
    expect(share(0.33, at(0.33))).toBeLessThan(0.98);
    for (const p of [COLD, MAUVE, WINE, OCHRE]) expect(house(p, 0.05, { painted: true })).toEqual(house(p, 0.05));
  });

  it("is there by night alone", () => {
    expect(house(WINE, 0.3, { night: 0, strength: 3, stucco: 1 })).toEqual([0.3, 0.3, 0.3]);
  });
});

describe("how bright a wall is", () => {
  const bright = (plaster: Rgb, seen: number, o: Parameters<typeof house>[2] = {}): number => seenOf(house(plaster, seen, o));

  it("goes on slower over 13%, by a quarter at the most, a tan one over 55% of both", () => {
    expect(bright(WARM, 0.129)).toBeCloseTo(0.129, 6);
    expect(bright(WARM, 0.2)).toBeCloseTo(0.13 + 0.07 / 1.28, 5);
    expect(bright(WARM, 50)).toBeCloseTo(0.38, 2);
    expect(bright(WINE, 0.07)).toBeCloseTo(0.88 * 0.07, 6);
    expect(bright(WINE, 0.08)).toBeCloseTo(0.88 * (0.0715 + 0.0085 / (1 + 0.0085 / 0.1375)), 5);
    expect(bright(WINE, 50)).toBeCloseTo(0.88 * 0.209, 2);
  });

  it("is of each colour so bright, an ochre one the brighter and no roof of tiles", () => {
    expect(bright(MAUVE, 0.05) / 0.05).toBeCloseTo(1.28, 4);
    expect(bright(OCHRE, 0.05) / 0.05).toBeCloseTo(1.15, 4);
    // A cold one of plum, and a slate one as it is.
    expect(bright(COLD, 0.05, { seed: 0.49 }) / 0.05).toBeCloseTo(1.4, 4);
    expect(bright(COLD, 0.05, { seed: 0.51 }) / 0.05).toBeCloseTo(1, 4);
    // How much of the ochre's there is by how clear it is, and by its red over its green.
    const share = (p: Rgb): number => (bright(p, 0.05) / 0.05 - 0.88) / 0.27;
    const clear = (c: number): number => share([0.6, 0.48, 0.6 * (1 - c)]);
    expect([0.439, 0.47, 0.501].map(clear)).toEqual([near(0), near(0.5), near(1)]);
    expect(clear(0.45)).toBeGreaterThan(0.03);
    expect(clear(0.49)).toBeLessThan(0.97);
    const tiles = (ratio: number): number => share([0.6, 0.6 / ratio, 0.2]);
    expect([1.399, 1.5, 1.601].map(tiles)).toEqual([near(1), near(0.5), near(0)]);
    expect(tiles(1.44)).toBeLessThan(0.97);
    expect(tiles(1.56)).toBeGreaterThan(0.03);
  });

  it("has its stucco 1.45 times as bright in the shade and 1.4 times in the full light", () => {
    const over = (seen: number): number => bright(WARM, seen, { stucco: 1 }) / bright(WARM, seen);
    expect([0.099, 0.22, 0.341].map(over)).toEqual([1.45, 1.425, 1.4].map((v) => near(v, 4)));
    expect(bright(WARM, 0.05, { stucco: 0.5 })).toBeCloseTo(0.05 * 1.225, 5);
  });
});

describe("a wall by a sign", () => {
  const PINK: Rgb = [1, 0.05, 0.25];
  /** The strength at a wall is three quarters of that in the air. */
  const at = (l: number): number => l / 0.75;
  const gain = (plaster: Rgb, l: number, o: Parameters<typeof house>[2] = {}): number => seenOf(house(plaster, 0.05, { neon: PINK, strength: at(l), ...o })) / seenOf(house(plaster, 0.05));

  it("is up to 70% brighter if tan and 14% darker if not, from a light of 0.12 to one of 0.8", () => {
    expect([0.119, 0.46, 0.801, 3].map((l) => gain(WARM, l))).toEqual([1, 0.93, 0.86, 0.86].map((v) => near(v)));
    expect(gain(WARM, 0.25)).toBeLessThan(0.995);
    expect(gain(WARM, 0.72)).toBeGreaterThan(0.8605);
    expect(gain(WINE, 1)).toBeCloseTo(1.7, 4);
    expect(gain(WARM, 3, { known: 0.5 })).toBeCloseTo(0.93, 4);
    // There its colour's own brightness is no more: the light's own is.
    expect(gain(MAUVE, 1)).toBeCloseTo(0.86 / 1.28, 3);
    expect(gain(OCHRE, 1)).toBeCloseTo((1.7 * 0.88) / 1.15, 3);
  });

  /** How far the house's colour went over to that of a light, once 88% of the wall is in it. */
  const turned = (plaster: Rgb, own: keyof typeof HOUSES, neon: Rgb, l: number, to: readonly number[] = neon.map((c) => c ** (1 / 2.2)), known = 1): number => {
    const [m, a, b] = [house(plaster, 0.05, { neon, strength: at(l), known }), hexOf(HOUSES[own]), to].map((c) => c[0]! / seenOf(c) - 1) as [number, number, number];
    return (m / 0.88 - a) / (b - a);
  };

  it("goes over to the sign's colour by 55% close by, a tan one by 66%, and by 8 and 22% in any light of a neon", () => {
    expect(turned(WARM, "slate", PINK, 1)).toBeCloseTo(0.55, 3);
    expect(turned(WINE, "wine", PINK, 1)).toBeCloseTo(0.66, 3);
    expect(turned(WARM, "slate", PINK, 0.21)).toBeCloseTo(0.08, 3);
    expect(turned(WINE, "wine", PINK, 0.21)).toBeCloseTo(0.22, 3);
    expect(turned(WINE, "wine", PINK, 0.019)).toBeCloseTo(0, 3);
    expect(turned(WINE, "wine", PINK, 0.11)).toBeCloseTo(0.11, 3);
    expect(turned(WARM, "slate", PINK, 1, undefined, 0.5)).toBeCloseTo(0.275, 3);
  });

  it("knows a neon by a light clearer than 70%, wholly from 95%: a street lamp's is none", () => {
    const wide = (clear: number): number => turned(WINE, "wine", [1, 1 - clear, 1 - clear], 0.119) / 0.22;
    const full = 1 - ((0.2 - 0.119) / 0.18) ** 2 * (3 - 2 * ((0.2 - 0.119) / 0.18));
    // A pale light so far off has nothing of it.
    expect(wide(0.699)).toBeCloseTo(0, 3);
    expect(wide(0.951)).toBeCloseTo(full, 2);
    expect(wide(0.74)).toBeGreaterThan(0.02);
    expect(wide(0.9)).toBeLessThan(0.96 * full);
  });

  it("knows one on a house that is neither violet nor wine by a light clearer than 35%, wholly from 70%", () => {
    // So far off its colour goes over by 8% of what it is known by.
    const wide = (clear: number): number => turned(WARM, "slate", [1, 1 - clear, 1 - clear], 0.119) / 0.08 / ease(0.02, 0.2, 0.119);
    expect([0.349, 0.525, 0.701].map(wide)).toEqual([near(0), near(0.5), near(1)]);
    expect(wide(0.4)).toBeGreaterThan(0.04);
    expect(wide(0.65)).toBeLessThan(0.96);
  });

  it("goes three quarters less over to an amber light and a lamp's, but for a tan house", () => {
    const share = (neon: Rgb): number => turned(WARM, "slate", neon, 1) / 0.55;
    expect(share([1, 0.6, 0.1])).toBeCloseTo(0.25, 3);
    expect(turned(WINE, "wine", [1, 0.6, 0.1], 1)).toBeCloseTo(0.66, 3);
    // Amber is a green over the blue, wholly from twice it, and a red over nine tenths of the green, wholly from 1.3 of it.
    expect([[1, 0.5, 0.501], [1, 0.6, 0.4], [1, 0.6, 0.299]].map((c) => share(c as unknown as Rgb))).toEqual([near(1), near(1 - 0.375), near(0.25)]);
    expect([[0.899, 1, 0.1], [1, 1 / 1.1, 0.1], [1, 1 / 1.301, 0.1]].map((c) => share(c as unknown as Rgb))).toEqual([near(1), near(1 - 0.375), near(0.25)]);
    expect(share([1, 0.6, 0.5])).toBeLessThan(0.95);
    expect(share([1, 0.6, 0.33])).toBeGreaterThan(0.26);
    expect(share([0.98, 1, 0.1])).toBeLessThan(0.95);
    expect(share([1, 1 / 1.23, 0.1])).toBeGreaterThan(0.26);
  });

  it("is lilac by a pale cold board, and in its own light by a pale warm one", () => {
    const lilac = hexOf("#e29cff");
    const pale: Rgb = [0.8, 0.9, 1];
    expect(turned(WARM, "slate", pale, 1, lilac)).toBeCloseTo(0.55, 3);
    const warm: Rgb = [1, 0.9, 0.85];
    expect(turned(WINE, "wine", warm, 1)).toBeCloseTo(0.66, 3);
  });

  it("is in the house's colour as in the shade, however bright", () => {
    // Grey light of the lamps leaves half of it in a full light; a sign close by takes it back up.
    const wall = house(WARM, 0.5, { neon: PINK, strength: at(1) });
    const to = hexOf(HOUSES.slate).map((c) => c / seenOf(hexOf(HOUSES.slate)));
    const pink = PINK.map((c) => c ** (1 / 2.2));
    const mixed = to.map((c, i) => c + (pink[i]! / seenOf(pink) - c) * 0.55) as unknown as Rgb;
    expect(shareOf(wall, mixed)).toBeCloseTo(0.88, 3);
  });
});

describe("the lighter stucco", () => {
  const META = wallMeta(3.2, 3, 1, 0.41);
  /** On the first storey over the ground floor of 4 m, windows of 30 to 70% of a bay and of 24 to 80% of a storey. */
  const q = (u: number, fy: number): [number, number] => [3 * u, 4 + 3.2 * fy];
  const [side, up] = [0.13 / 3, 0.13 / 3.2];

  it("runs 13 cm round every window and not into it", () => {
    for (const [inside, on, off] of [[[0.31, 0.5], [0.3 - 0.95 * side, 0.5], [0.3 - 1.05 * side, 0.5]], [[0.69, 0.5], [0.7 + 0.95 * side, 0.5], [0.7 + 1.05 * side, 0.5]], [[0.5, 0.25], [0.5, 0.24 - 0.95 * up], [0.5, 0.24 - 1.05 * up]], [[0.5, 0.79], [0.5, 0.8 + 0.95 * up], [0.5, 0.8 + 1.05 * up]]] as const) {
      expect([inside, on, off].map(([u, fy]) => stucco(q(u, fy), META))).toEqual([0, 1, 0]);
    }
  });

  it("goes from 50 to 130 m off, and is on no ground floor, church, roof or wall that lies", () => {
    const on = q(0.3 - 0.5 * side, 0.5);
    expect([50, 90, 130].map((d) => stucco(on, META, d))).toEqual([1, 0.5, 0]);
    expect([stucco(on, META, 60), stucco(on, META, 120)]).toEqual([near(0.957), near(0.043)]);
    expect(stucco(on, META, 0, [0, 1, 0])).toBe(0);
    expect(stucco([on[0], 3.99 - 3.2 * 0.5], META)).toBe(0);
    for (const [u, fy] of [[0.35, 0.5], [0.5, 0.1], [0.5, 0.95]] as const) expect(stucco(q(u, fy), wallMeta(3.2, 3, 4, 0.41))).toBe(0);
    expect(stucco(q(0.28 - 0.5 * side, 0.5), wallMeta(3.2, 3, 3, 0.41))).toBe(1);
  });

  it("is all of a trim and none of an attic", () => {
    for (const seed of [0, 0.41, 0.99]) {
      expect(stucco([1, 1], trimMeta(seed))).toBe(1);
      expect(stucco([1, 1], plainMeta(seed))).toBe(0);
    }
  });
});

describe("the light in a pixel of a wall", () => {
  const WALL = { vUV: [0.4, 9], vUV2: [...wallMeta(3.2, 3, 1, 0.41)], neonAt: [0, 12, 0, 1], neonField: 9, duskNow: [1, 0, 0, 0], baseColor: [0.5, 0.48, 0.46] };
  const at: number[][] = [];
  const pixel = (w: Record<string, unknown> = {}, light: readonly number[] = [0, 0, 0, 0], defines: readonly string[] = ["FACADE", DUSK, NEON]) =>
    toonPixel({ defines, with: { ...WALL, ...w } as never, air: (p) => (at.push([...p]), light) });

  it("is read once, 42 cm before it", () => {
    at.length = 0;
    pixel();
    expect(at).toEqual([[0, near(1 / 40, 6), near(0.42 / 256, 6)]]);
  });

  it("is not read by day, nor where none of it is known, and there the wall is as with a light it does not know", () => {
    const unknown = { neonAt: [200, 12, 0, 1] };
    for (const [w, reads] of [[{ selfLit: 0.5, duskNow: [0, 0, 0, 0] }, 0], [{ selfLit: 0.51 }, 1], [unknown, 0], [{ neonAt: [0, 12, 0, 0] }, 0], [{ neonAt: [111, 12, 0, 1] }, 1], [{ neonAt: [113, 12, 0, 1] }, 0]] as const) {
      at.length = 0;
      pixel(w, [0.4, 0.1, 0.2, 0.4]);
      expect(at, JSON.stringify(w)).toHaveLength(reads);
    }
    // Nor is its house's colour worked out by day.
    const houses = (w: Record<string, unknown>): number => toonCost({ defines: ["FACADE", DUSK, NEON], with: { ...WALL, ...w } as never }).calls.get("neonHouse") ?? 0;
    expect([houses({ selfLit: 0.5 }), houses({ selfLit: 0.51 })]).toEqual([0, 1]);
    // Barely known it is almost the same: nothing jumps where the reading stops.
    const edge = pixel({ neonAt: [111.9, 12, 0, 1] }, [0.4, 0.1, 0.2, 0.4]);
    expect(pixel(unknown)).toEqual(edge.map((c) => near(c, 3)));
  });

  it("lights it by night, and by day and on a roof leaves it as it is without the neons", () => {
    const lamp = [0.4, 0.1, 0.2, 0.4];
    expect(seenOf(pixel({}, lamp).slice(0, 3))).toBeGreaterThan(1.3 * seenOf(pixel().slice(0, 3)));
    const without = (w: Record<string, unknown>) => pixel(w, lamp, ["FACADE", DUSK]);
    const roof = { vNormal: [0, 1, 0], sunDir: [0, 1, 0], cameraPosition: [0, 9, 5], vUV2: [0, 16.4], duskNow: [0, 0, 0, 0] };
    expect(pixel(roof, lamp)).toEqual(without(roof));
    // The neons leave the dusk's grey of a wall by a quarter alone, so by day there is no dusk to compare by.
    const day = { selfLit: 0.5, duskNow: [0, 0, 0, 0] };
    expect(pixel(day, lamp)).toEqual(without(day).map((c) => near(c, 5)));
    expect(pixel({ ...day, selfLit: 0.6 }, lamp)).not.toEqual(without({ ...day, selfLit: 0.6 }));
  });

  it("lights a pastel wall, which the dusk took down, 0.7 of the way back", () => {
    // The accepted picture's: all of the way back would blaze, none of it leaves the front dead.
    const lamp = [0.2, 0.2, 0.2, 0.2];
    const v = pixel({ baseColor: [0.9, 0.88, 0.86] }, lamp).slice(0, 3);
    expect(v).toEqual([0.2087, 0.2002, 0.2996].map((c) => near(c)));
  });

  it("is under the panes: a window with a lamp on or off is as it is without the neons", () => {
    const lamp = [0.4, 0.1, 0.2, 0.4];
    const without = (w: Record<string, unknown>) => pixel(w, lamp, ["FACADE", DUSK]);
    // The middle of a window of each of the bays of the first floors, off the bars of its frame.
    const panes = [0, 1, 2, 3, 4, 5].map((bay) => ({ vUV: [3 * bay + 1.2, 4 + 3.2 * 0.4] }));
    for (const pane of panes) expect(pixel(pane, lamp)).toEqual(without(pane).map((c) => near(c, 6)));
    // Not all of them are dark, and the wall beside them is lit.
    expect(new Set(panes.map((p) => without(p).map((c) => c.toFixed(2)).join())).size).toBeGreaterThan(1);
    expect(pixel({ vUV: [0.4, 5.28] }, lamp)).not.toEqual(without({ vUV: [0.4, 5.28] }).map((c) => near(c, 2)));
  });

  it("has the trim lighter than the wall it is on", () => {
    const seen = (meta: readonly number[]) => seenOf(pixel({ vUV2: [...meta] }).slice(0, 3));
    expect(seen(trimMeta(0.41)) / seen(plainMeta(0.41))).toBeCloseTo(1.45, 1);
  });

  /** The light in the air by a sign of a colour, as the grid holds it. */
  const by = (hue: Rgb, strength: number): number[] => [...hue, 1].map((c) => Math.sqrt((c * strength) / 12));
  const [PINK, CYAN, YELLOW] = [[1, 0.05, 0.25], [0.05, 0.8, 1], [1, 0.7, 0.05]] as [Rgb, Rgb, Rgb];
  /** A colour's channels over its brightness. */
  const hueOf = (c: readonly number[]): number[] => c.slice(0, 3).map((x) => x / seenOf(c.slice(0, 3)));

  it.each([["with the dusk", ["FACADE", DUSK, NEON]], ["without it", ["FACADE", NEON]]] as const)("is of the colour of the sign that lights it, %s", (_, defines) => {
    const [house, awning] = [[0.5, 0.48, 0.46], [0.2, 0.5, 0.2]].map((baseColor) => [PINK, CYAN, YELLOW].map((hue) => hueOf(pixel({ baseColor }, by(hue, 1.4), defines)))) as [number[][], number[][]];
    // A house by the sign goes over to its colour.
    const [pink, cyan, yellow] = house as [number[], number[], number[]];
    expect(pink[0]! / cyan[0]!).toBeGreaterThan(1.5);
    expect(cyan[1]! / pink[1]!).toBeGreaterThan(1.15);
    expect(yellow[1]! / pink[1]!).toBeGreaterThan(1.1);
    // An amber light turns a cold house a quarter as far (`glow.warm`).
    expect(yellow[2]! / pink[2]!).toBeGreaterThan(1);
    // An awning keeps its own paint, with the colour of the light on that.
    expect(awning[0]![0]! / awning[1]![0]!).toBeGreaterThan(1.15);
    expect(awning[1]![2]! / awning[2]![2]!).toBeGreaterThan(1.05);
  });

  it("goes without the dusk too: `?look=neony` alone lights a wall and gives it its house's colour", () => {
    // In the shade, where 88% of a house is in its one colour.
    const shade = { sunDir: [0, 0, -1], baseColor: [0.46, 0.5, 0.5], vUV2: [...plainMeta(0.2)] };
    const [on, off, before] = [pixel(shade, by(PINK, 1.4), ["FACADE", NEON]), pixel(shade, undefined, ["FACADE", NEON]), pixel(shade, undefined, ["FACADE"])].map((c) => c.slice(0, 3)) as [number[], number[], number[]];
    expect(seenOf(on)).toBeGreaterThan(1.3 * seenOf(off));
    expect(shareOf(off, hexOf(HOUSES.plum))).toBeGreaterThan(0.8);
    expect(shareOf(before, hexOf(HOUSES.plum))).toBeLessThan(0.2);
  });

  it("leaves a house its colour and its stucco where none of the light is known, far off and before it has come up", () => {
    const WHERE = [[200, 12, 0, 1], [0, 12, 0, 0]];
    for (const neonAt of WHERE) {
      expect(pixel({ neonAt }, by(PINK, 1.4))).toEqual(pixel({ neonAt }));
      const [plain, trim] = [plainMeta(0.41), trimMeta(0.41)].map((meta) => pixel({ neonAt, vUV2: [...meta] }).slice(0, 3)) as [number[], number[]];
      // 88% of the wall is in the slate, as where the light is known.
      expect(shareOf(plain, hexOf(HOUSES.slate))).toBeGreaterThan(0.85);
      expect(seenOf(trim) / seenOf(plain)).toBeCloseTo(1.45, 1);
    }
  });

  it("has the frame round a window from near by, and none 130 m off", () => {
    const frame = [3 * (0.3 - 0.5 * (0.13 / 3)), 4 + 3.2 * 0.5];
    const over = (z: number) => {
      const seen = (vUV: number[]) => seenOf(pixel({ vUV, cameraPosition: [0, 1, z] }).slice(0, 3));
      return seen(frame) / seen([0.6, frame[1]!]);
    };
    expect(over(5)).toBeGreaterThan(1.3);
    expect(over(131)).toBeCloseTo(1, 1);
  });

  it("goes under the brush: a dark streak and a dark stroke on a pastel wall stay dark in it", () => {
    const seen = (noise: number, stroke: number) => seenOf(toonPixel({ defines: ["FACADE", DUSK, NEON, PAINTED], with: { ...WALL, baseColor: [0.9, 0.88, 0.86] } as never, air: () => by(PINK, 0.3), pattern: () => [noise, stroke] }).slice(0, 3));
    // How much the dusk took the wall down is told before the coat: after it, the light would give a streak its brightness back.
    expect(seen(0.9, 0.5) / seen(0.5, 0.5)).toBeLessThan(0.94);
    // And the brush's shade lies over the light: under it, the light would wash the strokes out.
    expect(seen(0.5, 0.2) / seen(0.5, 0.8)).toBeLessThan(0.83);
  });

  it("goes by the seed of the house: of two cold ones the one is plum, the other slate", () => {
    const [plum, slate] = [0.2, 0.8].map((seed) => pixel({ baseColor: [0.46, 0.5, 0.5], vUV2: [...plainMeta(seed)] })) as [number[], number[]];
    expect(plum[0]! / plum[2]!).toBeGreaterThan(0.95);
    expect(slate[0]! / slate[2]!).toBeLessThan(0.7);
  });
});

describe("a floodlit monument among the neons", () => {
  /** A wall in the moonlight or, turned from the moon, in the shade; a monument's has the dusk's mark. */
  const wall = (o: { paint: Rgb; monument?: boolean; shade?: boolean; light?: number; hue?: Rgb; neonAt?: readonly number[]; defines?: readonly string[] }): number[] => {
    const [u, v] = plainMeta(0.41);
    const root = Math.sqrt((o.light ?? 0) / 12);
    return toonPixel({
      defines: ["FACADE", DUSK, ...(o.defines ?? [NEON])],
      with: { vUV: [0.4, 9], vUV2: [u, v + (o.monument === false ? 0 : MONUMENT_MARK)], neonAt: o.neonAt ?? [0, 12, 0, 1], neonField: 9, duskNow: [1, 0, 0, 0], baseColor: o.paint, sunDir: [0, 0, o.shade ? -1 : 1] },
      air: () => [...(o.hue ?? [1, 0.3, 0.6]), 1].map((c) => Math.sqrt(c) * root),
    }).slice(0, 3);
  };
  const PLASTER: Rgb = [0.85, 0.8, 0.7];
  const BRICK: Rgb = [0.55, 0.28, 0.22];
  const dusk = (paint: Rgb, shade = false) => wall({ paint, shade, defines: [] });

  it.each([["plaster", PLASTER], ["brick", BRICK]] as const)("keeps the brightness and the colour the dusk leaves it where no sign is by, of %s", (_, paint) => {
    const [now, before] = [wall({ paint }), dusk(paint)];
    expect(seenOf(now) / seenOf(before)).toBeGreaterThan(1);
    expect(seenOf(now) / seenOf(before)).toBeLessThan(1.03);
    // The dusk's grey, a quarter of which the neons leave, is all that is gone of it.
    now.forEach((c, i) => expect(Math.abs(c - before[i]!)).toBeLessThan(0.03));
    // Out of the light the sky's own light is over it, as over every wall: it is not darker there either.
    expect(seenOf(wall({ paint, shade: true }))).toBeGreaterThan(seenOf(dusk(paint, true)));
  });

  it.each([["plaster", PLASTER], ["brick", BRICK]] as const)("is as bright where no light of the neons is known, far off and before it has come up, of %s", (_, paint) => {
    for (const neonAt of [[200, 12, 0, 1], [0, 12, 0, 0]]) for (const light of [0, 4]) {
      const [now, before] = [wall({ paint, neonAt, light }), dusk(paint)];
      now.forEach((c, i) => expect(Math.abs(c - before[i]!)).toBeLessThan(0.03));
      expect(seenOf(now) / seenOf(wall({ paint, monument: false, neonAt, light }))).toBeGreaterThan(3);
    }
  });

  it("has the light of the sign by it in that one's colour", () => {
    const [pink, cyan] = [[1, 0.05, 0.25], [0.05, 0.8, 1]].map((hue) => wall({ paint: PLASTER, light: 2, shade: true, hue: hue as unknown as Rgb })) as [number[], number[]];
    expect(pink[0]).toBeGreaterThan(cyan[0]! + 0.02);
    expect(cyan[1]).toBeGreaterThan(pink[1]! + 0.02);
    expect(cyan[2]).toBeGreaterThan(pink[2]! + 0.02);
  });

  it.each([["plaster", PLASTER], ["brick", BRICK]] as const)("stands out from a house of the same %s beside it", (_, paint) => {
    expect(seenOf(wall({ paint })) / seenOf(wall({ paint, monument: false }))).toBeGreaterThan(3);
  });

  it("takes the light of a sign by it, by a quarter of the screen's white at the most", () => {
    const more = (light: number, shade = false) => seenOf(wall({ paint: PLASTER, light, shade })) - seenOf(dusk(PLASTER, shade));
    expect(more(1)).toBeGreaterThan(more(0) + 0.05);
    // Right by a sign the plaster would be 0.28 brighter without the limit.
    expect(more(4)).toBeGreaterThan(more(1));
    expect(more(4)).toBeLessThan(0.2);
    // So much more for a light that would have it `x` brighter: x / (1 + x / 0.25).
    const color: Rgb = [0.2, 0.2, 0.2];
    for (const [x, is] of [[0.05, 0.05 / 1.2], [0.25, 0.125], [1, 0.2], [100, 0.2494]] as const) expect(seenOf(monument(color, color.map((c) => c + x) as unknown as Rgb))).toBeCloseTo(0.2 + is, 3);
    expect(monument(color, color)).toEqual(color.map((c) => near(c, 6)));
  });
});

describe("what the neons take off the dusk", () => {
  const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
  const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
  const [neons, dusk] = [[DUSK, "FACADE", NEON], [DUSK, "FACADE"]].map((d) => glslProgram(helpers + DUSK_GLSL + parts + DUSK_WALL_GLSL, d)) as [ReturnType<typeof glslProgram>, ReturnType<typeof glslProgram>];

  it("is three quarters of its cold grey", () => {
    const color = [0.05, 0.02, 0.01];
    const [now, before] = [neons, dusk].map((p) => p.call("duskCold", [[...color], [0.1, 0.086, 0.153]], { duskNow: [1, 0, 0, 0] }).value as number[]) as [number[], number[]];
    color.forEach((c, i) => expect(now[i]! - c).toBeCloseTo(0.25 * (before[i]! - c), 6));
  });

  it("has a shop front's light go up nine metres of its wall, 1.8 times as strong at its foot", () => {
    const spill = (p: typeof neons, y: number): number => seenOf(p.call("shopSpill", [[3, y], [...wallMeta(3.2, 3, 9, 0.41)]], { duskNow: [1, 0, 0, 0], vWorldPos: [0, 0, 0] }).value as number[]);
    // The ground floor is 4 m high; the light begins to go 0.6 m under its top.
    const foot = DUSK_LOOK.spill.gain * seenOf(shopLight(0.41, 0)!);
    expect(foot).toBeGreaterThan(0);
    expect(spill(neons, 3.39) / foot).toBeCloseTo(1.8, 3);
    expect(spill(neons, 7.9) / foot).toBeCloseTo(0.45, 3);
    expect(spill(neons, 12.3)).toBeGreaterThan(0);
    expect(spill(neons, 12.41)).toBe(0);
  });
});
