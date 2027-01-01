import { describe, expect, it } from "vitest";
import type { Span } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { MAP_SIGNS_FRAGMENT, ROD_LOOK } from "../src/renderer/mapcity/map-signs";
import { CURTAIN_ROWS, NEON_CURTAIN, ROD_COLORS, ROD_SEED, ROD_SHEET_GLSL, ROD_SHEET_SEED, curtainStream, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { glslProgram } from "./glsl-functions";

/** A phone's curtains of neon, each one upright sheet its rods are drawn on, and how the rods far down the street burn (ADR-0143 F3). */

const { spans } = clinicCell();
/** The deptak's six rows hung over one street, and one that chance hung. */
const street = spans.find((s) => s.width > 12 && spanNeon(s, false) !== null)!;
const rows: readonly Span[] = CURTAIN_ROWS.map(({ high, colors }) => ({ ...street, groundAt: () => 0, row: { high, colors } }) as Span);

/** The signs' fragment stage on a sheet or a rod. */
const pixel = (seed: number, uv: readonly [number, number], dist: number, more: { readonly rod?: number; readonly intensity?: number; readonly color?: readonly number[] } = {}): number[] =>
  glslProgram(MAP_SIGNS_FRAGMENT, [], { texture2D: () => [0, 0, 0, 0] }).call("main", [], {
    vUV: [...uv], vColor: [...(more.color ?? [1, 1, 1]), more.rod ? 1.7 : 1], vMeta: [seed, MAP_SIGN_KIND.tube], vWorld: [0, 5, 0], vFacing: 1, vRod: more.rod ?? 0, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 5, dist], time: 0, intensity: more.intensity ?? 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0,
    gl_FragColor: [0, 0, 0, 0],
  }).out["gl_FragColor"] as number[];

describe("a phone's curtain", () => {
  const sheets = (facades: boolean, onStreet: boolean, lite = true): MeshSink => {
    const s = new MeshSink();
    planCanyonSigns(s, [], [], lite, facades, rows, onStreet ? () => 0 : null);
    return s;
  };

  it("is one quad across the street from its first rod to its last, as low as its longest, of the row's own colours", () => {
    for (const s of [sheets(true, false), sheets(false, true)]) {
      expect(s.vertexCount).toBe(4 * rows.length);
      rows.forEach((r, i) => {
        const c = spanNeon(r, false)!;
        const at = [0, 1, 2, 3].map((k) => s.positions.slice((i * 4 + k) * 3, (i * 4 + k) * 3 + 3));
        const n = (c.rods.length - 1) / 2;
        expect(Math.hypot(at[1]![0]! - at[0]![0]!, at[1]![2]! - at[0]![2]!)).toBeCloseTo(c.rods.length * 0.45, 5);
        expect(at[2]![1]).toBeCloseTo(c.y, 5);
        expect(at[0]![1]).toBeCloseTo(Math.min(...c.rods.map((q) => q.top - q.long)), 5);
        const uv = [0, 1, 2, 3].map((k) => s.uvs.slice((i * 4 + k) * 2, (i * 4 + k) * 2 + 2));
        expect(uv).toEqual([[-n - 0.5, c.y - at[0]![1]!], [n + 0.5, c.y - at[0]![1]!], [n + 0.5, 0], [-n - 0.5, 0]].map((p) => p.map((v) => expect.closeTo(v, 5))));
        expect([s.uvs2[i * 8]!, s.uvs2[i * 8 + 1]]).toEqual([expect.closeTo(ROD_SHEET_SEED + (i % 3) + n / 100, 9), MAP_SIGN_KIND.tube]);
      });
    }
    // Not without the look; a computer has the rods themselves.
    expect(sheets(false, false).vertexCount).toBe(0);
    const whole = sheets(false, true, false);
    expect(new Set(whole.uvs2.filter((_, i) => i % 2 === 0))).toEqual(new Set([ROD_SEED]));
  });

  const N = 13;
  const seed = (row: number): number => ROD_SHEET_SEED + row + N / 100;
  const lit = (row: number, x: number, y: number, dist = 10): number => pixel(seed(row), [x, y], dist)[3]!;

  it("has a rod of its own ten centimetres every 45, and at least two and a half pixels of 1.6 mm a metre from afar, a little fainter there", () => {
    const at = (cm: number, dist: number): number => lit(0, cm / 45, 1, dist);
    expect(at(0, 10)).toBeCloseTo(1.15 * 0.92, 5);
    expect([at(4.9, 10) > 0.4, at(5.1, 10)]).toEqual([true, 0]);
    // At 25 m 2.5 pixels are its own width; at 50 m twice that, and its light the root of a half.
    expect([at(4.9, 24.5) > 0.4, at(5.1, 24.5)]).toEqual([true, 0]);
    expect([at(9.9, 50) > 0.3, at(10.1, 50)]).toEqual([true, 0]);
    expect(at(0, 50) / at(0, 10)).toBeCloseTo(Math.SQRT1_2, 5);
    // Its edges have half the light of its middle.
    expect(at(4.9999, 10) / at(0, 10)).toBeCloseTo(0.55, 2);
  });

  it("hangs its rods from the sagging line, a metre long over the middle, longer to its sides", () => {
    const ends = (k: number): [number, number] => {
      const on: number[] = [];
      for (let y = 0; y < 6; y += 0.01) if (lit(0, k, y) > 0) on.push(y);
      return [on[0]!, on.at(-1)! - on[0]!];
    };
    const [top, long] = ends(0);
    expect(top).toBeCloseTo(0.42, 1);
    expect(long).toBeGreaterThan(0.74);
    expect(long).toBeLessThan(1.27);
    const q = N / (N + NEON_CURTAIN.rowEdge / NEON_CURTAIN.every + 0.5);
    for (const k of [-N, N]) {
      const [t, l] = ends(k);
      expect(t).toBeCloseTo(0.02 + 0.4 * (1 - q * q), 1);
      expect(l).toBeGreaterThan(0.75 * (1 + 3.4 * q ** 1.7) - 0.02);
      expect(l).toBeLessThan(1.25 * (1 + 3.4 * q ** 1.7) + 0.02);
    }
    expect(ends(N)[1]).toBeGreaterThan(1.6);
  });

  it("has the colours of its row by turns: all four, four in another order, three without turquoise", () => {
    [CURTAIN_ROWS[0]!, CURTAIN_ROWS[1]!, CURTAIN_ROWS[2]!].forEach(({ colors }, row) => {
      const seen = Array.from({ length: 2 * N + 1 }, (_, i) => {
        const p = pixel(seed(row), [i - N, 1], 10);
        return p.slice(0, 3).map((c) => c / p[3]!);
      });
      seen.forEach((c, i) => hexColor(colors[i % colors.length]!).slice(0, 3).forEach((v, k) => expect(c[k]!, `${row} ${i}`).toBeCloseTo(v, 2)));
    });
    expect(ROD_COLORS).toHaveLength(4);
  });
});

describe("the curtains without the full look", () => {
  const tubes = (ss: readonly Span[], more: { readonly facades?: boolean; readonly curtains?: readonly Span[] } = {}): number[] => {
    const s = new MeshSink();
    planCanyonSigns(s, [], ss, false, more.facades ?? false, more.curtains ?? ss);
    return s.uvs2.filter((_, i) => i % 2 === 0 && s.uvs2[i + 1] === MAP_SIGN_KIND.tube);
  };

  it("are the old ones where chance hangs one, no rod of the new, and none elsewhere", () => {
    const [on, off] = [spans.filter((s) => curtainStream(s).hangs), spans.filter((s) => !curtainStream(s).hangs)];
    expect([on.length > 3, off.length > 3]).toEqual([true, true]);
    expect(tubes(off)).toEqual([]);
    expect(tubes(on).length).toBeGreaterThan(50);
    expect(tubes(on)).not.toContain(ROD_SEED);
    expect(new Set(tubes(on, { facades: true }))).toEqual(new Set([ROD_SEED]));
  });

  it("burn at 1.7 of a tube as rods, and are told to the card in its own numbers", () => {
    const s = new MeshSink();
    planCanyonSigns(s, [], rows, false, true, rows);
    const v = s.uvs2.findIndex((x, i) => i % 2 === 0 && x === ROD_SEED) / 2;
    expect(s.colors[v * 4 + 3]).toBe(1.7);
    expect(ROD_SHEET_GLSL.match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });
});

describe("a rod far down the street", () => {
  it("burns a quarter lower at night past 70 m, as before up to 50, and by day as before", () => {
    const at = (dist: number, intensity = 1): number => pixel(ROD_SEED, [0.5, 0.5], dist, { rod: 1, color: [0, 0.9, 1], intensity })[3]!;
    expect(at(50)).toBeCloseTo(1, 6);
    expect(at(49.9)).toBe(at(40));
    expect(at(60)).toBeCloseTo(0.875, 6);
    expect(at(70)).toBeCloseTo(0.75, 6);
    expect(at(120)).toBeCloseTo(0.75, 6);
    expect(at(120, 0.5)).toBeCloseTo(at(40, 0.5), 9);
    expect(ROD_LOOK.far[0]).toBeLessThan(ROD_LOOK.far[1]);
  });
});
