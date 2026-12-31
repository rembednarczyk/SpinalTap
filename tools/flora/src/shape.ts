import type { Part } from "./glb.ts";

/*
 * A tree model into what the game keeps of it: the middle lines of its branches with their
 * thickness, and the places its leaves gather. Every branch of the source is a closed tube of its
 * own, so a branch is a connected part, and its middle line the means of the rings met on the way
 * along its surface from one end (a shortest-path "level set" skeleton, Verroust and Lazarus,
 * "Extracting skeletal curves from 3D scattered data", 2000). The leaves' clumps are k-means of the
 * leaf triangles. No texture, no leaf and no triangle of the source is kept: the game draws bark and
 * leaves in its own paint (`tree-plan.ts`).
 */

export type P3 = readonly [number, number, number];
/** A point of a branch: its place and the branch's radius there. */
export type Node = readonly [x: number, y: number, z: number, r: number];

export interface TreeShape {
  /** From the trunk to the thinnest branch kept. */
  readonly branches: readonly (readonly Node[])[];
  readonly clumps: readonly P3[];
}

/** The size the game gives a species: its top, where its crown begins, its reach and trunk radius (m). */
export interface Size {
  readonly top: number;
  readonly crown: number;
  readonly reach: number;
  readonly trunk: number;
}

export interface Budget {
  readonly branches: number;
  readonly clumps: number;
}

export const far = (a: P3 | Node, b: P3 | Node): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const mean = (points: readonly P3[]): P3 => {
  const s = points.reduce<[number, number, number]>((t, p) => [t[0] + p[0], t[1] + p[1], t[2] + p[2]], [0, 0, 0]);
  return [s[0] / points.length, s[1] / points.length, s[2] / points.length];
};

/** The connected parts of a surface, as lists of its points' numbers. */
export const pieces = (near: readonly ReadonlySet<number>[]): number[][] => {
  const seen = new Set<number>();
  const out: number[][] = [];
  near.forEach((_, i) => {
    if (seen.has(i)) return;
    const piece = [i];
    seen.add(i);
    for (let k = 0; k < piece.length; k++)
      for (const j of near[piece[k]!]!) {
        if (seen.has(j)) continue;
        seen.add(j);
        piece.push(j);
      }
    out.push(piece);
  });
  return out;
};

/** How far along the surface each point of a piece is from `from` (Dijkstra). */
const along = (points: readonly P3[], near: readonly ReadonlySet<number>[], from: number): Map<number, number> => {
  const done = new Map<number, number>();
  const open = new Map<number, number>([[from, 0]]);
  while (open.size) {
    let best = -1;
    let least = Infinity;
    for (const [i, d] of open) if (d < least) [best, least] = [i, d];
    open.delete(best);
    done.set(best, least);
    for (const j of near[best]!) {
      if (done.has(j)) continue;
      const d = least + far(points[best]!, points[j]!);
      if (d < (open.get(j) ?? Infinity)) open.set(j, d);
    }
  }
  return done;
};

const furthest = (d: ReadonlyMap<number, number>): number => [...d].reduce((a, b) => (b[1] > a[1] ? b : a))[0];

/** A branch only thins towards its tip, and a short one is thin: the caps at a tube's ends measure too thick. */
export const tapered = (line: readonly Node[]): Node[] => {
  const length = line.slice(1).reduce((s, n, i) => s + far(n, line[i]!), 0);
  let r = Math.min(Math.max(line[0]![3], line[1]![3]), line[1]![3] * 1.3, length * 0.09);
  return line.map((n, i) => {
    r = i === line.length - 1 ? Math.min(n[3], r * 0.55) : i > 0 ? Math.min(n[3], r) : r;
    return [n[0], n[1], n[2], r];
  });
};

/** The point of a line nearest to `p`, with the line's thickness there. */
const nearest = (line: readonly Node[], p: Node): Node =>
  line.slice(1).map((b, i): Node => {
    const a = line[i]!;
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
    return [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t, a[3] + (b[3] - a[3]) * t];
  }).reduce((a, b) => (far(b, p) < far(a, p) ? b : a));

/** The branches, thicker first, each turned with its foot to the one it grows from and joined to it over a gap of at most `gap`, there no thicker than two thirds of it. */
const joined = (trunk: readonly Node[], rest: readonly (readonly Node[])[], gap: number): Node[][] => {
  const out: Node[][] = [[...trunk]];
  for (const line of rest) {
    const [a, b] = [line[0]!, line[line.length - 1]!].map((end) => ({ end, foot: out.map((l) => nearest(l, end)).reduce((x, y) => (far(y, end) < far(x, end) ? y : x)) })) as [{ end: Node; foot: Node }, { end: Node; foot: Node }];
    const [near, turned] = far(a.end, a.foot) <= far(b.end, b.foot) ? [a, [...line]] : [b, [...line].reverse()];
    if (far(near.end, near.foot) > gap) continue;
    const thick = near.foot[3] * 0.66;
    turned[0] = [near.foot[0], near.foot[1], near.foot[2], near.end[3]];
    out.push(tapered(turned.map((n): Node => [n[0], n[1], n[2], Math.min(n[3], thick)])));
  }
  return out;
};

/** A tube's middle line, a node about every `step` of its length. */
const middle = (points: readonly P3[], near: readonly ReadonlySet<number>[], piece: readonly number[], step: number, most: number): Node[] => {
  const start = furthest(along(points, near, piece[0]!));
  const d = along(points, near, start);
  const length = Math.max(...d.values());
  const n = Math.max(2, Math.min(most, Math.round(length / step) + 1));
  const rings = Array.from({ length: n }, () => [] as P3[]);
  for (const [i, l] of d) rings[Math.min(n - 1, Math.floor((l / length) * n))]!.push(points[i]!);
  const mids = rings.filter((r) => r.length > 0).map((r) => ({ at: mean(r), ring: r }));
  if (mids.length < 2) return [];
  const nodes = mids.map(({ at, ring }, i): Node => {
    const a = mids[Math.max(0, i - 1)]!.at;
    const b = mids[Math.min(mids.length - 1, i + 1)]!.at;
    const l = far(a, b) || 1;
    // The thickness across the line only: a ring's points also lie along it.
    const across = ring.map((p) => {
      const t = ((p[0] - at[0]) * (b[0] - a[0]) + (p[1] - at[1]) * (b[1] - a[1]) + (p[2] - at[2]) * (b[2] - a[2])) / l;
      return Math.sqrt(Math.max(0, far(p, at) ** 2 - t * t));
    });
    return [...at, across.reduce((s, r) => s + r, 0) / across.length] as const;
  });
  // The first and the last ring's means stand inside the tube: out to its end along the line.
  const past = (i: number, before: Node): Node => {
    const end = nodes[i]!;
    const l = far(end, before) || 1;
    const d = [(end[0] - before[0]) / l, (end[1] - before[1]) / l, (end[2] - before[2]) / l] as const;
    const out = Math.max(...mids[i]!.ring.map((p) => (p[0] - end[0]) * d[0] + (p[1] - end[1]) * d[1] + (p[2] - end[2]) * d[2]));
    return [end[0] + d[0] * out, end[1] + d[1] * out, end[2] + d[2] * out, end[3]];
  };
  const [first, last] = [past(0, nodes[1]!), past(nodes.length - 1, nodes[nodes.length - 2]!)];
  nodes[0] = first;
  nodes[nodes.length - 1] = last;
  return nodes;
};

export const neighbours = (part: Part): Set<number>[] => {
  const near = part.points.map(() => new Set<number>());
  for (const t of part.triangles) for (let k = 0; k < 3; k++) near[t[k]!]!.add(t[(k + 1) % 3]!).add(t[(k + 2) % 3]!);
  return near;
};

/** Places the leaves gather: `k` means of the leaf triangles, from starts far from each other. */
export const clumpsOf = (leaves: readonly P3[], k: number): P3[] => {
  let centres: P3[] = [leaves[0]!];
  const gap = leaves.map((p) => far(p, leaves[0]!));
  while (centres.length < Math.min(k, leaves.length)) {
    const next = leaves[gap.indexOf(Math.max(...gap))]!;
    centres.push(next);
    leaves.forEach((p, i) => (gap[i] = Math.min(gap[i]!, far(p, next))));
  }
  for (let round = 0; round < 12; round++) {
    const groups = centres.map(() => [] as P3[]);
    for (const p of leaves) groups[centres.reduce((b, c, i) => (far(p, c) < far(p, centres[b]!) ? i : b), 0)]!.push(p);
    centres = groups.map((g, i) => (g.length ? mean(g) : centres[i]!));
  }
  return centres;
};

/** How much a branch shows: its thickness times its length. */
export const shows = (b: readonly Node[]): number => b.slice(1).reduce((s, n, i) => s + far(n, b[i]!) * (n[3] + b[i]![3]), 0);

/** The middles of a model's leaf triangles, or an error with the parts it has. */
export const leavesOf = (parts: ReadonlyMap<string, Part>): P3[] => {
  const leafy = ["canopy_spray", "fringe_mask"].flatMap((n) => parts.get(n) ?? []);
  if (!leafy.length) throw new Error(`brak liści, są: ${[...parts.keys()].join(", ")}`);
  return leafy.flatMap((p) => p.triangles.map((t) => mean(t.map((i) => p.points[i]!))));
};

/** The middle lines of a model's branches in a plant `top` high, without the roots: those lie on the ground, under the pavement's tree grate. */
export const linesOf = (wood: Part, top: number): Node[][] => {
  const near = neighbours(wood);
  const tubes = pieces(near).filter((piece) => piece.length > 5 && Math.max(...piece.map((i) => wood.points[i]![1])) > 0.06 * top);
  return tubes.map((piece) => middle(wood.points, near, piece, 0.07 * top, piece.length > 300 ? 8 : 4)).filter((l) => l.length > 1);
};

/** A tree model's shape in the size of a species, its foot at the origin. */
export const shapeOf = (parts: ReadonlyMap<string, Part>, size: Size, budget: Budget): TreeShape => {
  const wood = parts.get("trunk_static");
  if (!wood) throw new Error(`brak pnia, są: ${[...parts.keys()].join(", ")}`);
  const leaves = leavesOf(parts);
  const top = Math.max(...leaves.map((p) => p[1]));
  const lines = linesOf(wood, top);
  const stem = lines.reduce((a, b) => (shows(b) > shows(a) ? b : a));
  const trunk = stem[0]![1] < stem[stem.length - 1]![1] ? stem : [...stem].reverse();
  // The bole above the flare of its roots gives the foot and the thickness.
  const bole = trunk.find((n) => n[1] > 0.06 * top) ?? trunk[1]!;
  const foot = bole;
  const spread = Math.max(...leaves.map((p) => Math.hypot(p[0] - foot[0], p[2] - foot[2])));
  const out = size.reach / spread;
  // The crown begins where the species' does: the source's own bole is stretched or shortened to it.
  const raw = clumpsOf(leaves, budget.clumps);
  const low = Math.min(...raw.map((c) => c[1]));
  const high = Math.max(...raw.map((c) => c[1]));
  const up = (y: number): number => (y < low ? (y / low) * size.crown : size.crown + ((y - low) / (high - low)) * (size.top - size.crown));
  const thick = size.trunk / bole[3];
  const place = (p: P3 | Node): [number, number, number] => [(p[0] - foot[0]) * out, up(p[1]), (p[2] - foot[2]) * out];
  const rest = lines.filter((l) => l !== stem).sort((a, b) => shows(b) - shows(a));
  const drawn = joined(tapered(trunk), rest, 0.12 * top).slice(0, budget.branches).map((l) => l.map((n): Node => [...place(n), Math.min(size.trunk * 1.25, Math.max(0.02, n[3] * thick))]));
  // Straight down into the ground, without the flare of the roots.
  const bare = drawn[0]!.filter((n) => n[1] > 0.4);
  const standing: Node[] = [[0, -0.3, 0, Math.min(size.trunk * 1.05, bare[0]![3] * 1.05)], ...bare.map((n): Node => [n[0], n[1], n[2], Math.min(n[3], size.trunk * (1.05 - 0.8 * (n[1] / size.top)))])];
  return { branches: [standing, ...drawn.slice(1)], clumps: raw.map(place) };
};
