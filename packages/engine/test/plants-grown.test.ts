import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { BARRIER_THICKNESS, type StreetPropKind, barrierVariant } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { MeshSink as Sink } from "../src/renderer/mesh-sink";
import { bakeBarrier } from "../src/renderer/mapcity/barrier-models";
import { TileLayout } from "../src/renderer/mapcity/detail-tiles";
import { bakeLitter, domeOf, dropsLeaves } from "../src/renderer/mapcity/plants-grown";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { bakeNear, nearSink, newBlock } from "../src/renderer/mapcity/prop-block";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { PropPoles } from "../src/renderer/mapcity/prop-poles";
import { GROWN_SHRUBS } from "../src/renderer/mapcity/prop-shapes";

/* The generator's shrubs, hedges and fallen leaves (`pnpm flora`, ADR-0143 P3g, the user's order of 31.12). */

const HERE = { x: 0, y: 0, z: 0 };
const piece = (prop: StreetPropKind, variant: number, full: boolean, x = 0, z = 0, y = 0) => toWorld([{ prop, x, y, z, yaw: 0, variant }], HERE, full)[0]!;
const span = (s: MeshSink, k: 0 | 1 | 2): readonly [number, number] => s.positions.filter((_, i) => i % 3 === k).reduce<[number, number]>((r, v) => [Math.min(r[0], v), Math.max(r[1], v)], [Infinity, -Infinity]);
const triangles = (s: MeshSink): number => s.indices.length / 3;

/** What one sees of a model looking along x from its +x side, at each of `points` (z, y): the colour of the nearest triangle, or "" where it is open. */
const fromSide = (s: MeshSink, points: readonly (readonly [number, number])[]): string[] => {
  const at = (i: number, k: number): number => s.positions[s.indices[i]! * 3 + k]!;
  return points.map(([pz, py]) => {
    let [near, seen] = [-Infinity, ""];
    for (let t = 0; t < s.indices.length; t += 3) {
      const d = (a: number, b: number): number => (at(b, 2) - at(a, 2)) * (py - at(a, 1)) - (at(b, 1) - at(a, 1)) * (pz - at(a, 2));
      const [u, v, w] = [d(t + 1, t + 2), d(t + 2, t), d(t, t + 1)];
      if (Math.sign(u) !== Math.sign(v) || Math.sign(v) !== Math.sign(w)) continue;
      const x = (at(t, 0) * u + at(t + 1, 0) * v + at(t + 2, 0) * w) / (u + v + w);
      if (x > near) [near, seen] = [x, s.colors.slice(s.indices[t]! * 4, s.indices[t]! * 4 + 3).map((c) => c.toFixed(4)).join()];
    }
    return seen;
  });
};
const grid = (z: readonly [number, number], y: readonly [number, number], n: number): [number, number][] =>
  Array.from({ length: n * n }, (_, i) => [z[0] + ((z[1] - z[0]) * ((i % n) + 0.5)) / n, y[0] + ((y[1] - y[0]) * (Math.floor(i / n) + 0.5)) / n]);
/** The mean brightness of the colours seen. */
const bright = (seen: readonly string[]): number => {
  const all = seen.filter(Boolean).map((c) => c.split(",").reduce((n, v) => n + Number(v), 0) / 3);
  return all.reduce((a, b) => a + b, 0) / all.length;
};

describe("the generator's shrubs", () => {
  it.each([1, 2, 3])("shrub %i: in leaves down to the ground, none of them hanging far from the rest", (shape) => {
    const s = nearModel("shrubs", shape, "high");
    const mid = (span(s, 2)[0] + span(s, 2)[1]) / 2;
    const seen = fromSide(s, grid([mid - 0.4, mid + 0.4], [0.12, 0.5], 14));
    expect(seen).not.toContain("");
    const count = new Map<string, number>();
    for (const c of seen) count.set(c, (count.get(c) ?? 0) + 1);
    // The core is all of one colour; with leaves on its top alone half of what one sees here is it.
    expect(Math.max(...count.values()) / seen.length).toBeLessThan(0.35);
    for (const k of [0, 2] as const) expect(Math.max(...span(s, k).map(Math.abs))).toBeLessThan(1.2);
  });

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

  it.each([1, 2, 3])("shrub %i: no stem out of its leaves, yet up among them", (shape) => {
    const s = nearModel("shrubs", shape, "high");
    const { c, h } = domeOf(shape - 1);
    const out = s.positions.flatMap((x, i) => {
      const [y, z] = [s.positions[i + 1]!, s.positions[i + 2]!];
      const wooden = i % 3 === 0 && s.colors[(i / 3) * 4]! > s.colors[(i / 3) * 4 + 1]!;
      return wooden && y > c.y ? [Math.hypot((x - c.x) / h.x, (y - c.y) / h.y, (z - c.z) / h.z)] : [];
    });
    expect(Math.max(...out)).toBeLessThan(1);
    expect(Math.max(...out)).toBeGreaterThan(0.8);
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

  it("let nobody see through: their core stands behind the leaves from end to end, on the rise too", () => {
    const s = baked(true);
    const at = (i: number, k: number): number => s.positions[s.indices[i]! * 3 + k]!;
    const covered = (z: number, y: number, side: number): boolean => {
      for (let t = 0; t < s.indices.length; t += 3) {
        // The core's side is one flat wall.
        if ([0, 1, 2].some((k) => Math.abs(at(t + k, 0) - at(t, 0)) > 1e-6 || Math.sign(at(t + k, 0)) !== side)) continue;
        const d = [0, 1, 2].map((e) => {
          const [a, b] = [t + e, t + ((e + 1) % 3)];
          return Math.sign((at(b, 2) - at(a, 2)) * (y - at(a, 1)) - (at(b, 1) - at(a, 1)) * (z - at(a, 2)));
        });
        if (d[0] === d[1] && d[1] === d[2]) return true;
      }
      return false;
    };
    for (const side of [-1, 1]) for (const z of [-1.9, -0.7, 0.6, 1.9]) for (const y of [0.05, 0.6, 1.1]) expect(covered(z, y + z * 0.1, side), `${side} ${z} ${y}`).toBe(true);
  });

  it.each([[2, 0.9], [3, 1.2], [5, 1.6]])("%i m long and %f m high: leaves over both its free ends too, on a core that goes to the very end", (length, height) => {
    const s = baked(true, "high", barrierVariant({ kind: "hedge", length, height, rise: 0, material: "plain" }));
    for (const side of [1, -1]) {
      // Turned so that the end looks where a side does.
      const turned = Object.assign(new Sink(), { indices: s.indices, colors: s.colors, positions: s.positions.map((_, i) => (i % 3 === 1 ? s.positions[i]! : i % 3 === 0 ? side * s.positions[i + 2]! : s.positions[i - 2]!)) });
      const half = BARRIER_THICKNESS.hedge / 2 - 0.08;
      const seen = fromSide(turned as MeshSink, grid([-half, half], [0.08, height - 0.12], 24));
      expect(seen.every(Boolean)).toBe(true);
      const count = new Map<string, number>();
      for (const c of seen) count.set(c, (count.get(c) ?? 0) + 1);
      // The core is the one colour of the largest share: 0.98 and more when the leaves stood behind it.
      expect(Math.max(...count.values()) / seen.length).toBeLessThan(0.7);
    }
    const top = s.positions.flatMap((_, i) => (i % 3 === 0 && Math.abs(Math.abs(s.positions[i]!) - (BARRIER_THICKNESS.hedge / 2 - 0.05)) < 1e-6 && s.positions[i + 1]! < 0 ? [Math.abs(s.positions[i + 2]!)] : []));
    expect(top.length).toBeGreaterThan(0);
    for (const z of top) expect(z).toBeCloseTo(length / 2, 2);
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
    // On it, not over it: but for those on top of a drift each touches it to within 5 cm.
    const low = Array.from({ length: s.vertexCount / 6 }, (_, i) => Math.min(...Array.from({ length: 6 }, (_, k) => 3 * (6 * i + k)).map((v) => s.positions[v + 1]! - slope(s.positions[v]!, s.positions[v + 2]!))));
    expect(low.filter((h) => h < 0.05).length / low.length).toBeGreaterThan(0.5);
  });

  it("are left out off the map, over an edge and under a tree on a roof", () => {
    expect(lay(() => null).empty).toBe(true);
    expect(lay(() => 1).empty).toBe(true);
    // The tree's foot a kerb's height off them they lie, half a metre off they do not.
    for (const [off, none] of [[0.4, false], [0.6, true], [-0.4, false], [-0.6, true]] as const) expect(lay(() => 5 + off).empty, `${off}`).toBe(none);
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

describe("the greens in the tiles of a block", () => {
  const hedge = barrierVariant({ kind: "hedge", length: 4, height: 1.2, rise: 0.4, material: "plain" });
  const tree = piece("tree", 1, true, ...(Array.from({ length: 40 }, (_, i) => [i * 3.7, 11] as const).find(([a, b]) => dropsLeaves(piece("tree", 1, true, a, b)))!));
  /** A tile of one piece: its triangles in full and coarse. */
  const sizes = (p: ReturnType<typeof piece>, quality: "high" | "low" = "high", ground?: () => number): [number, number] => {
    const [t] = new TileLayout([p], quality, ground).tiles(0);
    return t ? [(t.full[1] - t.full[0]) / 3, (t.coarse[1] - t.coarse[0]) / 3] : [0, 0];
  };

  it.each([1, 2, 3])("shrub %i is a core and a few big leaves from the reach on, as high and as wide", (shape) => {
    const p = { ...piece("shrubs", 0, true, 5, 5), shape, scale: 1 };
    const [full, coarse] = sizes(p);
    expect(full).toBe(triangles(nearModel("shrubs", shape, "high")));
    expect(coarse).toBeLessThan(400);
    const [near, far] = new TileLayout([p], "high").placements.map(({ model }) => model()) as [MeshSink, MeshSink];
    for (const k of [0, 1, 2] as const) for (const e of [0, 1] as const) expect(Math.abs(span(far, k)[e] - span(near, k)[e]), `${k} ${e}`).toBeLessThan(0.2);
  });

  it("a hedge too, a twelfth of its leaves, as thick and as high", () => {
    const [full, coarse] = sizes(piece("barrier", hedge, true, 5, 5));
    expect(full).toBeGreaterThan(1500);
    expect(coarse).toBeLessThan(full / 8);
    const [near, far] = new TileLayout([piece("barrier", hedge, true, 5, 5)], "high").placements.map(({ model }) => model()) as [MeshSink, MeshSink];
    for (const k of [0, 1, 2] as const) for (const e of [0, 1] as const) expect(Math.abs(span(far, k)[e] - span(near, k)[e]), `${k} ${e}`).toBeLessThan(0.2);
  });

  it.each([
    ["shrub 1", { ...piece("shrubs", 0, true, 5, 5), shape: 1, scale: 1 }, [-0.35, 0.35], [0.15, 0.8]],
    ["shrub 2", { ...piece("shrubs", 0, true, 5, 5), shape: 2, scale: 1 }, [-0.35, 0.35], [0.15, 0.8]],
    ["shrub 3", { ...piece("shrubs", 0, true, 5, 5), shape: 3, scale: 1 }, [-0.35, 0.35], [0.15, 0.8]],
    ["a hedge", piece("barrier", hedge, true, 5, 5), [-1.8, 1.8], [0.1, 0.9]],
  ] as const)("%s from afar hides what is behind it and keeps its colour, some leaves on it", (_, p, z, y) => {
    const [near, far] = new TileLayout([p], "high").placements.map(({ model }) => model()) as [MeshSink, MeshSink];
    const at = p.prop === "shrubs" ? (span(near, 2)[0] + span(near, 2)[1]) / 2 : 0;
    const [close, away] = [near, far].map((s) => fromSide(s, grid([z[0] + at, z[1] + at], y, 16))) as [string[], string[]];
    expect(away).not.toContain("");
    expect(bright(away) / bright(close)).toBeGreaterThan(0.75);
    expect(bright(away) / bright(close)).toBeLessThan(1.25);
    expect(new Set(away).size).toBeGreaterThan(5);
  });

  it("the leaves under a tree lie with it close by alone, none on the phones", () => {
    const ground = (): number => 0;
    const [[full, coarse], [bare, bareCoarse]] = [sizes(tree, "high", ground), sizes(tree)];
    expect(full).toBeGreaterThan(bare + 200);
    expect(coarse).toBe(bareCoarse);
    expect(sizes(tree, "low", ground)).toEqual(sizes(tree, "low"));
  });

  it("the block draws each of them once: in full it is what its pieces make, no more", () => {
    const scene = new Scene(new NullEngine());
    const block = { ...newBlock("0:0"), pieces: new Map([[1 as never, [{ ...tree, x: 20, z: 20 }, { ...piece("shrubs", 0, true, 24, 20), shape: 1 }, piece("barrier", hedge, true, 28, 20), piece("bench", 0, true, 30, 24)]]]) };
    const deps = { quality: "high" as const, poles: new PropPoles("high"), drawnGround: () => 0 };
    bakeNear({ ...deps, scene, materials: new ToonMaterials(scene) }, block);
    block.lod!.show({ x: 24, z: 20 });
    expect(block.near!.getTotalIndices()).toBe(nearSink(deps, block).indices.length);
    scene.getEngine().dispose();
  });

  it("the plain shrubs, hedges and walls stay with the block", () => {
    const wall = barrierVariant({ kind: "wall", length: 3, height: 2, rise: 0, material: "brick" });
    for (const p of [piece("shrubs", 5, false), piece("barrier", hedge, false), piece("barrier", wall, true)]) expect(new TileLayout([p], "high").placements).toEqual([]);
    for (const p of [piece("shrubs", 5, true), piece("barrier", hedge, true)]) expect(new TileLayout([p], "low").placements).toEqual([]);
  });
});
