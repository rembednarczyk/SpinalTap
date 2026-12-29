import { describe, expect, it } from "vitest";
import { hexOf } from "./neon-wall";
import { WALL_WEAR } from "../src/npr/wall-wear";
import { type WallAt, seenOf, tilesOf, wall, wear } from "./worn-wall";

/** The worn walls of ADR-0143 P3a-3: where the plaster is off and what is under it, the cracks, the damp and the plaster's own colour. */

const PLAIN = 1.55;
/** On the open wall, between two windows. */
const OPEN = [3, 7] as const;
const at = (o: Partial<WallAt> = {}) => wall({ q: OPEN, ...o });
/** The least of the coarse noise at which a wall has lost its plaster, to a thousandth. */
const bareFrom = (o: Partial<WallAt> & { readonly fine?: number } = {}): number => {
  let [lo, hi] = [0, 2];
  for (let i = 0; i < 14; i++) {
    const c = (lo + hi) / 2;
    if (at({ ...o, drawn: { coarse: c, fine: o.fine ?? 0.5 } }).bare > 0.5) hi = c;
    else lo = c;
  }
  return hi;
};

describe("the brick under a wall as worn as the vision's (state 1)", () => {
  it("lies bare over the vision's loss: two noises, more of it at the foot", () => {
    // 0.66 of the coarse one and 0.28 of the fine one less 0.05 come to 0.738.
    expect(bareFrom()).toBeCloseTo((0.738 + 0.05 - 0.14) / 0.66, 3);
    expect(bareFrom({ fine: 1 })).toBeCloseTo((0.738 + 0.05 - 0.28) / 0.66, 3);
    // On a blind wall, which has no blocks: 0.13 more on the ground, half of it at 1.3 m, none at 2.6.
    const blind = (y: number) => bareFrom({ style: 5, q: [3, y] });
    expect(bareFrom() - blind(0)).toBeCloseTo(0.13 / 0.66, 3);
    expect(bareFrom() - blind(1.3)).toBeCloseTo(0.065 / 0.66, 3);
    expect(blind(2.62)).toBeCloseTo(bareFrom(), 3);
    expect(bareFrom() - blind(2.2)).toBeGreaterThan(0.005);
  });

  it("is laid out in tiles that share no beat: the streaks, the two noises, the coat's strokes, the ragged edge and the cracks", () => {
    expect(tilesOf((u) => at({ q: [u, 7] })).map((x) => Number(x.toFixed(3)))).toEqual([1.3, 11, 2.7, 3.1, 3.689, 0.9, 3]);
    // Up the wall the streaks are long.
    const up = (y: number) => at({ q: [3, y] }).looks[0]!.at[1]!;
    expect(1 / (up(8) - up(7))).toBeCloseTo(9, 6);
  });

  it("shows a little more of a red house's, whose brick is near its plaster, and less of an ochre one's", () => {
    const more = (hue: readonly number[]) => bareFrom() - bareFrom({ hue });
    expect(more([0.55, 0.45, 0.4])).toBeCloseTo(0.045 / 0.66, 3);
    // From 1.1 of red over green to 1.2; not where the plaster is bluish.
    expect(more([0.46, 0.4, 0.34])).toBeCloseTo(0.0225 / 0.66, 3);
    expect(more([0.436, 0.4, 0.32])).toBeCloseTo(0, 3);
    expect(more([0.55, 0.45, 0.46])).toBeLessThan(0.04);
    expect(more([0.55, 0.45, 0.5])).toBeCloseTo(0, 3);
    // The ochre: blue over red under a half, half as much at 0.525.
    expect(more([0.5, 0.49, 0.24])).toBeCloseTo(-0.045 / 0.66, 3);
    expect(more([0.5, 0.49, 0.2625])).toBeCloseTo(-0.0225 / 0.66, 3);
    expect(more([0.5, 0.49, 0.277])).toBeCloseTo(0, 3);
  });

  it("darkens its plaster just before it goes, by half at the edge", () => {
    const k = (loss: number) => at({ drawn: { coarse: (loss + 0.05 - 0.14) / 0.66 } }).k[0]! / PLAIN;
    expect(k(0.709)).toBeCloseTo(1, 3);
    expect(k(0.7225)).toBeCloseTo(0.75, 3);
    expect(k(0.7349)).toBeCloseTo(0.5, 2);
  });

  it("is a running bond of two rusty reds with a pale joint, every second one left from afar", () => {
    const brick = (x: number, y: number, px = 0.0005) => wear("wearBricks", [[x, y], [px, px]]).value as number[];
    // 26 by 7.5 cm, every second course half a brick on.
    const joint = hexOf(WALL_WEAR.brick.joint);
    for (const [x, y] of [[0.0005, 0.03], [0.2605, 0.03], [0.1, 0.0005], [0.1, 0.0755], [0.1305, 0.1], [0.3905, 0.1]] as const) brick(x, y).forEach((c, i) => expect(c, `${x}, ${y}`).toBeCloseTo(joint[i]!, 2));
    const [dim, pale] = [hexOf(WALL_WEAR.brick.dim), hexOf(WALL_WEAR.brick.pale)];
    const shares = Array.from({ length: 40 }, (_, i) => (brick(0.13 + 0.26 * i, 0.0375)[0]! - dim[0]) / (pale[0] - dim[0]));
    expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...shares)).toBeLessThanOrEqual(1);
    expect(Math.max(...shares) - Math.min(...shares)).toBeGreaterThan(0.8);
    // The joint: 6 mm each way, and no less than 0.4 of a pixel.
    const off = (mm: number, px = 0.0005) => Math.abs(brick(0.13, mm / 1000, px)[2]! - brick(0.13, 0.0375, px)[2]!) / Math.abs(joint[2] - brick(0.13, 0.0375, px)[2]!);
    expect(off(5.7)).toBeGreaterThan(0.99);
    expect(off(6.3)).toBeLessThan(0.01);
    expect(off(2, 0.014)).toBeGreaterThan(0.7);
    // 20 m off (3 cm to a pixel) the courses go by two, and past 7 cm to a pixel there is one red between the two.
    const seen = (x: number, y: number, px: number) => brick(x, y, px)[2]!;
    expect(seen(0.13, 0.0005, 0.025)).toBeGreaterThan(seen(0.13, 0.0755, 0.025) + 0.1);
    brick(0.13, 0.0005, 0.07).forEach((c, i) => expect(c).toBeCloseTo((dim[i]! + pale[i]!) / 2, 5));
  });

  it("has joints no thinner than 0.8 of a pixel, by two from a fifth of a course to a pixel on, and none from under a half", () => {
    // On a joint far wider than its own 6 mm: half of it where it ends.
    const bond = (y: number, px: number) => (wear("wearBond", [[0.5, y], [1, 1], px]).value as number[])[0]!;
    expect(bond(0.016, 0.04)).toBeCloseTo(0.5, 3);
    const step = (from: number, to: number, x: number) => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };
    const joint = (y: number, high: number, px: number) => (wear("wearBond", [[0.13, y], [3.5 * high, high], px]).value as number[])[0]!;
    const seam = (y: number, px: number) => wear("wearBricks", [[0.13, y], [px, px]]).out["wearSeam"] as number;
    // A joint of the bricks that the bond twice as big has not, by how many courses a pixel is.
    for (const many of [0.19, 0.23, 0.29, 0.33]) expect(seam(0.075, 0.075 * many) / joint(0.075, 0.075, 0.075 * many), String(many)).toBeCloseTo(1 - step(0.2, 0.32, many), 3);
    for (const many of [0.29, 0.34, 0.41, 0.46]) expect(seam(0, 0.15 * many) / joint(0, 0.15, 0.15 * many), `by two ${many}`).toBeCloseTo(1 - step(0.3, 0.45, many), 3);
  });

  it("lies in the shade of the plaster's edge, 4.5 cm down from it; a phone spares the look", () => {
    // Bare up to 7.1 m: the coarse noise is read at 11 m to a tile, 102 steps of 0.137 off for this house.
    const share = (y: number, lite = false): number => {
      const drawn = (_: number, v: number) => (v < 15 ? { coarse: (v - 13.974) * 11 < 7.1 ? 1 : 0 } : {});
      const o = at({ q: [3, y], lite, drawn });
      expect(o.bare, String(y)).toBe(1);
      return o.paint[0]! / (wear("wearBricks", [[3, y], [0.001, 0.001]]).value as number[])[0]!;
    };
    for (const y of [7.095, 7.06]) expect(share(y), String(y)).toBeCloseTo(0.55, 2);
    for (const y of [7.05, 6.9]) expect(share(y), String(y)).toBeCloseTo(1, 2);
    expect(share(7.095, true)).toBeCloseTo(1, 2);
  });

  it("runs over no frame and under no hood, and on a phone keeps off the painted frame", () => {
    const bare = (q: readonly [number, number], lite = false) => at({ q, lite, drawn: { coarse: 1.2 } }).bare;
    // A window from 3.9 to 5.1 m along, its sill 4.47 m up and its head 6.15; the next storey's three metres on.
    expect([bare([5.129, 5]), bare([5.151, 5])]).toEqual([0, 1]);
    expect(bare([5.14, 5])).toBeCloseTo(0.5, 2);
    expect([bare([4.5, 6.399]), bare([4.5, 6.421])]).toEqual([0, 1]);
    expect([bare([4.5, 9.179]), bare([4.5, 9.201])]).toEqual([0, 1]);
    expect([bare([4.5, 4.441]), bare([4.5, 4.419])]).toEqual([0, 1]);
    expect([bare([5.28, 5], true), bare([5.3, 5], true)]).toEqual([0, 1]);
    expect([bare([4.5, 6.33], true), bare([4.5, 6.35], true)]).toEqual([0, 1]);
  });

  it("breaks no block of the ground floor", () => {
    expect([at({ q: [3, 3.6], drawn: { coarse: 1.2 } }).bare, at({ q: [3, 3.72], drawn: { coarse: 1.2 } }).bare]).toEqual([0, 1]);
  });
});

/** GLSL's own. */
const ss = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

describe("the light of the brick", () => {
  const brick = (o: Partial<WallAt>) => at({ drawn: { coarse: 1.2 }, ...o }).out["wearBrick"] as number[];
  const plain = () => wear("wearBricks", [[...OPEN], [0.001, 0.001]]).value as number[];
  /** What a house's hue and the hour turn it by. */
  const turned = (o: Partial<WallAt>) => {
    const [c, b] = [brick(o), plain()];
    // The noise at its most lightens it too: by the same on each channel.
    const by = c.map((x, i) => x / b[i]!);
    return by.map((x) => x / by[2]!);
  };
  const near = (got: readonly number[], want: readonly number[]) => got.forEach((x, i) => expect(x).toBeCloseTo(want[i]!, 4));

  it("is turned from crimson by day, and on a warm house from olive by night", () => {
    near(turned({}), [1, 1, 1]);
    near(turned({ night: 0 }), [1 / 1.01, 1.05 / 1.01, 1]);
    near(turned({ hue: [0.6, 0.45, 0.36] }), [1.05, 1.01, 1]);
    near(turned({ hue: [0.6, 0.45, 0.36], night: 0 }), [1 / 1.01, 1.05 / 1.01, 1]);
    // And as dark as it is itself.
    const share = (o: Partial<WallAt>) => brick(o)[2]! / plain()[2]!;
    expect(share({ night: 0 }) / share({})).toBeCloseTo(1.01, 4);
  });

  it("is darker on a warm house, and its joints are lighter by night, most on a warm one", () => {
    const kiln = (hue: readonly number[]) => at({ hue, drawn: { coarse: 1.2 } }).out["wearKiln"];
    expect(kiln([0.6, 0.45, 0.36])).toBeCloseTo(0.57, 6);
    // On a joint: a course begins at every 7.5 cm.
    const tone = (hue: readonly number[], y: number) => (at({ q: [3.02, y], hue, drawn: { coarse: 1.2 }, neon: true }).out["wearTone"] as number[])[0]!;
    expect([tone([0.5, 0.4, 0.5], 6.975), tone([0.6, 0.45, 0.36], 6.975)].map((x) => Number(x.toFixed(3)))).toEqual([1.3, 2.2]);
    expect(tone([0.6, 0.45, 0.36], 7.01)).toBeCloseTo(1, 6);
  });

  it("keeps its hue in the picture by day, 0.92 of it, brick alone and not steel", () => {
    const air = (o: Record<string, unknown>) => wear("airOf", [[0.3, 0.3, 0.1], 10], { globals: { wearBare: 1, wearClay: 1, wearBrick: [0.5, 0.2, 0.2], selfLit: 0.5, glass: [0, 0, 0, 0], ...o } as never }).value as number[];
    const hue = 0.2 + 0.8 * (0.5 / seenOf([0.5, 0.2, 0.2]));
    expect(air({})[0]).toBeCloseTo(0.3 + 0.92 * (hue * seenOf([0.3, 0.3, 0.1]) - 0.3), 4);
    expect(air({ wearClay: 0 })[0]).toBeCloseTo(0.3, 6);
    expect(air({ selfLit: 1 })[0]).toBeCloseTo(0.3, 6);
  });
});

describe("the cracks", () => {
  it("open round what is bare in the vision's state, from a loss of a half on, four fifths dark", () => {
    const k = (loss: number, crack = 1) => at({ drawn: { coarse: (loss + 0.05 - 0.14) / 0.66, crack } }).k[0]! / PLAIN;
    expect(k(0.49)).toBeCloseTo(1, 3);
    expect(k(0.56)).toBeCloseTo(0.6, 3);
    expect(k(0.625)).toBeCloseTo(0.2, 3);
    expect(k(0.625, 0.5)).toBeCloseTo(0.6, 3);
  });

  it("run to a flaw of a kept wall as a clean line, from 30 cm off it", () => {
    // The place by the pipe: its middle 0.6 m along and 0.92 over the ledge, its edge 42 cm up from there.
    const read = (over: number, crack: number) => at({ q: [0.6, 3.75 + 0.92 + over], pipe: 1, code: { state: 0.5 }, drawn: { crack } }).k[0]!;
    const k = (over: number, crack: number) => read(over, crack) / read(over, 0);
    /** Up from the middle by so much of the ellipse's half, the way it measures: over its lesser half. */
    const up = (inside: number) => 0.42 * (1 - inside / 0.3);
    expect(k(up(-0.05), 0.5)).toBeCloseTo(0.5, 2);
    expect(k(up(-0.05), 0.42)).toBeCloseTo(1, 2);
    expect(k(up(-0.21), 0.5)).toBeCloseTo(0.75, 2);
    expect(k(up(-0.13), 0.5)).toBeLessThan(0.52);
    expect(k(up(-0.29), 0.5)).toBeGreaterThan(0.98);
    expect(k(up(-0.31), 1)).toBeCloseTo(1, 4);
  });
});

describe("the damp", () => {
  const TINT = [0.98, 1.04, 0.86];
  /** On a blind wall of the vision's state: how much of the light it takes. */
  const damp = (o: Partial<WallAt>): number => (1 - at({ style: 5, ...o }).k[0]! / PLAIN) / TINT[0]!;

  it("stands at the foot of a wall, its edge ragged about a metre up, its haze to twice that, colder than the plaster", () => {
    const low = (level: number) => 0.6 * (0.35 * (1 - ss(0, 2.2, level)) + 0.65 * (1 - ss(0.85, 1.2, level)));
    for (const y of [0, 0.8, 1, 1.1, 1.3, 1.8, 2.3]) expect(damp({ q: [3, y] }), String(y)).toBeCloseTo(low(y), 3);
    // The noise moves its edge by 45 cm each way, the streaks by 6.
    expect(damp({ q: [3, 1], drawn: (_u, v) => (v > 14.2 ? { coarse: 0.7 } : {}) })).toBeCloseTo(low(1.18), 3);
    expect(damp({ q: [3, 1], drawn: (u) => (u > 16 ? { fine: 1 } : {}) })).toBeCloseTo(low(1.06), 3);
    const k = at({ style: 5, q: [3, 0] }).k;
    TINT.forEach((t, i) => expect(k[i]! / PLAIN).toBeCloseTo(1 - 0.6 * t, 3));
  });

  it("is less on a kept house: 0.45 of it on a whole one, 0.725 half way", () => {
    expect(damp({ q: [3, 0], code: { state: 0 } })).toBeCloseTo(0.27, 3);
    expect(damp({ q: [3, 0], code: { state: 0.5 } })).toBeCloseTo(0.435, 3);
    expect(damp({ q: [3, 0], code: { state: 2 } })).toBeCloseTo(0.6, 3);
    // An alpha nobody coded is a wall half worn.
    expect(damp({ q: [3, 0], alpha: 1 })).toBeCloseTo(0.435, 3);
  });

  it("runs down the drainpipe of a wall in the vision's state, at the end it hangs by, and on no kept one", () => {
    const pipe = (off: number) => 0.65 * (0.4 * (1 - ss(0.1, 0.75, off)) + 0.6 * (1 - ss(0.2, 0.3, off)));
    for (const off of [0, 0.15, 0.25, 0.4, 0.7, 0.8]) {
      expect(damp({ q: [0.25 + off, 7], pipe: 1 }), String(off)).toBeCloseTo(pipe(off), 3);
      expect(damp({ q: [8.75 - off, 7], pipe: 2 }), String(off)).toBeCloseTo(pipe(off), 3);
    }
    expect(damp({ q: [0.25, 7], pipe: 1, drawn: (_u, v) => (v > 15 ? { fine: 1 } : {}) })).toBeCloseTo(pipe(0.175), 3);
    expect(damp({ q: [0.25, 7] })).toBeCloseTo(0, 6);
    expect(damp({ q: [0.25, 7], pipe: 1, code: { state: 0.875 } })).toBeCloseTo(0, 6);
  });

  it("runs from the ends of the sills in that state, 0.6 to 1.2 m down, 12 cm past the jamb", () => {
    // The sill 4.47 m up; its end at 5.1 along.
    const sill = (x: number, under: number, o: Partial<WallAt> = {}) => damp({ style: 1, q: [x, 4.47 + 3 - under], ...o });
    expect(sill(5.22, 0.11)).toBeCloseTo(0.42, 2);
    expect(sill(5.22, 0.05)).toBeCloseTo(0.21, 2);
    expect(sill(5.22, 0.11, { code: { state: 0.875 } })).toBeCloseTo(0, 6);
    // Across: whole to 3 cm off its middle, gone at 22.
    expect(sill(5.22 + 0.125, 0.11) / sill(5.22, 0.11)).toBeCloseTo(0.5, 2);
    expect(sill(5.22 + 0.23, 0.11)).toBeCloseTo(0, 6);
    expect(sill(5.22 - 0.21, 0.11) / sill(5.22, 0.11)).toBeLessThan(0.02);
    // The noise moves it by up to 30 cm: 18 by the fine one.
    expect(sill(5.22 - 0.18, 0.11, { drawn: (_u, v) => (v > 15.5 ? { fine: 1 } : {}) })).toBeCloseTo(sill(5.22, 0.11), 2);
    // How far down it runs: by its own turn between the two lengths, read half a metre down.
    const left = Array.from({ length: 40 }, (_, i) => sill(3 * (i % 20) + (i < 20 ? 0.78 : 2.22), 0.5, { bays: 20 }) / 0.42);
    const [short, long] = [1 - ss(0.12, 0.6, 0.5), 1 - ss(0.24, 1.2, 0.5)];
    expect(Math.min(...left)).toBeGreaterThanOrEqual(short - 1e-3);
    expect(Math.min(...left)).toBeLessThan(short + 0.12);
    expect(Math.max(...left)).toBeLessThanOrEqual(long + 1e-3);
    expect(Math.max(...left)).toBeGreaterThan(long - 0.05);
  });
});

describe("the light it leaves", () => {
  it("has a drawing's power by night, for the neons flatten it, and the film's gamma by day", () => {
    expect(at().paint[0]! / 0.4).toBeCloseTo(PLAIN ** (1.9 / 2.2), 4);
    expect(at({ night: 0 }).paint[0]! / 0.4).toBeCloseTo((PLAIN * 0.62) ** (1 / 2.2), 4);
    // Under the neons it goes to `wearTone`, and none of it to the paint.
    const neon = at({ neon: true });
    expect(neon.paint[0]).toBeCloseTo(0.4, 6);
    expect((neon.out["wearTone"] as number[])[0]).toBeCloseTo(PLAIN ** (1.9 / 2.2), 4);
  });

  it("is less on a warm plaster by night, less yet on the ochre, and the same by day", () => {
    const tone = (blue: number, night = 1) => at({ hue: [0.5, 0.45, 0.5 * blue], night }).k[0]! / PLAIN;
    expect([0.73, 0.69, 0.65, 0.56].map((b) => Number(tone(b).toFixed(3)))).toEqual([1, 0.84, 0.68, 0.68]);
    expect(tone(0.525)).toBeCloseTo(0.615, 3);
    expect(tone(0.49)).toBeCloseTo(0.55, 3);
    expect(tone(0.49, 0)).toBeCloseTo(0.62, 3);
  });

  it("by day burns to no white: the plaster a tone down in the sun, the stucco and the brick lighter in the shade", () => {
    const day = (o: Partial<WallAt>) => (at({ night: 0, ...o }).out["wearDay"] as number[]).map((x) => x ** 2.2);
    const near = (got: readonly number[], want: readonly number[]) => got.forEach((x, i) => expect(x).toBeCloseTo(want[i]!, 3));
    near(day({}), [1, 0.8]);
    near(day({ trim: 1 }), [1.9, 1]);
    // A stucco darker than its wall: three times, so it stands over it again.
    near(day({ trim: 2 }), [1.9, 3]);
    near(day({ trim: 3 }), [1.9, 1]);
    near(day({ night: 1 }), [1, 1]);
    // A brick in the shade is 0.82 of its plaster at the least by its own mean, 0.72 on a warm house, and no darker than it is.
    const [shade, sun] = at({ night: 0, albedo: [0.6, 0.6, 0.6], drawn: { coarse: 1.2 } }).out["wearDay"] as [number, number];
    const mean = (seenOf(hexOf(WALL_WEAR.brick.dim)) + seenOf(hexOf(WALL_WEAR.brick.pale))) / 2;
    expect(shade * mean).toBeCloseTo(0.82 * 0.6, 3);
    const warm = at({ night: 0, hue: [0.6, 0.4, 0.3], albedo: [0.6, 0.6, 0.6], drawn: { coarse: 1.2 } });
    expect((warm.out["wearDay"] as number[])[0]! * mean).toBeCloseTo(0.72 * 0.6, 3);
    // In the sun it is a tone down.
    expect(sun ** 2.2).toBeCloseTo(0.68, 3);
    expect((at({ night: 0, albedo: [0.1, 0.1, 0.1], drawn: { coarse: 1.2 } }).out["wearDay"] as number[])[0]).toBe(1);
  });

  it("keeps the dusk off a brick, and a wall without a mark, a pane or a roof as they are", () => {
    expect(at().out["dim"]).toBe(0.5);
    expect(at({ drawn: { coarse: 1.2 } }).out["dim"]).toBe(1);
    const same = (o: Partial<WallAt>) => expect(at(o).paint).toEqual([0.4, 0.4, 0.4]);
    same({ meta: [30.3, 1.4] });
    same({ meta: [30.3, 33.4] });
    same({ meta: [30.3, 4097.4] });
    same({ n: [0, 1, 0] });
    expect(at({ meta: [30.3, 65.4] }).paint).not.toEqual([0.4, 0.4, 0.4]);
    expect(at({ meta: [30.3, 63 * 64 + 1.4] }).paint).not.toEqual([0.4, 0.4, 0.4]);
  });
});
