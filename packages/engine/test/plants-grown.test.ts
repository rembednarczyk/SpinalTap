import { BARRIER_THICKNESS, type StreetPropKind, barrierVariant } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { MeshSink as Sink } from "../src/renderer/mesh-sink";
import { bakeBarrier } from "../src/renderer/mapcity/barrier-models";
import { bakeLitter, dropsLeaves } from "../src/renderer/mapcity/plants-grown";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { nearSink } from "../src/renderer/mapcity/prop-block";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { PropPoles } from "../src/renderer/mapcity/prop-poles";
import { GROWN_SHRUBS } from "../src/renderer/mapcity/prop-shapes";

/* The generator's shrubs, hedges and fallen leaves (`pnpm flora`, ADR-0143 P3g, the user's order of 31.12). */

const HERE = { x: 0, y: 0, z: 0 };
const piece = (prop: StreetPropKind, variant: number, full: boolean, x = 0, z = 0, y = 0) => toWorld([{ prop, x, y, z, yaw: 0, variant }], HERE, full)[0]!;
const span = (s: MeshSink, k: 0 | 1 | 2): readonly [number, number] => s.positions.filter((_, i) => i % 3 === k).reduce<[number, number]>((r, v) => [Math.min(r[0], v), Math.max(r[1], v)], [Infinity, -Infinity]);
const triangles = (s: MeshSink): number => s.indices.length / 3;

describe("the generator's shrubs", () => {
  it.each([1, 2, 3])("shrub %i: about the size of the three blobs it stands for, leaves on stems from the ground", (shape) => {
    const [now, was] = [nearModel("shrubs", shape, "high"), nearModel("shrubs", 0, "high")];
    expect(span(now, 1)[1]).toBeGreaterThan(1);
    expect(span(now, 1)[1]).toBeLessThan(span(was, 1)[1] + 0.15);
    for (const k of [0, 2] as const) expect(Math.max(...span(now, k).map(Math.abs))).toBeLessThan(1.6);
    expect(span(now, 1)[0]).toBeLessThan(0.1);
    expect(triangles(now)).toBeGreaterThan(1000);
    expect(triangles(now)).toBeLessThan(2500);
  });

  it.each([1, 2, 3])("shrub %i: its middle hides what is behind it, on brown stems", (shape) => {
    const s = nearModel("shrubs", shape, "high");
    const [x, y] = [span(s, 0), span(s, 1)].map((r) => (r[0] + r[1]) / 2) as [number, number];
    const at = (i: number, k: number): number => s.positions[s.indices[i]! * 3 + k]!;
    // Seen from the side: is (px, py) inside the triangle that starts at index t?
    const covers = (t: number, px: number, py: number): boolean => {
      const side = [0, 1, 2].map((e) => {
        const [a, b] = [t + e, t + ((e + 1) % 3)];
        return Math.sign((at(b, 0) - at(a, 0)) * (py - at(a, 1)) - (at(b, 1) - at(a, 1)) * (px - at(a, 0)));
      });
      return side[0] === side[1] && side[1] === side[2];
    };
    const open: string[] = [];
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const [px, py] = [x + i * 0.1, y + j * 0.08];
        let hit = false;
        for (let t = 0; t < s.indices.length && !hit; t += 3) hit = covers(t, px, py);
        if (!hit) open.push(`${i},${j}`);
      }
    expect(open).toEqual([]);
    expect(Array.from({ length: s.vertexCount }, (_, i) => s.colors[i * 4]! > s.colors[i * 4 + 1]!)).toContain(true);
  });

  it.each([1, 2, 3])("shrub %i: seen from above, leaves lie on its middle, not a bare lump", (shape) => {
    const s = nearModel("shrubs", shape, "high");
    const at = (i: number, k: number): number => s.positions[s.indices[i]! * 3 + k]!;
    const [x, z] = [span(s, 0), span(s, 2)].map((r) => (r[0] + r[1]) / 2) as [number, number];
    /** The colour on top at (px, pz), or "" where it is open. */
    const top = (px: number, pz: number): string => {
      let [high, seen] = [-Infinity, ""];
      for (let t = 0; t < s.indices.length; t += 3) {
        const d = (a: number, b: number): number => (at(b, 0) - at(a, 0)) * (pz - at(a, 2)) - (at(b, 2) - at(a, 2)) * (px - at(a, 0));
        const [u, v, w] = [d(t + 1, t + 2), d(t + 2, t), d(t, t + 1)];
        if (Math.sign(u) !== Math.sign(v) || Math.sign(v) !== Math.sign(w)) continue;
        const y = (at(t, 1) * u + at(t + 1, 1) * v + at(t + 2, 1) * w) / (u + v + w);
        if (y > high) [high, seen] = [y, s.colors.slice(s.indices[t]! * 4, s.indices[t]! * 4 + 3).map((c) => c.toFixed(4)).join()];
      }
      return seen;
    };
    const colours: string[] = [];
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) colours.push(top(x + i * 0.06, z + j * 0.06));
    // The lump is all of one colour, the leaves of many.
    const count = new Map<string, number>();
    for (const c of colours) if (c) count.set(c, (count.get(c) ?? 0) + 1);
    // Bare it was 0.31 to 0.39.
    expect(Math.max(...count.values()) / colours.length).toBeLessThan(0.2);
  });

  it("stand in the full look, each of them somewhere; the blobs without it and on the phones", () => {
    const shapes = Array.from({ length: 60 }, (_, i) => piece("shrubs", 0, true, i * 7.3, i * 3.1).shape);
    expect(new Set(shapes)).toEqual(new Set(Array.from({ length: GROWN_SHRUBS }, (_, i) => i + 1)));
    expect(piece("shrubs", 5, false).shape).toBe(0);
    expect(nearModel("shrubs", 2, "low")).toBe(nearModel("shrubs", 0, "low"));
  });
});

describe("the generator's hedges", () => {
  const variant = barrierVariant({ kind: "hedge", length: 4, height: 1.2, rise: 0.4, material: "plain" });
  const baked = (full: boolean, quality: "high" | "low" = "high", v = variant): MeshSink => {
    const sink = new Sink();
    bakeBarrier(sink, piece("barrier", v, full), quality);
    return sink;
  };

  it("keep the hedge's thickness, height and rise, with leaves over every part of its faces", () => {
    const s = baked(true);
    expect(Math.max(...span(s, 0).map(Math.abs))).toBeLessThan(BARRIER_THICKNESS.hedge / 2 + 0.14);
    expect(Math.max(...span(s, 2).map(Math.abs))).toBeLessThan(2.14);
    expect(span(s, 1)[1]).toBeGreaterThan(1.3);
    expect(span(s, 1)[1]).toBeLessThan(1.56);
    // Leaves in each half metre square of either side: the core's own corners are under them.
    const cells = new Set<string>();
    for (let i = 0; i < s.positions.length; i += 3) {
      const [x, y, z] = [s.positions[i]!, s.positions[i + 1]! - s.positions[i + 2]! * 0.1, s.positions[i + 2]!];
      if (Math.abs(x) > 0.34 && y > 0 && y < 1.2 && Math.abs(z) < 2) cells.add([Math.sign(x), Math.floor(y / 0.4), Math.floor((z + 2) / 0.5)].join());
    }
    expect(cells.size).toBe(2 * 3 * 8);
    expect(triangles(s)).toBeLessThan(2600);
  });

  it("are the clipped blocks without the full look and on the phones, and a wall is a wall in both", () => {
    expect(triangles(baked(false))).toBeLessThan(30);
    expect(baked(true, "low").positions).toEqual(baked(false, "low").positions);
    const wall = barrierVariant({ kind: "wall", length: 3, height: 2, rise: 0, material: "brick" });
    expect(baked(true, "high", wall).positions).toEqual(baked(false, "high", wall).positions);
  });
});

describe("the leaves under the trees", () => {
  // A leafy tree's place (`treeStyleAt`), found in the first metres.
  const [x, z] = Array.from({ length: 40 }, (_, i) => [i * 3.7, 11] as const).find(([a, b]) => dropsLeaves(piece("tree", 1, true, a, b)))!;
  const tree = piece("tree", 1, true, x, z, 5);
  const lay = (ground: (x: number, z: number) => number | null, p = tree): MeshSink => {
    const sink = new Sink();
    bakeLitter(sink, p, ground);
    return sink;
  };

  it("lie on the ground where each of them is, under the crown, over a hundred to a tree", () => {
    const slope = (a: number, b: number): number => 5 + (a - x) * 0.08 - (b - z) * 0.05;
    const s = lay(slope);
    expect(triangles(s) / 2).toBeGreaterThan(100);
    for (let i = 0; i < s.positions.length; i += 3) {
      const [a, y, b] = [s.positions[i]!, s.positions[i + 1]!, s.positions[i + 2]!];
      expect(y - slope(a, b)).toBeGreaterThan(0);
      expect(y - slope(a, b)).toBeLessThan(0.3);
      expect(Math.hypot(a - x, b - z)).toBeLessThan(6);
    }
    expect(lay(slope).positions).toEqual(s.positions);
  });

  it("are left out off the map, over an edge and under a tree on a roof", () => {
    expect(lay(() => null).empty).toBe(true);
    expect(lay(() => 1).empty).toBe(true);
    const edge = lay((a) => (a < x + 0.1 ? 5 : 2));
    expect(edge.empty).toBe(false);
    expect(Math.min(...edge.positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(5);
  });

  it("are baked with the block of a generator's tree where the ground is known, not on the phones", () => {
    const size = (quality: "high" | "low", drawnGround?: () => number, full = true): number => {
      const block = { pieces: new Map([[1 as never, [piece("tree", 1, full, x, z)]]]), bounds: { minX: -9, minZ: -9, maxX: -8, maxZ: -8 } };
      return nearSink({ quality, poles: new PropPoles(quality), ...(drawnGround ? { drawnGround } : {}) }, block).indices.length;
    };
    const ground = (): number => 0;
    expect(size("high", ground)).toBeGreaterThan(size("high") + 600);
    expect(size("low", ground)).toBe(size("low"));
    expect(size("high", ground, false)).toBe(size("high", undefined, false));
  });
});
