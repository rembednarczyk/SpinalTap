import { describe, expect, it } from "vitest";
import { MIST_TILES, mistTilesFragment, mistTilesGlsl } from "../src/npr/mist-tiles";
import { type Value, glslProgram } from "./glsl-functions";

/** The neons' mist once for the picture (ADR-0079): what its tiles hold, and that a pixel finds its own place in them. */

const { across, up, deep, from, to } = MIST_TILES;
const MOST = 0.3;
/** A mist that grows with the distance and with how far right and up one looks, so each place of the tiles is told apart. */
const held = (x: number, y: number, dist: number): number => MOST * (0.1 + 0.3 * x + 0.2 * y + 0.3 * ((dist - from) / (to - from))) ** 2;

describe("a pixel's mist out of the tiles", () => {
  const read: number[][] = [];
  const program = glslProgram(`uniform vec3 cameraPosition;\n${mistTilesGlsl(MOST)}`, [], {
    textureLod: (_, at) => {
      const [u, v] = at as [number, number];
      read.push([u, v]);
      const tile = Math.floor(v * deep);
      const [x, y] = [(u * across - 0.5) / (across - 1), ((v * deep - tile) * up - 0.5) / (up - 1)];
      const l = Math.sqrt(held(x, y, from + (tile * (to - from)) / (deep - 1)) / MOST);
      return [l, l / 2, 0, 1];
    },
  });
  const at = (px: number, py: number, dist: number): number[] =>
    program.call("mistTiled", [dist], { neonTiles: 0, neonEye: [1, 2, 3, 1], cameraPosition: [1, 2, 3], neonPixel: [1 / 1833, 1 / 616, 0, 0], gl_FragCoord: [px, py, 0, 1] }).value as number[];

  it("is that of its place in the picture and of its distance, by two readings", () => {
    for (const [px, py] of [[0, 0], [916.5, 308], [1833, 616], [1500, 90]] as const) for (const dist of [10, 11.3, 40, 77.7, 95.9, 96]) {
      read.length = 0;
      const [r, g] = at(px, py, dist);
      expect(r, `${px} ${py} ${dist}`).toBeCloseTo(held(px / 1833, py / 616, dist), 5);
      expect(g).toBeCloseTo(r! / 4, 5);
      expect(read).toHaveLength(2);
    }
  });

  it("is the first tile's nearer and the last one's further on", () => {
    const near = (v: number[]): number[] => v.map((n) => expect.closeTo(n, 6) as number);
    expect(at(900, 300, 2)).toEqual(near(at(900, 300, 10)));
    expect(at(900, 300, 400)).toEqual(near(at(900, 300, 96)));
    expect(at(900, 300, 400)[0]).toBeGreaterThan(2 * at(900, 300, 2)[0]!);
  });

  it("has every number of it written as the card takes it, a whole one too", () => {
    expect(mistTilesGlsl(2)).toContain("return l * l * 2.0;");
  });

  it("is of this eye alone, and only once the tiles are drawn", () => {
    const tiled = (eye: Value, camera: Value): Value => program.call("mistIsTiled", [], { neonEye: eye, cameraPosition: camera }).value;
    expect([tiled([1, 2, 3, 1], [1, 2, 3]), tiled([1, 2, 3, 0], [1, 2, 3]), tiled([1, 2, 3, 1], [1, -1.7, 3])]).toEqual([true, false, false]);
  });
});

describe("the tiles", () => {
  it("hold the mist on the way through each place, its root's share of the most", () => {
    const asked: number[][] = [];
    const scatter = "uniform float mark;\nvec3 neonScatter(vec3 ray, float dist) { return tell(ray, dist); }";
    const program = glslProgram(mistTilesFragment(scatter, MOST), [], { tell: (ray: Value, dist: Value) => (asked.push([...(ray as number[]), dist as number]), [MOST, MOST / 4, 0]) });
    const draw = (x: number, y: number, tile: number): number[] => program.call("main", [], { gl_FragColor: [0, 0, 0, 0], gl_FragCoord: [x + 0.5, tile * up + y + 0.5, 0, 1], lens: [0.5, 2, 0, 0.1], toWorld: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] as unknown as Value, cameraPosition: [0, 0, 0], mark: 0 }).out["gl_FragColor"] as number[];
    // The light's share of the most, and its root: 1 and a half.
    expect(draw(0, 0, 0)).toEqual([1, 0.5, 0, 1].map((v) => expect.closeTo(v, 6) as number));
    draw(across - 1, up - 1, deep - 1);
    const way = (x: number, y: number): number[] => [x, y, 1].map((v) => expect.closeTo(v / Math.hypot(x, y, 1), 5) as number);
    // The picture's corners: the lens turned over, its shift taken off.
    expect(asked).toEqual([[...way(-2, -0.55), 10], [...way(2, 0.45), expect.closeTo(96, 4)]]);
  });
});
