import { type BarrierLayout, BARRIER_THICKNESS, TREE_CROWN } from "@seki/core";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { MeshSink as Sink } from "../mesh-sink";
import { HEDGE_SHAPES, LITTER_SHAPES, SHRUB_SHAPES } from "./flora-shapes.generated";
import { SMALL_LEAF, TREE_LEAVES, formedLeaf } from "./leaf-forms";
import type { WorldProp } from "./prop-batch";
import { blob, norm, paint, v3 } from "./prop-kit";
import { grownOf, treeSpeciesOf } from "./prop-shapes";
import { leaves, placesOf, wood } from "./tree-grown";
import { type LeafDensity, hash, leaf, shade } from "./tree-plan";

/*
 * The generator's lower green (`pnpm flora`, ADR-0143 P3g, the user's order of 31.12): shrubs, hedges
 * and the leaves lying under the trees. As with the trees (`tree-grown.ts`) only the places come from
 * the models grown elsewhere, the leaves and the colours are the game's. In the full look, not on the phones.
 */

/** Sizes of the shrub it stands for (`shrubs`, `prop-green.ts`): a leaf card's half length, a clump's radius (m). */
const SHRUB_LEAVES: LeafDensity = { perCluster: 7, leaf: 0.125, form: SMALL_LEAF };
const SHRUB_CLUMP = 0.24;
/** A shrub is low, seen from above: its leaves lie more to the sky than a crown's, or its near side is all in the dark. */
const SHRUB_LIFT = 0.55;
/** The dark inside of a shrub, so nobody sees through it (as the hedge's): its share of the leaves' reach and its shade. */
const SHRUB_CORE = { reach: 0.62, shade: 0.55 };
/** The core sits this much of its height under the middle, so its flat bottom stays by the ground. */
const CORE_DROP = 0.45;
/** Leaves on the core, and their half length (m): broad, they lie on it like shingles. */
const CORE_LEAVES = 72;
const CORE_LEAF = 0.15;
const SHRUB_GREENS = [
  ["#437a3d", "#508848", "#61924b"],
  ["#3d7139", "#497f42", "#588d45"],
  ["#558649", "#699850", "#487a42"],
] as const;

type Span = readonly [number, number];
/** A shrub: its stems from the ground, the dark between them and its leaves. */
export const grownShrub = (which: number): MeshSink => {
  const sink = new Sink();
  const { branches, clumps } = SHRUB_SHAPES[which % SHRUB_SHAPES.length]!;
  wood(sink, branches);
  const places = placesOf(clumps);
  const greens = SHRUB_GREENS[which % SHRUB_GREENS.length]!.map((g) => paint(g));
  const [x, y, z] = (["x", "y", "z"] as const).map((k) => [Math.min(...places.map((p) => p[k])), Math.max(...places.map((p) => p[k]))] as const) as [Span, Span, Span];
  const [mid, half] = [(s: Span): number => (s[0] + s[1]) / 2, (s: Span): number => ((s[1] - s[0]) / 2) * SHRUB_CORE.reach];
  blob(sink, v3(mid(x), mid(y) - half(y) * CORE_DROP, mid(z)), half(x), half(y), half(z), shade(greens[0]!, SHRUB_CORE.shade));
  leaves(sink, places, greens, SHRUB_LEAVES, SHRUB_CLUMP, SHRUB_LIFT);
  // The core's own leaves, for from above and against the light it lay bare between the clumps: by the golden angle from its top to its waist.
  for (let k = 0; k < CORE_LEAVES; k++) {
    const [up, turn] = [1 - ((k + 0.5) / CORE_LEAVES) * 1.1, k * 2.39996];
    const flatly = Math.sqrt(1 - up * up);
    const out = norm(v3((flatly * Math.cos(turn)) / half(x), up / half(y), (flatly * Math.sin(turn)) / half(z)));
    const p = v3(mid(x) + half(x) * flatly * Math.cos(turn) + out.x * 0.02, mid(y) - half(y) * CORE_DROP + half(y) * up + out.y * 0.02, mid(z) + half(z) * flatly * Math.sin(turn) + out.z * 0.02);
    leaf(sink, p, out, CORE_LEAF * (0.8 + 0.4 * hash(which, k, 1, 37)), shade(greens[k % greens.length]!, 0.7 + 0.3 * Math.max(0, up)), SMALL_LEAF);
  }
  return sink;
};

/** The shrub `which` at the tiles' coarser detail (`detail-tiles.ts`): its core as wide as the leaves were, and one big leaf to a clump. */
export const coarseShrub = (which: number): MeshSink => {
  const sink = new Sink();
  const places = placesOf(SHRUB_SHAPES[which % SHRUB_SHAPES.length]!.clumps);
  const greens = SHRUB_GREENS[which % SHRUB_GREENS.length]!.map((g) => paint(g));
  const [x, y, z] = (["x", "y", "z"] as const).map((k) => [Math.min(...places.map((p) => p[k])), Math.max(...places.map((p) => p[k]))] as const) as [Span, Span, Span];
  const [mid, half] = [(s: Span): number => (s[0] + s[1]) / 2, (s: Span): number => ((s[1] - s[0]) / 2) * 0.85];
  blob(sink, v3(mid(x), mid(y) - half(y) * 0.2, mid(z)), half(x), half(y), half(z), shade(greens[0]!, 0.75));
  leaves(sink, places, greens, { perCluster: 1, leaf: 0.3, form: SMALL_LEAF }, SHRUB_CLUMP, SHRUB_LIFT);
  return sink;
};

const HEDGE = ["#3b6936", "#467640", "#35602f"].map((g) => paint(g));
/** The dark inside of a hedge, so nobody sees through it, and how far under the leaves it is (m). */
const HEDGE_CORE = shade(paint("#3b6936"), 0.7);
const CORE_INSET = 0.05;
/** The length of hedge a shape covers (m), leaves about each of its places and a leaf's half length. */
const HEDGE_MODULE = 2;
const HEDGE_LEAVES = 3;
const HEDGE_LEAF = 0.115;
const END_LEAVES = 20;

/** From this far a tile's hedges have one big leaf (m) to every so many places, over a core as wide as the leaves were. */
const COARSE = { every: 4, leaf: 0.26, inset: 0.015, shade: 0.95 };

/** The same hedge at the tiles' coarser detail (`detail-tiles.ts`): the core as wide as the clipped leaves, and a few of them over its edges. */
export const coarseHedge = (sink: MeshSink, b: BarrierLayout): void => hedgeOf(sink, b, true);
/** A hedge: a dark core and clipped leaves over its sides and top, its foot on the ground's rise. */
export const grownHedge = (sink: MeshSink, b: BarrierLayout): void => hedgeOf(sink, b, false);

const hedgeOf = (sink: MeshSink, b: BarrierLayout, coarse: boolean): void => {
  const half = BARRIER_THICKNESS.hedge / 2;
  const ground = (z: number): number => (b.rise * z) / Math.max(b.length, 1e-6);
  if (coarse) core(sink, b, COARSE.inset, ground, shade(HEDGE_CORE, COARSE.shade), shade(HEDGE[0]!, 1.1));
  else {
    core(sink, b, CORE_INSET, ground);
    endLeaves(sink, b, half, ground);
  }
  const modules = Math.max(1, Math.round(b.length / HEDGE_MODULE));
  for (let m = 0; m < modules; m++) {
    const row = HEDGE_SHAPES[m % HEDGE_SHAPES.length]!;
    for (let i = 0; i < row.length; i += 3 * (coarse ? COARSE.every : 1)) {
      const [along, up, across] = [row[i]! / 100, row[i + 1]! / 100, row[i + 2]! / 100] as const;
      const green = HEDGE[Math.floor(hash(i, m, 1, 21) * HEDGE.length)]!;
      for (let k = 0; k < (coarse ? 1 : HEDGE_LEAVES); k++) {
        const near = (salt: number, by: number): number => (hash(i + m * 997, k, 2, salt) - 0.5) * by;
        const z = Math.max(-0.5, Math.min(0.5, (m + along) / modules - 0.5 + near(22, 0.3) / b.length)) * b.length;
        const y = Math.max(0.03, Math.min(b.height - 0.02, up * b.height + near(23, up > 0.99 ? 0.05 : 0.24)));
        const x = Math.max(-half, Math.min(half, across * half + (up > 0.99 ? near(27, 0.24) : 0) + near(24, 0.08)));
        const top = y > b.height - 0.14;
        const out = norm(v3(top ? x * 0.6 : Math.sign(x || 1), top ? 1.4 : 0.2, 0));
        leaf(sink, v3(x, y + ground(z), z), out, (coarse ? COARSE.leaf : HEDGE_LEAF) * (0.8 + 0.4 * hash(i, k, m, 25)), shade(green, (top ? 1.18 : 0.72 + 0.3 * (y / b.height)) * (0.92 + 0.16 * hash(i, k, m, 26))), SMALL_LEAF);
      }
    }
  }
};

/** Leaves over a hedge's two ends, darker: where the next stretch goes on they show in the joint only. */
const endLeaves = (sink: MeshSink, b: BarrierLayout, half: number, ground: (z: number) => number): void => {
  for (const s of [-1, 1])
    for (let k = 0; k < END_LEAVES; k++) {
      const [x, y] = [(hash(k, s, 1, 28) * 2 - 1) * (half - 0.04), 0.03 + (b.height - 0.08) * hash(k, s, 2, 28)];
      const z = s * (b.length / 2 - CORE_INSET / 2);
      leaf(sink, v3(x, y + ground(z), z), v3(0, 0.2, s), HEDGE_LEAF, shade(HEDGE[k % HEDGE.length]!, 0.55 + 0.25 * (y / b.height)), SMALL_LEAF);
    }
};

/** The hedge's core, a sheared box from under the ground, `inset` under the leaves. */
const core = (sink: MeshSink, b: BarrierLayout, inset: number, ground: (z: number) => number, colour = HEDGE_CORE, over = colour): void => {
  const [half, hl, top] = [BARRIER_THICKNESS.hedge / 2 - inset, b.length / 2 - inset / 2, b.height - inset];
  const p = (x: number, y: number, z: number): Vec => v3(x, y + ground(z), z);
  sink.quad([p(-half, top, -hl), p(half, top, -hl), p(half, top, hl), p(-half, top, hl)], v3(0, 1, 0), over);
  for (const s of [-1, 1]) {
    const side = [p(s * half, -0.3, -hl), p(s * half, -0.3, hl), p(s * half, top, hl), p(s * half, top, -hl)] as const;
    const end = [p(-half, -0.3, s * hl), p(-half, top, s * hl), p(half, top, s * hl), p(half, -0.3, s * hl)] as const;
    sink.quad(s < 0 ? side : [side[0], side[3], side[2], side[1]], v3(s, 0, 0), colour);
    sink.quad(s < 0 ? end : [end[0], end[3], end[2], end[1]], v3(0, 0, s), colour);
  }
};

/** The drawn ground at a place of the world (`MapEntries.drawnGround`): its height, or null off the map. */
export type DrawnGround = (x: number, z: number) => number | null;

/** Colours of the leaves on the ground by the tree's species (`TREE_KIND`): most turned, some fallen green. */
const FALLEN: readonly (readonly Rgba[])[] = [
  ["#a99a3c", "#8d7a34", "#5f7a35"],
  ["#b5652c", "#a8862f", "#7d4a28"],
  ["#7f5a30", "#96743a", "#5c4527"],
  ["#8a6236", "#71502e", "#7a7a38"],
  ["#b39d3a", "#94853a", "#66803a"],
].map((c) => c.map((x) => paint(x)));
/** Drifts under a tree, single leaves between them, a leaf's half length (m) and how high over the ground it lies. */
const DRIFTS = 3;
const SINGLES = 24;
const FALLEN_LEAF = 0.1;
const LIFT = 0.02;
/** A tree's foot this far off the ground (m) stands on a roof or in a tub: no leaves on the street below it. */
const OFF_GROUND = 0.5;

/** The trees the leaves lie under: the generator's, on the ground of the city. */
export const dropsLeaves = (p: WorldProp): boolean => p.prop === "tree" && grownOf(p.shape) !== null;

/** The leaves under a tree: drifts by its foot and single ones as far as its crown reaches, each on the ground there. */
export const bakeLitter = (sink: MeshSink, p: WorldProp, ground: DrawnGround): void => {
  const species = treeSpeciesOf(p.shape);
  const colours = FALLEN[species] ?? FALLEN[0]!;
  const reach = TREE_CROWN[species]! * p.scale * (p.spread ?? 1);
  const h = (a: number, salt: number): number => hash(p.x, p.z, a, salt);
  const lay = (x: number, z: number, up: number, k: number): void => {
    const y = ground(x, z);
    if (y === null || Math.abs(y - p.y) > OFF_GROUND) return;
    const colour = shade(colours[Math.floor(h(k, 31) * colours.length)]!, 0.8 + 0.35 * h(k, 32));
    // Curled: its edges and its tip off the ground.
    const [turn, tip] = [h(k, 34) * Math.PI * 2, h(k, 35) * 0.2];
    const place = { p: v3(x, y + LIFT + up, z), along: v3(Math.cos(turn), tip, Math.sin(turn)), across: v3(-Math.sin(turn), 0, Math.cos(turn)), face: v3(0, -1, 0) };
    formedLeaf(sink, TREE_LEAVES[species] ?? TREE_LEAVES[0]!, place, FALLEN_LEAF * (0.75 + 0.5 * h(k, 33)), v3(0, 1, 0), colour);
  };
  for (let d = 0; d < DRIFTS; d++) {
    const row = LITTER_SHAPES[Math.floor(h(d, 36) * LITTER_SHAPES.length)]!;
    const [turn, off, yaw] = [h(d, 37) * Math.PI * 2, 0.5 + 0.45 * reach * h(d, 38), h(d, 39) * Math.PI * 2];
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    placesOf(row).forEach((q, i) => lay(p.x + Math.cos(turn) * off + q.x * c + q.z * s, p.z + Math.sin(turn) * off + q.z * c - q.x * s, q.y, 100 * (d + 1) + i));
  }
  for (let k = 0; k < SINGLES; k++) {
    const [turn, off] = [h(k, 40) * Math.PI * 2, reach * 1.1 * Math.sqrt(h(k, 41))];
    lay(p.x + Math.cos(turn) * off, p.z + Math.sin(turn) * off, 0, 1000 + k);
  }
};
