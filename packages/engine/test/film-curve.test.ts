import { describe, expect, it } from "vitest";
import { FILM, FILM_GLSL, FILM_LAY, filmShade, filmed as filmedIn, filmedHex } from "../src/npr/film-curve";
import { DISTRICT_PALETTES } from "../src/npr/district-palette";
import { glslProgram } from "./glsl-functions";

/** The vision's film (ADR-0143 P1d-1): its contrast, without its brightness, and the plum of its shadows, by the district. */

type Rgb = readonly [number, number, number];
const program = glslProgram(FILM_GLSL);
/** Krakowskie's shadows. */
const TONE = filmShade(DISTRICT_PALETTES["shinsekai-7"].ambient);
const filmed = (c: Rgb, tone: Rgb = TONE) => filmedIn(c, tone);
/** Brightness on the screen. */
const seen = (c: readonly number[]) => 0.2126 * (c[0] as number) + 0.7152 * (c[1] as number) + 0.0722 * (c[2] as number);
const shader = (c: Rgb, light = 1) => program.call("film", [[...c], light], { filmTone: [...TONE] }).value as number[];
const rim = (x: number, y: number) => program.call("filmRim", [[x, y]]).value as number;
const toScreen = (l: number) => l ** (1 / FILM.gamma);
const grey = (l: number): Rgb => [toScreen(l), toScreen(l), toScreen(l)];
/** Brightness in linear light of a colour of the screen. */
const bright = (c: readonly number[]) => c.reduce((s, x, i) => s + x ** FILM.gamma * (FILM.luma[i] as number), 0);
const after = (l: number) => bright(filmed(grey(l)));

describe("the film's colour", () => {
  it("is the same in the shader and on the CPU", () => {
    for (const r of [0, 0.08, 0.2, 0.45, 1]) for (const g of [0, 0.15, 0.5, 0.9]) for (const b of [0, 0.3, 0.75]) shader([r, g, b]).forEach((x, i) => expect(x, `${r} ${g} ${b}`).toBeCloseTo(filmed([r, g, b])[i] as number, 6));
  });

  it("leaves the shadows as dark as the dusk made them, whatever their hue, over the near black", () => {
    const [edge] = FILM.anchor;
    for (const l of [0.0025, 0.004, 0.01, 0.02, edge * 0.98]) expect(seen(filmed(grey(l))) / toScreen(l), String(l)).toBeCloseTo(1, 2);
    // What counts as shadow (0.12) does not change places with what does not: the dusk's cold grey, a green tree, a rusty wall.
    for (const own of [[0.88, 0.95, 1.16], [0.7, 1.2, 0.8], [1.3, 0.9, 0.8]] as const) for (const at of [0.112, 0.128]) {
      const c = own.map((x) => (x * at) / seen(own)) as unknown as Rgb;
      expect(seen(filmed(c)) < 0.12, `${own} ${at}`).toBe(at < 0.12);
    }
    // Right over the edge the vision's curve sets in where the shadows end, without a step.
    expect(after(edge * 1.02) - after(edge * 0.98)).toBeLessThan(edge * 0.05);
    expect(after(edge * 1.02)).toBeGreaterThan(after(edge * 0.98));
  });

  it("darkens what lies between the shadows and the vision's crossing, and lifts the light over it", () => {
    const [edge, crossing] = FILM.anchor;
    expect(after((edge + crossing) / 2) / ((edge + crossing) / 2)).toBeLessThan(0.93);
    expect(after(crossing) / crossing).toBeCloseTo(1, 1);
    expect(after(0.25) / 0.25).toBeGreaterThan(1.2);
    expect(after(0.25) / 0.25).toBeLessThan(1.5);
  });

  it("only rises, so nothing trades places between shadow and light", () => {
    let last = -1;
    for (let l = 0; l <= 1; l += 0.002) {
      const now = after(l);
      expect(now).toBeGreaterThan(last);
      last = now;
    }
  });

  it("lifts the near black to a plum the eye can part from black, and nothing over it", () => {
    const [lift, until] = FILM.shadow.floor;
    const black = filmed([0, 0, 0]);
    expect(seen(black)).toBeCloseTo(lift, 4);
    expect(lift).toBeGreaterThan(0.025);
    expect((black[2] as number) / (black[1] as number)).toBeGreaterThan(1.5);
    // It only rises, and is far under the shadow's own bound.
    let last = -1;
    for (let v = 0; v <= 0.12; v += 0.001) {
      const now = seen(filmed([v, v, v]));
      expect(now).toBeGreaterThan(last);
      last = now;
    }
    expect(seen(filmed([0.045, 0.045, 0.045]))).toBeGreaterThan(0.0462);
    for (const v of [until, 0.09]) expect(seen(filmed([v, v, v])) / v).toBeCloseTo(1, 2);
  });

  it("turns the dusk's cold grey into Krakowskie's plum and leaves the old town cold", () => {
    // What the city between the islands of light is painted with (DUSK_LOOK.cold), at half of the shadow's bound.
    const cold: Rgb = [0.062, 0.066, 0.081];
    const ratio = (c: readonly number[]) => (c[0] as number) / (c[2] as number);
    const krakowskie = filmed(cold);
    expect(ratio(krakowskie)).toBeGreaterThan(0.8);
    expect(ratio(krakowskie)).toBeLessThan(1);
    expect((krakowskie[1] as number) / (krakowskie[2] as number)).toBeLessThan(0.75);
    const rynek = filmed(cold, filmShade(DISTRICT_PALETTES.kanal.ambient));
    expect(ratio(rynek)).toBeLessThan(0.78);
    expect(ratio(rynek)).toBeGreaterThan(0.6);
    // Podzamcze's go to its red.
    expect(ratio(filmed(cold, filmShade(DISTRICT_PALETTES.targ.ambient)))).toBeGreaterThan(1.1);
    expect(seen(TONE)).toBeCloseTo(1, 6);
    // No light at all is no hue of its own.
    for (const x of filmShade("#000000")) expect(Number.isFinite(x)).toBe(true);
  });

  it("does so less and less from the shadows to the lights, whose tint is rose", () => {
    const lean = (v: number) => {
      const c = filmed([v, v, v]);
      return ((c[2] as number) - (c[1] as number)) / seen(c);
    };
    const whole = lean(0.1);
    expect(whole).toBeGreaterThan(0.2);
    expect(lean(0.14)).toBeCloseTo(whole, 2);
    // Halfway between the two brightnesses, about half of it; at the second none.
    const at = (v: number) => lean(v) / whole;
    expect(at(0.22)).toBeGreaterThan(0.5);
    expect(at(0.3)).toBeLessThan(0.5);
    expect(at(0.3)).toBeGreaterThan(0.05);
    expect(Math.abs(at(0.4))).toBeLessThan(0.02);
    const [lr, lg, lb] = filmed(grey(0.8));
    expect(lr / lg).toBeGreaterThan(1.01);
    expect(lb).toBeGreaterThan(lg);
  });

  it("turns a shadow far off by its own small share, as bright as near by", () => {
    const c: Rgb = [0.1, 0.105, 0.125];
    const at = (filmFar: number) => program.call("film", [[...c], 1], { filmTone: [...TONE], filmFar }).value as number[];
    const [near, half, far] = [at(0), at(0.5), at(1)];
    near.forEach((x, i) => expect(x).toBeCloseTo(filmed(c)[i]!, 6));
    // What is left of its own colour: 0.4 near by, 0.95 far off, and straight between them.
    const own = near.map((x, i) => (x - 0.6 * seen(near) * TONE[i]!) / 0.4);
    far.forEach((x, i) => expect(x).toBeCloseTo(own[i]! * 0.95 + 0.05 * seen(near) * TONE[i]!, 4));
    half.forEach((x, i) => expect(x).toBeCloseTo((near[i]! + far[i]!) / 2, 6));
    expect(seen(far)).toBeCloseTo(seen(near), 6);
  });

  it("leaves a green tree and a rusty wall in the shadow their own colour", () => {
    const kept = (c: Rgb) => {
      const [got, own] = [filmed(c), filmed(c, c.map((x) => x / seen(c)) as unknown as Rgb)];
      const bare = c.map((x) => x / seen(c));
      const tone = TONE as readonly number[];
      // 1: its own hue, 0: as far over to the district's as a cold grey goes.
      const gone = Math.hypot(...got.map((x, i) => x / seen(got) - (own[i] as number) / seen(own))) / Math.hypot(...bare.map((x, i) => (tone[i] as number) - x));
      return 1 - gone / FILM.shadow.share;
    };
    expect(kept([0.06, 0.11, 0.075])).toBeGreaterThan(0.95);
    expect(kept([0.13, 0.08, 0.07])).toBeGreaterThan(0.95);
    // Blue as strong as the strongest: some of it; well over it: none.
    expect(kept([0.08, 0.1, 0.1])).toBeGreaterThan(0.2);
    expect(kept([0.08, 0.1, 0.1])).toBeLessThan(0.7);
    expect(kept([0.08, 0.085, 0.1])).toBeLessThan(0.1);
  });

  it("leaves a lit window its hue, and deepens the same colour in the dark", () => {
    const hue = (c: Rgb, from: Rgb = c) => {
      const lin = from.map((x) => x ** FILM.gamma);
      return ((lin[1] as number) - (lin[2] as number)) / ((lin[0] as number) - (lin[2] as number));
    };
    // The orange of a lamp behind a curtain, bright and at a sixth of it, and one so bright that the curve would push it over the top.
    for (const window of [[1, 0.7, 0.42], [0.9, 0.62, 0.38], [0.7, 0.5, 0.3]] as const) expect(hue(filmed(window)), String(window)).toBeCloseTo(hue(window), 1);
    const spread = (c: Rgb) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    const dim: Rgb = [0.3, 0.2, 0.34];
    expect(spread(filmed(dim)) / spread(dim)).toBeGreaterThan(1.12);
    // From the one to the other between the two brightnesses.
    const turned = (l: number) => {
      const own: Rgb = [toScreen(l * 1.6), toScreen(l * 0.85), toScreen(l * 0.35)];
      return Math.abs(hue(filmed(own)) - hue(own));
    };
    expect(turned(0.09)).toBeGreaterThan(3 * turned(0.24));
    expect(turned(0.24)).toBeLessThan(0.02);
  });

  it("darkens the picture's rim as the vision does, and leaves its middle alone", () => {
    expect([rim(0.5, 0.5), rim(0.74, 0.5), rim(0.5, 0.28)]).toEqual([1, 1, 1]);
    expect(rim(0.78, 0.5)).toBeLessThan(0.999);
    for (const [x, y] of [[1, 0.5], [0.5, 1], [0, 0], [1, 1]] as const) {
      const t = Math.min(1, Math.max(0, (Math.hypot(x - 0.5, (y - 0.5) * 1.1) * 1.2 - 0.3) / 0.75));
      expect(rim(x, y), `${x} ${y}`).toBeCloseTo(1 - 0.5 * t * t * (3 - 2 * t), 6);
    }
    expect(rim(0, 0)).toBeLessThan(0.6);
    expect(rim(0, 0)).toBeGreaterThan(0.54);
    // Only the light over the shadows goes, before the curve, and what was brighter stays brighter.
    expect(shader(grey(0.029), 0.6)).toEqual(shader(grey(0.029)));
    for (const l of [0.06, 0.2, 0.6]) shader(grey(l), 0.6).forEach((x, i) => expect(x, String(l)).toBeCloseTo(shader(grey(0.03 + (l - 0.03) * 0.6))[i] as number, 5));
    const row = Array.from({ length: 60 }, (_, i) => bright(shader(grey(i / 60), 0.56)));
    row.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(row[i] as number));
  });

  it("holds the numbers of the vision's card (docs/plany/karta-wizji.md) and those of its own", () => {
    expect(FILM).toEqual({
      gamma: 2.2, luma: [0.27, 0.62, 0.11], saturation: 1.1, toe: 0.017, curve: [2.35, 0.1, 2.15, 0.72, 0.13], s: 0.3,
      deep: [0.01, 0.05], shadow: { lean: [1.25, 0.95, 1], share: 0.6, far: [60, 160, 0.05], until: [0.15, 0.35], warm: [-0.1, 0.15], floor: [0.028, 0.06] }, light: { tint: [1.04, 0.985, 1], from: 0.35, to: 0.9 },
      rim: { share: 0.5, from: 0.3, to: 1.05, out: [1.2, 1.32] },
      anchor: [0.03, 0.1008], hue: [0.1, 0.3],
    });
  });

  it("keeps the vision's own numbers", () => {
    const x = (0.2 * 0.2) / (0.2 + 0.017);
    const y = (x * (2.35 * x + 0.1)) / (x * (2.15 * x + 0.72) + 0.13);
    expect(after(0.2) - FILM_LAY.lift).toBeCloseTo(FILM_LAY.gain * (y * 0.7 + y * y * (3 - 2 * y) * 0.3), 2);
  });

  it("turns the haze's colour into the one the paint shows", () => {
    const c = filmed([0x3a / 255, 0x40 / 255, 0x66 / 255]);
    const hex = filmedHex("#3a4066", DISTRICT_PALETTES["shinsekai-7"].ambient);
    c.forEach((x, i) => expect(Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)).toBeCloseTo(x * 255, -0.5));
  });
});
