import { describe, expect, it } from "vitest";
import { DUSK } from "../src/npr/dusk-look";
import { NEON_AIR, NEON_AIR_GLSL, NEON_DRAWN_GLSL, NEON_GLINT_GLSL, NEON_STREET_LAMP_GLSL } from "../src/npr/neon-air";
import { NEON } from "../src/npr/neon-look";
import { GROUND_GLSL } from "../src/npr/toon-city";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { PAINTED } from "../src/npr/wall-paint";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, functionText, glslProgram, preprocess } from "./glsl-functions";
import { type Rgb, hexOf, seenOf } from "./neon-wall";
import { toonPixel } from "./toon-pixel";

/** The neons' light on the street and in the mist (ADR-0143 P1d-2, `neon-air.ts`): the accepted picture's numbers, each from both sides, its GLSL run on the CPU. */

const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
const ease = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let held: (at: readonly number[]) => readonly number[] = () => [0, 0, 0, 0];
const read: number[][] = [];
const texture = (_: Value, at: Value): Value => (read.push([...(at as number[])]), [...held(at as number[])]);
const program = glslProgram(NEON_AIR_GLSL, [NEON, "MAP_GROUND", "FACADE", NEON_AIR], { texture, texture2D: texture });
const call = (name: string, args: readonly Value[], globals: Record<string, Value> = {}): number[] =>
  program.call(name, args, { neonMist: 0, neonTiles: 0, neonEye: [0, 0, 0, 0], neonPixel: [1, 1, 0, 0], gl_FragCoord: [0, 0, 0, 1], neonOnStreet: 0, neonAir: [0, 8, 1, 1000], cameraPosition: [0, 0, 0], neonBehind: [1, 1, 1], streetDrawn: 1, ...globals }).value as number[];

const WHITE: Rgb = [1, 1, 1];
const PINK: Rgb = [1, 0.05, 0.25];
/** The street of a colour in a light of a colour (its strongest channel 1) and a strength. */
const street = (o: { color?: Rgb; hue?: Rgb; light?: number; known?: number; drawn?: number }): number[] =>
  call("neonStreet", [[...(o.color ?? [0, 0, 0])], [...(o.hue ?? WHITE).map((c) => c * (o.light ?? 0)), o.light ?? 0], o.known ?? 1], { streetDrawn: o.drawn ?? 1 });
const grey = (v: number): Rgb => [v, v, v];
const over = (c: readonly number[]): number[] => c.map((x) => x / seenOf(c));

describe("the street between the lights", () => {
  it("is of one violet, whatever its own colour", () => {
    const night = over(hexOf("#523a6a")).map((v) => near(v));
    for (const color of [grey(0.2), [0.3, 0.1, 0.05], [0.02, 0.05, 0.2]] as Rgb[]) expect(over(street({ color }))).toEqual(night);
  });

  it("is 5.8 times its own brightness where that is little, held back by 50 of it: the pools go flat", () => {
    for (const v of [0.002, 0.02, 0.1, 0.6]) expect(seenOf(street({ color: grey(v) }))).toBeCloseTo((5.8 * v) / (1 + 50 * v), 5);
  });

  it("is drawn over by the slabs, whose own dark is not taken for the light's", () => {
    const plain = street({ color: grey(0.1) });
    expect(street({ color: grey(0.05), drawn: 0.5 })).toEqual(plain.map((v) => near(v / 2, 6)));
    // Under a fifth the stone is dark by itself.
    expect(seenOf(street({ color: grey(0.05), drawn: 0.2 }))).toBeCloseTo((0.2 * 5.8 * 0.25) / (1 + 50 * 0.25), 6);
    expect(seenOf(street({ color: grey(0.05), drawn: 0.1 }))).toBeCloseTo((0.1 * 5.8 * 0.25) / (1 + 50 * 0.25), 6);
  });

  it("is so as far as the light is known", () => {
    const color: Rgb = [0.3, 0.1, 0.05];
    expect(street({ color, light: 1, known: 0 })).toEqual(color.map((v) => near(v, 6)));
    const [half, all] = [0.5, 1].map((known) => street({ color, light: 1, hue: PINK, known })) as [number[], number[]];
    half.forEach((v, i) => expect(v).toBeCloseTo((color[i]! + all[i]!) / 2, 6));
  });
});

describe("the street in a light", () => {
  /** On a black stone all there is is the light: this much of a white one, linear. */
  const added = (light: number): number => seenOf(street({ light })) ** 2.2;
  const steps = (l: number): number => [[0.18, 0.06], [0.46, 0.24], [1.18, 0.46], [3.4, 0.8]].reduce((sum, [at, more]) => sum + more! * ease(at! * 0.25, at! * 1.75, l), 0);

  it("goes over to the light's hue, all of it from a light of 0.36 on", () => {
    // Told by the red of a red light: the night's and the light's.
    const red = (light: number): number => over(street({ color: grey(0.1), hue: [1, 0, 0], light }))[0]!;
    const share = (light: number): number => (red(light) - red(0)) / (red(5) - red(0));
    expect([0.18, 0.361, 1].map(share)).toEqual([near(0.5), near(1), near(1)]);
    expect(share(0.3)).toBeLessThan(0.95);
    expect(share(0.05)).toBeGreaterThan(0.03);
  });

  it("is no clearer than 46%, and a pale light less", () => {
    const clearness = (hue: Rgb): number => { const c = street({ hue, light: 1 }); return 1 - Math.min(...c) / Math.max(...c); };
    expect(clearness([1, 0, 0])).toBeCloseTo(0.46, 4);
    expect(clearness([1, 0.5 ** 2.2, 0.5 ** 2.2])).toBeCloseTo(0.46, 4);
    // Half as clear as that is a light a quarter clear.
    expect(clearness([1, 0.75 ** 2.2, 0.75 ** 2.2])).toBeCloseTo(0.23, 4);
    expect(clearness(WHITE)).toBeCloseTo(0, 6);
  });

  it("is cyan by a green one, 70% of the way over", () => {
    const [r, g, b] = street({ hue: [0, 1, 0], light: 1 }) as [number, number, number];
    expect(r / g).toBeCloseTo(0.54, 4);
    expect(b / g).toBeCloseTo(1 - 0.46 * 0.3, 4);
    // None of it by a light whose green is no more than another of its colours.
    const [r2, g2, b2] = street({ hue: [1, 1, 0], light: 1 }) as [number, number, number];
    expect([g2 / r2, b2 / r2]).toEqual([near(1), near(0.54)]);
  });

  it("is brighter by 5.5% of it, 55% of that in the walls' steps with an edge of three quarters, the rest evenly", () => {
    for (const l of [0.04, 0.1, 0.18, 0.3, 0.46, 0.8, 1.18, 2, 3.4, 5.9, 9]) expect(added(l), String(l)).toBeCloseTo(0.055 * (0.45 * (l / (1 + 0.3 * l)) * 0.55 + 0.55 * steps(l)), 5);
  });

  it("has as much of a coloured light in its strongest channel as of a white one: it is no brighter for its colour", () => {
    const white = Math.max(...street({ light: 1 }));
    for (const hue of [PINK, [1, 0, 0], [0.05, 0.2, 1], [0.1, 0.9, 1]] as Rgb[]) expect(Math.max(...street({ hue, light: 1 })), hue.join()).toBeCloseTo(white, 5);
  });

  it("has that over its own brightness, in linear light", () => {
    const [own, light, both] = [street({ color: grey(0.1), light: 0 }), street({ light: 2 }), street({ color: grey(0.1), light: 2 })].map(seenOf) as [number, number, number];
    expect(both ** 2.2).toBeCloseTo(own ** 2.2 + light ** 2.2, 5);
  });

  it("is read at its place, a metre to a cell of the window, the values the roots of their share of 12", () => {
    read.length = 0;
    held = () => [0.5, 0.25, 1, 0.1];
    expect(call("neonOnGround", [[64, -128]])).toEqual([3, 0.75, 12, 0.12].map((v) => near(v, 5)));
    expect(read).toEqual([[near(0.25), near(-0.5)]]);
  });
});

describe("the mist", () => {
  /** What it throws to the eye from a place so far along x at a height over the street, in light of the strength `light` all along. */
  const haze = (o: { dist: number; light?: number; hue?: Rgb; steps?: number; far?: number; night?: number; street?: number; high?: number }): number[] => {
    read.length = 0;
    held = () => [...(o.hue ?? WHITE), 1].map((c) => Math.sqrt((c * (o.light ?? 0.01)) / 12));
    const y = o.high ?? 0;
    return call("neonHaze", [[o.dist, y, 0], o.dist], { neonAir: [o.street ?? 0, o.steps ?? 1, o.night ?? 1, o.far ?? 1000], cameraPosition: [0, y, 0] });
  };
  /** How much of the light it is before the last limit, over the light all along its way. */
  const share = (v: number, dist: number, light = 0.01): number => (v / (1 - v / 0.16)) / (0.1792 * dist * (light / (1 + 3 * light)));

  it("is read eight times on the way, or three on a phone, closer together by the eye, not where it is not seen yet and no further than the light is known", () => {
    for (const steps of [8, 3]) {
      haze({ dist: 100, steps, far: 60 });
      const edge = (i: number): number => 60 * (i / steps) ** 1.6;
      expect(read.map(([x]) => x! * 256)).toEqual(Array.from({ length: steps }, (_, i) => (edge(i) + edge(i + 1)) / 2).filter((at) => at > 10).map((at) => near(at, 2)));
    }
    haze({ dist: 20, steps: 8, far: 60 });
    expect(Math.max(...read.map(([x]) => x! * 256))).toBeLessThan(20);
    // The loop itself ends at the computer's eight.
    haze({ dist: 1e5, steps: 99, far: 1e5 });
    expect(read).toHaveLength(8);
    haze({ dist: 24, high: 10 });
    expect(read[0]).toEqual([near(12 / 256), near(10 / 40), 0]);
  });

  it("adds up what is on the way, however many readings: twice as far is twice as much", () => {
    const [one, two] = [200, 400].map((dist) => share(haze({ dist, steps: 8, light: 0.0001 })[0]!, dist, 0.0001)) as [number, number];
    expect(two).toBeGreaterThan(one);
    expect(share(haze({ dist: 400 })[0]!, 400)).toBeCloseTo(1, 4);
  });

  it("stands clear of the eye: none of it to 10 m, all from 50", () => {
    // One reading, in the middle of the way.
    expect([19.8, 60, 100.2].map((dist) => share(haze({ dist })[0]!, dist))).toEqual([0, near(0.5), near(1)]);
    expect(share(haze({ dist: 28 })[0]!, 28)).toBeGreaterThan(0.02);
    expect(share(haze({ dist: 92 })[0]!, 92)).toBeLessThan(0.98);
  });

  it("throws 0.18 of the light a metre, held back by three of it, and 0.16 at the most", () => {
    const at = (light: number): number => haze({ dist: 100, light })[0]!;
    for (const light of [0.002, 0.05, 0.4, 3]) {
      const x = 0.0032 * 56 * 100 * (light / (1 + 3 * light));
      expect(at(light)).toBeCloseTo(x / (1 + x / 0.16), 5);
    }
    expect(at(12)).toBeLessThan(0.16);
    expect(at(12)).toBeGreaterThan(0.15);
  });

  it("thins out over the street by 13 m to a quarter, and goes at the window's top, 16 to 22 m over it", () => {
    const at = (high: number, street = 0): number => share(haze({ dist: 200, high: high + street, street })[0]!, 200);
    expect([-5, 0, 6, 13].map((h) => at(h))).toEqual([1, 1, 0.25 + 0.75 * Math.exp(-6 / 13), 0.25 + 0.75 / Math.E].map((v) => near(v)));
    expect(at(6, 40)).toBeCloseTo(at(6), 5);
    const thin = (h: number): number => at(h) / (0.25 + 0.75 * Math.exp(-h / 13));
    expect([15.9, 19, 22.1].map(thin)).toEqual([near(1), near(0.5), 0]);
    expect(thin(17)).toBeLessThan(0.97);
    expect(thin(21)).toBeGreaterThan(0.02);
  });

  it("is a little clearer than the light it is of, and there by night alone", () => {
    const [r, g, b] = haze({ dist: 200, hue: [1, 0.5, 0.1] }) as [number, number, number];
    expect([g / r, b / r]).toEqual([near(0.5 ** 1.1), near(0.1 ** 1.1)]);
    expect(haze({ dist: 200, night: 0 })).toEqual([0, 0, 0]);
    const [half, all] = [0.5, 1].map((night) => haze({ dist: 200, night })[0]!) as [number, number];
    expect(half).toBeCloseTo(all / 2, 6);
  });
});

describe("the mist before a dark pane", () => {
  const pane = (light: number, own = 1, behind: Rgb = WHITE): number[] => call("neonPane", [[...grey(light)], own], { neonBehind: [...behind] });

  it("is 30% of it, 0.0016 at the most", () => {
    for (const light of [0.0005, 0.004, 0.1]) expect(seenOf(pane(light))).toBeCloseTo((0.3 * light) / (1 + (0.3 * light) / 0.0016), 7);
    expect(seenOf(pane(100))).toBeCloseTo(0.0016, 5);
  });

  it("is in the wall's hue, 55% of the way", () => {
    const c = pane(0.01, 1, [0.4, 0.2, 0.1]);
    expect(c.map((v) => v / c[0]!)).toEqual([1, near(1 - 0.55 * (1 - 0.5 ** 2.2)), near(1 - 0.55 * (1 - 0.25 ** 2.2))]);
  });

  it("leaves its bars dark: none under 0.008, all of it from 0.03", () => {
    const share = (own: number): number => seenOf(pane(0.01, own)) / seenOf(pane(0.01));
    expect([0.0079, 0.019, 0.0301].map(share)).toEqual([0, near(0.5), 1]);
    expect(share(0.011)).toBeGreaterThan(0.03);
    expect(share(0.027)).toBeLessThan(0.97);
  });
});

describe("what the street was drawn with", () => {
  const drawn = (k: number, code: number, line: number): number => {
    const text = `float streetDrawn = 1.0;\nfloat drawn(float k, float code, float line) {\n${NEON_DRAWN_GLSL}  return streetDrawn;\n}`;
    return glslProgram(text, [NEON]).call("drawn", [k, code, line]).value as number;
  };

  it("is the slabs 1.6 times as strong and a tenth darker in their joints, and a sett as it is", () => {
    expect(drawn(0.8, 2, 0)).toBeCloseTo(0.8 ** 1.6, 6);
    expect(drawn(0.8, 2, 1)).toBeCloseTo(0.9 * 0.8 ** 1.6, 6);
    for (const code of [3.4, 4.6]) expect(drawn(0.8, code, 1)).toBeCloseTo(0.9 * 0.8 ** 1.6, 6);
    for (const code of [3.6, 4, 4.4]) expect(drawn(0.8, code, 1)).toBe(0.8);
    expect(drawn(-0.1, 2, 0)).toBe(0);
  });

  it("is told by the ground's own paint", () => {
    expect(preprocess(GROUND_GLSL, ["MAP_GROUND", NEON])).toMatch(/streetDrawn =/);
    expect(preprocess(GROUND_GLSL, ["MAP_GROUND"])).not.toMatch(/streetDrawn/);
  });
});

describe("the point lights' pools and glints on the street", () => {
  const known = "float neonKnown(vec3 p) { return p.x; }\n";
  const left = (chunk: string, name: "lamp" | "spec", at: { known: number; selfLit: number }, defines: readonly string[] = [NEON, "MAP_GROUND"]): number =>
    glslProgram(`${known}float left(float ${name}) {\n${chunk}\n  return ${name};\n}`, defines).call("left", [1], { vWorldPos: [at.known, 0, 0], selfLit: at.selfLit }).value as number;

  it.each([["lamp", NEON_STREET_LAMP_GLSL], ["spec", NEON_GLINT_GLSL]] as const)("lose 85%% of their %s at night, as far as the light is known", (name, chunk) => {
    expect(left(chunk, name, { known: 1, selfLit: 1 })).toBeCloseTo(0.15, 6);
    expect(left(chunk, name, { known: 0.5, selfLit: 1 })).toBeCloseTo(0.575, 6);
    expect(left(chunk, name, { known: 1, selfLit: 0.75 })).toBeCloseTo(0.575, 6);
    expect([0, 0.5].map((selfLit) => left(chunk, name, { known: 1, selfLit }))).toEqual([1, 1]);
    expect(left(chunk, name, { known: 1, selfLit: 1 }, [NEON])).toBe(1);
  });
});

/** The light by a sign, as the grid holds it. */
const by = (hue: Rgb, strength: number): number[] => [...hue, 1].map((c) => Math.sqrt((c * strength) / 12));

describe("a pixel of the street", () => {
  const GROUND = { vWorldPos: [32, 0, -64], vNormal: [0, 1, 0], vUV: [0.5, 0.5], vUV2: [2, 0], cameraPosition: [32, 1.7, -60], neonAt: [32, 12, -60, 1], duskNow: [1, 0, 0, 0], sunDir: [0, 1, 0] };
  const at: number[][] = [];
  const pixel = (o: { with?: Record<string, unknown>; light?: readonly number[]; defines?: readonly string[] } = {}): number[] =>
    toonPixel({ defines: o.defines ?? ["MAP_GROUND", DUSK, NEON], with: { ...GROUND, ...o.with } as never, street: (p) => (at.push([...p]), o.light ?? [0, 0, 0, 0]) }).slice(0, 3);
  const without = (w: Record<string, unknown> = {}): number[] => pixel({ with: w, defines: ["MAP_GROUND", DUSK] });

  it("takes one reading of the light, over its own place", () => {
    at.length = 0;
    pixel();
    expect(at).toEqual([[near(0.125), near(-0.25)]]);
  });

  it("is violet between the lights and of the sign's colour by it", () => {
    expect(over(pixel())).toEqual(over(hexOf("#523a6a")).map((v) => near(v)));
    const [pink, cyan] = [PINK, [0.05, 0.8, 1] as Rgb].map((hue) => over(pixel({ light: by(hue, 1.5) }))) as [number[], number[]];
    expect(pink[0]! / cyan[0]!).toBeGreaterThan(1.4);
    expect(cyan[1]! / pink[1]!).toBeGreaterThan(1.2);
    expect(seenOf(pixel({ light: by(PINK, 1.5) }))).toBeGreaterThan(1.3 * seenOf(pixel()));
  });

  it("is as without the neons by day, and where none of their light is known", () => {
    const light = by(PINK, 1.5);
    const day = { selfLit: 0.5, duskNow: [0, 0, 0, 0] };
    expect(pixel({ with: day, light })).toEqual(without(day));
    expect(pixel({ with: { ...day, selfLit: 0.6 }, light })).not.toEqual(without({ ...day, selfLit: 0.6 }));
    // But for the dusk's grey, a quarter of which the neons leave everywhere.
    for (const neonAt of [[232, 12, -60, 1], [32, 12, -60, 0]]) expect(pixel({ with: { neonAt }, light })).toEqual(without().map((v) => near(v, 2)));
  });

  it("reads nothing there either", () => {
    for (const [w, reads] of [[{ selfLit: 0.5 }, 0], [{ selfLit: 0.51 }, 1], [{ neonAt: [143, 12, -60, 1] }, 1], [{ neonAt: [145, 12, -60, 1] }, 0], [{ neonAt: [32, 12, -60, 0] }, 0]] as const) {
      at.length = 0;
      pixel({ with: w });
      expect(at, JSON.stringify(w)).toHaveLength(reads);
    }
  });

  it("keeps the slabs' joints dark in the light, as they are drawn", () => {
    // On the same slab, in the joint and off it: the neons draw it stronger than the day does, in a light as between them.
    const joint = { vUV: [0.005, 0.5] };
    const light = by(PINK, 1.5);
    const day = seenOf(without(joint)) / seenOf(without());
    for (const l of [undefined, light]) {
      const now = seenOf(pixel({ with: joint, ...(l ? { light: l } : {}) })) / seenOf(pixel(l ? { light: l } : {}));
      expect(now).toBeLessThan(day - 0.1);
      expect(now).toBeGreaterThan(0.5);
    }
  });

  it("has a lamp's pool from the grid, not from the point light", () => {
    const lamp = { pointPos: [[32, 3, -64, 12]], pointColor: [[1, 0.7, 0.4, 1]], pointClip: [[-1e4, -1e4, 1e4, 1e4]], pointClipY: [[-1e4, 1e4]], pointCount: 1 };
    const pool = (f: (w?: Record<string, unknown>) => number[]): number => seenOf(f(lamp)) / seenOf(f());
    expect(pool(without)).toBeGreaterThan(1.5);
    expect(pool((w) => pixel({ with: w ?? {} }))).toBeLessThan(1 + 0.35 * (pool(without) - 1));
    // Before the street's own colour holds it back: 15% of the pool is left, and of the glint of a lamp behind it on a wet stone.
    const dark = { baseColor: grey(0.02), gloss: 0.85 };
    const own = (v: number): number => v / (5.8 - 50 * v);
    for (const [of, x] of [["pool", [32, 3, -64, 12]], ["glint", [32, 1.7, -68, 12]]] as const) {
      const seen = (known: number, pointCount: number): number => seenOf(pixel({ with: { ...dark, ...(of === "pool" ? { gloss: 0 } : {}), ...lamp, pointPos: [[...x]], pointCount, neonAt: [32, 12, -60, known] } }));
      const left = (own(seen(1, 1)) - own(seen(1, 0))) / (seen(0, 1) - seen(0, 0));
      expect(left, of).toBeGreaterThan(0.1);
      expect(left, of).toBeLessThan(0.17);
    }
  });
});

describe("the mist before a pixel", () => {
  // Without tiles: the pixel reads the grid on its own way (`mist-tiles.ts`).
  const FAR = { vWorldPos: [0, 1, 0], cameraPosition: [0, 1, 90], neonAir: [0, 8, 1, 96], duskNow: [1, 0, 0, 0] };
  const mist = (): number[] => by(PINK, 0.2);
  const pixel = (defines: readonly string[], w: Record<string, unknown> = {}): number[] => toonPixel({ defines, with: { ...FAR, ...w } as never, mist }).slice(0, 3);
  const hazeOf = (p: Rgb, eye: Rgb): number[] => {
    held = mist;
    return call("neonHaze", [[...p], Math.hypot(...p.map((v, i) => v - eye[i]!))], { neonAir: FAR.neonAir, cameraPosition: [...eye] });
  };

  it.each([["a thing in the street", []], ["the ground", ["MAP_GROUND"]]] as const)("lies over %s in linear light, after the haze", (_, more) => {
    const [now, before] = [pixel([DUSK, NEON_AIR, ...more]), pixel([DUSK, ...more])];
    const haze = hazeOf([0, 1, 0], [0, 1, 90]);
    expect(haze[0]).toBeGreaterThan(0.03);
    expect(now).toEqual(before.map((c, i) => near((Math.max(c, 0) ** 2.2 + haze[i]!) ** (1 / 2.2), 5)));
    // The fog is under it: with all of the wall gone in it there is as much of the mist.
    const [foggy, fog] = [pixel([DUSK, NEON_AIR, ...more], { fogDensity: 1 }), pixel([DUSK, ...more], { fogDensity: 1 })];
    foggy.forEach((c, i) => expect(c ** 2.2 - fog[i]! ** 2.2).toBeCloseTo(haze[i]!, 5));
  });

  it("reads the grid on the way by night alone, and not where the tiles are of this eye", () => {
    let reads = 0;
    const seen = (w: Record<string, unknown>): number => {
      reads = 0;
      toonPixel({ defines: [DUSK, NEON_AIR], with: { ...FAR, ...w } as never, mist: () => (reads++, mist()) });
      return reads;
    };
    expect([seen({}), seen({ neonAir: [0, 8, 0.01, 96] }), seen({ neonAir: [0, 8, 0, 96] })]).toEqual([6, 6, 0]);
    expect([seen({ neonEye: [0, 1, 90, 1] }), seen({ neonEye: [0, 1, 90, 0] }), seen({ neonEye: [0, 1, 80, 1] })]).toEqual([0, 6, 6]);
    // By day the picture is that without the mist, to the last digit.
    expect(pixel([DUSK, NEON_AIR], { neonAir: [0, 8, 0, 96] })).toEqual(pixel([DUSK]));
    // Nor is there any nearer than 10 m, on a phone's three readings too.
    for (const steps of [8, 3]) {
      const near = { cameraPosition: [0, 1, 9.99], neonAir: [0, steps, 1, 96] };
      expect(seen(near)).toBe(0);
      expect(pixel([DUSK, NEON_AIR], near)).toEqual(pixel([DUSK], near));
      expect(hazeOf([0, 1, 0], [0, 1, 10])).toEqual([0, 0, 0]);
    }
    expect(seen({ cameraPosition: [0, 1, 11.5] })).toBe(1);
    // A tile asked for a little further on is still dark there: nothing jumps where the mist begins.
    expect(Math.max(...hazeOf([0, 1, 0], [0, 1, 12.9]))).toBeLessThan(0.0005);
  });

  it("is over a wall whole, and over a dark pane its own little share in the wall's colour", () => {
    const wall = { vUV: [0.4, 9], vUV2: [...wallMeta(3.2, 3, 1, 0.41)], neonField: 9, neonAt: [0, 12, 0, 1] };
    const on = (w: Record<string, unknown>): number[] => {
      const [now, before] = [["FACADE", DUSK, NEON, NEON_AIR], ["FACADE", DUSK, NEON]].map((d) => pixel(d, { ...wall, ...w })) as [number[], number[]];
      return now.map((c, i) => c ** 2.2 - before[i]! ** 2.2);
    };
    const haze = hazeOf([0, 1, 0], [0, 1, 90]);
    expect(on({})).toEqual(haze.map((v) => near(v, 5)));
    const panes = [0, 1, 2, 3, 4, 5, 6, 7].map((bay) => on({ vUV: [3 * bay + 1.2, 4 + 3.2 * 0.4] }));
    // A dark one has a twentieth of it, a lit one what lies before a wall.
    expect(Math.min(...panes.map(seenOf))).toBeLessThan(0.0017);
    expect(Math.min(...panes.map(seenOf))).toBeGreaterThan(0.0002);
    expect(Math.max(...panes.map(seenOf))).toBeCloseTo(seenOf(haze), 3);
    // This house is a blue one: so is the mist on its panes, though its light is pink.
    const dark = panes.reduce((a, b) => (seenOf(a) < seenOf(b) ? a : b));
    expect(dark[2]! / dark[0]!).toBeGreaterThan(1.4);
  });

  it("is under the brush's and the ink's marks alone in the program", () => {
    const text = preprocess(TOON_FRAGMENT, ["FACADE", DUSK, NEON, NEON_AIR, PAINTED]);
    expect(text.indexOf("vec3 haze = neonHaze(")).toBeGreaterThan(text.indexOf("float fog = "));
    expect(functionText(text, "vec3 neonPane(").length).toBeGreaterThan(0);
  });
});
