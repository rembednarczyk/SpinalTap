import { terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { P1, P1_RAMP } from "../src/content/alchemia/parking";
import { GROUND_DECKS } from "../src/content/lublin/decks";
import { W3_BASIN_WATER } from "../src/content/tessen-w3/site";
import { deckOf } from "../src/world/deck";
import { lowestDriveHeightAt, ownFloorAt } from "../src/world/drive-surface";
import { IdAllocator } from "../src/world/factory";
import { GroundField } from "../src/world/ground";
import { WorldStreamer } from "../src/world/streaming";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { type Lying, bumpyGround } from "../src/world/vehicle/run-over";
import { driveGround } from "../src/world/vehicle/world-car";
import { blocksGround } from "./car-ground-blocks";
import { gridOf } from "./terrain-world";

/*
 * The highest ground in a box (`CarGround.highestIn`, ADR-0120 D1) of each ground a car drives on: never
 * lower than the ground sampled every 5 cm over boxes from a seed, seen from the box's `from` (the body's
 * reads of its level skip a node whose box's bound is under it, so a low bound hides ground from the body,
 * G-1254); and the ground's height never falling as `from` rises, so the bound of a node seen from its
 * highest corner holds for its lower points too (each bound is checked for every lower `from` as well).
 */

/** A box in the world: its corner and its sides (m). */
interface Box {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
}

/** A seeded stream of numbers in [0, 1) (mulberry32): the boxes the same every run. */
const stream = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** `n` boxes 0.2-`most` m a side, their corners in [x0, x1] x [z0, z1]. */
const boxesIn = (next: () => number, n: number, x0: number, z0: number, x1: number, z1: number, most = 2): Box[] =>
  Array.from({ length: n }, () => ({ x: x0 + (x1 - x0) * next(), z: z0 + (z1 - z0) * next(), w: 0.2 + (most - 0.2) * next(), d: 0.2 + (most - 0.2) * next() }));

/** The ground at every 5 cm of the box, edges included. */
const samples = (b: Box, step = 0.05): { x: number; z: number }[] => {
  const [nx, nz] = [Math.ceil(b.w / step), Math.ceil(b.d / step)];
  return Array.from({ length: (nx + 1) * (nz + 1) }, (_, k) => ({ x: b.x + (b.w * (k % (nx + 1))) / nx, z: b.z + (b.d * Math.floor(k / (nx + 1))) / nz }));
};

/** The heights seen from, round the ground at the box's corner: under it, within a step under it, at it, a step and a storey over it, and from anywhere. */
const fromsOf = (g: CarGround, b: Box): number[] => {
  const h = g.heightAt(b.x, b.z);
  return [h - 4, h - 1, h - 0.3, h, h + 0.5, h + 2.5, h + 7, Infinity];
};

/**
 * Where `g`'s bound is lower than its ground in each box seen from each height of `fromsOf` or any lower one of
 * them (`highestIn` bounds every `f <= from`), and where its ground falls as `from` rises (sampled every 25 cm),
 * but where `fallsBy` says it may: a line for each, none when both hold.
 */
const breaches = (g: CarGround, boxes: readonly Box[], fallsBy: (x: number, z: number, from: number) => boolean = () => false): string[] => {
  const out: string[] = [];
  for (const b of boxes) {
    const froms = fromsOf(g, b);
    // Each point's ground seen from each height, and the highest of it from that height or a lower one.
    const seen = samples(b).map((p) => froms.map((f) => g.heightAt(p.x, p.z, f)));
    froms.forEach((from, k) => {
      const bound = g.highestIn!(b.x, b.z, b.x + b.w, b.z + b.d, from);
      const top = seen.reduce((m, hs) => Math.max(m, ...hs.slice(0, k + 1)), -Infinity);
      if (top > bound + 1e-9) out.push(`box ${b.x.toFixed(2)},${b.z.toFixed(2)} ${b.w.toFixed(2)}x${b.d.toFixed(2)} from ${from.toFixed(2)}: ground ${top.toFixed(3)} over its bound ${bound.toFixed(3)}`);
    });
    for (const p of samples(b, 0.25)) {
      const hs = froms.map((f) => g.heightAt(p.x, p.z, f));
      const k = hs.findIndex((h, i) => i > 0 && h < hs[i - 1]! - 1e-9 && !fallsBy(p.x, p.z, froms[i - 1]!));
      if (k > 0) out.push(`at ${p.x.toFixed(2)},${p.z.toFixed(2)}: ${hs[k - 1]!.toFixed(3)} from ${froms[k - 1]!.toFixed(2)}, ${hs[k]!.toFixed(3)} from ${froms[k]!.toFixed(2)}`);
    }
  }
  return out;
};

describe("the highest ground in a box (ADR-0120 D1)", () => {
  it("of the city's floor for cars: the streets, the bridges and the flights off them, P-1, W-3's basin and the metro's shafts and vaults", () => {
    const field = new WorldStreamer(new IdAllocator()).ground;
    const g = driveGround(field);
    const next = stream(1254);
    const boxes: Box[] = [];
    // Anywhere in the chunks, two in each (off them a point's ground is the nearest chunk's, and the bound none).
    for (const c of field.made.chunks) boxes.push(...boxesIn(next, 2, c.bounds.minX, c.bounds.minZ, c.bounds.maxX - 2, c.bounds.maxZ - 2));
    // On the bridges' decks and the flights hung off them, and by their edges.
    const decks = [...GROUND_DECKS.values()].flat();
    for (const d of [...decks.filter((e) => e.flight !== true).slice(0, 8), ...decks.filter((e) => e.flight === true).slice(0, 4)]) {
      boxes.push(...boxesIn(next, 2, d.box.minX - 1, d.box.minZ - 1, d.box.maxX + 1, d.box.maxZ + 1));
      // At its ends, where it meets the ground: a deck with no room under it is ground from under it too.
      for (const end of [d.a, d.b]) boxes.push(...boxesIn(next, 1, end.x - 2, end.z - 2, end.x, end.z));
    }
    // Alchemia's ramp down to P-1 and P-1 under the terrace.
    boxes.push(...boxesIn(next, 3, P1_RAMP.minX - 1, P1_RAMP.top - 2, P1_RAMP.maxX + 1, P1_RAMP.foot + 1));
    boxes.push(...boxesIn(next, 3, P1.minX - 1, P1.minZ - 1, P1.maxX + 1, P1.maxZ + 1));
    // W-3's basin and its banks.
    const w = W3_BASIN_WATER;
    boxes.push(...boxesIn(next, 3, w.minX - 2, w.minZ - 2, w.maxX + 2, w.maxZ + 2));
    // The shafts under the metro's pavilions and the vaults of its platforms.
    for (const r of [...field.made.cuts, ...field.made.vaults].slice(0, 6)) boxes.push(...boxesIn(next, 1, r.bounds.minX - 1, r.bounds.minZ - 1, r.bounds.maxX + 1, r.bounds.maxZ + 1));
    // Off the chunks, in the gaps between the city's parts and past its edge: no bound there (a point's ground is
    // the nearest chunk's, which need not meet the box).
    boxes.push({ x: 480, z: 200, w: 2, d: 3 }, { x: 1500, z: 100, w: 1.5, d: 1.5 }, { x: 458, z: 158, w: 4, d: 4 });
    // Seen from more than a step under both P-1's floor and the street over it, a car's floor is the higher of the
    // two (`driveHeightAt`: under both, the higher), so the ground falls to P-1's floor as `from` rises to a step
    // under it. The bound holds from there too: it bounds every lower `from`, not only its own.
    const underBoth = (x: number, z: number, from: number): boolean => ownFloorAt(x, z) !== null && from + 0.5 < lowestDriveHeightAt(field, x, z);
    expect(breaches(g, boxes, underBoth)).toEqual([]);
    // Bounds there are, nearly everywhere: a box off the chunks has none (Infinity), and the test would hold of it.
    expect(boxes.filter((b) => !Number.isFinite(g.highestIn!(b.x, b.z, b.x + b.w, b.z + b.d, Infinity))).length).toBeLessThan(boxes.length / 10);
  });

  it("of a small world's ground: a deck with no room under it and one with, a flight of steps off it, a shaft and a vault", () => {
    // Terrain rolling a metre over 20 m; a deck 1.5 m over it (ground from under it), one 4 m over it (overhead from
    // under it), a flight down from the high one, a shaft dug 3 m and a vault 6 m under the street.
    const terrain = gridOf(0, 0, 1, 21, 21, (x, z) => 0.5 * Math.sin(x / 3) + 0.3 * Math.cos(z / 4));
    const rect = (x0: number, z0: number, x1: number, z1: number): number[] => [x0, z0, x1, z0, x1, z1, x0, z1];
    const low = deckOf(rect(4, 6, 16, 8), [4, 7, 16, 7], 1.5, 2);
    const high = deckOf(rect(4, 11, 16, 13), [4, 12, 16, 12], 4, 4);
    const flight = { ...deckOf(rect(16, 11, 19, 13), [16, 12, 19, 12], 4, 0.5), flight: true };
    const cut = { bounds: { minX: 1, maxX: 3, minZ: 15, maxZ: 18 }, floor: -3 };
    const vault = { bounds: { minX: 7, maxX: 12, minZ: 15, maxZ: 18 }, floor: -6 };
    const field = new GroundField([{ bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, terrain, decks: [low, high, flight] }], [cut], [vault]);
    const g: CarGround = { heightAt: (x, z, from) => field.heightAt(x, z, from), highestIn: (x0, z0, x1, z1, from) => field.bound.highestIn(x0, z0, x1, z1, from) };
    const boxes = boxesIn(stream(1256), 60, 0, 0, 18, 18, 3);
    expect(breaches(g, boxes)).toEqual([]);
    // And the floor for cars over it, which reaches a step over the height it is seen from.
    expect(breaches(driveGround(field), boxes)).toEqual([]);
  });

  it("of a terrain grid alone: its highest in a box exactly, past the grid's edge too, and across breaklines never under it", () => {
    // Rough ground, 0-2 m at each corner of 1.25 m cells: the bound is its highest in the box, no more (a car's
    // floor on a slope read every point of it under a bound a cell's length of the slope too high).
    const next = stream(1257);
    const rough = gridOf(0, 0, 1.25, 17, 17, () => 2 * next());
    const field = new GroundField([{ bounds: { minX: 0, maxX: 24, minZ: 0, maxZ: 24 }, terrain: rough }]);
    // A bilinear grid's highest over a box: at its corners, where its sides cross the grid's lines or at the grid's
    // corners in it (past the grid's edge the edge's own, `terrainHeightAt` clamped).
    const exact = (b: Box): number => {
      const at = (a: number, w: number): number[] => [a, a + w, ...Array.from({ length: 17 }, (_, k) => k * 1.25).filter((v) => v > a && v < a + w)];
      let top = -Infinity;
      for (const x of at(b.x, b.w)) for (const z of at(b.z, b.d)) top = Math.max(top, terrainHeightAt(rough, x, z));
      return top;
    };
    const off = boxesIn(next, 80, 0, 0, 18, 18, 6).flatMap((b) => {
      const d = field.bound.highestIn(b.x, b.z, b.x + b.w, b.z + b.d) - exact(b);
      return Math.abs(d) > 1e-9 ? [`box ${b.x.toFixed(2)},${b.z.toFixed(2)} ${b.w.toFixed(2)}x${b.d.toFixed(2)}: ${d.toFixed(4)} off`] : [];
    });
    expect(off).toEqual([]);
    // Across a breakline a cell is no longer bilinear (`terrainHeightAt` takes the corners on the point's side).
    const breaks = [
      [
        { x: 3.1, z: 0.2 },
        { x: 9.7, z: 19.6 },
      ],
      [
        { x: 0.4, z: 12.2 },
        { x: 19.5, z: 7.3 },
      ],
    ];
    const broken = new GroundField([{ bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, terrain: { ...gridOf(0, 0, 1.25, 17, 17, () => 2 * next()), breaks } }]);
    const g: CarGround = { heightAt: (x, z, from) => broken.heightAt(x, z, from), highestIn: (x0, z0, x1, z1, from) => broken.bound.highestIn(x0, z0, x1, z1, from) };
    expect(breaches(g, boxesIn(next, 60, 0, 0, 18, 18, 2))).toEqual([]);
  });

  it("of the floor for cars over ground dug 5 m under the set pieces' own floors: Alchemia's ramp and P-1, W-3's basin", () => {
    // Their carriageways and water over the map's ground, which knows nothing of them: here all of it under them.
    const dug = (minX: number, minZ: number, maxX: number, maxZ: number, y: number): GroundField =>
      new GroundField([{ bounds: { minX, maxX, minZ, maxZ }, terrain: gridOf(minX, minZ, 5, Math.ceil((maxX - minX) / 5) + 1, Math.ceil((maxZ - minZ) / 5) + 1, () => y - 5) }]);
    const next = stream(1016);
    const p1 = driveGround(dug(P1.minX - 10, P1_RAMP.top - 10, P1.maxX + 10, P1.maxZ + 10, P1.floor));
    expect(breaches(p1, [...boxesIn(next, 10, P1_RAMP.minX - 1, P1_RAMP.top - 2, P1_RAMP.maxX + 1, P1_RAMP.foot + 1), ...boxesIn(next, 6, P1.minX - 1, P1.minZ - 1, P1.maxX + 1, P1.maxZ + 1)])).toEqual([]);
    const w = W3_BASIN_WATER;
    const w3 = driveGround(dug(w.minX - 10, w.minZ - 10, w.maxX + 10, w.maxZ + 10, w.y));
    expect(breaches(w3, boxesIn(next, 10, w.minX - 2, w.minZ - 2, w.maxX + 2, w.maxZ + 2))).toEqual([]);
  });

  /** Two people lying across a street of blocks, and a body along one: the ground under the bumps a block field's. */
  const lying = (x: number, z: number, dx: number, dz: number): Lying => ({ e: { id: 1 } as unknown as Entity, a: { x, z }, b: { x: x + dx, z: z + dz }, y: 0, ya: 0, yb: 0 });
  const blocks = blocksGround([
    { x0: -1, x1: -0.6, z0: 1, z1: 1.4, h: 0.3 },
    { x0: 0.6, x1: 1, z0: 1, z1: 1.4, h: 0.3 },
    { x0: 0.2, x1: 2.2, z0: -3, z1: -2, h: 0.15 },
  ]);

  it("of the floor with someone lying on it as bumps (`bumpyGround`)", () => {
    const g = bumpyGround(blocks, [lying(-2, 0, 4, 0.5), lying(1.5, -1, 0, 1.7), lying(-3, 3, 1, 1)]);
    expect(breaches(g, boxesIn(stream(1227), 40, -4, -4, 3, 4))).toEqual([]);
  });

  it("of a test floor of blocks", () => {
    expect(breaches(blocks, boxesIn(stream(1209), 40, -3, -4, 3, 3))).toEqual([]);
  });

  // `descend` asks only whether a node's bound is under its lowest corner (`need`): the bound may then stop at a part
  // already reaching it (a chunk's terrain, the ground before its paving's lift), so the answer must be the whole
  // bound's, the bound itself under `need`, and no lower than `need` else. Round W-3's basin, the ramp to P-1, the
  // bridges' decks and off the chunks (no bound), on the city's floor for cars and with someone lying on it.
  it("asked against a height (`need`), answers as its whole bound does: the bound itself under it, nothing under it else", () => {
    const field = new WorldStreamer(new IdAllocator()).ground;
    const next = stream(1270);
    const w = W3_BASIN_WATER;
    const decks = [...GROUND_DECKS.values()].flat().slice(0, 6);
    const boxes = [
      ...boxesIn(next, 12, w.minX - 2, w.minZ - 2, w.maxX + 2, w.maxZ + 2, 5),
      ...boxesIn(next, 6, P1_RAMP.minX - 1, P1_RAMP.top - 2, P1_RAMP.maxX + 1, P1_RAMP.foot + 1, 5),
      ...decks.flatMap((d) => boxesIn(next, 1, d.box.minX - 1, d.box.minZ - 1, d.box.maxX + 1, d.box.maxZ + 1, 5)),
      { x: 480, z: 200, w: 2, d: 3 },
      { x: 458, z: 158, w: 4, d: 4 },
    ];
    const floor = driveGround(field);
    // And a small world whose bound the first chunk's terrain does not give whole: a second chunk overlapping it,
    // 0.4 m higher, a deck 1.5 m over both, and the world's edge (no bound past it).
    const low = gridOf(0, 0, 1, 13, 11, () => 0);
    const high = gridOf(8, 0, 1, 13, 11, () => 0.4);
    const deck = deckOf([3, 2, 7, 2, 7, 4, 3, 4], [3, 3, 7, 3], 1.5, 1.5);
    const small = new GroundField([
      { bounds: { minX: 0, maxX: 12, minZ: 0, maxZ: 10 }, terrain: low, decks: [deck] },
      { bounds: { minX: 8, maxX: 20, minZ: 0, maxZ: 10 }, terrain: high },
    ]);
    const smallBoxes = [...boxesIn(next, 30, -1, -1, 19, 9, 4), { x: 9, z: 1, w: 2, d: 2 }, { x: 4, z: 2.5, w: 1, d: 1 }, { x: 18.5, z: 8.5, w: 3, d: 3 }];
    const asBound: CarGround = { heightAt: (x, z, from) => small.heightAt(x, z, from), highestIn: (x0, z0, x1, z1, from, need) => small.bound.highestIn(x0, z0, x1, z1, from, need) };
    const wrong: string[] = [];
    for (const [g, among] of [
      [floor, boxes],
      [bumpyGround(floor, [lying(w.minX + 1, w.minZ + 1, 3, 2)]), boxes],
      [asBound, smallBoxes],
      [driveGround(small), smallBoxes],
    ] as const) {
      for (const b of among) {
        for (const from of fromsOf(g, b)) {
          const box = [b.x, b.z, b.x + b.w, b.z + b.d] as const;
          const bound = g.highestIn!(...box, from);
          for (const need of [-Infinity, bound - 1, bound - 0.3, bound - 0.05, bound - 1e-9, bound, bound + 1e-9, bound + 1, Infinity, g.heightAt(b.x, b.z)]) {
            const asked = g.highestIn!(...box, from, need);
            if (bound < need ? asked !== bound : !(asked >= need)) wrong.push(`box ${box.map((v) => v.toFixed(2)).join(",")} from ${from}: ${asked} for ${need}, the bound ${bound}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
