import { leafAlpha } from "../../npr/leaf-light";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { blob, norm, paint, tube, v3 } from "./prop-kit";
import { face, vertex } from "./sink-ops";
import { CLUSTER, FAR_LEAVES, type LeafDensity, crownSway, fit, hash, leaf, shade } from "./tree-plan";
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

/** Sides of a branch by its radius at the foot (m): the bole round, a twig a square. */
const sidesOf = (r: number): number => (r > 0.16 ? 8 : r > 0.07 ? 5 : 4);

const minus = (a: Vec, b: Vec): Vec => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec, b: Vec): Vec => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

/**
 * Each branch one skin: a ring at every node, across the middle of the bend there, shared by the lengths on either
 * side of it, and turned as little as it can be from the last (parallel transport). As a tube to each length the bends
 * of the boles stood open 2 to 5 cm at eye height, and one saw the ground through them.
 */
export const wood = (sink: MeshSink, branches: readonly (readonly number[])[]): void => {
  for (const b of branches) {
    const nodes = Array.from({ length: b.length / 4 }, (_, i) => ({ at: v3(b[4 * i]! / 100, b[4 * i + 1]! / 100, b[4 * i + 2]! / 100), r: b[4 * i + 3]! / 1000 }));
    const sides = sidesOf(nodes[0]!.r);
    const ways = nodes.slice(1).map((n, i) => norm(minus(n.at, nodes[i]!.at)));
    let u = cross(ways[0]!, Math.abs(ways[0]!.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0));
    let last: { readonly ring: readonly number[]; readonly outs: readonly Vec[] } | null = null;
    nodes.forEach(({ at, r }, i) => {
      const [before, after] = [ways[Math.max(0, i - 1)]!, ways[Math.min(ways.length - 1, i)]!];
      const axis = norm(v3(before.x + after.x, before.y + after.y, before.z + after.z));
      const off = dot(u, axis);
      u = norm(v3(u.x - axis.x * off, u.y - axis.y * off, u.z - axis.z * off));
      const w = cross(axis, u);
      const outs = Array.from({ length: sides }, (_, k) => {
        const [c, s] = [Math.cos((k / sides) * Math.PI * 2), Math.sin((k / sides) * Math.PI * 2)];
        return v3(u.x * c + w.x * s, u.y * c + w.y * s, u.z * c + w.z * s);
      });
      const ring = outs.map((o) => vertex(sink, v3(at.x + o.x * r, at.y + o.y * r, at.z + o.z * r), o, BARK));
      if (last)
        for (let k = 0; k < sides; k++) {
          const j = (k + 1) % sides;
          const [p, q] = [last.outs[k]!, last.outs[j]!];
          const n = v3(p.x + q.x, p.y + q.y, p.z + q.z);
          face(sink, last.ring[k]!, last.ring[j]!, ring[j]!, n);
          face(sink, last.ring[k]!, ring[j]!, ring[k]!, n);
        }
      last = { ring, outs };
    });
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
      leaf(sink, p, out, density.leaf * (0.8 + 0.45 * hash(ci, k, 5, 17)), [red, g, b, density.lit ? leafAlpha(0.5 * depth + 0.5 * hash(ci, k, 6, 18)) : solid], density.form, crownSway(density, depth, crown.y));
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

/** A far tree's dark insides: how many lumps its crown is made of, how far past their clumps they go (m) and their shade. */
const FAR_LUMPS = 6;
const LUMP = { reach: 0.8, over: 0.38, shade: 0.8 };
/** How deep two lumps stand in each other (m), a margin: apart, as they were, the sky showed between a crown's parts from some sides. */
const LUMPS_IN = 0.35;
/** Cards on them at most. */
const FAR_CARDS = 44;

interface Lump {
  readonly mid: Vec;
  readonly half: Vec;
}
/** How far the drawn lump reaches from its middle along `d` (one long): its few flats lie inside the ball. */
const lumpTo = ({ half }: Lump, d: Vec): number => 0.8 / Math.hypot(d.x / half.x, d.y / half.y, d.z / half.z);

/** A clump that no lump holds, drawn in to the surface of the nearest: its card stood in the sky. */
const onLumps = (p: Vec, lumps: readonly Lump[]): Vec => {
  const out = ({ mid, half }: Lump): number => Math.hypot((p.x - mid.x) / half.x, (p.y - mid.y) / half.y, (p.z - mid.z) / half.z);
  const by = lumps.reduce((best, l) => (out(l) < out(best) ? l : best));
  const k = Math.min(1, 0.85 / out(by));
  return v3(by.mid.x + (p.x - by.mid.x) * k, by.mid.y + (p.y - by.mid.y) * k, by.mid.z + (p.z - by.mid.z) * k);
};

/** The lumps in one piece, the one nearest to the `fork` first: each stretched to the nearest of those before it, its outer side where it was. */
const joinLumps = (lumps: readonly Lump[], fork: Vec): Lump[] => {
  const apart = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const left = [...lumps].sort((a, b) => apart(a.mid, fork) - apart(b.mid, fork));
  const joined = [left.shift()!];
  while (left.length) {
    // The pair with the least room between them.
    let best = { i: 0, gap: Infinity, d: v3(0, 0, 0) };
    left.forEach((l, i) =>
      joined.forEach((j) => {
        const far = apart(l.mid, j.mid);
        const d = v3((j.mid.x - l.mid.x) / far, (j.mid.y - l.mid.y) / far, (j.mid.z - l.mid.z) / far);
        const gap = far - lumpTo(l, d) - lumpTo(j, d);
        if (gap < best.gap) best = { i, gap, d };
      }),
    );
    const { mid, half } = left.splice(best.i, 1)[0]!;
    const by = Math.max(0, best.gap + LUMPS_IN) / 2;
    const { d } = best;
    joined.push({ mid: v3(mid.x + d.x * by, mid.y + d.y * by, mid.z + d.z * by), half: v3(half.x + Math.abs(d.x) * by, half.y + Math.abs(d.y) * by, half.z + Math.abs(d.z) * by) });
  }
  return joined;
};

/**
 * The same tree from afar, some 220 triangles: a bare bole, the crown in a few dark lumps where its clumps gather, and one big card
 * on each of a part of the clumps. So the crown keeps the tree's own gaps and lean and a ragged outline, where the far tree of old
 * (`farTree`) is a smooth ball. The lumps and the bole are one piece: apart, a bough hung in the sky.
 */
export const farGrownTree = (sink: MeshSink, species: number, which: number, h: number, greens: readonly string[]): void => {
  const { branches, clumps } = TREE_SHAPES[species]![which % GROWN_TREES]!;
  const start = sink.vertexCount;
  const [bole, places, colours] = [branches[0]!, placesOf(clumps), greens.map((g) => paint(g))];
  const apart = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const middle = (of: readonly Vec[]): Vec => of.reduce((s, c) => v3(s.x + c.x / of.length, s.y + c.y / of.length, s.z + c.z / of.length), v3(0, 0, 0));
  // The bole as it stands up to the crown, then a stick into the middle of it.
  const under = Math.min(...places.map((p) => p.y));
  const knots = Array.from({ length: bole.length / 4 }, (_, i) => v3(bole[4 * i]! / 100, bole[4 * i + 1]! / 100, bole[4 * i + 2]! / 100));
  const fork = knots.find((k) => k.y > under) ?? knots.at(-1)!;
  const r = bole[3]! / 1000;
  tube(sink, knots[0]!, fork, r, BARK, 4, r * 0.7);
  // The lumps' seeds each the clump furthest from those before it, every clump to its nearest seed.
  const seeds = [places[0]!];
  while (seeds.length < FAR_LUMPS) seeds.push(places.reduce((best, p) => (Math.min(...seeds.map((s) => apart(s, p))) > Math.min(...seeds.map((s) => apart(s, best))) ? p : best)));
  const nearest = (p: Vec): number => seeds.reduce((best, s, i) => (apart(s, p) < apart(seeds[best]!, p) ? i : best), 0);
  const lumps = seeds.map((_, i): Lump => {
    const own = places.filter((p) => nearest(p) === i);
    const mid = middle(own);
    const half = (k: "x" | "y" | "z"): number => LUMP.over + LUMP.reach * Math.max(...own.map((p) => Math.abs(p[k] - mid[k])));
    return { mid, half: v3(half("x"), half("y"), half("z")) };
  });
  const joined = joinLumps(lumps, fork);
  tube(sink, fork, joined[0]!.mid, r * 0.7, BARK, 4, r * 0.3);
  joined.forEach(({ mid, half }, i) => blob(sink, mid, half.x, half.y, half.z, shade(colours[i % colours.length]!, LUMP.shade), 5, 3));
  const step = Math.max(1, places.length / FAR_CARDS);
  leaves(sink, Array.from({ length: Math.min(FAR_CARDS, places.length) }, (_, i) => onLumps(places[Math.floor(i * step)]!, joined)), colours, FAR_LEAVES);
  fit(sink, start, species, h);
};
