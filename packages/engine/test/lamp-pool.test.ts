import { describe, expect, it } from "vitest";
import { WORLD_STREET_PROPS, groundY, surfaceY } from "@seki/sim";
import { MeshSink } from "../src/renderer/mesh-sink";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { POOL_GRADE, POOL_LIFT, POOL_SLACK, type PoolSheet, PoolSheets, levelAt, poolSheet } from "../src/renderer/mapcity/lamp-pool";
import { HALO_KIND, planHalo, planHalos, toWorld } from "../src/renderer/mapcity/prop-batch";
import { propModel } from "../src/renderer/mapcity/prop-models";

/** G-2101: a lamp's pool lies on the ground, whatever its slope: level, it was cut off in a straight line where a street climbed through it. */

const SIZE = 8;
const FOOT = 10;
/** The sheet over ground that lies `rise(x)` m over the lamp's foot, 8 m each way round the origin. */
const over = (rise: (x: number, z: number) => number): PoolSheet => poolSheet(0, 0, SIZE, FOOT, (x, z) => FOOT + rise(x, z));
/** The sheet's heights over the lamp's foot along its first row, from -8 m to 8 m. */
const row = (s: PoolSheet): number[] => s.heights.slice(0, s.cells + 1).map((y) => y - FOOT);
const near = (ys: readonly number[]) => ys.map((y) => expect.closeTo(y, 6));

/** Places within a triangle, as the shares of its corners. */
const PLACES = Array.from({ length: 81 }, (_, n) => [Math.floor(n / 9) / 8, (n % 9) / 8]).filter(([a, b]) => a! + b! <= 1).map(([a, b]) => [a!, b!, 1 - a! - b!] as const);

/** The pools' triangles of a sink as drawn: their corners' place on the ground and height, and how far off the pool's middle each is (1 its rim). */
const poolTriangles = (sink: MeshSink) => {
  const at = (v: number) => {
    const [size, u, w] = [sink.uvs2[v * 2]!, sink.uvs[v * 2]!, sink.uvs[v * 2 + 1]!];
    return { x: sink.positions[v * 3]! + u * size, y: sink.positions[v * 3 + 1]!, z: sink.positions[v * 3 + 2]! + w * size, u, w };
  };
  return Array.from({ length: sink.indices.length / 3 }, (_, t) => sink.indices.slice(t * 3, t * 3 + 3))
    .filter(([v]) => sink.uvs2[v! * 2 + 1] === HALO_KIND.pool)
    .map((t) => t.map(at));
};

describe("a lamp's pool on the ground (G-2101)", () => {
  it.each([
    ["level ground", () => 0, [0, 0]],
    ["an even slope", (x: number) => 0.1 * x, [-0.8, 0.8]],
  ])("stays one square over %s", (_, rise, ends) => {
    const s = over(rise);
    expect(s.cells).toBe(1);
    expect(row(s)).toEqual(near(ends.map((y) => y + POOL_LIFT)));
  });

  it("over level ground is the pool of ground that is not known", () => {
    expect(over(() => 0)).toEqual(levelAt(0, 0, SIZE, FOOT));
    expect(poolSheet(0, 0, SIZE, FOOT, () => null)).toEqual(levelAt(0, 0, SIZE, FOOT));
  });

  // A dip or a ridge along the middle: one square lies off its bottom by as much as it is deep.
  it.each([
    [0.055, 1],
    [0.065, 2],
    [-0.055, 1],
    [-0.065, 2],
  ])("is cut finer where one square would lie more than POOL_SLACK off the ground: %f m deep, %i cells", (deep, cells) => {
    expect(POOL_SLACK).toBe(0.06);
    expect(over((x) => (deep * Math.abs(x)) / SIZE).cells).toBe(cells);
  });

  // The ground read a metre apart: a step half a metre off the middle, up or down.
  it.each([
    [1.4, 1.4],
    [1.6, 0],
  ])("goes up a bank and its stairs, but level into a wall steeper than POOL_GRADE: %f m, its far side at %f m", (high, to) => {
    expect(POOL_GRADE).toBe(1.5);
    // A ridge straight out from the lamp, a step wide: the way to it is one step, a metre long.
    const s = over((x, z) => (x > 0.5 && Math.abs(z) < 0.5 ? high : 0));
    expect(s.heights[Math.floor(s.cells / 2) * (s.cells + 1) + s.cells]! - FOOT).toBeCloseTo(to + POOL_LIFT, 6);
  });

  it.each([
    [-1, -1],
    [-5, 0],
  ])("goes down a bank, but level out over a ledge: %f m, its far side at %f m", (low, to) => {
    expect(row(over((x) => (x > 0.5 ? low : 0))).at(-1)).toBeCloseTo(to + POOL_LIFT, 6);
  });

  // The lamp's arm holds its light off its foot, over ground lying otherwise.
  it.each([
    [3.7, 3.7],
    [3.8, 0],
  ])("starts on the ground under the light where a road lamp's arm reaches at that grade: %f m, at %f m", (off, to) => {
    expect(row(over(() => off))).toEqual(near([to, to].map((y) => y + POOL_LIFT)));
  });

  it("is lifted over ground that comes up inside a cell", () => {
    // A low hump at 1 m, between the corners at 0 and 2 m.
    expect(row(over((x) => (Math.abs(x - 1) < 0.5 ? 0.3 : 0))).slice(3, 7)).toEqual(near([0, 0.3, 0.3, 0].map((y) => y + POOL_LIFT)));
  });

  it("keeps a lamp's sheet from one build to the next, but not one over ground still to come", () => {
    let reads = 0;
    let held = false;
    const sheets = new PoolSheets((x) => (reads++, held || x < 1 ? FOOT : null));
    const build = () => {
      const before = reads;
      sheets.of(0, 0, SIZE, FOOT);
      sheets.built();
      return reads > before;
    };
    expect([build(), build()]).toEqual([true, true]);
    held = true;
    expect([build(), build(), build()]).toEqual([true, false, false]);
    sheets.built();
    expect(build()).toBe(true);
  });

  it("draws the sheet's cells that reach into the circle, each where it lies on the ground", () => {
    const sink = new MeshSink();
    planHalo(sink, { x: 3, y: 18, z: -5 }, "#ffffff", 2, { size: SIZE, sheet: over((x) => (x > 1.5 ? 0.3 : 0)) });
    const drawn = poolTriangles(sink);
    // Of 64 cells the one at each corner lies wholly past the rim.
    expect(drawn).toHaveLength(2 * (64 - 4));
    for (const t of drawn) for (const c of t) expect(c.y).toBeCloseTo(FOOT + POOL_LIFT + (c.x - 3 > 1.5 ? 0.3 : 0), 6);
  });

  it("lies on a bridge's deck for the lamp on it and on the terrain for the one under it", () => {
    const e = new MapEntries();
    e.terrains.set(1, { grid: { originX: -20, originZ: -20, cell: 20, cols: 3, rows: 3, heights: Array.from({ length: 9 }, () => 1) }, open: undefined, bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, mesh: null });
    const ring = [{ x: -4, z: -4 }, { x: 4, z: -4 }, { x: 4, z: 4 }, { x: -4, z: 4 }];
    e.addGround(2, { surface: "road", ring, y: 0, bounds: { minX: -4, maxX: 4, minZ: -4, maxZ: 4 }, cell: "", deck: { a: { x: -4, y: 7, z: 0 }, b: { x: 4, y: 7, z: 0 } } } as never);
    expect([e.poolGround(0, 0, 7), e.poolGround(0, 0, 1), e.poolGround(9, 0, 7), e.poolGround(90, 0, 7)]).toEqual([7, 1, 1, null]);
  });

  it("is nowhere cut by the ground on Wodopojna, as the level ones were", () => {
    const lamps = Object.values(WORLD_STREET_PROPS).flatMap((items) => toWorld(items.filter((i) => i.prop.startsWith("lamp-") && Math.hypot(i.x - 466, i.z - 232) < 70), { x: 0, y: 0, z: 0 }));
    const cut = (sheetOf: typeof levelAt): number =>
      lamps.filter((p) => {
        const sink = new MeshSink();
        planHalos(sink, p, propModel(p.prop, p.shape).lights, sheetOf);
        // Its light seen where the drawn ground lies over it, looked for at 45 places of each triangle.
        return poolTriangles(sink).some(([a, b, c]) => PLACES.some(([p, q, r]) => {
          const mix = (k: "x" | "y" | "z" | "u" | "w") => a![k] * p + b![k] * q + c![k] * r;
          return Math.hypot(mix("u"), mix("w")) < 0.8 && surfaceY(mix("x"), mix("z")) > mix("y");
        }));
      }).length;
    expect(lamps.length).toBeGreaterThan(5);
    expect(cut(levelAt)).toBeGreaterThan(3);
    expect(cut((x, z, size, foot) => poolSheet(x, z, size, foot, groundY))).toBe(0);
  });
});
