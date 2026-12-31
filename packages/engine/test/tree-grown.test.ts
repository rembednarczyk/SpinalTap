import { GROWN_LEAVES, shaped } from "../src/renderer/mapcity/tree-plan";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { TREE_CROWN, TREE_KIND, TREE_SPECIES, TREE_TOP } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MeshSink as Sink, hexColor } from "../src/renderer/mesh-sink";
import { midTree } from "../src/renderer/mapcity/detail-tiles";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { farGrownOf, tree } from "../src/renderer/mapcity/prop-green";
import { buildFar, newBlock } from "../src/renderer/mapcity/prop-block";
import { PropPoles } from "../src/renderer/mapcity/prop-poles";
import { farModel, nearModel } from "../src/renderer/mapcity/prop-models";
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

describe("the generator's trees from afar", () => {
  /** The cells of a 0.4 m grid a model covers seen along z, with the brightness of what is on top. */
  const seen = (s: MeshSink): Map<string, number> => {
    const cells = new Map<string, readonly [number, number]>();
    const p = (i: number, k: number): number => s.positions[s.indices[i]! * 3 + k]!;
    for (let t = 0; t < s.indices.length; t += 3) {
      const [xs, ys] = [[p(t, 0), p(t + 1, 0), p(t + 2, 0)], [p(t, 1), p(t + 1, 1), p(t + 2, 1)]];
      const area = (xs[1]! - xs[0]!) * (ys[2]! - ys[0]!) - (xs[2]! - xs[0]!) * (ys[1]! - ys[0]!);
      if (Math.abs(area) < 1e-9) continue;
      for (let i = Math.ceil(Math.min(...xs) / 0.4); i <= Math.max(...xs) / 0.4; i++)
        for (let j = Math.ceil(Math.min(...ys) / 0.4); j <= Math.max(...ys) / 0.4; j++) {
          const [x, y] = [i * 0.4, j * 0.4];
          const u = ((xs[1]! - x) * (ys[2]! - y) - (xs[2]! - x) * (ys[1]! - y)) / area;
          const v = ((xs[2]! - x) * (ys[0]! - y) - (xs[0]! - x) * (ys[2]! - y)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = u * p(t, 2) + v * p(t + 1, 2) + (1 - u - v) * p(t + 2, 2);
          const c = s.indices[t]! * 4;
          if (z > (cells.get(`${i},${j}`)?.[0] ?? -Infinity)) cells.set(`${i},${j}`, [z, s.colors[c]! + s.colors[c + 1]! + s.colors[c + 2]!]);
        }
    }
    return new Map([...cells].map(([k, [, b]]) => [k, b]));
  };

  it.each(models)("species $species, tree $which: the outline, the size and the green of the nearer one, in a couple of hundred triangles", ({ species, shape }) => {
    const far = farGrownOf(shape)!;
    expect(far.indices.length / 3).toBeLessThan(260);
    expect(farGrownOf(shape)).toBe(far);
    const top = Math.max(...far.positions.filter((_, i) => i % 3 === 1));
    expect(top).toBeCloseTo(TREE_TOP[species]!, 1);
    const [a, b] = [seen(midTree(shape)), seen(far)];
    const both = [...a.keys()].filter((k) => b.has(k)).length;
    const [mean, was] = [b, a].map((m) => [...m.values()].reduce((n, v) => n + v, 0) / m.size) as [number, number];
    // Measured 0.68 to 0.79; the smooth far tree of 20.11 mostly 0.5 to 0.69.
    expect(both / (a.size + b.size - both)).toBeGreaterThan(0.64);
    expect(mean / was).toBeGreaterThan(0.75);
    expect(mean / was).toBeLessThan(1.25);
  });

  /** The sizes (m2) of the parts of a model's outline seen from `turn`, the largest first; `solid` its wood and lumps alone. */
  const parts = (s: MeshSink, turn: number, solid: boolean): number[] => {
    const CELL = 0.05;
    const W = 400;
    const grid = new Uint8Array(W * W);
    const at = (i: number): [number, number] => {
      const v = 3 * s.indices[i]!;
      return [(s.positions[v]! * Math.cos(turn) + s.positions[v + 2]! * Math.sin(turn)) / CELL + W / 2, s.positions[v + 1]! / CELL + 10];
    };
    for (let t = 0; t < s.indices.length; t += 3) {
      if (solid && s.colors[4 * s.indices[t]! + 3]! < 0.99) continue;
      const [a, b, c] = [at(t), at(t + 1), at(t + 2)];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = Math.ceil(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++)
        for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
          const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area;
          const v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area;
          if (u >= 0 && v >= 0 && u + v <= 1) grid[y * W + x] = 1;
        }
    }
    const sizes: number[] = [];
    for (let k = 0; k < grid.length; k++) {
      if (!grid[k]) continue;
      const open = [k];
      grid[k] = 0;
      let size = 0;
      while (open.length) {
        const n = open.pop()!;
        size++;
        for (const m of [n - 1, n + 1, n - W, n + W, n - W - 1, n - W + 1, n + W - 1, n + W + 1])
          if (grid[m]) {
            grid[m] = 0;
            open.push(m);
          }
      }
      sizes.push(size * CELL * CELL);
    }
    return sizes.sort((a, b) => b - a);
  };
  const turns = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 12);

  it.each(models)("species $species, tree $which: the crown hangs together and on its bole from every side, no bough of it in the sky", ({ species, shape }) => {
    const far = farGrownOf(shape)!;
    for (const turn of turns) {
      expect(parts(far, turn, true), `bryły, ${turn}`).toHaveLength(1);
      // A card at the edge may stand off, as a tuft of the nearer tree does (to 0.33 m2 there).
      expect(parts(far, turn, false)[1] ?? 0, `karty, ${turn}`).toBeLessThan(0.6);
    }
    // The bole reaches the ground, as thick as the near one's.
    const foot = Array.from({ length: far.vertexCount }, (_, i) => far.positions.slice(3 * i, 3 * i + 3)).filter(([, y]) => y! < 0.3);
    expect(foot.length, `pień ${species}`).toBeGreaterThanOrEqual(4);
    // Its cards take the light of the street at night, as the nearer trees' leaves do.
    const lit = Array.from({ length: far.vertexCount }, (_, i) => far.colors[4 * i + 3]!).filter((a) => a > 0.77 && a < 0.85);
    expect(lit.length).toBeGreaterThan(100);
  });

  it("stand in the far blocks in the full look, not on the phones nor without it", () => {
    const vertices = (full: boolean, quality: "high" | "low"): number => {
      const scene = new Scene(new NullEngine());
      const block = { ...newBlock("0:0"), pieces: new Map([[1 as never, toWorld([{ prop: "tree", x: 9, y: 0, z: 9, yaw: 0, variant: 1 }], here, full)]]) };
      buildFar({ scene, materials: new ToonMaterials(scene), quality, poles: new PropPoles(quality) }, block);
      const n = block.far!.getTotalVertices();
      scene.getEngine().dispose();
      return n;
    };
    const plain = vertices(false, "high");
    const shape = toWorld([{ prop: "tree", x: 9, y: 0, z: 9, yaw: 0, variant: 1 }], here, true)[0]!.shape;
    expect(vertices(true, "high") - plain).toBe(farGrownOf(shape)!.vertexCount - farModel("tree", shape)!.vertexCount);
    expect(farGrownOf(shape)!.vertexCount).toBeGreaterThan(farModel("tree", shape)!.vertexCount);
    expect(vertices(true, "low")).toBe(plain);
  });
});

describe("where the generator's trees stand", () => {
  const places = Array.from({ length: 900 }, (_, i) => ({ x: (i % 30) * 7.3 - 100, z: Math.floor(i / 30) * 6.1 - 90 }));
  const shapes = (full: boolean): number[] => places.map(({ x, z }) => toWorld([{ prop: "tree", x, y: 0, z, yaw: 0, variant: 1 }], here, full)[0]!.shape);

  it("in the full look everywhere, the smooth third too, each of its own species", () => {
    const [plain, full] = [shapes(false), shapes(true)];
    places.forEach(({ x, z }, i) => {
      expect(treeStyleOf(plain[i]!)).toBe(treeStyleAt(x, z));
      expect(treeSpeciesOf(full[i]!)).toBe(treeSpeciesOf(plain[i]!));
      if (leafyAt(x, z)) return;
      expect(treeStyleOf(full[i]!)).toBe(grownStyleAt(x, z));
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
