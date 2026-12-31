import { GROWN_LEAVES, shaped } from "../src/renderer/mapcity/tree-plan";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { TREE_CROWN, TREE_KIND, TREE_SPECIES, TREE_TOP } from "@seki/core";
import { describe, expect, it } from "vitest";
import { MeshSink as Sink, hexColor } from "../src/renderer/mesh-sink";
import { midTree } from "../src/renderer/mapcity/detail-tiles";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { tree } from "../src/renderer/mapcity/prop-green";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { GROWN_STYLE, LEAFY_STYLE, grownOf, grownStyleAt, leafyAt, treeSpeciesOf, treeStyleAt, treeStyleOf } from "../src/renderer/mapcity/prop-shapes";
import { GROWN_TREES, wood } from "../src/renderer/mapcity/tree-grown";
import { TREE_SHAPES } from "../src/renderer/mapcity/flora-shapes.generated";

/* Trees of our generator (`pnpm flora`, ADR-0143 P3g, the user's order of 31.12). */

const models = Array.from({ length: TREE_SPECIES * GROWN_TREES }, (_, i) => ({ species: i % TREE_SPECIES, which: Math.floor(i / TREE_SPECIES), shape: i + GROWN_STYLE * TREE_SPECIES }));
const here = { x: 0, y: 0, z: 0 };
const BARK = hexColor("#4a3a2f");

/** The same places of all the vertices; a yes or no, for the difference of two trees takes minutes to print. */
const same = (a: MeshSink, b: MeshSink): boolean => a.positions.join() === b.positions.join();

describe("the generator's trees", () => {
  it("are three a species in the table", () => {
    expect(TREE_SHAPES.map((s) => s.length)).toEqual(Array.from({ length: TREE_SPECIES }, () => GROWN_TREES));
  });

  it.each(models)("species $species, tree $which: as tall and as wide as the importer sizes and clears it", ({ species, shape }) => {
    const p = tree(shape).positions;
    let [top, reach, bole] = [0, 0, 0];
    for (let i = 0; i < p.length; i += 3) {
      const r = Math.hypot(p[i]!, p[i + 2]!);
      top = Math.max(top, p[i + 1]!);
      reach = Math.max(reach, r);
      if (p[i + 1]! < 1) bole = Math.max(bole, r);
    }
    expect(top).toBeCloseTo(TREE_TOP[species]!, 1);
    expect(reach).toBeLessThanOrEqual(TREE_CROWN[species]!);
    expect(reach).toBeGreaterThan(TREE_CROWN[species]! - 0.3);
    // The simulation's trunk (`TREE_GIRTH`) and what a crooked bole leans out of it, 8 cm: nobody walks into the drawn one.
    expect(bole).toBeLessThanOrEqual([0.28, 0.28, 0.28, 0.44, 0.47][species]! + 0.08);
  });

  it.each(models)("species $species, tree $which: costs no more than the leafy tree it stands for, near and far", ({ species, shape }) => {
    expect(nearModel("tree", shape, "high").indices.length).toBeLessThanOrEqual(tree(species).indices.length * 1.05);
    expect(midTree(shape).indices.length).toBeLessThanOrEqual(midTree(species).indices.length * 1.25);
    // What the city bakes is this tree, not the species' old one (its shape is past the kind's `PROP_SHAPES`).
    expect(same(nearModel("tree", shape, "high"), tree(shape, shaped(GROWN_LEAVES, species)))).toBe(true);
    // The phones keep their few hundred triangles.
    expect(same(nearModel("tree", shape, "low"), tree(species + TREE_SPECIES))).toBe(true);
  });

  it.each(models)("species $species, tree $which: no branch hangs in the air", ({ species, which }) => {
    const { branches } = TREE_SHAPES[species]![which]!;
    branches.slice(1).forEach((b, k) => {
      let gap = Infinity;
      for (const o of branches.slice(0, k + 1))
        for (let i = 4; i < o.length; i += 4)
          for (let t = 0; t <= 1; t += 0.05) gap = Math.min(gap, Math.hypot(...[0, 1, 2].map((a) => o[i - 4 + a]! + (o[i + a]! - o[i - 4 + a]!) * t - b[a]!)));
      expect(gap, `gałąź ${k + 1}`).toBeLessThan(15);
    });
  });

  it.each(models)("species $species, tree $which: its branches are whole, no slit at a bend", ({ species, which }) => {
    const { branches } = TREE_SHAPES[species]![which]!;
    const sink = new Sink();
    wood(sink, branches);
    // An edge of one triangle alone is an edge of the skin: those of the two ends of each branch, and no other.
    const edges = new Map<string, number>();
    for (let t = 0; t < sink.indices.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const key = [sink.indices[t + e]!, sink.indices[t + ((e + 1) % 3)]!].sort((a, b) => a - b).join();
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    const rings = branches.map((b) => b.length / 4);
    const open = [...edges.values()].filter((n) => n === 1).length;
    // As many sides as the skin of each branch alone has vertices to a ring.
    const sides = branches.map((b, i) => {
      const one = new Sink();
      wood(one, [b]);
      return one.vertexCount / rings[i]!;
    });
    expect(open).toBe(2 * sides.reduce((a, b) => a + b, 0));
    expect(sink.vertexCount).toBe(sides.reduce((n, s, i) => n + s * rings[i]!, 0));
    expect([...edges.values()].every((n) => n <= 2)).toBe(true);
    // And every triangle looks out of the branch, for its back is not drawn; one twig high in a maple turns back on itself and folds there.
    let folded = 0;
    const at3 = (l: readonly number[], v: number): number[] => l.slice(3 * v, 3 * v + 3);
    for (let t = 0; t < sink.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at3(sink.positions, sink.indices[t + k]!)) as [number[], number[], number[]];
      const [u, v] = [b.map((x, k) => x - a[k]!), c.map((x, k) => x - a[k]!)];
      const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const n = at3(sink.normals, sink.indices[t]!);
      if (cross.reduce((s, x, k) => s + x * n[k]!, 0) >= 0) folded++;
    }
    expect(folded).toBeLessThanOrEqual(species === 1 && which === 0 ? 2 : 0);
  });

  it.each(models)("species $species, tree $which: its wood is as thick as the table says at every node, a bole round", ({ species, which }) => {
    TREE_SHAPES[species]![which]!.branches.forEach((b, k) => {
      const sink = new Sink();
      wood(sink, [b]);
      const nodes = b.length / 4;
      const sides = sink.vertexCount / nodes;
      expect(sides, `gałąź ${k}`).toBe(b[3]! > 160 ? 8 : b[3]! > 70 ? 5 : 4);
      let off = 0;
      for (let v = 0; v < sink.vertexCount; v++) {
        const n = 4 * Math.floor(v / sides);
        off = Math.max(off, Math.abs(Math.hypot(...[0, 1, 2].map((a) => sink.positions[3 * v + a]! - b[n + a]! / 100)) - b[n + 3]! / 1000));
      }
      expect(off, `gałąź ${k}`).toBeLessThan(1e-6);
    });
  });

  it("are unlike each other, and the same every time", () => {
    const heads = models.map(({ shape }) => tree(shape).positions.slice(0, 600).join());
    expect(new Set(heads).size).toBe(models.length);
    expect(tree(models[4]!.shape).positions).toEqual(tree(models[4]!.shape).positions);
  });

  it("wear leaves of many shades, darker inside, on bark of the game's colour", () => {
    const { colors, vertexCount } = tree(models[0]!.shape);
    const greens = Array.from({ length: vertexCount }, (_, i) => colors[4 * i + 1]!).filter((g) => Math.abs(g - BARK[1]!) > 1e-6);
    expect(vertexCount - greens.length).toBeGreaterThan(500);
    expect(new Set(greens.map((g) => g.toFixed(2))).size).toBeGreaterThan(10);
    expect(Math.max(...greens) / Math.min(...greens)).toBeGreaterThan(1.4);
  });
});

describe("where the generator's trees stand", () => {
  const places = Array.from({ length: 900 }, (_, i) => ({ x: (i % 30) * 7.3 - 100, z: Math.floor(i / 30) * 6.1 - 90 }));
  const shapes = (full: boolean): number[] => places.map(({ x, z }) => toWorld([{ prop: "tree", x, y: 0, z, yaw: 0, variant: 1 }], here, full)[0]!.shape);

  it("in the full look for every leafy tree, the original smooth ones where they were, of the same species", () => {
    const [plain, full] = [shapes(false), shapes(true)];
    places.forEach(({ x, z }, i) => {
      expect(treeStyleOf(plain[i]!)).toBe(treeStyleAt(x, z));
      expect(treeSpeciesOf(full[i]!)).toBe(treeSpeciesOf(plain[i]!));
      if (leafyAt(x, z)) return;
      if (treeStyleAt(x, z) === 1) expect(full[i]).toBe(plain[i]);
      else expect(treeStyleOf(full[i]!)).toBe(grownStyleAt(x, z));
    });
  });

  it("each of the three about as often", () => {
    for (let k = 0; k < GROWN_TREES; k++) {
      const share = places.filter(({ x, z }) => grownStyleAt(x, z) === GROWN_STYLE + k).length / places.length;
      expect(share).toBeGreaterThan(0.26);
      expect(share).toBeLessThan(0.41);
    }
  });

  it("are the first of their species by the clinic, and none in the older styles", () => {
    expect(grownOf(TREE_KIND.oak + LEAFY_STYLE * TREE_SPECIES)).toBe(0);
    expect(grownOf(TREE_KIND.oak + (GROWN_STYLE + 2) * TREE_SPECIES)).toBe(2);
    for (const style of [0, 1]) expect(grownOf(TREE_KIND.oak + style * TREE_SPECIES)).toBeNull();
  });
});
