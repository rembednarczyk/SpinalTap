import { describe, expect, it } from "vitest";
import { BODY_GLOW } from "../src/renderer/mapcity/skyline-bodies";
import { TRAFFIC } from "../src/renderer/mapcity/skyline-life";
import { MOONLIT, MOONLIT_LOOK, MOONLIT_VERTEX, TOWER_FRAGMENT } from "../src/renderer/mapcity/skyline-shader";
import { glslProgram, preprocess } from "./glsl-run";

/** The skyline's towers of the trial look (ADR-0143, `?look=wieze`), run on the CPU (`glsl-run.ts`) beside today's. */

const FOG = [0.1, 0.085, 0.15];
const GLOW = [0.17, 0.16, 0.2];
const programs = { now: glslProgram(TOWER_FRAGMENT, [MOONLIT]), today: glslProgram(TOWER_FRAGMENT) };
interface Point {
  readonly n?: readonly number[];
  /** On the tower's face: metres from its middle, metres over the ground. */
  readonly at?: readonly [number, number];
  readonly side?: number;
  readonly dist?: number;
  readonly seed?: number;
  readonly day?: number;
  readonly lit?: number;
  readonly rise?: number;
}
const H = 200;
/** A tower's pixel, the moon off to its right (+x across the picture), the eye south of it. */
const pixel = (look: keyof typeof programs, { n = [0, 0, -1], at = [3, 120], side = 0.1, dist = 300, seed = 0.37, day = 0, lit = 1, rise = 0.3 }: Point = {}): number[] =>
  programs[look].call("main", [], {
    vLocal: n[0] ? [0, at[1], at[0]] : [at[0], at[1], 0], vNormal: [...n], vColor: [1, 1, 1, 1], vSeed: seed, vDist: dist, vMoon: [1, 0], vSide: side, vTop: H, vRise: rise,
    silhouette: [0.05, 0.05, 0.08], fogColor: FOG, cityGlow: GLOW, fogDensity: 0.02, lit, day, time: 0, gl_FragColor: [0, 0, 0, 0],
  }).out["gl_FragColor"] as number[];
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const off = (a: readonly number[], b: readonly number[]): number => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i]! - b[i]!)));
/** The lit cells of a face on the dark side (or the bright one): one sample in the middle of each of the look's cells. */
const cells = (seed: number, side = -0.1, cols = 20, rows = 28): boolean[][] => {
  const [w, h] = MOONLIT_LOOK.cell;
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const at = [(c + 0.5) * w, (r + 0.53) * h + 120] as const;
    return off(pixel("now", { at, seed, side }), pixel("now", { at, seed, side, lit: 0 })) > 0.1;
  }));
};

describe("the skyline's towers in the moonlight (ADR-0143)", () => {
  it("are out of the player's program: only the define brings them in", () => {
    expect(preprocess(TOWER_FRAGMENT)).not.toMatch(/moon|mist|towerWindows|vRise/i);
    expect(preprocess(MOONLIT_VERTEX).trim()).toBe("");
    expect(preprocess(TOWER_FRAGMENT, [MOONLIT])).toMatch(/towerWindows\(at, cell/);
  });

  it("are split hard into a moonlit side and a dark one, dark as the night all the same", () => {
    const wall = { at: [1.4, 122], lit: 0, dist: 200 } as const;
    const [bright, dark] = [pixel("now", { ...wall, side: 0.1 }), pixel("now", { ...wall, side: -0.1 })];
    expect(luma(bright) / luma(dark)).toBeGreaterThan(2.4);
    expect(luma(dark)).toBeLessThan(luma(pixel("today", wall)));
    expect(luma(bright)).toBeLessThan(0.25);
    // No half-light: a step to either side of the middle is all bright or all dark.
    expect(pixel("now", { ...wall, side: 0.002 })).toEqual(bright);
    expect(pixel("now", { ...wall, side: -0.002 })).toEqual(dark);
    // Faces turned to the moon and from it are whole, wherever on the tower.
    for (const side of [-0.1, 0.1]) {
      expect(luma(pixel("now", { ...wall, n: [1, 0, 0], side }))).toBeCloseTo(luma(bright), 6);
      expect(luma(pixel("now", { ...wall, n: [-1, 0, 0], side }))).toBeCloseTo(luma(dark), 6);
    }
    // By day too, more softly.
    const byDay = [0.1, -0.1].map((side) => luma(pixel("now", { ...wall, side, day: 1 })));
    expect(byDay[0]! / byDay[1]!).toBeGreaterThan(1.15);
    expect(byDay[0]! / byDay[1]!).toBeLessThan(luma(bright) / luma(dark));
  });

  it("stand with their feet in the mist, in the very colour of the sky behind them", () => {
    const { solid, clear, share } = MOONLIT_LOOK.mist;
    const foot = pixel("now", { at: [3, solid - 1], rise: 0 });
    FOG.forEach((c, i) => expect(foot[i]).toBeCloseTo(c + GLOW[i]!, 6));
    // Out of it over the top of the mist, the taller the tower the higher.
    const top = clear + share * H;
    const veiled = (y: number) => off(pixel("now", { at: [1.4, y], lit: 0, rise: 0 }), pixel("now", { at: [1.4, y], lit: 0, rise: 1 }));
    expect(veiled(top + 1)).toBe(0);
    expect(veiled(top - 15)).toBeGreaterThan(0);
    expect(veiled(solid + 1)).toBeGreaterThan(0.9 * veiled(solid - 1));
    // In metres, on a tower of 200: whole at 11 m, thinning at 50, a last veil at 100.
    expect(veiled(11)).toBeCloseTo(veiled(5), 9);
    expect(veiled(50) / veiled(5)).toBeGreaterThan(0.5);
    expect(veiled(50) / veiled(5)).toBeLessThan(0.85);
    expect(veiled(100) / veiled(5)).toBeGreaterThan(0.03);
  });

  it("have their lights in clusters and bands with dark wall between, more of them on the dark side", () => {
    let alike = 0;
    let pairs = 0;
    let lit = 0;
    let bands = 0;
    for (const seed of [0.12, 0.37, 0.61, 0.88]) {
      const face = cells(seed);
      face.forEach((row, r) => {
        const share = row.filter(Boolean).length / row.length;
        lit += share / face.length / 4;
        const around = [face[r - 1], face[r + 1]].flatMap((x) => (x ? [x.filter(Boolean).length / x.length] : []));
        if (share > 0.7 && around.every((a) => a < share - 0.25)) bands++;
        for (let c = 1; c < row.length; c++) {
          pairs++;
          if (row[c] === row[c - 1]) alike++;
        }
      });
    }
    expect(lit).toBeGreaterThan(0.1);
    expect(lit).toBeLessThan(0.55);
    // Neighbours go together far more often than rolls of the same share on their own.
    expect(alike / pairs).toBeGreaterThan(lit ** 2 + (1 - lit) ** 2 + 0.12);
    expect(bands).toBeGreaterThan(2);
    const count = (side: number) => cells(0.37, side).flat().filter(Boolean).length;
    expect(count(-0.1)).toBeGreaterThan(1.15 * count(0.1));
  });

  it("change over smoothly to coarser windows between the two far distances", () => {
    // One grid up to 600 m, the coarser one from 1 km on.
    const [near, far] = [600, 1000];
    const at = Array.from({ length: 80 }, (_, i) => [(i * 7.3) % 150, 100 + ((i * 11.7) % 90)] as const);
    const glows = (dist: number) => at.map((a) => pixel("now", { at: a, dist, side: -0.1 }).map((c, i) => c - pixel("now", { at: a, dist, side: -0.1, lit: 0 })[i]!));
    const apart = (a: number[][], b: number[][]) => a.reduce((s, c, i) => s + off(c, b[i]!), 0) / a.length;
    // Nothing moves up to the first distance, and past the second; between them the two grids are mixed.
    expect(apart(glows(near - 200), glows(near))).toBeLessThan(0.02);
    expect(apart(glows(far), glows(far + 100))).toBeLessThan(0.02);
    expect(apart(glows(near), glows(far))).toBeGreaterThan(0.05);
    const middle = glows((near + far) / 2);
    expect(apart(glows(near), middle)).toBeLessThan(apart(glows(near), glows(far)));
  });

  it("leave the bridges, the ads' frames and the day's haze to today's rules", () => {
    // The light of a band and of a skybridge's underside with its pods, and the pixel under it.
    for (const seed of [BODY_GLOW, TRAFFIC + 0.3]) {
      const strip = { seed, at: [3, 190], dist: 200 } as const;
      expect(off(pixel("now", strip), pixel("today", strip))).toBeLessThan(0.25);
      expect(off(pixel("now", strip), pixel("now", { ...strip, lit: 0 }))).toBeGreaterThan(0.5);
    }
    const day = pixel("now", { day: 1, at: [1.4, 150], dist: 900, side: 0.1 });
    expect(luma(day)).toBeLessThan(1.6 * luma(pixel("today", { day: 1, at: [1.4, 150], dist: 900 })));
  });
});
