import { describe, expect, it } from "vitest";
import { NEON_AIR, NEON_AIR_GLSL, NEON_GLINT_GLSL, NEON_STREET_LAMP_GLSL } from "../src/npr/neon-air";
import { NeonField, type NeonSource, neonFalloff } from "../src/npr/neon-field";
import { NEON } from "../src/npr/neon-look";
import { WET_MIRROR } from "../src/npr/wet-mirror";
import { type Value, glslProgram } from "./glsl-functions";
import { type Rgb, hexOf, seenOf } from "./neon-wall";
import { ease } from "./wet-look";

/** The neons' light on the street and in the mist under the wet look (ADR-0143 P1c): the accepted picture's numbers, each from both sides, without a renderer. */

const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
const mod = (a: number, n: number): number => ((a % n) + n) % n;
type Kind = NonNullable<NeonSource["by"]> | "neon";
const lit = (sources: readonly NeonSource[], wet = true): NeonField => {
  const f = new NeonField(false, () => [], undefined, undefined, wet);
  f.give("a", sources);
  f.aim(8, 8, 0);
  // The blocks round the lights; they are written from the eye outwards.
  let blocks = 0;
  f.write(() => ++blocks > 30);
  return f;
};
const street = (f: NeonField, x: number, z: number): number[] => {
  const o = 4 * (mod(Math.floor(z), 256) * 256 + mod(Math.floor(x), 256));
  return [0, 1, 2, 3].map((c) => (f.street[o + c]! / 255) ** 2 * 12);
};
const mist = (f: NeonField): number[] => {
  const o = 4 * ((2 * 10 + 0) * 64 + 2);
  return [0, 1, 2, 3].map((c) => (f.mist[o + c]! / 255) ** 2 * 12);
};
/** A light 3 m over the street, blue. */
const lamp = (by: Kind, more: Partial<NeonSource> = {}): NeonSource => ({ x: 8.5, y: 3, z: 8.5, color: [0.2, 0.3, 1], power: 1, reach: 8, ...(by === "neon" ? {} : { by }), ...more });
const KINDS = ["neon", "own", "venue", "shop", "lamp", "rod"] as const;
const AMBER = [1, 0.6, 0.2] as const;
const SHARE: Readonly<Record<Kind, number>> = { neon: 2.2, own: 1.3, venue: 3.8, shop: 2.4, lamp: 0.2, rod: 1.2 };
/** The street's strength under a light `flat` metres aside, before it goes out with the distance. */
const under = (by: Kind, power: number, flat = 0, share = SHARE[by]): number => {
  const its = share * power * neonFalloff(Math.hypot(flat, 2.58), 8);
  return by === "neon" || by === "rod" ? its ** 0.7 : its;
};

describe("the light on the wet street", () => {
  it("is of each kind of light by its own share, a warm front's 0.9", () => {
    for (const by of KINDS) for (const power of [1, 6]) expect(street(lit([lamp(by, { power })]), 8, 8)[3], by).toBeCloseTo(Math.min(12, under(by, power)), 1);
    // To a hundredth, where a step of the byte is as small.
    expect(street(lit([lamp("lamp")]), 8, 8)[3]).toBeCloseTo(under("lamp", 1), 2);
    for (const power of [1, 6]) expect(street(lit([lamp("shop", { power, color: AMBER })]), 8, 8)[3]).toBeCloseTo(under("shop", power, 0, 0.9), 1);
  });

  it("is in a front's own colour, a warm one's too, and a lamp's three quarters over to the pale violet", () => {
    for (const by of ["shop", "venue", "neon", "own", "rod"] as const) for (const color of [AMBER, [1, 0.2, 0.6], [0.3, 1, 0.7]] as const) {
      const [r, g, b, a] = street(lit([lamp(by, { color, power: 5 })]), 8, 8) as [number, number, number, number];
      expect([r, g, b].map((c) => c / a), by).toEqual(color.map((c) => near(c, 1)));
    }
    const pale = AMBER.map((v, i) => v + ([0.5, 0.38, 0.95][i]! - v) * 0.75);
    const [r, g, b, a] = street(lit([lamp("lamp", { color: AMBER, power: 20 })]), 8, 8) as [number, number, number, number];
    expect([r, g, b].map((c) => c / a)).toEqual(pale.map((c) => near(c / Math.max(...pale), 1)));
  });

  it("goes out from 2.4 m of a front on and is gone at 4.8, of a venue's from its foot to 4.4, of a sign's board from 1.4 to 3.2; a lantern, a rod and a lamp over the street reach on", () => {
    const n = [0, 0, -1] as const;
    /** What of a light is left some metres aside of it. */
    const left = (by: Kind, flat: number, more: Partial<NeonSource> = {}): number => street(lit([lamp(by, { power: 6, ...more })]), 8 + flat, 8)[3]! / under(by, 6 * (more.n ? 0.5 : 1), flat, more.color ? 0.9 : SHARE[by]);
    const fades = (from: number, to: number, flat: number): number => Math.min(1, Math.max(0, (to - flat) / (to - from))) ** 2;
    for (const flat of [1, 2, 3, 4, 5]) {
      expect(left("shop", flat), `shop ${flat}`).toBeCloseTo(fades(2.4, 4.8, flat), 1);
      expect(left("venue", flat, { power: 2 }) * 3, `venue ${flat}`).toBeCloseTo(fades(0, 4.4, flat), 1);
      expect(left("shop", flat, { color: AMBER }), `warm ${flat}`).toBeCloseTo(fades(2.4, 4.8, flat), 1);
      expect(left("own", flat), `own ${flat}`).toBeCloseTo(fades(1.4, 3.2, flat), 1);
      expect(left("neon", flat, { n }) / left("neon", 0, { n }), `board ${flat}`).toBeCloseTo(fades(1.4, 3.2, flat), 0);
      for (const by of ["lamp", "rod", "neon"] as const) if (flat < 5) expect(left(by, flat), `${by} ${flat}`).toBeCloseTo(1, by === "lamp" ? 0 : 1);
    }
    // A front's light looks out of its wall, and still goes as a front's, not as a board's.
    for (const by of ["shop", "venue"] as const) expect(left(by, 2, { n, power: 2 }) / left(by, 0, { n, power: 2 }), by).toBeCloseTo(by === "shop" ? 1 : fades(0, 4.4, 2), 0);
    expect(left("shop", 3.6, { n })).toBeGreaterThan(0.02);
    expect([left("shop", 5), left("own", 4), left("neon", 4, { n })]).toEqual([0, 0, 0]);
    expect(left("shop", 4)).toBeGreaterThan(0.01);
    expect(left("own", 3)).toBeGreaterThan(0.005);
  });

  it("takes the hue of the strongest: a sign of the game's own before all, a front as a neon, a warm one hardly", () => {
    /** Two lights over one place as strong there, a red one and a blue one: the blue over the red. */
    const blue = (red: Kind, other: Kind, ratio = 1): number => {
      const power = (by: Kind, f: number): number => (by === "neon" || by === "rod" ? f ** (1 / 0.7) : f) / SHARE[by] / neonFalloff(2.58, 8);
      const [r, , b] = street(lit([lamp(red, { power: power(red, 3 * ratio), color: [1, 0.0001, 0.0002] }), lamp(other, { power: power(other, 3), color: [0, 0, 1] })]), 8, 8) as [number, number, number];
      return b / r;
    };
    expect(blue("shop", "neon")).toBeCloseTo(1, 1);
    expect(blue("rod", "neon")).toBeCloseTo(1, 1);
    expect(blue("shop", "venue")).toBeCloseTo(1 / 3, 1);
    expect(blue("venue", "shop", 1.5)).toBeCloseTo(3 / 1.5 ** 3, 1);
    // 400 to 3: at a fifth of the strength it is as much as a neon's.
    expect(blue("own", "neon", 0.2)).toBeCloseTo(3 / 400 / 0.2 ** 3, 1);
    // A lamp's own colour is a quarter of its light; beside a venue's blue as strong the red of it is there.
    const [r, , b] = street(lit([lamp("lamp", { power: 3 / 0.2 / neonFalloff(2.58, 8), color: [1, 0, 0] }), lamp("venue", { power: 3 / 3.8 / neonFalloff(2.58, 8), color: [0, 0, 1] })]), 8, 8) as [number, number, number];
    expect(b / r).toBeCloseTo((1 + 0.75 * 0.95) / (1 - 0.75 * 0.5), 0);
    // A warm front beside a pink one of the same strength: 0.3 to 3.
    const [wr, wg] = street(lit([lamp("shop", { power: 3 / 0.9 / neonFalloff(2.58, 8), color: [1, 1, 0] }), lamp("shop", { power: 3 / 2.4 / neonFalloff(2.58, 8), color: [1, 0, 0.5] })]), 8, 8) as [number, number];
    expect(wg / wr).toBeCloseTo(0.3 / 3.3, 1);
    expect(wg / wr).toBeGreaterThan(0.05);
    expect(wg / wr).toBeLessThan(0.14);
  });

  it("leaves the walls their light and the street without the look its own", () => {
    const sources = [lamp("shop", { power: 4, color: AMBER }), lamp("own", { x: 11, power: 3 })];
    const [wet, dry] = [lit(sources), lit(sources, false)];
    expect(wet.data.findIndex((v, i) => v !== dry.data[i])).toBe(-1);
    expect(street(dry, 8, 8)[3]).toBeLessThan(street(wet, 8, 8)[3]!);
  });
});

describe("the amber in the mist", () => {
  it("goes 85% over to a blush of a lamp and a front, and of nothing else", () => {
    const colour = (by: Kind, color: readonly [number, number, number], wet = true): number[] => { const c = mist(lit([lamp(by, { color, power: 8, y: 2 })], wet)); return c.slice(0, 3).map((x) => x / c[0]!); };
    const blush = AMBER.map((v, i) => v + ([0.95, 0.4, 0.44][i]! - v) * 0.85);
    for (const by of ["shop", "lamp"] as const) {
      expect(colour(by, AMBER), by).toEqual(blush.map((v) => near(v / blush[0]!, 1)));
      expect(Math.abs(colour(by, AMBER)[2]! - blush[2]! / blush[0]!)).toBeLessThan(0.03);
      expect(Math.abs(colour(by, AMBER)[1]! - blush[1]! / blush[0]!)).toBeLessThan(0.02);
      expect(colour(by, AMBER, false)).toEqual(AMBER.map((v) => near(v, 1)));
    }
    for (const by of ["own", "venue", "neon", "rod"] as const) expect(colour(by, AMBER), by).toEqual(AMBER.map((v) => near(v, 1)));
    expect(colour("shop", [1, 0.2, 0.6])).toEqual([1, near(0.2, 1), near(0.6, 1)]);
  });
});

const WHITE: Rgb = [1, 1, 1];
let held: () => number[] = () => [0, 0, 0, 0];
const read: number[][] = [];
const texture = (_: Value, at: Value): Value => (read.push([...(at as number[])]), held());
const program = glslProgram(NEON_AIR_GLSL, [NEON, "MAP_GROUND", NEON_AIR, WET_MIRROR], { texture, texture2D: texture });
const call = (name: string, args: readonly Value[], globals: Record<string, Value> = {}): number[] =>
  program.call(name, args, { neonMist: 0, neonTiles: 0, neonEye: [0, 0, 0, 0], neonPixel: [1, 1, 0, 0], gl_FragCoord: [0, 0, 0, 1], neonOnStreet: 0, neonAir: [0, 8, 1, 1000], neonSteam: [0, 0, 0, 0], cameraPosition: [0, 0, 0], streetDrawn: 1, ...globals }).value as number[];

describe("the stone under the neons' light on the wet street", () => {
  const stone = (o: { color?: Rgb; hue?: Rgb; light?: number }): number[] => call("neonStreet", [[...(o.color ?? [0, 0, 0])], [...(o.hue ?? WHITE).map((c) => c * (o.light ?? 0)), o.light ?? 0], 1]);
  const over = (c: readonly number[]): number[] => c.map((x) => x / seenOf(c));
  const grey = (v: number): Rgb => [v, v, v];

  it("is a deeper violet between the lights, three quarters as bright in the dark as without the look", () => {
    expect(over(stone({ color: grey(0.1) }))).toEqual(over(hexOf("#563a70")).map((v) => near(v)));
    for (const v of [0.002, 0.02, 0.1, 0.6]) expect(seenOf(stone({ color: grey(v) }))).toBeCloseTo((4.3 * v) / (1 + 24 * v), 5);
  });

  it("is of the light's hue from 0.3 of it on, 62% clear, 5% of the light", () => {
    const red = (light: number): number => over(stone({ color: grey(0.1), hue: [1, 0, 0], light }))[0]!;
    const share = (light: number): number => (red(light) - red(0)) / (red(5) - red(0));
    expect([0.15, 0.301, 1].map(share)).toEqual([near(0.5), near(1), near(1)]);
    expect(share(0.25)).toBeLessThan(0.95);
    const c = stone({ hue: [1, 0, 0], light: 1 });
    expect(1 - Math.min(...c) / Math.max(...c)).toBeCloseTo(0.62, 4);
    const steps = (l: number): number => [[0.18, 0.06], [0.46, 0.24], [1.18, 0.46], [3.4, 0.8]].reduce((sum, [at, more]) => sum + more! * ease(at! * 0.25, at! * 1.75, l), 0);
    for (const l of [0.1, 0.46, 1.18, 3.4, 9]) expect(seenOf(stone({ light: l })) ** 2.2, String(l)).toBeCloseTo(0.05 * (0.45 * (l / (1 + 0.3 * l)) * 0.55 + 0.55 * steps(l)), 5);
  });

  it.each([["lamp", NEON_STREET_LAMP_GLSL], ["spec", NEON_GLINT_GLSL]] as const)("has none of the point lights' own %s at night: the street mirrors the lamps", (name, chunk) => {
    const left = (known: number, selfLit: number): number => glslProgram(`float neonKnown(vec3 p) { return p.x; }\nfloat left(float ${name}) {\n${chunk}\n  return ${name};\n}`, [NEON, "MAP_GROUND", WET_MIRROR]).call("left", [1], { vWorldPos: [known, 0, 0], selfLit, shadowParams: [0, 0, 0] }).value as number;
    expect([left(1, 1), left(0.5, 1), left(1, 0.75), left(1, 0.5), left(0, 1)]).toEqual([0, 0.5, 0.5, 1, 1].map((v) => near(v)));
  });
});

describe("the mist of the wet look", () => {
  const haze = (light: number, steps = 8, hue: Rgb = WHITE, far = 400, high = 0): number[] => {
    held = () => [...hue, 1].map((c) => Math.sqrt((c * light) / 12));
    return call("neonHaze", [[far, high, 0], far], { neonAir: [0, steps, 1, 1000], cameraPosition: [0, high, 0] });
  };
  /** The light on the way before the puffs, as without the look: 0.18 of it a metre, from 10 to 50 m on. On a computer a street's far end has 1.3 of it, 62% of that amber. */
  const own = (light: number, steps = 8, far = 400, high = 0): [number, number, number] => {
    const edge = (i: number): number => far * (i / steps) ** 1.6;
    const lamps = hexOf("#f08c66");
    const amber = lamps.map((v) => v / (0.2126 * lamps[0]! + 0.7152 * lamps[1]! + 0.0722 * lamps[2]!));
    return [0, 1, 2].map((c) => Array.from({ length: steps }, (_, i) => {
      const at = (edge(i) + edge(i + 1)) / 2;
      const end = steps === 8 ? ease(32, 46, at) * (1 - ease(88, 104, at)) * (1 - ease(5, 15, high)) : 0;
      return (edge(i + 1) - edge(i)) * ease(10, 50, at) * (1 + ((1 + (amber[c]! - 1) * 0.62) * 1.3 - 1) * end);
    }).reduce((a, b) => a + b) * 0.1792 * (light / (1 + 3 * light))) as [number, number, number];
  };
  const puffed = (x: number): number => { const k = x * (0.76 + 3.4 * x); return k / (1 + k / 0.26); };

  it("is 0.76 as thick where little light is and puffs up by 3.4 of it, 0.26 at the most", () => {
    for (const light of [0.002, 0.02, 0.1, 0.6, 4]) expect(haze(light)[0], String(light)).toBeCloseTo(puffed(own(light)[0]), 4);
    // At other ways its readings stand elsewhere in the far end's light: at its edges too.
    for (const far of [84, 92, 96, 104, 110, 116]) expect(haze(0.1, 8, WHITE, far)[2], String(far)).toBeCloseTo(puffed(own(0.1, 8, far)[0]) * (own(0.1, 8, far)[2] / own(0.1, 8, far)[0]) ** 1.1, 5);
    expect(haze(12)[0]).toBeGreaterThan(0.16);
    expect(haze(12)[0]).toBeLessThan(0.26);
  });

  it("is that warm up to 5 m over the street and not at all from 15 on, over the lanterns", () => {
    // Blue against red: the mist is thinner up there, and as much of each.
    const blue = (c: readonly number[]): number => c[2]! / c[0]!;
    for (const high of [0, 5, 7.5, 10, 12.5, 15, 20]) expect(blue(haze(0.1, 8, WHITE, 400, high)), String(high)).toBeCloseTo(blue(own(0.1, 8, 400, high)) ** 1.1, 5);
    expect(blue(haze(0.1, 8, WHITE, 400, 5))).toBeLessThan(0.95);
    expect(blue(haze(0.1, 8, WHITE, 400, 15))).toBeCloseTo(1, 5);
  });

  it("is on a phone 35% of that and leans to violet: a little less green, more blue", () => {
    for (const light of [0.02, 0.6]) {
      const c = haze(light, 3);
      const top = puffed(own(light, 3)[0] * 0.35);
      expect(c, String(light)).toEqual([1, 0.96, 1.2].map((k) => near(top * k ** 1.1)));
    }
    // Told by its readings: the computer's eight are but warm far off.
    const [r, g, b] = haze(0.1, 8) as [number, number, number];
    const [or, og, ob] = own(0.1);
    expect([g / r, b / r]).toEqual([near((og / or) ** 1.1), near((ob / or) ** 1.1)]);
  });
});
