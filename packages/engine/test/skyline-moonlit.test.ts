import { describe, expect, it } from "vitest";
import { NIGHT_RIG } from "../src/npr/lighting";
import { BODY_GLOW } from "../src/renderer/mapcity/skyline-bodies";
import { TRAFFIC } from "../src/renderer/mapcity/skyline-life";
import { MOONLIT, MOONLIT_LOOK, MOONLIT_VERTEX, TOWER_FRAGMENT } from "../src/renderer/mapcity/skyline-shader";
import { glslProgram, preprocess } from "./glsl-functions";

/** The skyline's towers of the trial look (ADR-0143, `?look=wieze`), run on the CPU (`glsl-functions.ts`) beside today's. */

const FOG = [0.1, 0.085, 0.15];
const GLOW = [0.17, 0.16, 0.2];
/** The walls of a tower by the moon of every rig: the south one is lit, the north one and the east one are in the shadow. */
const [SOUTH, NORTH, WEST, EAST] = [[0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]] as const;
const MOON = [NIGHT_RIG.sunDir.x, NIGHT_RIG.sunDir.y, NIGHT_RIG.sunDir.z];
const MOON_COLOR = [1, 3, 5].map((i) => parseInt(NIGHT_RIG.sunColor.slice(i, i + 2), 16) / 255);
const programs = { now: glslProgram(TOWER_FRAGMENT, [MOONLIT]), today: glslProgram(TOWER_FRAGMENT) };
interface Point {
  readonly n?: readonly number[];
  /** On the tower's face: metres from its middle, metres over the ground. */
  readonly at?: readonly [number, number];
  readonly dist?: number;
  readonly seed?: number;
  readonly day?: number;
  readonly lit?: number;
  readonly rise?: number;
  readonly fog?: number;
}
const H = 200;
/** A tower's pixel, on its moonlit wall unless told otherwise. */
const pixel = (look: keyof typeof programs, { n = SOUTH, at = [3, 120], dist = 300, seed = 0.37, day = 0, lit = 1, rise = 0.3, fog = 0.02 }: Point = {}): number[] =>
  programs[look].call("main", [], {
    vLocal: n[0] ? [0, at[1], at[0]] : [at[0], at[1], 0], vNormal: [...n], vColor: [1, 1, 1, 1], vSeed: seed, vDist: dist, moonDir: MOON, moonColor: MOON_COLOR, vTop: H, vRise: rise,
    silhouette: [0.05, 0.05, 0.08], fogColor: FOG, cityGlow: GLOW, fogDensity: fog, lit, day, time: 0, gl_FragColor: [0, 0, 0, 0],
  }).out["gl_FragColor"] as number[];
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const off = (a: readonly number[], b: readonly number[]): number => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i]! - b[i]!)));
/** The lit cells of a face on the dark side (or the bright one): one sample in the middle of each of the look's cells. */
const cells = (seed: number, n: readonly number[] = NORTH, cols = 20, rows = 28): boolean[][] => {
  const [w, h] = MOONLIT_LOOK.cell;
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const at = [(c + 0.5) * w, (r + 0.53) * h + 120] as const;
    return off(pixel("now", { at, seed, n }), pixel("now", { at, seed, n, lit: 0 })) > 0.1;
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
    const [bright, dark] = [pixel("now", { ...wall, n: SOUTH }), pixel("now", { ...wall, n: NORTH })];
    expect(luma(bright) / luma(dark)).toBeGreaterThan(3);
    expect(luma(bright) / luma(dark)).toBeLessThan(5);
    expect(luma(dark)).toBeLessThan(luma(pixel("today", wall)));
    expect(luma(bright)).toBeLessThan(0.25);
    // Each wall is whole, one side of the moon or the other; of a side the two walls differ by a little.
    expect(luma(pixel("now", { ...wall, n: WEST })) / luma(bright)).toBeCloseTo(1.2, 1);
    expect(luma(pixel("now", { ...wall, n: EAST })) / luma(dark)).toBeCloseTo(1.2, 0);
    // By day too, more softly.
    const byDay = [SOUTH, NORTH].map((n) => luma(pixel("now", { ...wall, n, day: 1 })));
    expect(byDay[0]! / byDay[1]!).toBeGreaterThan(1.15);
    expect(byDay[0]! / byDay[1]!).toBeLessThan(luma(bright) / luma(dark));
  });

  it("keep their sides wherever the eye stands: no jump on a walk past the moon's azimuth, step by step of 20 cm", () => {
    // The vertex stage hands the fragment nothing of where the eye is but how steeply it looks up, for the mist's colour.
    const stage = preprocess(MOONLIT_VERTEX, [MOONLIT]);
    expect(stage.match(/varying \w+ \w+/g)).toEqual(["varying float vTop", "varying float vRise"]);
    const run = glslProgram(MOONLIT_VERTEX, [MOONLIT]);
    const moon = [MOON[0]! / Math.hypot(MOON[0]!, MOON[2]!), MOON[2]! / Math.hypot(MOON[0]!, MOON[2]!)] as const;
    for (const n of [SOUTH, NORTH, WEST, EAST]) {
      const seen = Array.from({ length: 41 }, (_, i) => {
        // Along the line square to the moon's, 600 m from the tower, 4 m to either side of that azimuth.
        const across = (i - 20) * 0.2;
        const eye = [moon[0] * 600 - moon[1] * across, 1.7, moon[1] * 600 + moon[0] * across];
        const { vRise } = run.call("moonlit", [[3, 120, 0], H], { eye, vTop: 0, vRise: 0 }).out as unknown as { vRise: number };
        return pixel("now", { n, at: [1.4, 122], lit: 0, dist: Math.hypot(eye[0]! - 3, 118.3, eye[2]!), rise: vRise });
      });
      seen.slice(1).forEach((c, i) => expect(off(c, seen[i]!)).toBeLessThan(0.001));
    }
  });

  it("stand with their feet in the mist, in the very colour of the sky behind them", () => {
    const { solid, clear, share } = MOONLIT_LOOK.mist;
    const foot = pixel("now", { at: [3, solid - 1], rise: 0, dist: 1100 });
    FOG.forEach((c, i) => expect(foot[i]).toBeCloseTo(c + GLOW[i]!, 6));
    // Out of it over the top of the mist, the taller the tower the higher.
    const top = clear + share * H;
    const veiled = (y: number, dist = 1100) => off(pixel("now", { at: [1.4, y], lit: 0, rise: 0, dist }), pixel("now", { at: [1.4, y], lit: 0, rise: 1, dist }));
    expect(veiled(top + 1)).toBe(0);
    expect(veiled(top - 6)).toBeGreaterThan(0);
    expect(veiled(solid + 1)).toBeGreaterThan(0.9 * veiled(solid - 1));
    // In metres, on a tower of 200: whole at 4 m, half gone at 22, a last veil at 37.
    expect(veiled(4)).toBeCloseTo(veiled(1), 9);
    expect(veiled(22) / veiled(1)).toBeGreaterThan(0.4);
    expect(veiled(22) / veiled(1)).toBeLessThan(0.6);
    expect(veiled(37) / veiled(1)).toBeGreaterThan(0.01);
    // Up to 350 m off half of it, so near towers keep their black; all of it from a kilometre.
    expect(veiled(2, 340)).toBeCloseTo(0.5 * veiled(2), 6);
    expect(veiled(2, 200)).toBeCloseTo(0.5 * veiled(2), 6);
    expect(veiled(2, 675)).toBeGreaterThan(0.7 * veiled(2));
    expect(veiled(2, 675)).toBeLessThan(0.8 * veiled(2));
    expect(veiled(2, 1000)).toBeCloseTo(veiled(2), 6);
  });

  it("step back whole behind a thin veil, a fifth of the haze from 700 m on, none at 150", () => {
    // The top of a tower, over the mist, on its darkest wall: how far it has gone to the haze's colour.
    const gone = (dist: number) => {
      const [wall, there] = [1, dist].map((d) => pixel("now", { n: NORTH, at: [5, 190], lit: 0, dist: d, fog: 0.0001 }));
      return (there![0]! - wall![0]!) / (FOG[0]! - wall![0]!);
    };
    expect(gone(150)).toBeCloseTo(0, 3);
    expect(gone(425)).toBeCloseTo(0.5 * MOONLIT_LOOK.veil.share, 2);
    expect(gone(700)).toBeCloseTo(MOONLIT_LOOK.veil.share, 2);
    expect(gone(1500)).toBeCloseTo(MOONLIT_LOOK.veil.share, 2);
    expect(MOONLIT_LOOK.veil.share).toBeGreaterThan(0.1);
    expect(MOONLIT_LOOK.veil.share).toBeLessThan(0.3);
  });

  it("are calm walls by day: bands of several floors, no darker by more than 15 hundredths, and none far off", () => {
    const column = (dist: number, n: readonly number[] = SOUTH) => Array.from({ length: 200 }, (_, i) => luma(pixel("now", { n, day: 1, at: [1.4, 90 + i * 0.5], dist })));
    for (const n of [SOUTH, EAST]) {
      const near = column(200, n);
      const [lo, hi] = [Math.min(...near), Math.max(...near)];
      expect(1 - lo / hi).toBeGreaterThan(0.05);
      expect(1 - lo / hi).toBeLessThan(0.15);
      // A band is three floors or more, 12 m: a hundred metres of wall have fewer than ten edges.
      expect(near.slice(1).filter((v, i) => Math.abs(v - near[i]!) > 0.02 * hi).length).toBeLessThan(10);
    }
    const spread = (dist: number) => ((c) => 1 - Math.min(...c) / Math.max(...c))(column(dist));
    // Whole up to 500 m, but for the haze that takes a little of every contrast.
    expect(spread(490)).toBeGreaterThan(0.7 * spread(200));
    expect(spread(900)).toBeLessThan(0.7 * spread(490));
    expect(spread(900)).toBeGreaterThan(0);
    expect(spread(1300)).toBeLessThan(1e-9);
  });

  it("have windows the size of a storey's: some 3 m by 2, one in 4.5 m", () => {
    const [w, h] = MOONLIT_LOOK.cell;
    // A lit block, walked across and up in steps of 10 cm: lit runs no longer than a window.
    const at = cells(0.37).flatMap((row, r) => row.flatMap((on, c) => (on && !row.every(Boolean) ? [[(c + 0.5) * w, (r + 0.53) * h + 120] as const] : [])))[0]!;
    const run = (dx: number, dy: number) => {
      let n = 1;
      for (const s of [1, -1]) for (let i = 1; i < 60; i++) {
        const p = [at[0] + s * i * dx, at[1] + s * i * dy] as const;
        if (off(pixel("now", { n: NORTH, at: p }), pixel("now", { n: NORTH, at: p, lit: 0 })) < 0.1) break;
        n++;
      }
      return n * 0.1;
    };
    expect(run(0.1, 0)).toBeGreaterThan(2.5);
    expect(run(0.1, 0)).toBeLessThan(3.5);
    expect(run(0, 0.1)).toBeGreaterThan(1.5);
    expect(run(0, 0.1)).toBeLessThan(2.5);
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
    const count = (n: readonly number[]) => cells(0.37, n).flat().filter(Boolean).length;
    expect(count(NORTH)).toBeGreaterThan(1.15 * count(SOUTH));
  });

  it("change over smoothly to coarser windows between the two far distances", () => {
    // Windows up to 700 m, whole floors from 1.1 km on.
    const [near, far] = [700, 1100];
    const at = Array.from({ length: 80 }, (_, i) => [(i * 7.3) % 150, 100 + ((i * 11.7) % 90)] as const);
    const glows = (dist: number) => at.map((a) => pixel("now", { at: a, dist, n: NORTH }).map((c, i) => c - pixel("now", { at: a, dist, n: NORTH, lit: 0 })[i]!));
    const apart = (a: number[][], b: number[][]) => a.reduce((s, c, i) => s + off(c, b[i]!), 0) / a.length;
    // Nothing moves up to the first distance, and past the second; between them the two grids are mixed.
    expect(apart(glows(near - 100), glows(near))).toBeLessThan(0.02);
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
    const day = pixel("now", { day: 1, at: [1.4, 150], dist: 900 });
    expect(luma(day)).toBeLessThan(1.6 * luma(pixel("today", { day: 1, at: [1.4, 150], dist: 900 })));
  });
});
