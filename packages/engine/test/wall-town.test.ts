import { describe, expect, it } from "vitest";
import { WALL_TOWN_GLSL } from "../src/npr/wall-town";
import { type TownAt, town } from "./town-wall";
import { type Patterns, seenOf, tilesOf, wear } from "./worn-wall";

/** The worn walls of the houses without a front of 2077 (`npr/wall-town.ts`, ADR-0143 P3a-3), a number at a time from both sides. */

const smooth = (from: number, to: number, x: number): number => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };
/** A wall without windows, 4.75 m under its cornice and far from its foot and ends: nothing there but the open wall. */
const OPEN = { q: [4.5, 8], style: 5 } as const;
/** The least of the noise at which a wall has lost its plaster; both patterns weigh 0.17 at their middle. */
const needs = (o: Partial<TownAt> = {}): number => {
  let [lo, hi] = [0, 2];
  for (let i = 0; i < 16; i++) {
    const c = (lo + hi) / 2;
    if (town({ ...OPEN, ...o, drawn: { coarse: c } }).bare > 0.5) hi = c;
    else lo = c;
  }
  return 0.66 * hi + 0.17;
};
/** How much sooner the plaster goes there than on the open wall. */
const sooner = (o: Partial<TownAt>): number => needs({ state: o.state ?? 1, of: o.of ?? "plaster" }) - needs(o);
const light = (o: Partial<TownAt> = {}): number => town({ ...OPEN, ...o }).k[0]!;

describe("where the plaster of a city wall is off", () => {
  it("goes by the wall's state: more from 0.65 to 1, a little less for a whole over 1", () => {
    const from = (s: number) => 0.99 - 0.1 * s - 0.03 * smooth(0.65, 1, s) + 0.04 * Math.max(s - 1, 0);
    for (const s of [0.25, 0.5, 0.75, 0.875, 1, 1.5, 2]) expect(needs({ state: s }), String(s)).toBeCloseTo(from(s), 3);
  });

  it("begins by the ends, the drainpipe, the cornice, the foot and the corners of the sills", () => {
    // Whole, half and none of 0.14: 15 to 95 cm from the end, 10 to 80 from the pipe, 15 to 115 under the cornice, 55 to 210 over the foot.
    for (const [x, share] of [[0.14, 1], [0.55, 0.5], [0.96, 0], [8.86, 1], [8.45, 0.5]] as const) expect(sooner({ q: [x, 8] }), `end ${x}`).toBeCloseTo(0.14 * share, 3);
    // Four metres in from the end, a pipe a quarter of a metre from it: only the pipe counts where the corner no longer does.
    for (const pipe of [1, 2] as const) for (const [x, share] of [[0.7, 0.5], [0.96, 1 - smooth(0.1, 0.8, 0.71)]] as const) expect(sooner({ q: [pipe === 1 ? x : 9 - x, 8], pipe }), `pipe ${pipe} ${x}`).toBeCloseTo(0.14 * share, 3);
    for (const [down, share] of [[0.14, 1], [0.65, 0.5], [1.16, 0]] as const) expect(sooner({ q: [4.5, 12.75 - down] }), `cornice ${down}`).toBeCloseTo(0.14 * 0.78 * share, 3);
    for (const [y, share] of [[0.5, 1], [1.325, 0.5], [2.11, 0]] as const) expect(sooner({ q: [4.5, y] }), `foot ${y}`).toBeCloseTo(0.14 * share, 3);
    // Under the sill of the window from 3.9 m on, 7.47 up: whole by its corner, half 45 cm down.
    for (const [down, share] of [[0.19, 1], [0.45, 0.5], [0.72, 0]] as const) expect(sooner({ style: 1, q: [3.9, 7.47 - down] }), `sill ${down}`).toBeCloseTo(0.14 * 0.6 * share, 3);
  });

  it("is spared by a shop's ground floor", () => {
    expect(sooner({ q: [4.5, 0.5], shop: true })).toBeCloseTo(0.14 * 0.4, 3);
    expect(sooner({ q: [4.5, 12.7], shop: true })).toBeCloseTo(0.14 * 0.78, 3);
  });

  it("weighs a noise of 11 m, one of 2.7 and one of 0.9; a phone takes the last at its middle", () => {
    // Bare just over 0.86.
    const bare = (coarse: number, fine: number, lite = false) => town({ ...OPEN, lite, drawn: { coarse, fine } }).bare > 0.5;
    const edge = (fine: number, lite: boolean) => (0.86 - (lite ? 0.036 : 0) - fine * (lite ? 0.28 : 0.34)) / 0.66;
    for (const lite of [false, true]) for (const fine of [0.3, 0.9]) expect([bare(edge(fine, lite) - 0.003, fine, lite), bare(edge(fine, lite) + 0.003, fine, lite)], `${lite} ${fine}`).toEqual([false, true]);
    const tiles = (lite: boolean) => tilesOf((u) => town({ ...OPEN, q: [u, 8], lite })).map((x) => Number(x.toFixed(2)));
    // The two noises, the runs of water, the fray, the rubbed paint and the cracks.
    expect(tiles(false)).toEqual([11, 2.7, 1.3, 0.9, 1.9, 3]);
    expect(tiles(true)).toEqual([11, 2.7]);
    const up = (y: number) => town({ ...OPEN, q: [4.5, y] }).looks[4]!.at[1]!;
    expect(1 / (up(8.1) - up(8))).toBeCloseTo(3.7 / 0.1, 3);
  });

  it("leaves the crumbs out from afar, by a reading of the noise blurred by 2.5 levels", () => {
    const sees = (o: Partial<TownAt>) => town({ ...OPEN, ...o });
    expect(sees({ px: 0.03 }).looks.map((l) => l.blur).filter((b) => b > 0)).toEqual([2.5]);
    expect(sees({ px: 0.021 }).looks.some((l) => l.blur > 0)).toBe(false);
    // A crumb 0.34 over the wall's edge where the blurred noise has nothing of it: it takes 0.28 of that.
    const over = (px: number, inside: number) => sees({ px, drawn: (_u: number, _v: number, _s: string, blur: number): Partial<Patterns> => ({ coarse: (0.86 + inside - 0.34) / 0.66, fine: blur > 0 ? 0 : 1 }) }).bare > 0.5;
    for (const [px, spared] of [[0.0221, 0.212], [0.026, 0.112], [0.031, 0.012]] as const) expect([over(px, 0.28 - spared - 0.006), over(px, 0.28 - spared + 0.006)], String(px)).toEqual([false, true]);
  });

  it("keeps 17 cm off the glass, and ends in the painted frame", () => {
    // The right jamb of the window is at 5.1 m.
    const bare = (x: number) => town({ q: [x, 8], drawn: { coarse: 2 } }).bare;
    expect([bare(5.26), bare(5.28)]).toEqual([0, 1]);
  });

  it("fades from 95 m to 150, on a phone from 55 to 90, and is on no roof", () => {
    const at = (dist: number, lite = false) => town({ ...OPEN, dist, lite, drawn: { coarse: 1.5 } }).bare;
    for (const [d, share] of [[94, 1], [122.5, 0.5], [151, 0]] as const) expect(at(d), String(d)).toBeCloseTo(share, 5);
    for (const [d, share] of [[54, 1], [72.5, 0.5], [91, 0]] as const) expect(at(d, true), `phone ${d}`).toBeCloseTo(share, 5);
    expect(town({ ...OPEN, n: [0, 1, 0], drawn: { coarse: 1.5 } }).bare).toBe(0);
  });
});

describe("the plinth of a worn wall", () => {
  const plinth = (down: number, o: Partial<TownAt> = {}) => ({ storey: 0, style: 0, bay: 0, bays: 0, q: [30, 0.55 - down], ...o }) as Partial<TownAt>;
  it("chips from its upper edge down to 40 cm, with 0.6 of the loss of a foot", () => {
    for (const [down, share] of [[0.05, 1], [0.23, 0.5]] as const) expect(sooner(plinth(down)), String(down)).toBeCloseTo(0.14 * 0.6 * share, 3);
    const bare = (down: number) => town({ ...OPEN, ...plinth(down), drawn: { coarse: 2 } }).bare > 0.5;
    expect([bare(0.395), bare(0.405)]).toEqual([true, false]);
  });

  it("has a darker brick than the wall", () => {
    const kiln = (o: Partial<TownAt>) => town({ ...OPEN, ...o, drawn: { coarse: 2 } }).out["wearKiln"];
    expect([kiln({}), kiln(plinth(0.1))]).toEqual([expect.closeTo(1.4, 6), expect.closeTo(0.98, 6)]);
  });

  it("is damp to 30 cm under its edge", () => {
    const k = (down: number) => light(plinth(down));
    expect(k(0.09)).toBeCloseTo(1 - 0.36 * 0.98, 3);
    expect(k(0.31)).toBeCloseTo(1, 3);
  });
});

describe("the bare patches of an old wall", () => {
  const patch = (q: readonly number[], bays: number, bay: number, floors: number, house: number) => wear("townPatch", [[...q], bays, bay, 3.75, 3, floors, house]).value as number;

  it("are one to ten metres or so of a wall, between two windows, in the middle of one of the first two storeys", () => {
    const rows = new Set<number>();
    /** The piers and the storeys that have one: 38 cm deep at its very middle, by nothing else than those. */
    const spots = (bays: number, floors: number, house: number) => Array.from({ length: bays + 1 }, (_, k) => [0, 1, 2, 3].filter((row) => patch([3 * k, 5.25 + 3 * row], bays, 3, floors, house) > 0.3799).map((row) => ({ k, row }))).flat();
    for (const [bays, many] of [[2, 1], [4, 1], [5, 2], [8, 2], [9, 3]] as const) for (const house of [0.137, 7.8, 20.1]) {
      const found = spots(bays, 4, house);
      expect(found, `${bays} ${house}`).toHaveLength(many);
      for (const { k, row } of found) {
        expect(k).toBeGreaterThan(0);
        expect(k).toBeLessThan(bays);
        rows.add(row);
      }
    }
    expect([...rows].sort()).toEqual([0, 1]);
    // A wall of one window has no pier: none at its end.
    for (let i = 0; i < 20; i++) expect(spots(1, 4, 0.137 * i)).toEqual([]);
    // A house of one storey over its ground floor has them in that one.
    for (const house of [0.137, 7.8, 20.1, 33]) expect(spots(5, 1, house).map((s) => s.row)).toEqual([0, 0]);
  });

  it("stand in the middle third of their ten metres", () => {
    // Bays of 40 cm: a patch stands within 20 cm of its place.
    const places = Array.from({ length: 60 }, (_, house) => Array.from({ length: 26 }, (_, k) => 0.4 * k).find((x) => patch([x, 5.25], 50, 0.4, 1, 0.137 * house) > 0)! / 10);
    expect(Math.min(...places)).toBeGreaterThan(0.32);
    expect(Math.min(...places)).toBeLessThan(0.4);
    expect(Math.max(...places)).toBeGreaterThan(0.6);
    expect(Math.max(...places)).toBeLessThan(0.68);
    // One to ten metres where the wall does not say how long it is.
    expect(Array.from({ length: 14 }, (_, k) => patch([3 * k, 5.25], 0, 3, 1, 7.8)).filter((d) => d > 0)).toHaveLength(4);
  });

  it("are 76 cm by a metre, frayed by the noise, on an old plastered wall alone", () => {
    const x = [3, 6].find((p) => patch([p, 5.25], 3, 3, 1, 102 * 0.137) > 0)!;
    const bare = (dx: number, dy: number, o: Partial<TownAt> = {}) => town({ q: [x + dx, 5.25 + dy], floors: 1, bays: 3, ...o }).bare > 0.5;
    expect([bare(0.375, 0), bare(0.385, 0), bare(0, 0.49), bare(0, 0.51)]).toEqual([true, false, true, false]);
    // 0.8 of the noise over its middle: at 0.6 of it 8 cm further out.
    const frayed = (dx: number) => bare(dx, 0, { drawn: { fine: 0.6 } });
    expect([frayed(0.455), frayed(0.465)]).toEqual([true, false]);
    expect([bare(0, 0, { state: 0.875 }), bare(0, 0, { state: 2 }), light({ q: [x, 5.25], floors: 1, style: 1, of: "concrete" }) !== 1, bare(0, 0, { floors: 0 }), bare(0, 0, { style: 5 }), bare(0, 0, { lite: true })]).toEqual([false, true, false, false, false, true]);
  });
});

describe("the chips of a high plinth", () => {
  const chip = (x: number, down: number, house: number) => wear("townChip", [[x, down], house]).value as number;
  /** The chip of a piece of the plinth, seven metres by two: its middle, and half as wide and as high as it is. */
  const chipOf = (house: number, along: number, row: number) => {
    let at = { x: 0, y: 0, deep: 0 };
    for (let step = 0.12, [x0, y0, x1, y1] = [0, 0.6, 7, 1.6]; step > 0.0005; step /= 3, [x0, y0, x1, y1] = [at.x - 3 * step, at.y - 3 * step, at.x + 3 * step, at.y + 3 * step]) {
      for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) {
        const deep = chip(7 * along + x, 2 * row + y, house);
        if (deep > at.deep) at = { x, y, deep };
      }
    }
    const edge = (dx: number, dy: number) => { let [lo, hi] = [0, 0.5]; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; if (chip(7 * along + at.x + c * dx, 2 * row + at.y + c * dy, house) > 0) lo = c; else hi = c; } return lo; };
    return { ...at, wide: edge(1, 0), high: edge(0, 1) };
  };

  it("are one to seven metres and to two of its height, 0.9 to 1.3 m under its edge", () => {
    const found = [0.137, 11.3, 27.1].flatMap((house) => [0, 1, 2, 3].flatMap((along) => [0, 1].map((row) => chipOf(house, along, row))));
    expect(Math.min(...found.map((s) => s.deep))).toBeGreaterThan(0.13);
    const [along, down, wide] = [found.map((s) => s.x / 7), found.map((s) => s.y), found.map((s) => s.wide)];
    const within = (a: readonly number[], [lo, hi]: readonly [number, number], slack: number) => {
      expect(Math.min(...a)).toBeGreaterThan(lo - slack / 4);
      expect(Math.min(...a)).toBeLessThan(lo + slack);
      expect(Math.max(...a)).toBeLessThan(hi + slack / 4);
      expect(Math.max(...a)).toBeGreaterThan(hi - slack);
    };
    within(along, [0.2, 0.8], 0.08);
    within(down, [0.9, 1.3], 0.06);
    // 30 to 60 cm wide with their frayed edge.
    within(wide, [0.17, 0.3], 0.04);
    for (const s of found) expect(s.high / s.wide).toBeCloseTo(0.8, 1);
  });

  it("are bare on an old plastered plinth, frayed by the noise", () => {
    const house = 102 * 0.137;
    const s = chipOf(house, 0, 0);
    const bare = (dx: number, o: Partial<TownAt> = {}) => town({ storey: 0, style: 0, bay: 0, bays: 0, q: [s.x + dx, 0.55 - s.y], ...o }).bare > 0.5;
    expect([bare(s.wide - 0.01), bare(s.wide + 0.02)]).toEqual([true, false]);
    expect(bare(0, { state: 0.875 })).toBe(false);
    expect(light({ storey: 0, style: 0, bay: 0, bays: 0, q: [s.x, 0.55 - s.y], of: "concrete" })).toBeCloseTo(1, 6);
    // A quarter of the noise under its middle eats 8 cm of the least half; a tenth of that is left at 0.2.
    const deep = chip(s.x, s.y, house);
    const gone = (fine: number) => !bare(0, { drawn: { fine } });
    expect([gone(0.5 - deep / 0.25 - 0.03), gone(0.5 - deep / 0.25 + 0.03)]).toEqual([true, false]);
  });
});

describe("the water on a city wall", () => {
  it("is damp at the foot, by the state, a half at the most", () => {
    for (const [state, wet] of [[0.5, 0.26], [1, 0.36], [1.5, 0.46], [2, 0.5]] as const) expect(light({ q: [4.5, 0], state }), String(state)).toBeCloseTo(1 - 0.98 * wet, 3);
  });

  it("runs from under the cornice, 0.9 m to 2.5, an eighth stronger on an old wall, and not on a phone", () => {
    const run = (down: number, o: Partial<TownAt> = {}) => 1 - light({ q: [4.5, 12.75 - down], drawn: { fine: 0.85, coarse: 0.5 }, ...o });
    const much = 0.42 * 0.45;
    expect(run(0.3)).toBeCloseTo(1.13 * much, 3);
    expect(run(0.3, { state: 0.875 })).toBeCloseTo(0.875 * much, 3);
    expect(run(0.3, { state: 2, drawn: { fine: 0.85, coarse: 0.1 } })).toBeCloseTo(1.5 * 1.13 * much, 3);
    expect(run(1, { drawn: { fine: 0.85, coarse: 0 } })).toBeCloseTo(0, 3);
    expect(run(0.6075, { drawn: { fine: 0.85, coarse: 0 } })).toBeCloseTo(1.13 * much / 2, 3);
    expect(run((0.315 + 1.7) / 2)).toBeCloseTo(1.13 * much / 2, 3);
    expect(run(0.3, { lite: true })).toBeCloseTo(0, 3);
  });

  it("runs from the ends of a sill, stronger on an old wall", () => {
    // 12 cm past the jamb at 5.1 m, 40 cm under the sill.
    const damp = (state: number) => (1 - light({ style: 1, q: [5.22, 7.07], state })) / 0.98 / (0.16 + 0.2 * state);
    const strip = 0.7 * (1 - smooth(0.2, 1.2, 0.4));
    expect(damp(0.875)).toBeCloseTo(strip, 3);
    expect(damp(1)).toBeCloseTo(1.13 * strip, 3);
  });
});

describe("the marks round the brick", () => {
  /** The noise so far under the edge of an open wall at state 1. */
  const under = (by: number) => (0.86 - 0.17 - by) / 0.66;
  it("have a lighter broken edge and cracks that run to it", () => {
    expect(light({ drawn: { coarse: under(0.005) } })).toBeCloseTo(1.45, 3);
    expect(light({ drawn: { coarse: under(0.02) } })).toBeCloseTo(1, 3);
    const crack = (by: number, state = 1) => light({ state, drawn: { coarse: under(by) + (state < 1 ? 0.08 / 0.66 : 0), crack: 1 } });
    expect([crack(0.06), crack(0.12), crack(0.18)]).toEqual([expect.closeTo(0.5, 3), expect.closeTo(0.75, 3), expect.closeTo(1, 3)]);
    expect(crack(0.06, 0.5)).toBeCloseTo(1 - 0.5 * 0.9, 3);
  });

  it("have the paint rubbed off to 60 cm from the ends, more of it on a worn house", () => {
    const rub = (x: number, state = 1, coat = 1) => light({ q: [x, 8], state, drawn: { coat, coarse: 0.1 } }) - 1;
    for (const [state, much] of [[0.5, 0.085], [0.775, 0.1275], [1, 0.17]] as const) expect(rub(0.39, state), String(state)).toBeCloseTo(state === 0.775 ? 0.085 + 0.085 * smooth(0.6, 0.95, 0.75) : much, 3);
    // The strokes there are up to a share of 0.4, a half of it 50 cm in and none from 60 on; a stroke at -s of it is the last of a share s.
    const last = (x: number) => { let [lo, hi] = [0, 1]; for (let i = 0; i < 12; i++) { const c = (lo + hi) / 2; if (rub(x, 1, c) > 0.17 * 0.45 / 2) hi = c; else lo = c; } return 1.1 - 1.4 * hi; };
    expect(last(0.39)).toBeCloseTo(0.4, 2);
    expect(last(0.5)).toBeCloseTo(0.2, 2);
    expect(rub(0.61)).toBeCloseTo(0, 3);
  });

  it("have a brick lighter and darker by the noise, on the screen's own scale", () => {
    const shade = (coarse: number) => (town({ ...OPEN, drawn: { coarse } }).out["wearBrick"] as number[])[0]! / (wear("wearBricks", [[...OPEN.q], [0.001, 0.001]]).value as number[])[0]!;
    for (const coarse of [1.5, 2]) expect(shade(coarse)).toBeCloseTo((0.78 + 0.44 * coarse) ** (1 / 2.2), 3);
  });

  it("have every number of the shader a float, for a card takes no whole one in its place", () => {
    expect(WALL_TOWN_GLSL.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });

  it("have a brick a little redder on a phone, for its picture", () => {
    const of = (lite: boolean) => town({ ...OPEN, lite, drawn: { coarse: 2 } }).out["wearBrick"] as number[];
    expect(of(true).map((c, i) => c / of(false)[i]!)).toEqual([expect.closeTo(1.03, 5), expect.closeTo(0.95, 5), expect.closeTo(0.9, 5)]);
  });

  it("have another brick for a house the neons turn red: its hue, its joint, and how much lighter that is from afar", () => {
    const at = (y: number, px = 0.0005) => { const { out } = town({ q: [4.63, y], style: 5, px, drawn: { coarse: 1.5 } }); return { seam: out["wearSeam"] as number, brick: out["wearBrick"] as number[], ember: out["wearEmber"] as number[] }; };
    const [body, joint] = [at(8.0625), at(8.025)];
    expect([body.seam, joint.seam]).toEqual([expect.closeTo(0, 3), expect.closeTo(1, 3)]);
    const turn = [1.16, 0.77, 0.86];
    body.ember.slice(0, 3).forEach((c, i) => expect(c / body.brick[i]!).toBeCloseTo(turn[i]!, 3));
    expect(body.ember[3]).toBeCloseTo(0.53, 3);
    // A pale sand, #a57c62, in place of the grey one, #a8978c.
    const sand = [0xa5 / 0xa8, 0x7c / 0x97, 0x62 / 0x8c];
    joint.ember.slice(0, 3).forEach((c, i) => expect(c / joint.brick[i]!).toBeCloseTo(turn[i]! * sand[i]!, 3));
    // Its joint is 1.72 times as light, a quarter less of that from 2 cm to a pixel on.
    const lighter = (px: number) => { const { seam, ember } = at(8.025, px); return (ember[3]! * (1 + 0.3 * seam) / 0.53 - 1) / seam; };
    for (const [px, left] of [[0.0115, 1], [0.016, 1 - 0.25 / 2], [0.021, 0.75]] as const) expect(lighter(px), String(px)).toBeCloseTo(0.72 * left, 3);
  });

  it("have that brick by night where the neons turned the house red, 0.53 of the wall's light and not the 1.4 of the other", () => {
    const globals = { wearBare: 1, wearBrick: [0.3, 0.2, 0.16], wearKiln: 1.4, wearEmber: [0.35, 0.15, 0.14, 0.53] };
    const share = (house: readonly number[], night = 1): number => {
      const out = wear("wearLit", [[...house], [0.5, 0.5, 0.5], night], { neon: true, globals }).value as number[];
      return seenOf(out) / seenOf(house);
    };
    const [red, grey, blue] = [[0.6, 0.3, 0.4], [0.4, 0.4, 0.4], [0.3, 0.4, 0.6]].map((house) => share(house));
    expect(red! / blue!).toBeCloseTo(0.53 / 1.4, 3);
    // Half way between the two, as red as blue; by day the neons paint none.
    expect(grey! / blue!).toBeCloseTo((0.53 + 1.4) / 2 / 1.4, 3);
    expect(share([0.6, 0.3, 0.4], 0)).toBeCloseTo(1, 6);
  });
});

describe("a block of slabs", () => {
  const SLAB = { of: "concrete", style: 3, bays: 5 } as const;
  /** 1.6 m up a storey of three, on the slab's upright joint at 6 m. */
  const Y = 8.35;
  it("chips from its own edge, sooner by the joints and the corners", () => {
    // Its broken edge begins 1.7 cm outside of it: the first light that changes.
    const slab = (o: Partial<TownAt>) => {
      let [lo, hi] = [0, 1.5];
      for (let i = 0; i < 14; i++) { const c = (lo + hi) / 2; if (light({ of: "concrete", ...o, drawn: { coarse: c } }) > 1.01) hi = c; else lo = c; }
      return 0.66 * hi + 0.17 + 0.0165;
    };
    for (const s of [0.5, 1, 2]) expect(slab({ state: s }), String(s)).toBeCloseTo(1.03 - 0.1 * s, 2);
    // The rust that runs down the joint is no chip: the light at its edge tells.
    expect(slab({ q: [0.1, 8] })).toBeCloseTo(0.93 - 0.15 * 0.7, 2);
    const rim = (x: number, noise: number) => town({ ...SLAB, q: [x, Y], night: 0, drawn: { coarse: (noise - 0.17) / 0.66 } }).k[0]!;
    expect(rim(6.3, 0.93 - 0.15 * (1 - smooth(0.02, 0.32, 0.3)) - 0.005)).toBeCloseTo(1.45, 2);
  });

  it("shows a rough concrete, darker by day and lighter by night, in a pale broken edge", () => {
    const k = (night: number, coarse: number) => town({ ...OPEN, of: "concrete", night, drawn: { coarse } });
    // Where no rod of its steel is.
    for (const coarse of [1.3, 1.6]) {
      expect(k(0, coarse).k[0]).toBeCloseTo((0.54 + 0.36 * coarse) ** 1.9, 3);
      expect(k(1, coarse).k[0]).toBeCloseTo(1.1 + 0.3 * coarse, 3);
      expect(k(1, coarse).bare).toBe(0);
    }
    const edge = (0.93 - 0.17 - 0.005) / 0.66;
    expect([k(0, edge).k[0], k(1, edge).k[0]]).toEqual([expect.closeTo(1.45, 3), expect.closeTo(1.75, 3)]);
  });

  it("has rods 21 cm apart in its chips, of a rust that is lighter by night", () => {
    const at = (y: number) => town({ ...OPEN, of: "concrete", q: [4.5, y], drawn: { coarse: 1.6 } });
    const rods = Array.from({ length: 1000 }, (_, i) => 7 + 0.001 * i).filter((y) => at(y).bare > 0.5);
    const starts = rods.filter((y, i) => i === 0 || y - rods[i - 1]! > 0.01);
    expect(starts.length).toBeGreaterThan(3);
    starts.slice(1).forEach((y, i) => expect(y - starts[i]!).toBeCloseTo(0.21, 2));
    const { out } = at(rods[5]!);
    expect(out["wearKiln"]).toBeCloseTo(1.47, 6);
    expect((out["wearBrick"] as number[]).map((c) => Math.round(255 * c))).toEqual([0x7a, 0x44, 0x36]);
  });

  it("has rust down its upright joints, broken by a noise of 5.5 m", () => {
    const rust = (x: number, wide: number, drop = 0.6) => town({ ...SLAB, q: [x, Y], drawn: { coarse: wide - 0.05, fine: drop } }).bare;
    expect([rust(6.115, 0.83), rust(6.135, 0.83)]).toEqual([expect.closeTo(0.62, 5), 0]);
    expect([rust(6.0525, 0.69), rust(6.0725, 0.69)]).toEqual([expect.closeTo(0.62, 5), 0]);
    expect(rust(6, 0.555)).toBe(0);
    // Its edge frayed by the drops: 2 cm in for a tenth of theirs.
    expect([rust(6.095, 0.83, 0.5), rust(6.115, 0.83, 0.5)]).toEqual([expect.closeTo(0.62, 5), 0]);
    const reads = (y: number) => town({ ...SLAB, q: [6, y] }).looks.map((l) => l.at[1]!);
    const [a, b] = [reads(8), reads(8.1)];
    expect(b.map((v, i) => 0.1 / (v - a[i]!)).some((tile) => Math.abs(tile - 5.5) < 0.01)).toBe(true);
  });
});
