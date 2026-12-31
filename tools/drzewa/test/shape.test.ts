import { describe, expect, it } from "vitest";
import { readParts } from "../src/glb.ts";
import { type Node, clumpsOf, shapeOf } from "../src/shape.ts";
import { tableText } from "../src/table.ts";

/** A tube from `a` to `b`, thinner at `b`, as points and triangles. */
const tube = (a: readonly number[], b: readonly number[], ra: number, rb: number, rings = 9, sides = 6): { points: number[][]; triangles: number[][] } => {
  const d = [0, 1, 2].map((k) => b[k]! - a[k]!);
  const l = Math.hypot(...d);
  const u = Math.abs(d[1]!) / l > 0.9 ? [1, 0, 0] : [-d[2]! / Math.hypot(d[0]!, d[2]!), 0, d[0]! / Math.hypot(d[0]!, d[2]!)];
  const w = [d[1]! * u[2]! - d[2]! * u[1]!, d[2]! * u[0]! - d[0]! * u[2]!, d[0]! * u[1]! - d[1]! * u[0]!].map((n) => n / l);
  const points = Array.from({ length: rings * sides }, (_, i) => {
    const t = Math.floor(i / sides) / (rings - 1);
    const turn = ((i % sides) / sides) * Math.PI * 2;
    return [0, 1, 2].map((k) => a[k]! + d[k]! * t + (u[k]! * Math.cos(turn) + w[k]! * Math.sin(turn)) * (ra + (rb - ra) * t));
  });
  const triangles = Array.from({ length: (rings - 1) * sides }, (_, i) => {
    const j = i % sides === sides - 1 ? i + 1 - sides : i + 1;
    return [[i, j, i + sides], [j, j + sides, i + sides]];
  }).flat();
  return { points, triangles };
};

/** A model of the parts, as the page exports it: one mesh a material. */
const glb = (parts: Readonly<Record<string, { points: number[][]; triangles: number[][] }>>): Buffer => {
  const names = Object.keys(parts);
  const bin: Buffer[] = [];
  const views: { byteOffset: number }[] = [];
  const accessors: object[] = [];
  const put = (data: Buffer, componentType: number, count: number): number => {
    views.push({ byteOffset: bin.reduce((s, b) => s + b.length, 0) });
    bin.push(data);
    return accessors.push({ bufferView: views.length - 1, componentType, count }) - 1;
  };
  const meshes = names.map((n, material) => {
    const { points, triangles } = parts[n]!;
    const POSITION = put(Buffer.from(new Float32Array(points.flat()).buffer), 5126, points.length);
    return { primitives: [{ attributes: { POSITION }, indices: put(Buffer.from(new Uint32Array(triangles.flat()).buffer), 5125, triangles.length * 3), material }] };
  });
  const json = Buffer.from(JSON.stringify({ accessors, bufferViews: views, materials: names.map((name) => ({ name })), meshes }));
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(json.length, 12);
  return Buffer.concat([head, json, Buffer.alloc(8), ...bin]);
};

const merge = (tubes: readonly { points: number[][]; triangles: number[][] }[]): { points: number[][]; triangles: number[][] } =>
  tubes.reduce((s, t) => ({ points: [...s.points, ...t.points], triangles: [...s.triangles, ...t.triangles.map((x) => x.map((i) => i + s.points.length))] }), { points: [], triangles: [] });

/** Leaf triangles round the places given. */
const leaves = (at: readonly (readonly number[])[]): { points: number[][]; triangles: number[][] } => ({
  points: at.flatMap(([x, y, z]) => [[x!, y!, z!], [x! + 0.1, y!, z!], [x!, y! + 0.1, z!]]),
  triangles: at.map((_, i) => [3 * i, 3 * i + 1, 3 * i + 2]),
});

const LEAVES = [[6, 14, 0], [-5, 12, 1], [0, 20, 0], [0.5, 19, -3], [3, 15, 4]] as const;
/** A bole of 16 m, a bough whose tube runs from its tip to its foot, a twig off the bough, a root and a loose piece far off. */
const model = (): Buffer =>
  glb({
    trunk_static: merge([
      tube([2, 0, 1], [2, 16, 1], 0.5, 0.2),
      tube([7, 14, 1], [2.3, 9, 1], 0.05, 0.18),
      tube([5, 11.9, 1.1], [5, 13, 4], 0.05, 0.03),
      tube([2, 0.1, 1], [4, 0, 1], 0.3, 0.1),
      tube([12, 18, 9], [13, 19, 9], 0.1, 0.08),
    ]),
    canopy_spray: leaves(LEAVES),
  });
const SIZE = { top: 10, crown: 4, reach: 3, trunk: 0.25 };

describe("a model into a tree's shape", () => {
  const shape = shapeOf(readParts(model()), SIZE, { branches: 9, clumps: 5 });
  const [trunk, bough, twig] = shape.branches as [readonly Node[], readonly Node[], readonly Node[]];

  it("reads a branch as its middle line, the bole first, its foot at the origin under the ground", () => {
    expect(trunk[0]!.slice(0, 3)).toEqual([0, -0.3, 0]);
    for (const [x, , z] of trunk) expect(Math.hypot(x, z)).toBeLessThan(0.05);
    expect(trunk[trunk.length - 1]![1]).toBeCloseTo(4 + ((16 - 12.03) / 8) * 6, 0);
  });

  it("gives the bole the species' thickness, thinning upwards", () => {
    expect(trunk[1]![3]).toBeGreaterThan(0.2);
    for (const n of trunk) expect(n[3]).toBeLessThanOrEqual(0.25 * 1.05);
    for (const b of shape.branches) for (let i = 1; i < b.length; i++) expect(b[i]![3]).toBeLessThanOrEqual(b[i - 1]![3]);
  });

  it("turns a branch with its foot to the one it grows from and joins it there", () => {
    expect(Math.hypot(bough[0]![0], bough[0]![2])).toBeLessThan(0.05);
    expect(bough[bough.length - 1]![1]).toBeGreaterThan(bough[0]![1] + 1.5);
    const gap = Math.min(...Array.from({ length: 200 }, (_, i) => {
      const s = (i / 199) * (bough.length - 1);
      const [a, b] = [bough[Math.floor(s)]!, bough[Math.ceil(s)]!];
      return Math.hypot(...[0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * (s % 1) - twig[0]![k]!));
    }));
    expect(gap).toBeLessThan(0.05);
  });

  it("leaves out the roots and what hangs in the air", () => {
    expect(shape.branches).toHaveLength(3);
  });

  it("puts the leaves' clumps between the species' crown foot and top, within its reach", () => {
    expect(Math.min(...shape.clumps.map((c) => c[1]))).toBeCloseTo(4, 5);
    expect(Math.max(...shape.clumps.map((c) => c[1]))).toBeCloseTo(10, 1);
    expect(Math.max(...shape.clumps.map((c) => Math.hypot(c[0], c[2])))).toBeCloseTo(3, 1);
  });

  it("keeps the thickest branches when there are more than it may", () => {
    expect(shapeOf(readParts(model()), SIZE, { branches: 2, clumps: 5 }).branches).toEqual([trunk, bough]);
  });

  it("says what is missing in a model without leaves, and refuses another file", () => {
    expect(() => shapeOf(readParts(glb({ trunk_static: tube([0, 0, 0], [0, 5, 0], 0.2, 0.1) })), SIZE, { branches: 2, clumps: 2 })).toThrow("trunk_static");
    expect(() => readParts(Buffer.from("this is no model at all"))).toThrow("GLB");
  });
});

describe("the clumps and the table", () => {
  it("finds the middles of the leaves' groups", () => {
    const groups = [[0, 0, 0], [5, 0, 0], [0, 7, 0]] as const;
    const points = groups.flatMap(([x, y, z]) => [[x - 0.2, y, z], [x + 0.2, y, z], [x, y, z + 0.2], [x, y, z - 0.2]] as [number, number, number][]);
    const found = clumpsOf(points, 3).map((c) => c.map((n) => Math.round(n)).join()).sort();
    expect(found).toEqual(["0,0,0", "0,7,0", "5,0,0"]);
  });

  it("writes centimetres and millimetres, no minus zero", () => {
    const text = tableText([[{ branches: [[[0, -0.3, -0.001, 0.25], [0.126, 2, 0, 0.2]]], clumps: [[1, 2.345, -3]] }]]);
    expect(text).toContain("branches: [[0,-30,0,250,13,200,0,200]]");
    expect(text).toContain("clumps: [100,235,-300]");
  });
});
