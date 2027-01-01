import { describe, expect, it } from "vitest";
import { EYES, circle, dot, film, inCircle, left, screen, share } from "./wet-look";
import { EYE, type P3, RIM, STONE, WATER, type WetScene, light, mixed, streetAt } from "./wet-scene";

/** The street with what it mirrors laid on it (ADR-0143 P1c, `WET_MIX_FRAGMENT`): its GLSL run on the CPU. */

const near = (v: number, digits = 6) => expect.closeTo(v, digits) as number;
const [OWN, LIT]: [P3, P3] = [[0.2, 0.15, 0.25], [0.6, 0.1, 0.3]];
const linear = (c: readonly number[]): number[] => c.map((x) => x ** 2.2);
/** Where the eye sees a place of the street, and what lies there. */
const place = (scene: WetScene, u: number, v: number) => {
  const p = streetAt(scene, u, v);
  const ray = p.map((x, i) => x - EYE[i]!);
  return { p, away: Math.hypot(...ray), down: 1.6 / Math.hypot(...ray) };
};

describe("the wet street with its reflection", () => {
  it("has as much of it as the water, the look and the wetness leave, over a stone 21% of that darker, brighter at a grazing look and giving way to it, less in the haze", () => {
    for (const mark of [STONE, RIM, WATER]) for (const [u, v] of [[0.3, 0.1], [0.5, 0.3], [0.7, 0.42]] as const) for (const [wetness, haze] of [[1, 0], [0.4, 0.05]] as const) {
      const scene: WetScene = { boxes: [], stone: OWN, mark: () => mark, wetness, haze };
      const { p, away, down } = place(scene, u, v);
      const water = film([p[0], p[2]], [WATER, RIM, STONE].indexOf(mark) === 0 ? 1 : mark === RIM ? 0.5 : 0);
      const much = share(water, down) * wetness * Math.exp(-((away * haze) ** 2));
      const [stone, round] = [linear(OWN), light(OWN)];
      const drawn = Math.min(1, Math.max(0.3, (stone.reduce((a, b) => a + b) + 0.002) / (round.reduce((a, b) => a + b) + 0.002)));
      const to = screen(stone.map((x, i) => x * left(stone, dot(LIT, EYES) * much, much, down) + LIT[i]! * much * drawn));
      expect(mixed(scene, u, v, LIT), `${mark} ${u} ${wetness}`).toEqual([...to.map((x) => near(x)), 1]);
    }
  });

  it("keeps the joints of the paving drawn in it, no darker than 30%", () => {
    // A thin dark line in a light stone: the picture round it is read a quarter of its size.
    const at = (own: number): number => {
      const scene: WetScene = { boxes: [], stone: () => (once++ === 0 ? [own, own, own] : [0.5, 0.5, 0.5]), mark: () => WATER };
      let once = 0;
      return mixed(scene, 0.5, 0.2, [4, 0, 0])[0]! ** 2.2;
    };
    const [joint, half, slab] = [0.05, 0.35, 0.5].map(at) as [number, number, number];
    const { down } = place({ boxes: [] }, 0.5, 0.2);
    const much = share(1, down);
    const own = (x: number): number => x ** 2.2;
    const lit = (x: number): number => 4 * much * Math.min(1, Math.max(0.3, (3 * own(x) + 0.002) / (3 * light([0.5])[0]! + 0.002)));
    [joint, half, slab].forEach((x, i) => { const o = [0.05, 0.35, 0.5][i]!; expect(x).toBeCloseTo(screen([own(o) * left([own(o), own(o), own(o)], 4 * EYES[0] * much, much, down) + lit(o), 0, 0])[0]! ** 2.2, 4); });
    expect(lit(0.05) / (4 * much)).toBeCloseTo(0.3, 6);
    expect(lit(0.35) / (4 * much)).toBeGreaterThan(0.35);
  });

  it("is read eight times round a pixel, closer together in water, each by its own weight and as far as there is something", () => {
    for (const [mark, by] of [[WATER, 1.35], [STONE, 1.7]] as const) {
      const scene: WetScene = { boxes: [], stone: OWN, mark: () => mark };
      // A dry place of the film, or the stone is water as well.
      const u = Array.from({ length: 60 }, (_, i) => 0.1 + i * 0.013).find((x) => { const p = streetAt(scene, x, 0.3); return film([p[0], p[2]], 0) === 0; })!;
      const seen: number[][] = [];
      const out = mixed(scene, u, 0.3, (uv) => (seen.push([(uv[0]! - u) * 640, (uv[1]! - 0.3) * 360]), [0.5, 0.2, 0.3, seen.length % 2 ? 1 : 0]));
      const close = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [x! * by, y! * by]);
      const wide = [[2, 0], [0, 2], [-2, 0], [0, -2]].map(([x, y]) => [x! * 1.4 * by, y! * 1.4 * by]);
      expect(new Set(seen.map((o) => o.map((x) => Math.round(x * 100) / 100 + 0).join()))).toEqual(new Set([...close, ...wide].map((o) => o.map((x) => Math.round(x * 100) / 100 + 0).join())));
      // The odd ones, all of the four close by, have something: 0.6 of the weights.
      const { down } = place(scene, u, 0.3);
      const much = share(mark === WATER ? 1 : 0, down);
      const stone = linear(OWN);
      const drawn = (stone.reduce((a, b) => a + b) + 0.002) / (light(OWN).reduce((a, b) => a + b) + 0.002);
      expect(out.slice(0, 3)).toEqual(screen(stone.map((x, i) => x * left(stone, dot([0.5, 0.2, 0.3].map((c) => 7 * (c / 0.6) ** 3), EYES) * much, much, down) + 7 * ([0.5, 0.2, 0.3][i]! / 0.6) ** 3 * much * drawn)).map((x) => near(x, 5)));
    }
  });

  it("leaves a dry street, what is no ground and what mirrors nothing as they are, and takes the mark out", () => {
    const scene: WetScene = { boxes: [], stone: OWN, mark: () => WATER };
    for (const wetness of [0, 0.02]) expect(mixed({ ...scene, wetness }, 0.5, 0.3, LIT)).toEqual([...OWN, 1]);
    expect(mixed({ ...scene, wetness: 0.021 }, 0.5, 0.3, LIT)[0]).toBeGreaterThan(OWN[0]);
    expect(mixed(scene, 0.5, 0.3, null)).toEqual([...OWN, 1]);
    // The ink's marks and the brush's stay in it.
    for (const mark of [0, 0.875, 0.925, 252 / 255, 1]) expect(mixed({ ...scene, mark: () => mark }, 0.5, 0.3, LIT)).toEqual([...OWN, mark]);
  });
});

describe("the hard circles of the street lamps", () => {
  const scene = (lamps: readonly (readonly number[])[], wetness = 1): WetScene => ({ boxes: [], stone: [0.1, 0.08, 0.2], lamps, wetness });
  /** The street with and without the lamps at `off` metres beside a lamp's foot. */
  const at = (off: number, lamps: (x: number, z: number) => readonly (readonly number[])[], wetness = 1) => {
    const [u, v] = [0.5, 0.25];
    const p = streetAt(scene([]), u, v);
    return { lit: mixed(scene(lamps(p[0] + off, p[2]), wetness), u, v, [0, 0, 0]).slice(0, 3), plain: mixed(scene([], wetness), u, v, [0, 0, 0]).slice(0, 3), ...place(scene([]), u, v) };
  };

  it("lie on top of what is mirrored, 2.25 m round each lamp's foot, as much as the lamp shines", () => {
    for (const [off, weight, y] of [[0, 1, 6], [1, 0.4, 6], [1.5, 1, 6], [2.2, 1, 6], [2.35, 1, 6], [0, 1, 3.2], [0, 1, 2.5]] as const) {
      const { lit, plain, away, down } = at(off, (x, z) => [[0, 0, 0, 0], [x, y, z, weight]]);
      const on = weight * circle(off, y, away / 360 / Math.max(down, 0.05));
      expect(lit, `${off} ${y}`).toEqual(inCircle(plain, on).map((x) => near(x)));
    }
    const { lit, plain } = at(0, (x, z) => [[x, 6, z, 1]]);
    expect(dot(lit, EYES) - dot(plain, EYES)).toBeGreaterThan(0.07);
  });

  it("are of all eight lamps the brightest one, and dry with the street from two thirds on", () => {
    const one = at(0, (x, z) => [[x, 6, z, 1]]);
    const eighth = at(0, (x, z) => [...Array.from({ length: 7 }, () => [x + 1.7, 6, z, 1]), [x, 6, z, 1]]);
    expect(eighth.lit).toEqual(one.lit.map((x) => near(x)));
    for (const wetness of [0.1, 0.3, 0.6, 0.7]) {
      const { lit, plain, away, down } = at(0, (x, z) => [[x, 6, z, 1]], wetness);
      expect(lit).toEqual(inCircle(plain, circle(0, 6, away / 360 / down) * Math.min(1, 1.5 * wetness)).map((x) => near(x)));
    }
  });

  it("are as soft at the edge as a pixel is wide on the street, a flat look's too", () => {
    // From 12 m the eye looks down by 0.13, and the edge is 28 cm soft.
    const v = 0.384;
    const p = streetAt(scene([]), 0.5, v);
    const { away, down } = place(scene([]), 0.5, v);
    expect([down < 0.14, away / 360 / down < 0.29]).toEqual([true, true]);
    const plain = mixed(scene([]), 0.5, v, [0, 0, 0]).slice(0, 3);
    for (const off of [2.02, 2.48]) expect(mixed(scene([[p[0] + off, 6, p[2], 1]]), 0.5, v, [0, 0, 0]).slice(0, 3)).toEqual(inCircle(plain, circle(off, 6, away / 360 / down)).map((x) => near(x)));
  });

  it("have no edge narrower than a pixel far off, nor softer than 33 cm", () => {
    // Seen flat, a pixel is wide on the street.
    const far: WetScene = scene([]);
    const p = streetAt(far, 0.5, 0.47);
    const { away, down } = place(far, 0.5, 0.47);
    const plain = mixed(far, 0.5, 0.47, [0, 0, 0]).slice(0, 3);
    for (const off of [1.95, 2.1, 2.4, 2.6]) expect(mixed(scene([[p[0] + off, 6, p[2], 1]]), 0.5, 0.47, [0, 0, 0]).slice(0, 3), String(off)).toEqual(inCircle(plain, circle(off, 6, away / 360 / Math.max(down, 0.05))).map((x) => near(x)));
  });
});
