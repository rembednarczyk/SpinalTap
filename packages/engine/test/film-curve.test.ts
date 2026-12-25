import { describe, expect, it } from "vitest";
import { FILM, FILM_GLSL, FILM_LAY, filmed, filmedHex } from "../src/npr/film-curve";
import { glslProgram } from "./glsl-functions";

/** The vision's film (ADR-0143 P1d-1): its contrast and the plum of its shadows, without its brightness. */

type Rgb = readonly [number, number, number];
const program = glslProgram(FILM_GLSL);
const shader = (c: Rgb, light = 1) => program.call("film", [[...c], light]).value as number[];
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

  it("leaves the shadows as dark as the dusk made them", () => {
    const [edge] = FILM.anchor;
    for (const l of [0.004, 0.01, 0.02, edge * 0.98]) {
      expect(after(l) / l, String(l)).toBeGreaterThan(0.995);
      expect(after(l) / l, String(l)).toBeLessThan(1.1);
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

  it("tints the shadows plum and the lights rose", () => {
    const [r, g, b] = filmed(grey(0.01));
    expect(b / g).toBeGreaterThan(1.1);
    expect(r).toBeGreaterThan(g);
    const [lr, lg, lb] = filmed(grey(0.8));
    expect(lr / lg).toBeGreaterThan(1.01);
    expect(lb).toBeGreaterThan(lg);
    // The plum is gone by `shadow.until`, the rose not there yet.
    const [mr, mg, mb] = filmed(grey(0.27));
    expect(Math.max(mr, mg, mb) - Math.min(mr, mg, mb)).toBeLessThan(0.004);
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

  it("holds the numbers of the vision's card (docs/plany/karta-wizji.md) and the three of its own", () => {
    expect(FILM).toEqual({
      gamma: 2.2, luma: [0.27, 0.62, 0.11], saturation: 1.1, toe: 0.017, curve: [2.35, 0.1, 2.15, 0.72, 0.13], s: 0.3,
      shadow: { tint: [0.96, 0.94, 1.1], add: "#14102c", share: 0.05, until: 0.3 }, light: { tint: [1.04, 0.985, 1], from: 0.35, to: 0.9 },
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
    const hex = filmedHex("#3a4066");
    c.forEach((x, i) => expect(Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)).toBeCloseTo(x * 255, -0.5));
  });
});
