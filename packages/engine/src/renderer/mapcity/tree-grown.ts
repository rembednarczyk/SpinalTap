import { leafAlpha } from "../../npr/leaf-light";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { norm, paint, tube, v3 } from "./prop-kit";
import { CLUSTER, type LeafDensity, fit, hash, leaf, shade } from "./tree-plan";
import { TREE_SHAPES } from "./flora-shapes.generated";

/*
 * Trees grown by our generator (`pnpm flora`, ADR-0143 P3g): the branches and the places of the
 * leaves come from a model grown elsewhere (`flora-shapes.generated.ts`, three trees a species), the
 * bark, the leaf cards and the greens are the game's own (`tree-plan.ts`). A crown so shaped has
 * gaps between its boughs and a lean of its own, where the leafy tree of 20.11 fills its species'
 * ellipsoids evenly. The size stays the species' (`fit`): the importer clears the walls by it (G-422).
 */

/** How many trees each species has. */
export const GROWN_TREES = 3;

const BARK = paint("#4a3a2f");

/** Sides of a branch's tube by its radius (m): the bole round, a twig a square. */
const sidesOf = (r: number): number => (r > 0.16 ? 8 : r > 0.07 ? 5 : 4);

export const wood = (sink: MeshSink, branches: readonly (readonly number[])[]): void => {
  for (const b of branches)
    for (let i = 4; i < b.length; i += 4) {
      const [from, to] = [i - 4, i].map((o) => ({ at: v3(b[o]! / 100, b[o + 1]! / 100, b[o + 2]! / 100), r: b[o + 3]! / 1000 })) as [{ at: Vec; r: number }, { at: Vec; r: number }];
      tube(sink, from.at, to.at, from.r, BARK, sidesOf(from.r), to.r);
    }
};

/** The leaves round every clump, darker under it and deep in the crown, their normals half the clump's, half the crown's: the light and the ink read the boughs. `lift` turns them up, to the sky. */
export const leaves = (sink: MeshSink, clumps: readonly Vec[], greens: readonly Rgba[], density: LeafDensity, cluster = CLUSTER, lift = 0.15): void => {
  const mid = clumps.reduce((s, c) => v3(s.x + c.x / clumps.length, s.y + c.y / clumps.length, s.z + c.z / clumps.length), v3(0, 0, 0));
  const far = Math.max(...clumps.map((c) => Math.hypot(c.x - mid.x, c.y - mid.y, c.z - mid.z))) + cluster;
  clumps.forEach((c, ci) => {
    const green = greens[Math.floor(hash(ci, 1, 2, 19) * greens.length)]!;
    for (let k = 0; k < density.perCluster; k++) {
      const d = norm(v3(hash(ci, k, 1, 13) - 0.5, hash(ci, k, 2, 14) - 0.5, hash(ci, k, 3, 15) - 0.5));
      const r = Math.cbrt(hash(ci, k, 4, 16));
      const p = v3(c.x + d.x * cluster * r, c.y + d.y * cluster * r * 0.75, c.z + d.z * cluster * r);
      const crown = v3((p.x - mid.x) / far, (p.y - mid.y) / far, (p.z - mid.z) / far);
      const depth = Math.min(1, Math.hypot(crown.x, crown.y, crown.z) * 1.15);
      const out = norm(v3(crown.x + d.x * r * 0.5, crown.y + d.y * r * 0.5 + lift, crown.z + d.z * r * 0.5));
      const light = (0.68 + 0.3 * depth) * (1 + 0.16 * d.y * r) * (out.y > 0.5 ? 1.12 : 1);
      const [red, g, b, solid] = shade(green, light);
      leaf(sink, p, out, density.leaf * (0.8 + 0.45 * hash(ci, k, 5, 17)), [red, g, b, density.lit ? leafAlpha(0.5 * depth + 0.5 * hash(ci, k, 6, 18)) : solid], density.form);
    }
  });
};

/** A table's row of places, in metres. */
export const placesOf = (row: readonly number[]): Vec[] => Array.from({ length: row.length / 3 }, (_, i) => v3(row[3 * i]! / 100, row[3 * i + 1]! / 100, row[3 * i + 2]! / 100));

/** Tree `which` of a species into `sink`, its trunk `h` high to the crown, in `greens`. */
export const grownTree = (sink: MeshSink, species: number, which: number, h: number, greens: readonly string[], density: LeafDensity): void => {
  const { branches, clumps } = TREE_SHAPES[species]![which % GROWN_TREES]!;
  const start = sink.vertexCount;
  wood(sink, branches);
  leaves(sink, placesOf(clumps), greens.map((g) => paint(g)), density);
  fit(sink, start, species, h);
};
