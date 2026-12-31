import { describe, expect, it } from "vitest";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { SHOP_LOOK } from "../src/npr/toon-shops";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { frameWallMeta } from "../src/renderer/mapcity/facade-frame";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { functionText, glslProgram } from "./glsl-functions";

/** The rooms in the deep pink of the model street's night (ADR-0143): darker at their back, their white things tinted, and the clinic's sheet on the glass. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const facade = ["float facadeMaterial(", "void facadeDecode("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const glsl = glslProgram(helpers + facade + ROOMS_GLSL, ["FACADE", ROOMS]);
const PINK = [0.9, 0.28, 0.66];
const OLD_PINK = [1, 0.42, 0.78];
const WARM = [1, 0.8, 0.52];
const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const SHEET = SHOP_LOOK.sheet;
const PLUM = SHEET.color;
const G = { vWorldPos: [0, 0, 0], fogColor: [0.1, 0.09, 0.15], duskNow: [1, 0, 0, 0] };
/** What a shop's pane from x0 to x1 (m) shows at (x, y), the look going sx metres aside to a metre in. */
const seen = (kind: number, x: number, y: number, light: readonly number[], { id = 0, x0 = 0.2, x1 = 1.6, foot = 0.45, sx = 0, size = 6 } = {}): number[] =>
  glsl.call("shopRoom", [[x, y], [sx, 0], [size, 4], [x0, foot, x1, 3.2], [...light], id, kind, 0.002, 3], G).value as number[];
const near = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => Math.abs(v - b[i]!) < 0.02);
const plum = (x: number, y: number, more = {}, light: readonly number[] = PINK): boolean => near(seen(0, x, y, light, more), PLUM);

describe("a room in the deep pink", () => {
  const wall = (kind: number, light: readonly number[]): number => {
    const all = Array.from({ length: 60 }, (_, i) => seen(kind, 0.1 + 0.095 * i, 3.05, light));
    return all.reduce((s, c) => s + luma(c), 0) / all.length / luma(light);
  };

  it("is told from every other light by its colour", () => {
    expect([PINK, OLD_PINK, WARM, [0.35, 0.92, 1], [0.75, 1, 0.6]].map((l) => glsl.call("rosy", [l]).value)).toEqual([1, 0, 0, 0, 0]);
  });

  it("has its back wall a fifth darker than in another light, but at the clinic", () => {
    // The palest paint of a wall over the goods, in shares of the light.
    const share = (kind: number): number => wall(kind, PINK) / wall(kind, OLD_PINK);
    for (const kind of [1, 2, 4]) {
      expect(share(kind), `${kind}`).toBeGreaterThan(0.62);
      expect(share(kind), `${kind}`).toBeLessThan(0.93);
    }
    expect(share(0)).toBeGreaterThan(0.95);
  });

  it("tints what is white in it, and lays its light over a clinic's things", () => {
    const row = (kind: number, light: readonly number[], y0: number, y1: number): number[][] => Array.from({ length: 200 }, (_, i) => seen(kind, 0.1 + 0.28 * (i % 20), y0 + ((y1 - y0) * Math.floor(i / 20)) / 10, light, { x0: -0.9, x1: 5.9 }));
    const spread = (l: readonly number[][]): number => {
      const s = l.map(luma).sort((a, b) => a - b);
      return s[Math.floor(0.95 * s.length)]! - s[Math.floor(0.05 * s.length)]!;
    };
    // The clinic's cabinets, boxes and counter keep a third of what tells them apart.
    const [pink, warm] = [spread(row(0, PINK, 1.1, 2.8)) / luma(PINK), spread(row(0, OLD_PINK, 1.1, 2.8)) / luma(OLD_PINK)];
    expect(pink / warm).toBeGreaterThan(0.2);
    expect(pink / warm).toBeLessThan(0.5);
    const palest = (light: readonly number[]): number => Math.max(...row(3, light, 0.5, 3).map((c) => Math.min(...c))) / Math.max(...light);
    expect(palest(PINK)).toBeLessThan(0.62);
    expect(palest(PINK)).toBeGreaterThan(0.36);
    expect(palest(OLD_PINK)).toBeGreaterThan(palest(PINK) + 0.15);
  });
});

describe("the clinic's sheet on the glass", () => {
  // 22 cm off the opening's middle, to the bar.
  const mid = 0.9 + 0.22;

  it("is a plum square of 48 cm by the bar, a white cross on it, its middle 1.62 m up", () => {
    for (const [x, y, on] of [[mid - 0.23, 1.42, true], [mid - 0.25, 1.42, false], [mid + 0.23, 1.42, true], [mid + 0.25, 1.42, false], [mid - 0.15, 1.39, true], [mid - 0.15, 1.37, false], [mid - 0.15, 1.85, true], [mid - 0.15, 1.87, false]] as const) expect(plum(x, y), `${x} ${y}`).toBe(on);
    const white = (x: number, y: number): boolean => Math.min(...seen(0, x, y, PINK)) > 0.8;
    for (const [dx, dy, on] of [[0, 0, true], [0.155, 0, true], [0.17, 0, false], [0, 0.155, true], [0, 0.17, false], [0.155, 0.07, true], [0.155, 0.09, false], [0.07, 0.155, true], [0.09, 0.155, false]] as const) expect(white(mid + dx, SHEET.high + dy), `${dx} ${dy}`).toBe(on);
  });

  it("hangs a centimetre behind the pane, in two openings of five, never in a narrow one, a door's or another shop's", () => {
    // At a slant of one to one it moves by that centimetre.
    expect([plum(mid - 0.243, 1.42, { sx: 1 }), plum(mid - 0.257, 1.42, { sx: 1 }), plum(mid + 0.224, 1.42, { sx: 1 }), plum(mid + 0.236, 1.42, { sx: 1 })]).toEqual([true, false, true, false]);
    expect(Array.from({ length: 10 }, (_, id) => plum(mid + 0.15, 1.42, { id }))).toEqual([true, true, false, false, false, true, true, false, false, false]);
    // By the opening's own metre along the front too, twice over.
    const at = (x0: number, id: number): boolean => plum(x0 + 0.7 + 0.22 + 0.15, 1.42, { x0, x1: x0 + 1.4, id });
    expect([0.2, 1.2, 2.2, 3.2].map((x0) => at(x0, 0))).toEqual([true, false, false, true]);
    for (const [wide, on] of [[0.94, false], [0.97, true]] as const) expect(plum(0.2 + wide / 2 + 0.22 + 0.15, 1.42, { x1: 0.2 + wide }), `${wide}`).toBe(on);
    expect(plum(mid + 0.15, 1.42, { foot: -9 })).toBe(false);
    for (const kind of [1, 2, 3, 4, 5]) expect(near(seen(kind, mid + 0.15, 1.42, PINK), PLUM), `${kind}`).toBe(false);
  });
});

describe("the teeth under a cornice on a phone", () => {
  it("are left out on a wall under a metre long and nowhere else", () => {
    let [short, long] = [0, 0];
    for (const { d, f } of clinicCell().fronts) for (const lite of [false, true]) {
      for (const [w, blocks] of planFacade2077(new MeshSink(), f, lite, clinicCell().over)!) {
        const teeth = blocks.filter((b) => b.part === "teeth").length;
        if (lite && w.length < 1) {
          expect(teeth, `${d.id} ${w.length}`).toBe(0);
          short++;
        }
        if (lite && w.length >= 1 && w.length < 3) long += teeth;
        if (!lite && w.length < 1) long += teeth;
      }
      expect(frameWallMeta(f, f.walls[0]!)).toHaveLength(2);
    }
    expect(short).toBeGreaterThan(3);
    expect(long).toBeGreaterThan(2);
  });
});
