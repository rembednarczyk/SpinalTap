import { describe, expect, it } from "vitest";
import { hexOf } from "./neon-wall";
import { type How, type WallAt, seenOf, wall, wear } from "./worn-wall";

/** The stucco, the blocks and the colour of the worn walls (ADR-0143 P3a-3): what they are over the plaster, by night under the neons and by day. */

/** GLSL's own. */
const ss = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
/** The mark of a trim: stucco, the plinth band, the metal under the shop windows. */
const [STUCCO, BAND, RISER] = [1, 3, 4] as const;
const trim = (o: Partial<WallAt> = {}) => wall({ q: [3, 7], trim: STUCCO, alpha: 1, ...o });

describe("a trim's stucco", () => {
  it("is 1.55 of its paint by night and its paint by day, a third of the way to a grey as bright", () => {
    expect(trim().k[0]).toBeCloseTo(1.55, 3);
    expect(trim({ night: 0 }).k[0]).toBeCloseTo(1, 3);
    const c = trim({ night: 0, albedo: [0.4, 0.2, 0.1] }).paint;
    [0.4, 0.2 + 0.35 * 0.18, 0.1 + 0.35 * 0.308].forEach((x, i) => expect(c[i]).toBeCloseTo(x, 4));
  });

  it("has a shade of the noise, 6 m to a tile, and four fifths of a wall's streaks, cold ones", () => {
    const k = (fine: number, u0: number, u1: number) => trim({ drawn: (u) => (u > u0 && u < u1 ? { fine } : {}) }).k;
    // The looks along u at 3 m, 102 steps of 0.137 on: the streaks at 16.3, the grain at 14.7.
    expect(k(1, 14.6, 14.75)[0]! / 1.55).toBeCloseTo(1.18, 3);
    expect(k(0, 14.6, 14.75)[0]! / 1.55).toBeCloseTo(0.82, 3);
    const rest = trim().k;
    const streak = (runs: number) => k(runs, 16, 17).map((x, i) => x / rest[i]!);
    [0.55, 0.5, 0.62].forEach((t, i) => expect(streak(0.83)[i]).toBeCloseTo(1 - 0.8 * (1 - t), 3));
    expect(streak(0.54)[0]).toBeCloseTo(1, 3);
    expect(streak(0.685)[0]).toBeCloseTo(1 - 0.4 * 0.45, 3);
    // The brush of the paint lays its own.
    expect(trim({ painted: true, drawn: { fine: 1 } }).k[0]).toBeCloseTo(1.55, 3);
  });

  it("is of blocks as high as the house's up to 2.3 m, and as damp as the wall there", () => {
    const at = (y: number, o: Partial<WallAt> = {}) => trim({ night: 0, q: [3, y], ...o }).k[0]!;
    // Half worn: 0.435 of the light at the foot.
    const dry = (y: number) => 1 - 0.98 * 0.435 * (0.35 * (1 - ss(0, 2.2, y)) + 0.65 * (1 - ss(0.85, 1.2, y)));
    expect(at(2.1) / dry(2.1)).toBeCloseTo(0.4, 2);
    expect(at(2.52)).toBeCloseTo(1, 2);
    expect(at(2.31) / dry(2.31)).toBeCloseTo(1, 2);
    expect(at(2.1, { px: 0.19 / 2 + 0.001 }) / dry(2.1)).toBeCloseTo(1, 2);
    expect(at(0, { trim: RISER })).toBeCloseTo(1.2 * dry(0), 2);
  });

  it("is a fifth lighter on the plinth band, of stones 84 cm long that change by the course, without a streak", () => {
    const band = (x: number, y: number, o: Partial<WallAt> = {}) => trim({ night: 0, trim: BAND, q: [x, y], ...o }).k[0]!;
    expect(band(3, 7)).toBeCloseTo(1.2, 3);
    expect(band(3, 7, { drawn: (u) => (u > 16 && u < 17 ? { fine: 1 } : {}) })).toBeCloseTo(1.2, 3);
    // No stucco: the paint's own hue.
    const c = trim({ night: 0, trim: BAND, albedo: [0.4, 0.2, 0.1] }).paint;
    expect(c[1]! / c[0]!).toBeCloseTo(0.5, 4);
    const joint = (x: number, y: number) => band(x, y) < 0.62 * band(x + 0.2, y);
    expect([joint(0.84, 1.88), joint(1.68, 1.88), joint(1.26, 1.88)]).toEqual([true, true, false]);
    expect([joint(0.84, 1.47), joint(1.26, 1.47), joint(2.1, 1.47)]).toEqual([false, true, true]);
    // The board under a shop window has none.
    expect(trim({ night: 0, trim: RISER, q: [0.84, 1.88] }).k[0]).toBeCloseTo(trim({ night: 0, trim: RISER, q: [1.04, 1.88] }).k[0]!, 6);
  });
});

describe("the blocks", () => {
  const LAMP = [0, 1];
  /** A block's light at so far from its joints, in the light from over it. */
  const block = (x: number, y: number, o: { rough?: number; px?: number; seen?: number; lamp?: readonly number[] } = {}): number =>
    wear("wearBlock", [[x, y], [4, 7], o.rough ?? 0.5, o.px ?? 0.001, o.seen ?? 1, [...(o.lamp ?? LAMP)]]).value as number;
  const own = block(0.3, 0.2);

  it("stand out of a joint of 25 mm: bright over, dark under, their sides by the light along the wall", () => {
    expect(block(0.3, 0.0115)).toBeCloseTo(0.4, 3);
    expect(block(0.3, 0.0135) / own).toBeCloseTo(0.6, 3);
    expect(block(0.3, -0.0135) / own).toBeCloseTo(1.42, 3);
    expect(block(0.3, -0.0355) / own).toBeCloseTo(1.42, 3);
    expect(block(0.3, -0.0375) / own).toBeCloseTo(1, 3);
    expect(block(0.03, 0.2) / own).toBeCloseTo(1, 3);
    expect(block(0.03, 0.2, { lamp: [-1, 0] }) / own).toBeCloseTo(1.42, 3);
    expect(block(-0.03, 0.2, { lamp: [-1, 0] }) / own).toBeCloseTo(0.6, 3);
  });

  it("have a joint that wanders by 7 mm and corners knocked off, 3 to 8.5 cm", () => {
    expect(block(0.3, 0.017, { rough: 0 })).toBeCloseTo(0.4, 3);
    expect(block(0.3, 0.021, { rough: 0 })).toBeGreaterThan(0.5);
    // Where the noise is over 0.56: 8.5 cm less three times the wander.
    expect(block(0.05, 0.05, { rough: 0.57 }) / own).toBeLessThan(0.7);
    expect(block(0.05, 0.05, { rough: 0.57 })).toBeLessThan(0.8 * block(0.07, 0.07, { rough: 0.57 }));
    expect(block(0.05, 0.05, { rough: 0.55 })).toBeCloseTo(own, 3);
  });

  it("differ by an eighth each way, and are gone with their drawing", () => {
    const tones = Array.from({ length: 60 }, (_, i) => wear("wearBlock", [[0.3, 0.2], [i, 3], 0.5, 0.001, 1, LAMP]).value as number);
    expect(Math.min(...tones)).toBeGreaterThanOrEqual(0.87);
    expect(Math.min(...tones)).toBeLessThan(0.885);
    expect(Math.max(...tones)).toBeLessThanOrEqual(1.13);
    expect(Math.max(...tones)).toBeGreaterThan(1.115);
    expect(block(0.3, 0.01, { seen: 0 })).toBe(1);
    expect(block(0.3, 0.01, { seen: 0.5 })).toBeCloseTo(0.7, 3);
  });

  const at = (q: readonly [number, number], o: Partial<WallAt> = {}) => wall({ night: 0, q, ...o });
  const FLAT = 1.55 * 0.62;

  it("are 42 by 84 cm on a ground floor, all a little darker than the plaster, in stucco", () => {
    // Over the damp: the joints of the courses and the upright ones, half a block on by turns.
    const joint = (x: number, y: number) => at([x, y]).k[0]! < 0.42 * FLAT;
    expect([2.94, 3.36].map((y) => joint(1.9, y))).toEqual([true, true]);
    expect([2.73, 3.15, 3.57].map((y) => joint(1.9, y))).toEqual([false, false, false]);
    expect([0.84, 1.68, 1.26].map((x) => joint(x, 3.15))).toEqual([false, false, true]);
    expect([0.84, 1.68, 1.26].map((x) => joint(x, 2.73))).toEqual([true, true, false]);
    const tones = Array.from({ length: 21 }, (_, i) => at([0.84 * i + 0.4, 3.15], { bays: 6 }).k[0]! / FLAT);
    const mean = tones.reduce((s, x) => s + x, 0) / tones.length;
    expect(mean).toBeGreaterThan(0.93);
    expect(mean).toBeLessThan(1.03);
    expect(at([2, 3.15], { albedo: [0.4, 0.2, 0.1] }).paint[1]! / at([2, 3.15], { albedo: [0.4, 0.2, 0.1] }).paint[0]!).toBeGreaterThan(0.6);
    expect(at([2, 3.15]).out["wearDeep"]).toBeCloseTo(0.3, 6);
  });

  it("are drawn from 9.5 cm to a pixel on, whole at 3.8", () => {
    const depth = (px: number) => 1 - at([2.1, 3.36], { px }).k[0]! / at([2.1, 3.36], { px: 0.2 }).k[0]!;
    expect(depth(0.0955)).toBeCloseTo(0, 6);
    expect(depth(0.19 / 3.5) / depth(0.19 / 2.6)).toBeGreaterThan(1.5);
    expect(depth(0.0379)).toBeGreaterThan(0.33);
    expect(depth(0.19 / 5) / depth(0.19 / 3.5)).toBeCloseTo(2, 0);
  });

  it("keep 0.4 of their drawing where a shop's board hangs, 65 cm each way of its middle", () => {
    const flat = 1.55 * 0.62 * 0.98;
    const dark = (y: number, style: number) => 1 - at([1.26, y], { style }).k[0]! / flat;
    // The shop's bit is 8; an upright joint up the course under the first storey.
    expect(dark(3.15, 9) / dark(3.15, 1)).toBeCloseTo(0.4, 2);
    expect(dark(3.15, 1)).toBeCloseTo(0.6, 2);
    const course = at([2.1, 2.52], { style: 9 }).k[0]! / at([2.1, 2.52]).k[0]!;
    expect(course).toBeCloseTo(1, 3);
  });

  it("turn the corners over the ground floor, 54 and 34 cm by turns, a seventh proud of the wall", () => {
    const far = (x: number, y: number, o: Partial<WallAt> = {}) => at([x, y], { px: 0.2, ...o }).k[0]!;
    // Too far off to draw a joint, near enough for the stones: a pixel of 20 cm goes over their edge.
    expect(far(0.01, 7) / FLAT).toBeCloseTo(1.14, 2);
    const stone = (y: number) => {
      let x = 0.2;
      while (x < 0.9 && at([x, y]).out["wearDeep"] !== 0.45) x += 0.005;
      return x;
    };
    expect(stone(6.93)).toBeCloseTo(0.35, 1);
    expect(stone(6.93)).toBeLessThan(0.37);
    expect(stone(7.35)).toBeGreaterThan(0.53);
    expect(stone(7.35)).toBeLessThan(0.57);
    // At the wall's end as at its start, not on an ochre house, and no wider than the pier leaves in a narrow bay.
    expect(at([8.9, 7]).out["wearDeep"]).toBeCloseTo(0.2, 3);
    expect(at([0.1, 7], { hue: [0.5, 0.49, 0.2] }).out["wearDeep"]).toBeCloseTo(0.45, 3);
    expect([at([0.24, 7.35], { bay: 1.5 }).out["wearDeep"], at([0.27, 7.35], { bay: 1.5 }).out["wearDeep"]]).toEqual([expect.closeTo(0.2, 3), 0.45]);
  });
});

describe("the colour of a wall under the neons", () => {
  const lit = (house: readonly number[], globals: How["globals"], night = 1, light: readonly number[] = [0.5, 0.5, 0.5]): number[] => wear("wearLit", [[...house], [...light], night], { neon: true, globals: { wearWall: 1, ...globals } }).value as number[];
  /** Blue over red, and so on: which way a colour leans. */
  const ratio = (c: readonly number[], a: number, b: number) => c[a]! / c[b]!;
  const RED = [0.4, 0.3, 0.2];

  it("is deeper than they leave it, more in its dark tone, as bright", () => {
    expect(ratio(lit(RED, { wearDeep: 0 }), 2, 0)).toBeCloseTo(0.5 ** 1.45, 4);
    expect(ratio(lit(RED, { wearDeep: 1 }), 2, 0)).toBeCloseTo(0.5 ** 1.95, 4);
    expect(seenOf(lit(RED, { wearDeep: 1 }))).toBeCloseTo(seenOf(RED), 6);
    expect(lit(RED, { wearDeep: 1 }, 0)).toEqual(RED);
    expect(lit(RED, { wearWall: 0 })).toEqual(RED);
  });

  it("goes cold in the dark of a bluish house: from 1.02 of blue over red, whole at 1.12", () => {
    const cold = (blue: number) => ratio(lit([0.3, 0.3, 0.3 * blue], { wearDeep: 1 }), 2, 0) / blue ** 1.95;
    expect(cold(1.01)).toBeCloseTo(1, 4);
    expect(cold(1.07)).toBeCloseTo(1.05 / 0.93, 3);
    expect(cold(1.13)).toBeCloseTo(1.1 / 0.86, 3);
    const c = lit([0.3, 0.3, 0.36], { wearDeep: 1 });
    expect(ratio(c, 1, 0)).toBeCloseTo(0.96 / 0.86, 3);
    expect(ratio(lit([0.3, 0.3, 0.36], { wearDeep: 0 }), 2, 0)).toBeCloseTo(1.2 ** 1.45, 4);
  });

  const WARM = { wearWarm: 1, wearOwn: [1.4, 0.95, 0.7] };
  it("is less deep on a warm plaster, which the neons already turn to a full red", () => {
    expect(ratio(lit([0.4, 0.2, 0.2], { ...WARM, wearDeep: 0 }), 2, 0)).toBeCloseTo(0.5 ** 1.1, 4);
    expect(ratio(lit([0.4, 0.2, 0.2], { ...WARM, wearDeep: 1 }), 2, 0)).toBeCloseTo(0.5 ** 1.4, 4);
  });

  it("goes back to a warm plaster's own hue by a green or an amber sign, which made it olive", () => {
    const RUST = [1.4 * 1.14, 0.95 * 0.93, 0.7 * 0.84];
    const OLIVE = [0.3, 0.33, 0.1];
    for (const deep of [0, 1]) {
      const c = lit(OLIVE, { ...WARM, wearDeep: deep });
      // 0.92 of the way: what is left of the green is a twelfth.
      const own = RUST.map((x) => (x / RUST[0]!) ** (deep ? 2.1 : 1.4));
      const was = OLIVE.map((x) => (x / 0.33) ** (deep ? 1.4 : 1.1));
      const [k, w] = [(seenOf(OLIVE) * seenOf(RUST)) / seenOf(own), seenOf(OLIVE) / seenOf(was)];
      own.forEach((x, i) => expect(c[i], `${deep} ${i}`).toBeCloseTo(0.92 * k * x + 0.08 * w * was[i]!, 4));
    }
    // From 0.62 of green over red as it is seen, whole at 0.86.
    const back = (seen: number) => {
      // What the lesser power of the warm houses turns to so much green.
      const green = [0.4, 0.4 * seen ** (1 / 1.1), 0.4];
      return 1 - ratio(lit(green, { ...WARM, wearDeep: 0 }), 2, 0);
    };
    expect(back(0.6)).toBeCloseTo(0, 4);
    expect(back(0.65)).toBeGreaterThan(0.01);
    expect(back(0.74)).toBeGreaterThan(0.2);
    expect(back(0.74)).toBeLessThan(0.45);
  });

  it("is silver on a grey house, bluish by a cold light and by a violet one, light and dark", () => {
    const c = lit([0.3, 0.36, 0.36], { wearSilver: 1, wearDeep: 0 });
    const rich = [0.3 / 0.36, 1, 1].map((x) => x ** 1.45).map((x, i) => x * [0.86, 1.07, 1][i]!);
    expect(ratio(c, 0, 1)).toBeCloseTo(rich[0]! / rich[1]!, 3);
    expect(ratio(c, 2, 1)).toBeCloseTo(1 / 1.07, 3);
    for (const [deep, hex] of [[0, "#6e7ab4"], [1, "#2d3464"]] as const) {
      const violet = lit([0.36, 0.2, 0.36], { wearSilver: 1, wearDeep: deep });
      const own = hexOf(hex);
      const turned = [1, (0.2 / 0.36) ** (deep ? 1.95 : 1.45), 1].map((x, i) => x * [0.86, 1.07, 1][i]!);
      const [a, b] = [seenOf([0.36, 0.2, 0.36]) / seenOf(own), seenOf([0.36, 0.2, 0.36]) / seenOf(turned)];
      own.forEach((x, i) => expect(violet[i], `${hex} ${i}`).toBeCloseTo(0.8 * a * x + 0.2 * b * turned[i]!, 3));
    }
  });

  it("knows a grey plaster by its green over red: from 0.88 to 0.93, and none past 1.06, where it is a blue one", () => {
    const silver = (g: number) => wall({ q: [3, 7], hue: [0.5, 0.5 * g, 0.5] }).out["wearSilver"] as number;
    expect([0.875, 0.905, 0.935, 1.015, 1.04, 1.065].map((g) => Number(silver(g).toFixed(2)))).toEqual([0, 0.5, 1, 1, 0.5, 0]);
    const own = wall({ q: [3, 7], hue: [0.5, 0.4, 0.3] }).out["wearOwn"] as number[];
    expect(seenOf(own)).toBeCloseTo(1, 6);
    expect(ratio(own, 2, 0)).toBeCloseTo(0.6, 6);
  });

  it("is a brick's own where it is bare: four fifths of its hue, a hair of the light's, a quarter lighter", () => {
    const BRICK = [0.5, 0.2, 0.2];
    const g = { wearBare: 1, wearBrick: BRICK, wearWall: 0, wearKiln: 1 };
    const c = lit([0.3, 0.3, 0.3], g, 1, [0.2, 0.6, 0.2]);
    const hue = BRICK.map((x) => 0.2 + 0.8 * (x / seenOf(BRICK)));
    const light = [0.2, 0.6, 0.2].map((x) => x / seenOf([0.2, 0.6, 0.2]));
    hue.forEach((x, i) => expect(c[i]).toBeCloseTo(0.3 * 1.24 * (0.96 * x + 0.04 * light[i]!), 4));
    expect(lit([0.3, 0.3, 0.3], g, 0)).toEqual([0.3, 0.3, 0.3]);
    // Darker on the ochre houses.
    expect(wall({ q: [3, 7], drawn: { coarse: 1.2 }, hue: [0.5, 0.49, 0.2] }).out["wearKiln"]).toBeCloseTo(0.65, 6);
    expect(wall({ q: [3, 7], drawn: { coarse: 1.2 } }).out["wearKiln"]).toBe(1);
  });

  it("keeps a brick red through the mist, up to 70 m, less and less to 130", () => {
    const air = (dist: number, o: How["globals"] = {}) => wear("airOf", [[0.3, 0.3, 0.1], dist], { neon: true, globals: { wearBare: 1, wearBrick: [0.5, 0.2, 0.2], neonNight: 1, glass: [0, 0, 0, 0], ...o } }).value as number[];
    const hue = 0.2 + 0.8 * (0.5 / seenOf([0.5, 0.2, 0.2]));
    const grey = seenOf([0.3, 0.3, 0.1]);
    expect(air(69)[0]).toBeCloseTo(0.03 + 0.9 * hue * grey, 4);
    expect(air(100)[0]).toBeCloseTo(0.3 + 0.45 * (hue * grey - 0.3), 4);
    expect(air(131)[0]).toBeCloseTo(0.3, 6);
    expect(air(10, { neonNight: 0 })[0]).toBeCloseTo(0.3, 6);
    expect(air(10, { glass: [0, 0, 0, 1] })[0]).toBeCloseTo(0.3, 6);
  });

  it("is deeper by day too, the silver house bluish, and the sun and the shade have their own tones", () => {
    const day = (albedo: readonly number[], moon: number, o: How["globals"] = {}) => wear("dayOf", [[...albedo], moon], { globals: { wearWall: 1, wearDay: [1, 1], selfLit: 0.5, ...o } }).value as number[];
    expect(ratio(day(RED, 0), 2, 0)).toBeCloseTo(0.5 ** 1.5, 4);
    expect(day(RED, 0, { selfLit: 1 })).toEqual(RED);
    expect(day(RED, 0, { wearWall: 0 })).toEqual(RED);
    const silver = day([0.4, 0.4, 0.4], 0, { wearSilver: 1 });
    expect(ratio(silver, 0, 2)).toBeCloseTo((0.86 / 1.16) ** 1.5, 4);
    expect(ratio(silver, 1, 2)).toBeCloseTo((0.98 / 1.16) ** 1.5, 4);
    const toned = (moon: number) => day([0.4, 0.4, 0.4], moon, { wearDay: [1.5, 0.5] })[0]! / 0.4;
    expect([toned(-1), toned(0), toned(0.5), toned(1), toned(2)].map((x) => Number(x.toFixed(4)))).toEqual([1.5, 1.5, 1, 0.5, 0.5]);
  });
});
