import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { describe, expect, it } from "vitest";
import type { Scene } from "../src/babylon";
import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "../src/npr/neon-air";
import { NEON_FIELD, NeonField, type NeonSolid, type NeonSource, mistDensity, neonFalloff } from "../src/npr/neon-field";
import { NEON } from "../src/npr/neon-look";
import { ToonNeon } from "../src/npr/toon-neon";

/** The neons' light on the street and in the cells of the mist (ADR-0143 P1d-2): the accepted picture's numbers, each from both sides, without a renderer. */

const near = (v: number, digits = 3) => expect.closeTo(v, digits) as number;
const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** A light 3 m over the street, colour red. */
const lamp = (more: Partial<NeonSource> = {}): NeonSource => ({ x: 8.5, y: 3, z: 8.5, color: [1, 0, 0], power: 1, reach: 8, ...more });
const lit = (sources: readonly NeonSource[], o: { lite?: boolean; solids?: readonly NeonSolid[]; height?: (x: number, z: number) => number | null; street?: number } = {}): NeonField => {
  const f = new NeonField(o.lite ?? false, () => o.solids ?? [], undefined, o.height);
  f.give("a", sources);
  f.aim(8, 8, o.street ?? 0);
  f.write(() => false);
  return f;
};
/** The light on the street at a place, linear: its colour and its strength. */
const street = (f: NeonField, x: number, z: number): number[] => {
  const o = 4 * (mod(Math.floor(z / f.step), f.cells) * f.cells + mod(Math.floor(x / f.step), f.cells));
  return [0, 1, 2, 3].map((c) => (f.street[o + c]! / 255) ** 2 * 12);
};
/** What the mist holds in the cell of 4 m at a place, over how thick it is there. */
const mist = (f: NeonField, x: number, y: number, z: number): number[] => {
  const o = 4 * ((mod(Math.floor(z / 4), 64) * 10 + mod(Math.floor(y / 4), 10)) * 64 + mod(Math.floor(x / 4), 64));
  const thick = mistDensity(4 * Math.floor(x / 4) + 2, 4 * Math.floor(z / 4) + 2);
  return [0, 1, 2, 3].map((c) => ((f.mist[o + c]! / 255) ** 2 * 12) / thick);
};
const BLUE = [0.2, 0.3, 1] as const;
/** Right under the light, its middle 3 m over the ground and the street's light taken 42 cm over that. */
const UNDER = neonFalloff(2.58, 8);

describe("the light on the street", () => {
  it("is of a neon of the map, a sign of the game, a venue, a shop, a lamp and a rod by their own shares", () => {
    const of = (by: NeonSource["by"], power = 1): number => street(lit([lamp({ power, color: BLUE, ...(by ? { by } : {}) })]), 8, 8)[3]!;
    for (const power of [1, 6]) {
      const its = UNDER * power;
      expect(of(undefined, power)).toBeCloseTo((2.2 * its) ** 0.7, 1);
      expect(of("rod", power)).toBeCloseTo((2 * its) ** 0.7, 1);
      expect(of("own", power)).toBeCloseTo(1.02 * its, 1);
      expect(of("venue", power)).toBeCloseTo(3.2 * its, 1);
      expect(of("shop", power)).toBeCloseTo(0.2 * its, 1);
      expect(of("lamp", power)).toBeCloseTo(0.2 * its, 1);
    }
    // To a hundredth, where a step of the byte is as small.
    for (const by of ["shop", "lamp"] as const) expect(of(by, 1)).toBeCloseTo(0.2 * UNDER, 2);
  });

  it("is taken 42 cm over the street, wherever that is", () => {
    const at = (h: number, y = 3): number => street(lit([lamp({ y: h + y, by: "own", power: 4 })], { height: () => h, street: h }), 8, 8)[3]!;
    expect(at(0)).toBeCloseTo(4 * 1.02 * neonFalloff(2.58, 8), 1);
    expect(at(27)).toBeCloseTo(at(0), 1);
    expect(at(0, 1)).toBeCloseTo(4 * 1.02 * neonFalloff(0.58, 8), 1);
    // Cell by cell: a step of 2 m between two of them.
    const f = lit([lamp({ x: 9, y: 5, by: "own", power: 4 })], { height: (x) => (x > 9 ? 2 : 0) });
    expect(street(f, 9, 8)[3]!).toBeCloseTo(4 * 1.02 * neonFalloff(Math.hypot(0.5, 2.58), 8), 1);
    expect(street(f, 8, 8)[3]!).toBeCloseTo(4 * 1.02 * neonFalloff(Math.hypot(0.5, 4.58), 8), 1);
    // Where none is known it is 8 m over the window's foot.
    expect(street(lit([lamp({ by: "own", power: 4 })]), 8, 8)[3]!).toBeCloseTo(at(0), 1);
  });

  it("goes over to a pale violet of an amber lamp and shop, 75% of the way, and is 60% as strong", () => {
    const AMBER = [1, 0.6, 0.2] as const;
    const of = (by: NeonSource["by"], color: readonly [number, number, number] = AMBER, power = 6): number[] => street(lit([lamp({ power, color, ...(by ? { by } : {}) })]), 8, 8);
    const pale = AMBER.map((v, i) => v + ([0.5, 0.38, 0.95][i]! - v) * 0.75);
    for (const by of ["shop", "lamp"] as const) {
      const [r, g, b, a] = of(by) as [number, number, number, number];
      expect(a).toBeCloseTo(0.6 * 0.2 * 6 * UNDER, 1);
      expect([r, g, b].map((v) => v / a)).toEqual(pale.map((v) => near(v / Math.max(...pale), 1)));
    }
    // Not of a neon, a sign and a venue, nor of a shop whose light is another: red under green, green under blue.
    for (const by of [undefined, "own", "venue", "rod"] as const) { const c = of(by); expect(c[2]! / c[0]!, by ?? "neon").toBeCloseTo(0.2, 1); }
    for (const color of [[0.9, 1, 0.2], [1, 0.2, 0.6]] as const) { const [, , b, a] = of("shop", color); expect(b! / a!).toBeCloseTo(color[2], 1); expect(a).toBeCloseTo(0.2 * 6 * UNDER, 1); }
    // As green as red, or as blue as green, is amber still.
    for (const color of [[1, 1, 0.2], [1, 0.4, 0.4]] as const) expect(of("shop", color)[3]).toBeCloseTo(0.6 * 0.2 * 6 * UNDER, 1);
  });

  it("is of the strongest light's hue where two fall: by the cube of each, a sign of the game before a neon before the rest", () => {
    /** Two lights over one place, a red one and a blue one of these kinds, so that on the street the red is `ratio` times as strong: the blue there over the red. */
    const blue = (red: NeonSource["by"], other: NeonSource["by"], ratio = 1): number => {
      const share = { neon: 2.2, own: 1.02, venue: 3.2, shop: 0.2, lamp: 0.2, rod: 2 };
      // The power that brings a kind to a strength of `f` on the street.
      const power = (by: NeonSource["by"], f: number): number => (by && by !== "rod" ? f : f ** (1 / 0.7)) / share[by ?? "neon"] / UNDER;
      const [a, b] = [lamp({ power: power(red, 3 * ratio), color: [1, 0, 0.0001], ...(red ? { by: red } : {}) }), lamp({ power: power(other, 3), color: [0, 0, 1], ...(other ? { by: other } : {}) })];
      const [r, , bl] = street(lit([a, b]), 8, 8) as [number, number, number];
      return bl / r;
    };
    expect(blue("venue", "venue")).toBeCloseTo(1, 1);
    expect(blue("venue", "venue", 1.5)).toBeCloseTo(1 / 1.5 ** 3, 1);
    expect(blue("venue", "shop")).toBeCloseTo(1, 1);
    expect(blue(undefined, "venue")).toBeCloseTo(1 / 3, 1);
    expect(blue("rod", "venue")).toBeCloseTo(1 / 3, 1);
    expect(blue(undefined, "rod")).toBeCloseTo(1, 1);
    // 100 to 3: with a third of the strength it is as much as a neon's.
    expect(blue("own", undefined, 0.33)).toBeCloseTo(3 / 100 / 0.33 ** 3, 0);
    expect(blue("own", undefined, 0.33)).toBeGreaterThan(0.7);
    expect(blue("own", undefined, 0.33)).toBeLessThan(0.98);
    // The lamp's red is not amber: its blue is over its green.
    expect(blue("lamp", "venue")).toBeCloseTo(1, 1);
  });

  it("is as bright as all of them together, in that hue, 12 at the most", () => {
    const [r, g, b, a] = street(lit([lamp({ by: "own", power: 3 }), lamp({ by: "own", power: 3, color: [0, 0.5, 0] })]), 8, 8) as [number, number, number, number];
    expect(a).toBeCloseTo(2 * 3 * 1.02 * UNDER, 1);
    expect(Math.max(r, g, b)).toBeCloseTo(a, 1);
    expect(g / r).toBeCloseTo(0.5, 1);
    expect(street(lit([lamp({ by: "own", power: 200 })]), 8, 8)).toEqual([12, 0, 0, 12]);
  });

  it("is none behind a house and none past its reach, on a phone too", () => {
    const wall: NeonSolid = { ring: [{ x: 9.9, z: -20 }, { x: 12.1, z: -20 }, { x: 12.1, z: 30 }, { x: 9.9, z: 30 }], top: 12 };
    for (const lite of [false, true]) {
      const [open, shut] = [[], [wall]].map((solids) => lit([lamp({ by: "own", power: 6 })], { lite, solids })) as [NeonField, NeonField];
      expect(street(open, 13, 8)[3]).toBeGreaterThan(0.1);
      expect(street(shut, 13, 8)[3]).toBe(0);
      expect(street(shut, 6, 8)[3]).toBe(street(open, 6, 8)[3]);
      expect(street(open, 18, 8)[3]).toBe(0);
    }
  });

  it("goes over a low house by the light and not over the same one by the place", () => {
    const low = (x: number): NeonSolid => ({ ring: [{ x: x - 1.1, z: -20 }, { x: x + 1.1, z: -20 }, { x: x + 1.1, z: 30 }, { x: x - 1.1, z: 30 }], top: 5 });
    // A light 8 m up and a place 9 m off: the way is 5.5 m high over the house by the light, 2.1 m at the most over the one by the place.
    const at = (...solids: NeonSolid[]): number => street(lit([lamp({ y: 8, by: "own", power: 200, reach: 14 })], { solids }), 17, 8)[3]!;
    expect(at()).toBeGreaterThan(0.1);
    expect(at(low(11))).toBe(at());
    expect(at(low(16))).toBe(0);
  });
});

describe("the light in the mist", () => {
  /** The mean over the eight cells of 4 m round a light would be the same however it is cut; one cell is enough. */
  const of = (by: NeonSource["by"]): number => mist(lit([lamp({ x: 34, y: 2, z: 10, power: 3, color: BLUE, ...(by ? { by } : {}) })]), 34, 2, 10)[3]!;

  it("is of each kind by its own share", () => {
    const shop = of("shop");
    expect(shop).toBeGreaterThan(0.5);
    for (const [by, share] of [[undefined, 1.8], ["own", 0.7], ["venue", 1.4], ["lamp", 0.4], ["rod", 3.2]] as const) expect(of(by) / shop, by ?? "neon").toBeCloseTo(share, 1);
  });

  it("is the mean of the metres in a cell of four, on a phone of its two", () => {
    for (const lite of [false, true]) {
      const step = lite ? 2 : 1;
      const f = lit([lamp({ x: 10, y: 2, z: 10, by: "shop" })], { lite });
      let sum = 0;
      for (let i = step / 2; i < 4; i += step) for (let j = step / 2; j < 4; j += step) for (let k = step / 2; k < 4; k += step) sum += neonFalloff(Math.hypot(8 + i - 10, j - 2, 8 + k - 10), 8);
      const mean = sum / (4 / step) ** 3;
      expect(mist(f, 10, 2, 10)[3]).toBeCloseTo(mean, 1);
      expect(mist(f, 10, 2, 10)[3]! / mean).toBeGreaterThan(0.95);
      expect(mist(f, 10, 2, 10)[3]! / mean).toBeLessThan(1.05);
      // The next cell up and the next one over have less, each its own.
      expect(mist(f, 10, 6, 10)[3]!).toBeLessThan(0.5 * mean);
      expect(mist(f, 14, 2, 10)[3]!).toBeCloseTo(mist(f, 10, 2, 14)[3]!, 1);
    }
  });

  it("counts no metre for more than 12, and keeps the colour", () => {
    const [r, , b, a] = mist(lit([lamp({ x: 8.5, y: 0.5, z: 8.5, power: 4000, by: "shop", color: [1, 0, 0.5] })]), 8, 0, 8) as [number, number, number, number];
    expect(a).toBeLessThan(12.1);
    expect(b / r).toBeCloseTo(0.5, 1);
    const one = (power: number): number => mist(lit([lamp({ x: 8.5, y: 0.5, z: 8.5, reach: 1.2, power, by: "shop" })]), 8, 0, 8)[3]!;
    // The cell's corner metre and the three by it with all they may have, of the 64.
    expect(one(4000)).toBeCloseTo((4 * 12) / 64, 1);
    expect(one(20)).toBeGreaterThan(0.15);
  });

  it("holds 12 at the most, colour and strength, however many lights there are", () => {
    // Eight lights in one cell, each with all a metre may have: in the thinnest mist twice what a byte holds.
    const f = lit(Array.from({ length: 8 }, () => lamp({ x: 10, y: 2, z: 10, power: 4000, by: "shop" })));
    const o = 4 * (2 * 10 * 64 + 2);
    expect([...f.mist.subarray(o, o + 4)]).toEqual([255, 0, 0, 255]);
  });

  it("is of each block's own lights: none of those of a block written before it", () => {
    const f = lit([lamp({ x: 10, y: 2, z: 10, power: 3, by: "shop" })]);
    expect(mist(f, 10, 2, 10)[3]).toBeGreaterThan(0.5);
    // The same cell of blocks further on, which are written later.
    for (const [x, z] of [[42, 10], [10, 42], [-86, 10], [106, 106]] as const) expect(mist(f, x, 2, z)).toEqual([0, 0, 0, 0]);
    // And written again it is what it was.
    const before = mist(f, 10, 2, 10);
    f.touch(8, 8, 9, 9);
    f.write(() => false);
    expect(mist(f, 10, 2, 10)).toEqual(before);
  });

  it("lies in banks of 33 and 10 m, a quarter thick between them", () => {
    // The accepted picture's, at eight places.
    const places = [[0, 0], [5, 5], [-1200.5, 800], [33, 10], [320, -90], [338, -84], [352, -92], [405, -95]] as const;
    expect(places.map(([x, z]) => mistDensity(x, z))).toEqual([0.25, 0.25, 0.25, 0.85294, 0.82582, 1.39285, 1.34345, 1.28951].map((v) => near(v, 4)));
    let [thin, thick, sum, n] = [0, 0, 0, 0];
    for (let x = 0; x < 2000; x += 8) for (let z = 0; z < 800; z += 8) {
      const d = mistDensity(x, z);
      n++;
      sum += d;
      if (d <= 0.25) thin++;
      if (d >= 1.55) thick++;
      expect(d >= 0.25 && d <= 1.55).toBe(true);
    }
    expect([thin / n, thick / n, sum / n]).toEqual([near(0.155, 1), near(0.27, 1), near(0.99, 1)]);
    // Smooth over the lines of its lattice.
    for (let x = 0; x < 100; x += 0.5) expect(Math.abs(mistDensity(x + 0.5, 7) - mistDensity(x, 7))).toBeLessThan(0.25);
  });

  it("keeps its cells at their place in the world, whatever the window's foot", () => {
    const at = (h: number): number => mist(lit([lamp({ x: 10, y: h + 2, z: 10 })], { street: h, height: () => h }), 10, h + 2, 10)[3]!;
    expect(at(0)).toBeGreaterThan(0.1);
    expect([16, 40, 72].map(at)).toEqual([16, 40, 72].map(() => at(0)));
  });
});

describe("what is known of the light", () => {
  it("is the light itself at a place, and nothing where none is written", () => {
    const f = lit([lamp({ x: 8.5, y: 4.5, z: 8.5, power: 2, color: [1, 0.5, 0.1] })]);
    const at = f.lightAt(11.2, 4.9, 8.3)!;
    const its = 2 * neonFalloff(3, 8);
    expect(at).toEqual([near(its, 2), near(its / 2, 2), near(its / 10, 1), near(its, 2)]);
    // The window goes from 8 m under the street for 40 m.
    expect([-8.1, -7.9, 31.9, 32.1].map((y) => f.lightAt(8, y, 8) !== null)).toEqual([false, true, true, false]);
    expect([-113, -111, 143, 145].map((x) => f.lightAt(x, 4, 8) !== null)).toEqual([false, true, true, false]);
    expect([-113, -111, 143, 145].map((z) => f.lightAt(8, 4, z) !== null)).toEqual([false, true, true, false]);
    expect(new NeonField(false, () => []).lightAt(0, 0, 0)).toBeNull();
  });

  it("goes as far as the nearest block not written yet, along the axes or straight", () => {
    const f = new NeonField(true, () => []);
    expect([f.written(), f.written(true)]).toEqual([0, 0]);
    f.aim(4, 6, 0);
    expect(f.written()).toBe(0);
    // The nearest first: the block of the eye, 4 m from its edge.
    f.write(() => true);
    expect([f.written(), f.written(true)]).toEqual([4, 4]);
    f.write(() => false);
    expect([f.written(), f.written(true)]).toEqual([112, 112]);
    // A walk of a block has the far side of the window to write: that far it is known.
    f.aim(20, 6, 0);
    expect(f.written()).toBe(108);
    // The corner left over alone: 64 and 48 m off are 80 straight.
    const g = new NeonField(true, () => []);
    g.aim(0, 0, 0);
    g.write(() => false);
    const slots = (g as unknown as { slots: { bx: number; bz: number }[] }).slots;
    slots.find((s) => s.bx === 4 && s.bz === 3)!.bx = NaN;
    expect([g.written(), g.written(true)]).toEqual([64, 80]);
  });

  it("goes as far as before while a block's new light is not written yet: the old one is there", () => {
    const f = lit([]);
    f.give("b", [lamp()]);
    f.write(() => true);
    expect(f.pending).toBeGreaterThan(0);
    expect([f.written(), f.written(true)]).toEqual([112, 112]);
  });
});

describe("the mist's uniform and the steam", () => {
  const made = (lite = false) => {
    const neon = new ToonNeon({ getEngine: () => ({}) } as unknown as Scene, true, lite);
    let v = { x: 0, y: 0, z: 0, w: 0 };
    neon.apply({ options: { defines: [NEON_AIR], samplers: [NEON_AIR_SAMPLER] }, setVector4: (name: string, to: typeof v) => (expect(["neonAir", "neonSteam", "neonEye", "neonPixel"]).toContain(name), name === "neonAir" && (v = to)) } as unknown as ShaderMaterial);
    let ms = 0;
    return { neon, now: () => v, frame: (dt: number, x: number, street: number, slice = 1e9) => neon.update(dt, { x, z: 8 }, street, slice, () => ms++) };
  };

  it("says how many readings, on a phone three, and how much night there is", () => {
    expect([made().now().y, made(true).now().y]).toEqual([8, 3]);
    const { neon, now, frame } = made();
    frame(0.1, 0, 0);
    expect(now().z).toBe(1);
    neon.night = 0.3;
    frame(0.1, 0, 0);
    expect(now().z).toBe(0.3);
  });

  it("goes out to its 96 m in 0.4 s, no further than the light is written, and from the eye again after a jump", () => {
    const { now, frame } = made();
    frame(0.1, 8, 0);
    expect(now().w).toBeCloseTo(24, 5);
    frame(0.2, 9, 0);
    expect(now().w).toBeCloseTo(72, 5);
    frame(0.2, 9, 0);
    expect(now().w).toBe(96);
    frame(0.01, 509, 0);
    expect(now().w).toBeCloseTo(2.4, 5);
    // One block of the window, its middle under the eye.
    frame(9, 1000, 0, 0);
    expect(now().w).toBe(8);
    frame(0.01, 2000, 0, Infinity);
    expect(now().w).toBe(96);
  });

  it("follows the street under the eye in a second and a half, and at once over a jump", () => {
    const { now, frame } = made();
    frame(0.1, 0, 5);
    expect(now().x).toBe(5);
    frame(1.5, 1, 7);
    expect(now().x).toBeCloseTo(7 - 2 / Math.E, 5);
    frame(0.1, 500, 20);
    expect(now().x).toBe(20);
    frame(0.1, 501, 22, Infinity);
    expect(now().x).toBe(22);
  });

  it("gives a wall no mist, the ground no wall's light and the characters neither", () => {
    const { neon } = made();
    const set: string[] = [];
    const apply = (defines: string[]) => (set.splice(0), neon.apply({ options: { defines, samplers: [] }, setVector4: (name: string) => set.push(name) } as unknown as ShaderMaterial), [...set]);
    expect([apply([NEON]), apply([NEON_AIR]), apply([NEON, NEON_AIR]), apply([])]).toEqual([["neonAt"], ["neonAir", "neonSteam", "neonEye", "neonPixel"], ["neonAt", "neonAir", "neonSteam", "neonEye", "neonPixel"], []]);
    new ToonNeon({} as Scene, false, false).apply(null as never);
  });

  it("colours the steam by the light round it, over a violet of its own, by as much as it is night", () => {
    const { neon, frame } = made();
    const tint = { r: 0.8, g: 0.7, b: 0.6 };
    expect(neon.steamAt(8, 4, 8, tint)).toBe(tint);
    neon.field!.give("a", [lamp({ x: 8.5, y: 4.5, z: 8.5, power: 1, color: [1, 0.2, 0.5] })]);
    frame(1, 0, 0, Infinity);
    const l = neon.field!.lightAt(9, 4, 8)!;
    const own = [0x6a, 0x5c, 0x90].map((v) => (v / 255) ** 2.2);
    const at = (light: readonly number[]): number[] => own.map((v, i) => Math.min(1, ((0.62 * light[i]!) / (1 + 0.35 * light[3]!) + 0.22 * v) / 0.4) ** (1 / 2.2));
    const rgb = (c: { r: number; g: number; b: number }): number[] => [c.r, c.g, c.b];
    expect(l[3]).toBeGreaterThan(0.5);
    expect(rgb(neon.steamAt(9, 4, 8, tint))).toEqual(at(l).map((v) => near(v, 5)));
    expect(rgb(neon.steamAt(60, 4, 60, tint))).toEqual(at([0, 0, 0, 0]).map((v) => near(v, 5)));
    // No brighter than white right in a strong light.
    neon.field!.give("a", [lamp({ x: 8.5, y: 4.5, z: 8.5, power: 50 })]);
    frame(1, 0, 0, Infinity);
    expect(neon.steamAt(8, 4, 8, tint).r).toBe(1);
    neon.night = 0.5;
    frame(1, 0, 0, Infinity);
    expect(neon.steamAt(8, 4, 8, tint).r).toBeCloseTo(0.9, 5);
    neon.night = 0;
    frame(1, 0, 0, Infinity);
    expect(neon.steamAt(8, 4, 8, tint)).toBe(tint);
  });
});

describe("the street's and the mist's textures on the card", () => {
  it("get each block at its place, and the card's settings are left as they were", () => {
    const S = NEON_FIELD.size;
    const flat = new Uint8Array(4 * S * S);
    const air = new Uint8Array(4 * 64 * 10 * 64);
    const store: Record<number, number> = {};
    const bound: [number, unknown][] = [];
    const rows = (to: Uint8Array, width: number, high: number, [x, y, z, w, h, d]: number[], data: Uint8Array, from: number): void => {
      for (let k = 0; k < d!; k++) for (let j = 0; j < h!; j++) {
        const row = from + 4 * store[3]! * (k * (store[4]! || h!) + j);
        to.set(data.subarray(row, row + 4 * w!), 4 * (((z! + k) * high + y! + j) * width + x!));
      }
    };
    const gl = {
      TEXTURE_2D: 8, TEXTURE_3D: 1, UNPACK_ALIGNMENT: 2, UNPACK_ROW_LENGTH: 3, UNPACK_IMAGE_HEIGHT: 4, RGBA: 5, UNSIGNED_BYTE: 6,
      pixelStorei: (key: number, v: number) => (store[key] = v),
      texSubImage2D: (_t: number, _l: number, x: number, y: number, w: number, h: number, _f: number, _b: number, data: Uint8Array, from: number) => rows(flat, S, S, [x, y, 0, w, h, 1], data, from),
      texSubImage3D: (_t: number, _l: number, x: number, y: number, z: number, w: number, h: number, d: number, _f: number, _b: number, data: Uint8Array, from: number) => rows(air, 64, 10, [x, y, z, w, h, d], data, from),
    };
    const engine = { _gl: gl, _bindTextureDirectly: (target: number, t: unknown) => bound.push([target, t]), _unpackFlipY: () => undefined };
    const neon = new ToonNeon({ getEngine: () => engine } as unknown as Scene, true, false);
    Object.assign(neon, { mist: { getInternalTexture: () => "mist" }, street: { getInternalTexture: () => "street" } });
    neon.field!.give("a", [[-40, 100], [70, -3], [3, 7]].map(([x, z]) => lamp({ x: x!, z: z! })));
    neon.update(0.1, { x: 0, z: 0 }, 0, Infinity, () => 0);
    for (const [card, its] of [[flat, neon.field!.street], [air, neon.field!.mist]] as const) {
      expect(card.some((v) => v > 0)).toBe(true);
      expect(its.findIndex((v, i) => v !== card[i])).toBe(-1);
    }
    expect([store[3], store[4]]).toEqual([0, 0]);
    expect(new Set(bound.map((b) => b.join()))).toEqual(new Set(["1,mist", "1,", "8,street", "8,"]));
  });

  it("are asked for by the samplers of the ground and of what the mist lies before", () => {
    expect([NEON_STREET_SAMPLER, NEON_AIR_SAMPLER]).toEqual(["neonOnStreet", "neonMist"]);
  });
});
