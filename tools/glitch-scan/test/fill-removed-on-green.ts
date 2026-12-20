import { COVER } from "../../orto/src/classify.ts";
import { type Cover, coverAt, coverFor } from "../../orto/src/cover.ts";
import { BARE_GRID, Grid } from "./landuse-bare";

/**
 * `fill-removed-on-green` (curator's review of G-1724, G-1743): a 0.5 m sample of bare terrain the
 * orthophoto's cover shows green, in a gap of `REMOVED_GAP` or less along x or z between two lawns
 * of the map: a lawn the bare ground rule (`tools/osm-import/src/bare-cover.ts`) laid in part and
 * cut, its sliver turned bare (a loose region dropped, a kerb's band) though the cover runs green
 * from one lawn to the other. `bare-on-cover` counts only the samples in a town's paved places
 * (`landuse-bare`); this one counts them anywhere a lawn is cut. A sample under no piece of the
 * chunk's ground and in no building is bare. One finding a sample, at its middle.
 */

type Flat = readonly number[];
type Finding = { readonly at: string; readonly what: string };

/** A chunk of the map: its box, its ground pieces (world x, z) and its buildings (outline relative to their x, z). */
export interface GreenChunk {
  readonly id: string;
  readonly bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
  readonly ground: readonly { readonly surface: string; readonly outline: Flat }[];
  readonly buildings: readonly { readonly x: number; readonly z: number; readonly outline: Flat }[];
}

/** The widest bare gap across a lawn counted (m): a sliver, not a yard or a path between two lawns. */
export const REMOVED_GAP = 3;

const LAWN = 1;
const OTHER = 2;

const ring = (flat: Flat) => Array.from({ length: flat.length >> 1 }, (_, k) => ({ x: flat[2 * k]!, z: flat[2 * k + 1]! }));

/** Marks in `gap` the bare cells of the line `at(0..n-1)` in a run of `REMOVED_GAP` or less with a lawn at both ends. */
const lawnGaps = (cells: Uint8Array, n: number, at: (s: number) => number, gap: Uint8Array): void => {
  const most = Math.round(REMOVED_GAP / BARE_GRID);
  for (let s = 0; s < n; ) {
    if (cells[at(s)] !== 0) {
      s++;
      continue;
    }
    let e = s + 1;
    while (e < n && cells[at(e)] === 0) e++;
    if (s > 0 && e < n && e - s <= most && cells[at(s - 1)]! & LAWN && cells[at(e)]! & LAWN) for (let t = s; t < e; t++) gap[at(t)] = 1;
    s = e;
  }
};

/** The bare samples on the cover's green in a gap between two lawns of `chunks`, one finding each. */
export const fillRemovedOnGreen = (chunks: readonly GreenChunk[], covers: readonly Cover[]): Finding[] =>
  chunks.flatMap((c) => {
    const g = new Grid(c.bounds);
    for (const p of c.ground) g.fill(ring(p.outline), p.surface === "grass" ? LAWN : OTHER);
    for (const b of c.buildings) g.fill(ring(b.outline), OTHER, b.x, b.z);
    const gap = new Uint8Array(g.cells.length);
    for (let j = 0; j < g.nz; j++) lawnGaps(g.cells, g.nx, (i) => j * g.nx + i, gap);
    for (let i = 0; i < g.nx; i++) lawnGaps(g.cells, g.nz, (j) => j * g.nx + i, gap);
    const out: Finding[] = [];
    for (let k = 0; k < gap.length; k++) {
      if (!gap[k]) continue;
      const p = { x: g.x(k % g.nx), z: g.z(Math.floor(k / g.nx)) };
      const cover = coverFor(covers, p);
      if (!cover || coverAt(cover, p.x, p.z) !== COVER.green) continue;
      out.push({ at: `${p.x.toFixed(2)},${p.z.toFixed(2)}`, what: `${c.id}: bare on green between lawns ${p.x.toFixed(2)},${p.z.toFixed(2)}` });
    }
    return out;
  });
