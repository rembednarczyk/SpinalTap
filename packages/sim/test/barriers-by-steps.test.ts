import { barrierLayout } from "@seki/core";
import { describe, expect, it } from "vitest";
import { barrierPieces, barrierPrism } from "../src/content/lublin/barriers";
import { groundY, terraceY } from "../src/content/lublin/terrain";
import { WORLD_BARRIERS } from "../src/content/world-barriers";

/** A terrace at 10 and a flight's cut under the line along x, 2.6 m deep. */
const line = [{ x: 0, z: 0 }, { x: 4, z: 0 }];
const cut = (depth: number) => () => 10 - depth;
const lay = (kind: "fence" | "wall" | "gate", depth: number) => barrierPieces(kind, 2, line, cut(depth), "plain", () => false, () => 10);

describe("a barrier along a flight of steps cut into its terrace (G-2278)", () => {
  it("stands on the terrace, a fence on the cut's edge", () => {
    for (const p of lay("fence", 2.6)) {
      expect(p.y).toBe(10);
      expect(barrierLayout(p.variant).height).toBeCloseTo(2, 1);
      expect(p.y + barrierPrism(p)!.top).toBeCloseTo(12, 1);
    }
  });

  it("is a wall from the cut up, as high over the terrace, level where the cut is over half a metre deep", () => {
    for (const [depth, foot] of [[2.6, 7.4], [0.6, 9.4], [0.4, 9.6]] as const)
      for (const p of lay("wall", depth)) {
        expect(p.y, `${depth}`).toBeCloseTo(foot, 2);
        expect(p.y + barrierLayout(p.variant).height, `${depth}`).toBeCloseTo(12, 1);
      }
    // The cut deepens along the piece: under half a metre the wall's foot runs down with it, over that its top stays level.
    const sloped = (k: number) => barrierPieces("wall", 2, [{ x: 0, z: 0 }, { x: 2, z: 0 }], (x) => 10 - k * x, "plain", () => false, () => 10).map((p) => barrierLayout(p.variant).rise);
    expect(sloped(0.24).every((r) => r < -0.2)).toBe(true);
    expect(sloped(0.27).at(-1)).toBeCloseTo(0, 6);
  });

  it("follows the terrace and the cut along the line, wherever it is", () => {
    // The cut runs down along x as the terrace does, 1 m under it.
    const at = [{ x: 100, z: 50 }, { x: 108, z: 50 }];
    const terrace = (x: number, z: number) => 0.3 * x + 0.1 * z;
    const under = (x: number, z: number) => terrace(x, z) - 1;
    const fence = barrierPieces("fence", 2, at, under, "plain", () => false, terrace);
    expect(fence.map((p) => [p.x, p.z])).toEqual([[102, 50], [106, 50]]);
    for (const p of fence) {
      expect(p.y).toBeCloseTo(terrace(p.x, p.z), 2);
      expect(Math.abs(barrierLayout(p.variant).rise)).toBeCloseTo(1.2, 1);
    }
    const wall = barrierPieces("wall", 2, at, under, "plain", () => false, terrace);
    expect(wall.map((p) => [p.x, p.z])).toEqual([[102, 50], [106, 50]]);
    for (const p of wall) {
      // From its lower end's cut to 2 m over its higher end's terrace.
      expect(p.y).toBeCloseTo(under(p.x - 2, 50), 2);
      expect(p.y + barrierLayout(p.variant).height).toBeGreaterThanOrEqual(terrace(p.x + 2, 50) + 2 - 1e-6);
      expect(p.y + barrierLayout(p.variant).height).toBeLessThan(terrace(p.x + 2, 50) + 2.12);
    }
    // The cut under one end alone, or a retaining wall, which has its own sides.
    const end = (x: number) => (x > 107.5 ? 28 : 30);
    expect(barrierPieces("wall", 2, at, end, "plain", () => false, () => 30).map((p) => p.y)).toEqual([30, 28]);
    const kept = (t?: () => number) => barrierPieces("retaining-wall", 2, at, (_, z) => (z > 50 ? 9 : 8), "plain", () => true, t);
    expect(kept(() => 12)).toEqual(kept());
    // Its sides level, no step between them: still its own ground's.
    const level = (t?: () => number) => barrierPieces("retaining-wall", 2, at, () => 9, "plain", () => true, t);
    expect(level(() => 12)).toEqual(level());
    // The terrace falls along the line, and a shallow cut: the top 2 m over the terrace at the piece's middle.
    const falls = (x: number) => 40 - 0.1 * x;
    for (const p of barrierPieces("wall", 2, at, (x) => falls(x) - 1, "plain", () => false, falls)) {
      expect(p.y + barrierLayout(p.variant).height).toBeGreaterThanOrEqual(falls(p.x - 2) + 2 - 1e-6);
      expect(p.y + barrierLayout(p.variant).height).toBeLessThan(falls(p.x - 2) + 2.12);
    }
    for (const p of barrierPieces("wall", 2, at, (x) => falls(x) - 0.3, "plain", () => false, falls)) expect(p.y + barrierLayout(p.variant).height).toBeCloseTo(falls(p.x) + 2, 1);
    for (const p of barrierPieces("gate", 2, at, (x) => falls(x) - 0.3, "plain", () => false, falls)) {
      expect(p.y).toBeCloseTo(falls(p.x) - 0.3, 2);
      expect(barrierLayout(p.variant).height).toBeCloseTo(2, 1);
    }
    // Ground a flight raised over the terrace, wherever along z.
    for (const p of barrierPieces("fence", 2, at, (_, z) => 0.1 * z + 20, "plain", () => false, () => 20)) expect(p.y).toBeCloseTo(25, 2);
  });

  it("reads the terrace over the zigzag from the ground before the cut, and as the ground is off every flight", () => {
    expect(terraceY(760.8, -144.55)).toBeCloseTo(-4.25, 1);
    expect(groundY(760.8, -144.55)).toBeLessThan(-5);
    expect(terraceY(700, -100)).toBe(groundY(700, -100));
  });

  it("leaves a gate in the line on the ground walked through it, and a barrier on ground raised by a flight on that", () => {
    expect(lay("gate", 2.6).every((p) => p.y === 7.4)).toBe(true);
    expect(lay("fence", -0.5).every((p) => p.y === 10.5)).toBe(true);
  });

  it("keeps the terrace fenced over the zigzag on the Dominicans' scarp (w232362989): its top 1.2 m or more over the ground a metre in", () => {
    const pieces = Object.values(WORLD_BARRIERS).flat().filter((p) => {
      const off = Math.abs((p.x - 762.3) * (-147 + 143.8) - (p.z + 143.8) * (756.8 - 762.3)) / Math.hypot(5.5, 3.2);
      return barrierLayout(p.variant).kind === "fence" && p.x > 754 && p.x < 762.6 && p.z < -143.7 && p.z > -148.8 && off < 0.6;
    });
    expect(pieces.length).toBeGreaterThan(3);
    for (const p of pieces) {
      // The terrace is the higher of the two sides.
      const sides = [1, -1].map((d) => groundY(p.x + Math.cos(p.yaw) * d, p.z - Math.sin(p.yaw) * d));
      const at = `(${p.x}; ${p.z})`;
      expect(p.y + barrierPrism(p)!.top - Math.max(...sides), at).toBeGreaterThanOrEqual(1.2);
    }
  });
});
