import { describe, expect, it } from "vitest";
import { coatPattern } from "../src/npr/wall-coat";
import { patternHash } from "../src/npr/wall-paint";
import { type WallAt, wall, wear } from "./worn-wall";

/** The coat of the worn walls (ADR-0143 P3a-3): single strokes of a brush in flat tones, most of them where a painter's brush ends. */

const PLAIN = 1.55;
/** The strokes' texture that puts a point so far inside a stroke once `share` of them are there. */
const inside = (v: number): number => (v + 1.1) / 1.4;

describe("the coat", () => {
  /** x its light, y its depth, with the strokes' texture at `v` for the dark ones and `pale` for the light ones, which lie in the greater tile. */
  const coat = (o: { v?: number; pale?: number; places?: readonly number[]; gather?: number; px?: number; steep?: number }): number[] =>
    wear("wallCoat", [[0.5, 0], [...(o.places ?? [0, 0])], 0, o.gather ?? 0.5, o.px ?? 0.001, 1], { steep: o.steep ?? 0, drawn: (u) => ({ coat: inside(u > 0.3 ? (o.pale ?? -1.1) : (o.v ?? -1.1)) }) }).value as number[];

  it("has four flat tones, each under a third lighter than the one before it on the screen, and thin strokes between them", () => {
    expect(coat({})).toEqual([PLAIN, 0.45]);
    expect(coat({ pale: 0 })[0]).toBeCloseTo(2.12, 6);
    expect(coat({ v: 0 })[0]).toBeCloseTo(1.12, 6);
    expect(coat({ v: 0, places: [1, 0] })[0]).toBeCloseTo(0.84, 6);
    // The dark ones lie over the pale.
    expect(coat({ v: 0, pale: 0 })[0]).toBeCloseTo(1.12, 6);
    const screen = [0.84, 1.12, PLAIN, 2.12].map((x) => x ** (1.9 / 2.2));
    for (let i = 1; i < 4; i++) expect(screen[i]! / screen[i - 1]!).toBeLessThan(1.33);
    // The later half of the strokes there is thin: 0.45 of its tone.
    expect(coat({ v: -0.12 })[0]).toBeCloseTo(PLAIN - 0.45 * (PLAIN - 1.12), 6);
    expect(coat({ pale: -0.2 })[0]).toBeCloseTo(PLAIN + 0.45 * (2.12 - PLAIN), 6);
    expect([-0.07, -0.09].map((v) => coat({ v })[0]! < 1.13)).toEqual([true, false]);
    // How deep in the wall's own colour: the pale none of it, the darkest all.
    expect([coat({ pale: 0 }), coat({ v: 0 }), coat({ v: 0, places: [1, 0] })].map((c) => Number(c[1]!.toFixed(3)))).toEqual([0, 0.8, 1]);
  });

  /** The share of the strokes there: a stroke whose turn is just under it shows. */
  const share = (tone: number, o: { places?: readonly number[]; gather?: number; pale?: boolean }): number => {
    let [lo, hi] = [0, 1.1];
    for (let i = 0; i < 14; i++) {
      const s = (lo + hi) / 2;
      const c = coat({ ...o, ...(o.pale ? { pale: -s, v: -1.1 } : { v: -s, pale: -1.1 }) } as never)[0]!;
      if (Math.abs(c - PLAIN) > Math.abs(tone - PLAIN) / 5) lo = s;
      else hi = s;
    }
    return lo;
  };

  it("has two elevenths of the dark strokes on the open wall, a third more where they hang, gathered by the coarse noise", () => {
    expect(share(1.12, {})).toBeCloseTo(0.18, 2);
    expect(share(1.12, { places: [0.4, 0] })).toBeCloseTo(0.308, 2);
    expect(share(1.12, { gather: 0.7 })).toBeCloseTo(0.26, 2);
    expect(share(1.12, { gather: 0.3 })).toBeCloseTo(0.1, 2);
    expect(share(1.12, { places: [1, 0], gather: 1.7 })).toBeCloseTo(0.95, 2);
  });

  it("has a third of the deepest ones there, from a third of a place on, and a quarter of the pale ones, where the dark are not", () => {
    const deep = (places: number) => {
      let s = 0;
      while (s < 1 && Math.abs(coat({ v: -s, places: [places, 0] })[0]! - 0.84) < 0.14) s += 0.005;
      return s;
    };
    expect(deep(1)).toBeCloseTo(0.34, 1);
    expect(deep(1)).toBeGreaterThan(0.32);
    expect(deep(0.675)).toBeCloseTo(0.17, 1);
    expect(deep(0.34)).toBe(0);
    expect(share(2.12, { pale: true })).toBeCloseTo(0.26, 2);
    expect(share(2.12, { pale: true, places: [0, 1] })).toBeCloseTo(0.56, 2);
    expect(share(2.12, { pale: true, gather: 0.8 })).toBeCloseTo(0.17, 2);
  });

  it("has an edge of a pixel and a half, and goes into its mean from 3 to 7.5 cm to a pixel", () => {
    // Under it no harder than two thousandths of the pattern.
    expect(coat({ v: -0.09 + 0.074, steep: 0.1 })[0]).toBeCloseTo(1.12, 2);
    expect(coat({ v: -0.09 + 0.05, steep: 0.1 })[0]).toBeGreaterThan(1.13);
    expect(coat({ v: -0.09 + 0.0025 })[0]).toBeCloseTo(1.12, 6);
    const left = (px: number) => (PLAIN - coat({ v: 0, px })[0]!) / (PLAIN - 1.12);
    expect([0.029, 0.0525, 0.076].map((x) => Number(left(x).toFixed(3)))).toEqual([1, 0.5, 0]);
    expect(coat({ v: 0, px: 0.08 })[1]).toBeCloseTo(0.45, 6);
  });

  it("hangs under the cornice, under the sills, by the frames and by the corners", () => {
    const places = (top: number, under: number, open: number, corner: number) => wear("coatPlaces", [top, under, open, corner]).value as number[];
    const near = (got: readonly number[], want: readonly number[]) => got.forEach((x, i) => expect(x).toBeCloseTo(want[i]!, 4));
    near(places(9, 9, 9, 9), [0, 0]);
    near(places(0, 9, 9, 9), [0.8, 0]);
    near(places(0.8, 9, 9, 9), [0.4, 0]);
    near(places(1.51, 9, 9, 9), [0, 0]);
    near(places(9, 0, 9, 9), [0.85, 0]);
    near(places(9, 0.4, 9, 9), [0.425, 0]);
    near(places(9, 0.76, 9, 9), [0, 0]);
    near(places(9, 9, 0.1, 9), [0.5, 1]);
    near(places(9, 9, 0.27, 9), [0.25, 0.5]);
    near(places(9, 9, 0.43, 9), [0, 0]);
    near(places(9, 9, 9, 0), [0.55, 1]);
    near(places(9, 9, 9, 0.3), [0.275, 0.5]);
    near(places(9, 9, 9, 0.51), [0, 0]);
  });

  it("finds those places on the wall itself: 10 cm over the last storey, at a sill, a jamb and both ends", () => {
    // A stroke that is thick where 0.33 of them are there: past 0.47 of a place.
    const dark = (x: number, y: number, o: Partial<WallAt> = {}) => (wall({ q: [x, y], drawn: { coat: inside(-0.165) }, ...o }).out["wearDeep"] as number) > 0.7;
    // Storeys of 3 m over 3.75: the cornice is at 12.85, its place ends 0.7 m under it.
    expect([dark(3, 12.2), dark(3, 12.05)]).toEqual([true, false]);
    expect([dark(3, 9.2, { code: { floors: 2 } }), dark(3, 9.05, { code: { floors: 2 } })]).toEqual([true, false]);
    // The sill at 7.47 over a window from 3.9 to 5.1.
    expect([dark(4.5, 7.3), dark(4.5, 7)]).toEqual([true, false]);
    expect([dark(5.18, 7.2), dark(5.25, 7.2), dark(3, 7.2)]).toEqual([true, false, false]);
    expect([dark(5.2, 5), dark(5.3, 5)]).toEqual([true, false]);
    // At a corner, over its stones, on a house that has none.
    const calm = { hue: [0.5, 0.49, 0.2] };
    expect([dark(0.05, 7, calm), dark(8.95, 7, calm), dark(0.42, 7, calm)]).toEqual([true, true, false]);
  });

  it("is a little stronger by day and three fifths as light, and on an ochre house a fifth stronger in the light strokes and a tenth weaker in the dark", () => {
    const k = (o: Partial<WallAt>) => wall({ q: [3, 7], ...o, drawn: { coat: inside(0) } }).k[0]! / wall({ q: [3, 7], ...o }).k[0]!;
    const dark = 1.12 / PLAIN;
    expect(k({})).toBeCloseTo(dark, 4);
    expect(k({ night: 0 })).toBeCloseTo(dark ** 1.12, 4);
    expect(k({ hue: [0.5, 0.49, 0.2] })).toBeCloseTo(dark ** 0.9, 4);
    // The light ones lie in the greater tile, read farther on.
    const light = (hue: readonly number[]) => wall({ q: [3, 7], hue, drawn: (u) => (u > 20 ? { coat: inside(0) } : {}) }).k[0]! / PLAIN;
    expect(light([0.5, 0.4, 0.5])).toBeCloseTo(2.12 / PLAIN, 4);
    expect(light([0.5, 0.49, 0.2]) / (wall({ q: [3, 7], hue: [0.5, 0.49, 0.2] }).k[0]! / PLAIN)).toBeCloseTo((2.12 / PLAIN) ** 1.2, 4);
    expect(wall({ q: [3, 7], night: 0 }).k[0]).toBeCloseTo(PLAIN * 0.62, 4);
  });

  it("paints a phone's frame round the pane in its place by night, 13 cm wide", () => {
    const k = (x: number, night = 1) => wall({ q: [x, 5], lite: true, night }).k[0]!;
    expect([k(5.22), k(5.24)].map((x) => Number(x.toFixed(2)))).toEqual([1.65, 1.55]);
    expect(k(5.22, 0)).toBeCloseTo(k(5.24, 0), 6);
    expect(wall({ q: [5.22, 5] }).k[0]).toBeCloseTo(1.55, 4);
  });
});

describe("the strokes", () => {
  const SIZE = 256;
  const PER_M = SIZE / 3.1;
  const strokes = coatPattern(SIZE, patternHash);
  const at = (x: number, y: number): number => strokes[((y % SIZE + SIZE) % SIZE) * SIZE + ((x % SIZE + SIZE) % SIZE)]!;
  /** Whether a texel is in a stroke when so many of them are there. */
  const on = (share: number) => (x: number, y: number): boolean => at(x, y) * 1.4 - 1.1 + share > 0;
  const covered = (share: number): number => {
    const is = on(share);
    let n = 0;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (is(x, y)) n++;
    return n / SIZE ** 2;
  };
  /** The mean length of a run through the strokes, one way or the other (m). */
  const run = (share: number, along: boolean): number => {
    const is = on(share);
    let [n, runs] = [0, 0];
    for (let a = 0; a < SIZE; a++) for (let b = 0; b < SIZE; b++) {
      const [here, before] = along ? [is(b, a), is(b - 1, a)] : [is(a, b), is(a, b - 1)];
      if (here) n++;
      if (here && !before) runs++;
    }
    return n / runs / PER_M;
  };

  it("cover what they are asked to, by their number and their size", () => {
    expect([0.13, 0.35, 0.63, 0.95].map((s) => Number(covered(s).toFixed(2)))).toEqual([0.34, 0.47, 0.67, 0.81]);
  });

  it("are 0.3 to 0.9 m long and 9 to 35 cm wide, three in ten of them laid across, most of those one way", () => {
    expect([run(0.13, false), run(0.13, true)].map((x) => Number(x.toFixed(2)))).toEqual([0.42, 0.24]);
    expect(run(0.13, false)).toBeGreaterThan(1.4 * run(0.13, true));
    // Leaning a little: how much of a stroke is still there a hand's breadth up, straight and aslant.
    const is = on(0.13);
    const kept = (dx: number, dy: number) => {
      let [n, all] = [0, 0];
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
        if (!is(x, y)) continue;
        all++;
        if (is(x + dx, y + dy)) n++;
      }
      return n / all;
    };
    expect([kept(0, 16), kept(5, 16), kept(-5, 16), kept(10, 0)].map((x) => Number(x.toFixed(2)))).toEqual([0.62, 0.56, 0.57, 0.63]);
  });

  it("tile without a seam, and are the same on every run", () => {
    const step = (x0: number, x1: number) => Array.from({ length: SIZE }, (_, y) => Math.abs(at(x0, y) - at(x1, y))).reduce((s, d) => s + d, 0) / SIZE;
    expect(step(SIZE - 1, SIZE)).toBeLessThan(2 * step(100, 101) + 0.02);
    expect(coatPattern(SIZE, patternHash)).toEqual(strokes);
  });
});
