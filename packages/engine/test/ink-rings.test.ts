import { describe, expect, it } from "vitest";
import { INK, PAINTED_INK_GLSL, PAINTED_LINE_GLSL } from "../src/npr/painted-ink";
import { type Value, glslProgram } from "./glsl-functions";

/** What the painted ink's rings read round a pixel (ADR-0079): nothing where the tiles say it is one plane, and a depth only where it counts. */

type V3 = readonly [number, number, number];
interface Spot {
  readonly d: number;
  readonly n: V3;
}
const EYEWARD: V3 = [0, 0, -1];
const UP: V3 = [0, 1, 0];
const SIDEWAYS: V3 = [1, 0, 0];
const wall: Spot = { d: 10, n: EYEWARD };
/** The picture round the pixel 0, 0, one pixel to a unit of vUV, and what was read of it. */
let picture: (x: number, y: number) => Spot = () => wall;
let [depths, normals]: [string[], string[]] = [[], []];
const at = (uv: Value, seen: string[]): Spot => {
  const [x, y] = (uv as number[]).map((v) => v + 0) as [number, number];
  seen.push(`${x},${y}`);
  return picture(x, y);
};
const glsl = glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], { depthAt: (uv) => at(uv!, depths).d, normalAt: (uv) => [...at(uv!, normals).n], markAt: () => 1, sceneAt: () => [0, 0, 0] });
const HEAVY = 5.3;
/** The line at the pixel, for a hand so heavy, rings so many pixels apart, clear so far to the right, to the left, up and down. */
const line = (weight: number, clear: readonly number[] = [0, 0, 0, 0], step = 1): number => {
  [depths, normals] = [[], []];
  return (glsl.call("paintedLine", [[...EYEWARD], 10, 1, weight, step, [...clear]], { texel: [1, 1], vUV: [0, 0], lineParams: [step, 0.035, 0.35, 70], inkSide: [0, 1, 0] }).value as number[])[0]!;
};
const RINGS = [1, 2, 3, 4, 5];
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const sorted = (places: readonly string[]) => [...places].sort();

describe("the rings of the painted ink on a wall with nothing on it", () => {
  it("read a normal in each direction past what is clear there, and the depths of an axis past what is clear both ways", () => {
    picture = () => wall;
    for (const step of [1, 1.5]) for (const clear of [[0, 0, 0, 0], [5, 0, 0, 0], [0, 5, 0, 0], [0, 0, 5, 0], [0, 0, 0, 5], [5, 5, 0, 0], [0, 0, 5, 5], [9, 5, 5, 9], [5, 5, 5, 0], [9, 9, 9, 9]]) {
      expect(line(HEAVY, clear, step)).toBe(0);
      const past = (far: (way: number) => number) => WAYS.flatMap(([x, y], way) => RINGS.filter((r) => r * step > far(way)).map((r) => `${x * r * step},${y * r * step}`.replace(/-0(?!\.)/g, "0")));
      const name = `${clear.join()}, step ${step}`;
      expect(sorted(normals), name).toEqual(sorted(past((way) => clear[way]!)));
      expect(sorted(depths), name).toEqual(sorted(past((way) => Math.min(clear[way]!, clear[way ^ 1]!))));
    }
  });

  it("read no depth for the rings a crease alone has, but the one where a face turns", () => {
    // Two rings of a silhouette; pressed on a sill 1.7 times, so four of a crease.
    const weight = 1.9;
    expect([Math.ceil(weight), Math.ceil(weight * INK.crease[1])]).toEqual([2, 4]);
    picture = () => wall;
    expect(line(weight)).toBe(0);
    expect(normals).toHaveLength(16);
    expect(sorted(depths)).toEqual(sorted(WAYS.flatMap(([x, y]) => [1, 2].map((r) => `${x * r},${y * r}`))));
    // A sill three pixels up, and one four down.
    for (const [far, way] of [[3, 1], [4, -1]] as const) {
      picture = (_, y) => (y * way >= far ? { d: 10, n: UP } : wall);
      expect(line(weight), `${far * way}`).toBeCloseTo(Math.min(weight * INK.crease[1] - (far - 1), 1), 9);
      expect(depths).toContain(`0,${far * way}`);
      // Across it nothing turns, so nothing past the silhouette's two.
      expect(depths.filter((p) => !p.startsWith("0,"))).toHaveLength(4);
    }
  });
});

describe("a crease the painted ink finds", () => {
  it("ends at the same step in depth on a ring that a silhouette has too and on one of its own", () => {
    // A face from the third pixel on that runs far away from the eye, so only the step up to it can end the line: 8% and 5 cm.
    const face = (gap: number) => (picture = (x) => (x >= 3 ? { d: 10 + gap + (x - 3) * 5, n: SIDEWAYS } : wall));
    // Silhouettes over two rings and creases over three: the third looks for the turn first and then how far off it is.
    const alone = [0.84, 0.86, -0.84, -0.86].map((gap) => (face(gap), line(2)));
    expect(alone.map((v) => v > 0.3)).toEqual([true, false, true, false]);
    expect([alone[1], alone[3]]).toEqual([0, 0]);
    // Silhouettes over all of them: the depth is known, and past the step nobody asks how the face is turned.
    expect([0.84, 0.86, -0.84, -0.86].map((gap) => (face(gap), line(HEAVY), normals.includes("3,0")))).toEqual([true, false, true, false]);
  });
});
