import type { Part } from "./glb.ts";
import { type Budget, type Node, type P3, type TreeShape, clumpsOf, far, leavesOf, linesOf, mean, neighbours, pieces, shows, tapered } from "./shape.ts";

/*
 * The lower green out of its models, as `shape.ts` measures a tree: a shrub's stems and the places
 * its leaves gather, the places of a hedge's leaves on a unit of its length, and where the leaves of
 * a fallen drift lie.
 */

/** The value below which a share `q` of the numbers lie. */
const share = (values: readonly number[], q: number): number => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(q * values.length))]!;

/** A shrub `top` high and `reach` to its sides (m), its stems no thicker than `stem`; its foot where its leaves' middle is. */
export const shrubOf = (parts: ReadonlyMap<string, Part>, size: { readonly top: number; readonly reach: number; readonly stem: number }, budget: Budget): TreeShape => {
  const wood = parts.get("trunk_static");
  if (!wood) throw new Error(`brak pędów, są: ${[...parts.keys()].join(", ")}`);
  const leaves = leavesOf(parts).filter((p) => p[1] > 0);
  const top = Math.max(...leaves.map((p) => p[1]));
  const middle = mean(leaves);
  const spread = share(leaves.map((p) => Math.hypot(p[0] - middle[0], p[2] - middle[2])), 0.98);
  const [out, up] = [size.reach / spread, size.top / top];
  const place = (p: P3 | Node): [number, number, number] => [(p[0] - middle[0]) * out, p[1] * up, (p[2] - middle[2]) * out];
  const stems = linesOf(wood, top).filter((l) => Math.max(...l.map((n) => n[1])) > 0.3 * top).sort((a, b) => shows(b) - shows(a)).slice(0, budget.branches);
  const thick = size.stem / Math.max(...stems.map((s) => Math.max(...s.slice(1, -1).map((n) => n[3]), 0.001)));
  const branches = stems.map((line) => {
    // The thick end first: the lower one, for a shrub's stems rise from the ground.
    const rising = line[0]![1] <= line[line.length - 1]![1] ? line : [...line].reverse();
    return tapered(rising.map((n): Node => [...place(n), Math.min(size.stem, Math.max(0.006, n[3] * thick))]));
  });
  return { branches, clumps: clumpsOf(leaves, budget.clumps).map(place) };
};

/** The numbers as their places in order, 0 to 1: spread evenly, their order kept. */
const evened = (values: readonly number[]): number[] => {
  const out = values.map(() => 0);
  values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]).forEach(([, i], rank) => (out[i] = (rank + 0.5) / values.length));
  return out;
};

/** The share of a hedge's height from which its leaves are its top's, and of its half width from which its sides'. */
const TOP = 0.8;
const SIDE = 0.5;

/**
 * Where the leaves gather on a hedge's clipped faces, on a unit of it: along 0 to 1, up 0 to 1 and across -1 to 1 (the sides at -1 and 1,
 * the top at 1 up). Each face's leaves are spread to its edges, for a source's hedge is bare at its foot and its ends are round; the
 * gathering stays the source's.
 */
export const hedgeOf = (parts: ReadonlyMap<string, Part>, places: number): P3[] => {
  const leaves = leavesOf(parts);
  const wide = (k: 0 | 2): number => share(leaves.map((p) => p[k]), 0.98) - share(leaves.map((p) => p[k]), 0.02);
  // Its length lies along the longer side.
  const turned = wide(0) >= wide(2) ? leaves : leaves.map((p): P3 => [p[2], p[1], p[0]]);
  const middle = mean(turned)[2];
  const half = share(turned.map((p) => Math.abs(p[2] - middle)), 0.95);
  const top = share(turned.map((p) => p[1]), 0.97);
  const across = (p: P3): number => (p[2] - middle) / half;
  const faces = [
    turned.filter((p) => p[1] > TOP * top),
    ...[-1, 1].map((s) => turned.filter((p) => p[1] <= TOP * top && p[1] > 0 && across(p) * s > SIDE)),
  ];
  return faces.flatMap((face, f) => {
    const along = evened(face.map((p) => p[0]));
    const over = evened(face.map((p) => (f === 0 ? p[2] : p[1])));
    // A side is some 1.2 by 2 m in the game, the top 0.8 by 2: the leaves gather on it as it is there.
    const [reach, count] = f === 0 ? [0.4, 0.25] : [0.6, 0.375];
    return clumpsOf(face.map((_, i): P3 => [along[i]!, 0, over[i]! * reach]), Math.round(places * count)).map(([a, , o]): P3 => (f === 0 ? [a, 1, (o / reach) * 2 - 1] : [a, o / reach, f === 1 ? -1 : 1]));
  });
};

/** Where the leaves of a drift lie (m), about its middle: each a piece of the leaves' surface; about `most` of them, evenly from its middle to its edge. */
export const litterOf = (parts: ReadonlyMap<string, Part>, most: number): P3[] => {
  const part = parts.get("fringe_mask") ?? parts.get("canopy_spray");
  if (!part) throw new Error(`brak liści, są: ${[...parts.keys()].join(", ")}`);
  const leaves = pieces(neighbours(part)).filter((piece) => piece.length > 2).map((piece) => mean(piece.map((i) => part.points[i]!)));
  const middle = mean(leaves);
  const ground = Math.min(...leaves.map((p) => p[1]));
  const sorted = leaves.sort((a, b) => far(a, middle) - far(b, middle));
  return sorted.filter((_, i) => Math.floor((i * most) / sorted.length) !== Math.floor(((i - 1) * most) / sorted.length)).map((p) => [p[0] - middle[0], p[1] - ground, p[2] - middle[2]]);
};
