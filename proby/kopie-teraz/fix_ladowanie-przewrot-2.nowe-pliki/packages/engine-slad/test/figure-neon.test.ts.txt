import { describe, expect, it } from "vitest";
import { CrowdNeon, FIGURE_NEON_LOOK, type FigureLight, FigureNeon, figureHueAt, figureLightAt } from "../src/npr/figure-neon";
import { NeonField, type NeonSource } from "../src/npr/neon-field";

/** The light of the neons on a figure (ADR-0143 P1d-2, `?look=neony,postacie`): what the processor reads for it, without a renderer. */

type Read = readonly [number, number, number, number];
type Lit = Pick<NeonField, "lightAt" | "signAt">;
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
const ORIGIN = { x: 0, y: 0, z: 0 };
const WHITE = [1, 1, 1] as const;
/** A light in the air this strong at a place. */
const air = (strength: (x: number, y: number, z: number) => number) => ({ lightAt: (x: number, y: number, z: number): Read => [0, 0, 0, strength(x, y, z)] });
const steady = (strength: number) => air(() => strength);
const long = (l: FigureLight) => Math.hypot(l.x, l.y, l.z);

describe("the light read round a figure", () => {
  it("is read at the chest, a metre and a half round it, 1.6 m over and 0.8 m under it", () => {
    const asked: number[][] = [];
    figureLightAt({ lightAt: (x, y, z) => (asked.push([x, y, z].map((v) => Math.round(v * 1e6) / 1e6)), null) }, { x: 10, y: 2, z: -5 }, WHITE);
    const chest = [10, 3.4, -5];
    expect(asked.sort()).toEqual([chest, [11.5, 3.4, -5], [8.5, 3.4, -5], [10, 5, -5], [10, 2.6, -5], [10, 3.4, -3.5], [10, 3.4, -6.5]].sort());
  });

  it("has none up to 0.1 of light in the air, all of it from 0.36 on and half of it between", () => {
    const s = (strength: number) => figureLightAt(steady(strength), ORIGIN, WHITE).s;
    expect([s(0), s(0.09), s(0.1)]).toEqual([0, 0, 0]);
    expect(s(0.12)).toBeGreaterThan(0.01);
    expect(s(0.23)).toBeCloseTo(0.5, 6);
    expect(s(0.34)).toBeLessThan(0.99);
    expect([s(0.36), s(5)]).toEqual([near(1), 1]);
  });

  it("comes from where it is stronger, by half of the way up and a tenth of itself from above", () => {
    const at = (dx: number, up: number, dz: number) => figureLightAt(air((x, y, z) => 0.4 + dx * x + (y > 1.5 ? up : 0) + dz * z), ORIGIN, WHITE);
    const l = at(0.1, 0.1, -0.05);
    // Across it 0.3 one way and 0.15 the other; up 0.5 * (0.1 + 0.2 * 0.4).
    expect([l.x, l.y, l.z].map((v) => v / l.x)).toEqual([1, near(0.09 / 0.3), near(-0.5)]);
    expect(long(l)).toBeCloseTo(1, 6);
    // The light on the ground does not turn it over: from above, always.
    const low = figureLightAt(air((x, y) => 0.4 + 0.1 * x - (y > 1.5 ? 0.3 : 0)), ORIGIN, WHITE);
    expect(low.y / low.x).toBeCloseTo(0.04 / 0.3, 4);
    expect(figureLightAt(steady(0), ORIGIN, WHITE)).toEqual({ x: 0, y: 0, z: 0, s: 0, r: 1, g: 1, b: 1 });
  });

  it("goes by the other side where a wall is on one, whichever, and by none where both are", () => {
    const at = (dark: (x: number) => boolean) => {
      const l = figureLightAt(air((x) => (dark(x) ? 0 : 0.4 + 0.1 * x)), ORIGIN, WHITE);
      return l.x / l.y;
    };
    const open = at(() => false);
    expect(open).toBeCloseTo(0.3 / 0.04, 4);
    expect(at((x) => x > 1)).toBeCloseTo(open, 4);
    expect(at((x) => x < -1)).toBeCloseTo(open, 4);
    // Both sides in walls: a wall is not a dark place the light turns away from.
    const alley = figureLightAt(air((x) => (Math.abs(x) > 1 ? 0 : 0.4)), ORIGIN, WHITE);
    expect(alley.x).toBeCloseTo((2 * 0.4) / Math.hypot(0.8, 0.04), 4);
  });
});

describe("the colour of the light on a figure", () => {
  const hue = (...linear: [number, number, number]) => figureHueAt({ signAt: () => linear }, ORIGIN);
  const lin = (c: number) => c ** 2.2;

  it("is asked for at the chest", () => {
    const asked: number[][] = [];
    figureHueAt({ signAt: (...at) => (asked.push(at), [1, 0, 0]) }, { x: 3, y: 2, z: 4 });
    expect(asked).toEqual([[3, near(3.4), 4]]);
  });

  it("is the sign's own, its weakest channel at 0.36 of the brightest", () => {
    expect(hue(1, 0, 0)).toEqual([1, near(0.36), near(0.36)]);
    // The same a hundred times as weak.
    expect(hue(0.01, 0, 0)).toEqual([near(1), near(0.36), near(0.36)]);
    expect(hue(0, 0.2, 0)).toEqual([near(0.36), 1, near(0.36)]);
  });

  it("has the middle channel a tenth over its paint, burnt out, but green under a red or a yellow sign 6% under it", () => {
    const share = (v: number) => (v - 0.36) / 0.64;
    // Turquoise: green the brightest, blue at 0.6 of it. Pink: red the brightest, blue between.
    expect(share(hue(0, 1, lin(0.6))[2])).toBeCloseTo(0.66, 4);
    expect(share(hue(1, 0, lin(0.6))[2])).toBeCloseTo(0.66, 4);
    expect(share(hue(1, lin(0.6), 0)[1])).toBeCloseTo(0.564, 4);
    // Never over the brightest.
    expect(hue(0, 1, lin(0.95))[2]).toBe(1);
    // Green that is the middle one under a blue sign is no amber.
    expect(share(hue(0, lin(0.6), 1)[1])).toBeCloseTo(0.66, 4);
  });

  it("is white where the light has none, and where there is no sign", () => {
    expect(hue(0.4, 0.4, 0.4)).toEqual([1, 1, 1]);
    expect(hue(0, 0, 0)).toEqual([1, 1, 1]);
  });
});

describe("the colour of the signs at a place", () => {
  const sign = (x: number, color: NeonSource["color"], more: Partial<NeonSource> = {}): NeonSource => ({ x, y: 2, z: 0, color, power: 1, reach: 8, ...more });
  const field = (...sources: readonly NeonSource[]) => {
    const f = new NeonField(false, () => []);
    f.give("a", sources);
    return f;
  };
  const [RED, BLUE] = [[1, 0, 0], [0, 0, 1]] as const;

  it("is the nearest one's far over a farther one's: by the cube of what comes", () => {
    const [r, g, b] = field(sign(2, RED), sign(-4, BLUE)).signAt(0, 2, 0);
    const falloff = (d: number) => field(sign(d, RED)).signAt(0, 2, 0)[0] ** (1 / 3);
    expect(g).toBe(0);
    expect(r / b).toBeCloseTo((falloff(2) / falloff(4)) ** 3, 4);
    expect(r / b).toBeGreaterThan(20);
    // A sign as strong again gives eight times as much.
    expect(field(sign(2, RED, { power: 2 })).signAt(0, 2, 0)[0] / field(sign(2, RED)).signAt(0, 2, 0)[0]).toBeCloseTo(8, 4);
  });

  it("counts a sign of the game's own over a board, and a board over a street lamp", () => {
    const of = (by?: NonNullable<NeonSource["by"]>) => field(sign(2, RED, by ? { by } : {})).signAt(0, 2, 0)[0];
    expect([of("own") / of(), of() / of("lamp")]).toEqual([near(400 / 3), near(3)]);
  });

  it("reaches over the edge of a block of the grid, either way, and no farther than the sign does", () => {
    for (const side of [-1, 1]) for (const at of [0, 16]) {
      const f = new NeonField(false, () => []);
      f.give("a", [{ ...sign(at + 3 * side, RED), z: at - 3 * side }]);
      expect(f.signAt(at - 0.5 * side, 2, at + 0.5 * side)[0], `${side} ${at}`).toBeGreaterThan(0);
    }
    expect(field(sign(8.1, RED)).signAt(0, 2, 0)).toEqual([0, 0, 0]);
    expect(field(sign(7.5, RED)).signAt(0, 2, 0)[0]).toBeGreaterThan(0);
    // Its height counts as the way over the ground does.
    expect(field(sign(0, RED)).signAt(0, -6.5, 0)).toEqual([0, 0, 0]);
  });

  it("goes out with the sign", () => {
    const f = field(sign(2, RED));
    f.give("a", []);
    expect(f.signAt(0, 2, 0)).toEqual([0, 0, 0]);
  });
});

/** A street whose light and sign can be changed, and the light on the figures in it. */
const street = () => {
  const now = { strength: 0.36, sign: [1, 0, 0] as [number, number, number], night: 1, roof: false, signs: 0, reads: 0 };
  const field: Lit = {
    lightAt: (x) => (now.reads++, [0, 0, 0, now.strength + 0.01 * (x % 1)]),
    signAt: () => (now.signs++, now.sign),
  };
  return { now, neon: new FigureNeon(field as NeonField, () => now.night, () => now.roof) };
};
const HER = {};

describe("the light that follows a figure", () => {
  it("is there at once when it is first seen, and on each figure its own", () => {
    const { now, neon } = street();
    expect(neon.follow(HER, ORIGIN, 0.016)).toMatchObject({ s: near(1), r: 1, g: near(0.36), b: near(0.36) });
    now.strength = 0;
    expect(neon.follow({}, ORIGIN, 0.016).s).toBe(0);
    expect(neon.follow(HER, ORIGIN, 0.016).s).toBeGreaterThan(0.9);
  });

  it("goes out over a third of a second when the sign does, and is wholly out in the end", () => {
    const { now, neon } = street();
    neon.follow(HER, ORIGIN, 0.016);
    now.strength = 0;
    const s = (seconds: number) => neon.follow(HER, ORIGIN, seconds).s;
    // Two steps are as one of both.
    s(0.175);
    expect(s(0.175)).toBeCloseTo(Math.exp(-1), 4);
    s(1.6);
    expect(s(0)).toBe(0);
    // In small steps too it does not trail on for ever.
    now.strength = 0.36;
    s(0);
    now.strength = 0;
    let last = 1;
    for (let i = 0; i < 150; i++) last = s(1 / 60);
    expect(last).toBe(0);
  });

  it("does not come up in jumps where it is weak: only a light that goes out is cut", () => {
    const { now, neon } = street();
    now.strength = 0;
    neon.follow(HER, ORIGIN, 0.016);
    now.strength = 0.36;
    expect(neon.follow(HER, ORIGIN, 0.0003).s).toBeGreaterThan(0);
    // Going out, it is still there at half a hundredth.
    now.strength = 0;
    const l = neon.follow(HER, ORIGIN, 0);
    l.s = 0.006;
    expect(neon.follow(HER, ORIGIN, 0.016).s).toBeGreaterThan(0);
    l.s = 0.002;
    expect(neon.follow(HER, ORIGIN, 0.016).s).toBe(0);
  });

  it("follows a walk by and by and a jump at once: over 4 m in a step", () => {
    for (const [far, whole] of [[3.9, false], [4.1, true]] as const) for (const way of ["x", "z"] as const) {
      const { now, neon } = street();
      now.strength = 0.1;
      neon.follow(HER, ORIGIN, 0.016);
      now.strength = 0.5;
      const { s } = neon.follow(HER, { ...ORIGIN, [way]: far }, 0.016);
      expect(s === 1, `${way} ${far}`).toBe(whole);
      if (!whole) expect(s).toBeLessThan(0.1);
      // Counted from the last step, not from where it was first seen.
      now.strength = 0.1;
      expect(neon.follow(HER, { ...ORIGIN, [way]: far + 1 }, 0.016).s).toBeGreaterThan(whole ? 0.9 : 0);
    }
  });

  it("goes from one sign's colour to the next one's without a jump, and turns with it", () => {
    const { now, neon } = street();
    neon.follow(HER, ORIGIN, 0.016);
    now.sign = [0, 1, 0];
    let last = 1;
    for (let i = 1; i <= 60; i++) {
      const { r, s } = neon.follow(HER, { ...ORIGIN, x: 0.3 * i }, 1 / 30);
      expect(last - r).toBeLessThan(0.07);
      expect(r).toBeLessThan(last);
      expect(s).toBeGreaterThan(0.9);
      last = r;
    }
    expect(last).toBeCloseTo(0.36, 1);
  });

  it("goes on to the next sign's colour in the steps between two askings too", () => {
    const { now, neon } = street();
    neon.follow(HER, ORIGIN, 0.016);
    now.sign = [0, 1, 0];
    // Walking on at 1.4 m/s: a step long enough to ask, then five of 2 cm that do not.
    neon.follow(HER, { ...ORIGIN, x: 0.26 }, 1 / 60);
    const asked = now.signs;
    for (let i = 1; i <= 5; i++) {
      const left = Math.exp(-(i + 1) / 60 / 0.35);
      expect(neon.follow(HER, { ...ORIGIN, x: 0.26 + 0.02 * i }, 1 / 60)).toMatchObject({ r: near(0.36 + 0.64 * left), g: near(1 - 0.64 * left) });
    }
    expect(now.signs).toBe(asked);
  });

  it("comes out of the dark in its own colour, not out of the last sign's", () => {
    const { now, neon } = street();
    neon.follow(HER, ORIGIN, 0.016);
    now.strength = 0;
    neon.follow(HER, ORIGIN, 0);
    Object.assign(now, { strength: 0.36, sign: [0, 1, 0] });
    const l = neon.follow(HER, { ...ORIGIN, x: 1 }, 0.016);
    expect(l).toMatchObject({ r: near(0.36), g: 1 });
    expect(l.s).toBeLessThan(0.1);
  });

  it("asks for the colour again after a quarter of a metre or half a second, and at once in a still", () => {
    const { now, neon } = street();
    const asks = (x: number, z: number, dt: number) => {
      const before = now.signs;
      neon.follow(HER, { x, y: 0, z }, dt);
      return now.signs - before;
    };
    expect(asks(0, 0, 0.016)).toBe(1);
    expect([asks(0.12, 0, 0.016), asks(0.24, 0, 0.016), asks(0.26, 0, 0.016)]).toEqual([0, 0, 1]);
    // From there on again, whichever way.
    expect([asks(0.26, 0.24, 0.016), asks(0.26, 0.26, 0.016)]).toEqual([0, 1]);
    // Standing: the times of the steps add up.
    expect([asks(0.26, 0.26, 0.24), asks(0.26, 0.26, 0.24), asks(0.26, 0.26, 0.04)]).toEqual([0, 0, 1]);
    expect([asks(0.26, 0.26, 0.48), asks(0.26, 0.26, 0.04)]).toEqual([0, 1]);
    expect(asks(0.26, 0.26, 0)).toBe(1);
  });

  it("is none by day nor under a roof, where nothing is read for it, and is by half at half the night", () => {
    for (const none of [{ night: 0 }, { roof: true }]) {
      const { now, neon } = street();
      Object.assign(now, none);
      expect(neon.follow(HER, ORIGIN, 0.016).s).toBe(0);
      expect([now.reads, now.signs]).toEqual([0, 0]);
      // Out again: the colour of the sign there, asked for at once.
      Object.assign(now, { night: 1, roof: false });
      expect(neon.follow(HER, ORIGIN, 0.016)).toMatchObject({ r: 1, g: near(0.36) });
      expect(now.signs).toBe(1);
      // And in again: out by and by, in the colour it had.
      neon.follow(HER, ORIGIN, 0);
      Object.assign(now, none);
      const l = neon.follow(HER, ORIGIN, 0.35);
      expect(l).toMatchObject({ s: near(Math.exp(-1)), r: near(1), g: near(0.36) });
    }
    const { now, neon } = street();
    now.night = 0.5;
    expect(neon.follow(HER, ORIGIN, 0.016).s).toBeCloseTo(0.5, 4);
  });
});

/** What a program was given. */
const effect = () => {
  const given: Record<string, number[]> = {};
  const set = (name: string, ...v: number[]) => void (given[name] = v);
  return { given, set: { setFloat2: set, setFloat3: set, setFloat4: set, setArray4: (name: string, v: number[]) => void (given[name] = [...v]) } as unknown as Parameters<FigureNeon["bind"]>[0] & Parameters<CrowdNeon["bind"]>[0] };
};

describe("the light given to the characters' program", () => {
  it("is that of the figure the mesh hangs on, however deep, with where it stands", () => {
    const { neon } = street();
    const l = neon.follow(HER, { x: 3, y: 1, z: -2 }, 0.016);
    // Between two sides the way to it is shorter than one.
    Object.assign(l, { x: 0.3, y: 0, z: 0.4 });
    for (const mesh of [HER, { parent: HER }, { parent: { parent: HER } }]) {
      const e = effect();
      neon.bind(e.set, mesh as { parent: unknown });
      expect(e.given).toEqual({ figureNeonFrom: [near(0.6), 0, near(0.8), near(1)], figureNeonHue: [1, near(0.36), near(0.36)], figureNeonAt: [3, -2] });
    }
  });

  it("is none on a mesh of nobody's, though the program drew a lit one before", () => {
    const { neon } = street();
    neon.follow(HER, ORIGIN, 0.016);
    const e = effect();
    neon.bind(e.set, { parent: { parent: null } });
    expect(e.given).toEqual({ figureNeonFrom: [0, 1, 0, 0], figureNeonHue: [0, 0, 0], figureNeonAt: [0, 0] });
  });
});

describe("the residents' lights for the crowd's one program", () => {
  const light = (s: number, more: Partial<FigureLight> = {}): FigureLight => ({ x: 0.3, y: 0, z: 0.4, s, r: 1, g: 0.5, b: 0.25, ...more });
  const given = (crowd: CrowdNeon) => {
    const e = effect();
    crowd.bind(e.set);
    return { at: e.given["crowdNeonAt"]!, hue: e.given["crowdNeonHue"]! };
  };

  it("are the sixteen nearest lit ones', the nearest first", () => {
    const crowd = new CrowdNeon();
    crowd.begin();
    for (let i = 20; i > 0; i--) crowd.add(i, { x: i, y: 0, z: -i }, light(i === 3 ? 0 : 0.5));
    crowd.end();
    const { at, hue } = given(crowd);
    expect([at.length, hue.length]).toEqual([64, 64]);
    expect(at.slice(0, 4)).toEqual([1, -1, near(0.6), near(0.8)]);
    expect(hue.slice(0, 4)).toEqual([0.5, 0.25, 0.125, 0]);
    // The third is dark: it takes no place.
    expect(Array.from({ length: 16 }, (_, i) => at[4 * i])).toEqual([1, 2, ...Array.from({ length: 14 }, (_, i) => i + 4)]);
  });

  it("keep the way up to the light, one long", () => {
    const crowd = new CrowdNeon();
    crowd.add(1, ORIGIN, light(1, { x: 0, y: 0.5, z: 0 }));
    crowd.end();
    expect(given(crowd).hue[3]).toBe(1);
  });

  it("are gone from the places of those who left", () => {
    const crowd = new CrowdNeon();
    crowd.add(1, ORIGIN, light(1));
    crowd.end();
    crowd.begin();
    crowd.end();
    const { at, hue } = given(crowd);
    expect(hue.filter((_, i) => i % 4 < 3).every((v) => v === 0)).toBe(true);
    expect(Math.min(...at.filter((_, i) => i % 4 < 2))).toBeGreaterThan(1e5);
    expect(FIGURE_NEON_LOOK.crowd).toBe(16);
  });
});
