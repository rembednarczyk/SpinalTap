import { describe, expect, it } from "vitest";
import { POND } from "../src/npr/koi-pond";
import { WET_POND_GLSL } from "../src/npr/wet-pond";
import { glslProgram } from "./glsl-functions";
import { EYES, band, dot, mix } from "./wet-look";
import { WATER, type WetScene, streetAt, traced } from "./wet-scene";

/** Neon Koi's aquarium in the wet street (ADR-0143, `wet-pond.ts`): whose light is the water's and the carp's, and what the street gives of it. */

const pond = glslProgram(WET_POND_GLSL);
const near = (v: number, digits = 6) => expect.closeTo(v, digits) as number;
const WATERY = [0.1, 0.9, 1] as const;
const CARP = [0.9, 0.3, 0.2] as const;
const on = (x: number, y: number, z: number, c: readonly number[]): number[] => pond.call("pondAt", [[x, y, z], [...c]]).value as number[];

describe("the aquarium the street sees", () => {
  it("is a program with no whole number without its point: a card takes none beside a float", () => {
    const code = WET_POND_GLSL.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).toContain("-94.0");
    expect(code.match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });

  it("is all that lies in the face of one of its three windows, the carp too, and of what stands between them or before them only what is turquoise", () => {
    for (const [lo, hi] of [[310.1, 313.65], [316.4, 320.2], [320.8, 325.5]] as const)
      expect([lo - 0.02, lo + 0.02, (lo + hi) / 2, hi - 0.02, hi + 0.02].map((x) => on(x, 2.5, -94, CARP)), `${lo}`).toEqual([[0, 0], [0, 1], [0, 1], [0, 1], [0, 0]]);
    expect([0.98, 1.02, 4.08, 4.12].map((y) => on(318, y, -94, CARP)[1])).toEqual([0, 1, 1, 0]);
    expect([-94.32, -94.28, -93.72, -93.68].map((z) => on(318, 2.5, z, CARP)[1])).toEqual([0, 1, 1, 0]);
    // Between the windows, and the water before their face, as far as the march met it too near.
    expect([on(315, 2.5, -94, WATERY), on(318, 2.5, -93.5, WATERY), on(318, 2.5, -94, WATERY)]).toEqual([[1, 1], [1, 1], [1, 1]].map((v) => v.map((x) => near(x))));
  });
});

describe("what the street gives of it", () => {
  const gives = (c: readonly number[], on: readonly [number, number], water: number): number[] => pond.call("pondGives", [[...c], [...on], water]).value as number[];

  it("is of the water 3.5 times its light on mere stone and 0.82 of it where water stands, a tenth of its colour gone", () => {
    for (const [water, times] of [[0, 3.5], [0.5, 2.16], [1, 0.82]] as const)
      expect(gives(WATERY, [1, 1], water)).toEqual(WATERY.map((x) => near(mix(x, dot(WATERY, EYES), 0.1) * times)));
    expect(gives(WATERY, [0, 0], 0)).toEqual(WATERY.map((x) => near(x)));
  });

  it("is of the carp as much, redder: on the stone, which blurs them, more than in the water", () => {
    for (const [water, times, tint] of [[0, 3.5, [2.15, 0.95, 0.75]], [0.5, 2.16, [1.9, 0.905, 0.7]], [1, 0.82, [1.65, 0.86, 0.65]]] as const) {
      expect(gives(CARP, [0, 1], water)).toEqual(CARP.map((x, i) => near(x * times * tint[i]!)));
      expect(gives(CARP, [0, 0.5], water)).toEqual(CARP.map((x, i) => near(x * mix(1, times, 0.5) * mix(1, tint[i]!, 0.5))));
    }
  });

  it("is of a pale carp in a puddle as bright as it was and salmon, no longer a grey spot: a tenth more of colour at least, and no more blue than red", () => {
    const clear = (c: readonly number[]): number => 1 - Math.min(...c) / Math.max(...c);
    for (const pale of [[0.8, 0.7, 0.72], [0.7, 0.62, 0.7], [0.6, 0.55, 0.62]]) {
      const its = gives(pale, [0, 1], 1);
      expect(Math.abs(dot(its, EYES) / dot(pale, EYES) / 0.82 - 1)).toBeLessThan(0.05);
      expect(clear(its)).toBeGreaterThan(clear(pale) + 0.1);
      expect(its[2]!).toBeLessThan(its[0]!);
    }
  });
});

describe("the brush's bands on it", () => {
  it("leave 85% of it in a dark one and all of it in a bright one, where the rest of the street has 55% and 110%", () => {
    const seen = { dark: 0, bright: 0 };
    for (let x = 311; x < 325; x += 0.5) {
      if (!POND.street.panes.some(([a, b]) => x > a + 0.4 && x < b - 0.4)) continue;
      const [its, other] = [-94, -134].map((z) => {
        const scene: WetScene = { eye: [x, 1.6, z - 12], boxes: [{ lo: [x - 90, 0, z], hi: [x + 90, 6, z + 1], color: [0.13, 0.85, 0.95] }], mark: () => WATER, sky: [0, 0, 0, 1] };
        const p = streetAt(scene, 0.5, 0.204);
        return { light: dot(traced(scene, 0.5, 0.204)!, EYES), roll: band([p[0], p[2]], Math.hypot(1.6, p[2] - z + 12), 1.6) };
      }) as [{ light: number; roll: number }, { light: number; roll: number }];
      if ([its, other].some(({ roll }) => Math.abs(roll - 0.42) < 0.01)) continue;
      seen[its.roll > 0.42 ? "bright" : "dark"]++;
      expect(its.light / other.light, `${x}`).toBeCloseTo((0.82 * (its.roll > 0.42 ? 1 : 0.85)) / (other.roll > 0.42 ? 1.1 : 0.55), 2);
    }
    expect(Math.min(seen.dark, seen.bright)).toBeGreaterThan(1);
  });
});
