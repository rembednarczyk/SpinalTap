/**
 * A car street ending blind on a map tile's seam (`chain-seam-end`, ADR-0115 B3b2, the curator's
 * review of #1403): an end of a car chain within `SEAM_REACH` of a chunk's edge where the chunk
 * across it lies in another tile, while a chain of the same name and use goes on from within
 * `SEAM_REACH` of that end into the other tile. The chains are joined by name over the whole street
 * (`streetChainsOf`), so a street cut at a tile's edge (chains made of one tile's pieces) shows here
 * as two ends meeting on the seam; the traffic would turn round there (`deadEndsOf`). Pattern: the
 * seam checks of tiled vector maps (Mapbox Vector Tiles, a line clipped at a tile's edge with a
 * buffer, rejoined across it).
 */

type Pt = readonly [number, number];
type Finding = { readonly at: string; readonly what: string };

interface SeamChain {
  readonly name: string;
  readonly use: string;
  readonly points: readonly Pt[];
}

interface SeamChunk {
  readonly id: string;
  readonly bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
}

/** How near a chunk's edge an end lies, and how near it the street goes on, to count (m). */
export const SEAM_REACH = 1;
/** How far across the edge the chunk beyond it is looked for (m). */
const ACROSS = 1.5;

const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

/** The car chains' ends on a tile's inner seam with their street going on across it (`tileOf`: a chunk's tile). */
export const chainSeamEnds = (chains: readonly SeamChain[], chunks: readonly SeamChunk[], tileOf: (c: SeamChunk) => string): Finding[] => {
  const holding = (x: number, z: number, m: number) => chunks.filter(({ bounds: b }) => x >= b.minX - m && x <= b.maxX + m && z >= b.minZ - m && z <= b.maxZ + m);
  /** The tiles across a chunk's edges within the reach of (x, z), other than its own. */
  const across = (x: number, z: number): Set<string> => {
    const out = new Set<string>();
    for (const c of holding(x, z, SEAM_REACH)) {
      const b = c.bounds;
      const sides: [number, number, number][] = [
        [b.minX - x, -1, 0],
        [x - b.maxX, 1, 0],
        [b.minZ - z, 0, -1],
        [z - b.maxZ, 0, 1],
      ];
      for (const [d, nx, nz] of sides) {
        if (Math.abs(d) > SEAM_REACH) continue;
        // The point across this edge, in the chunk beyond it.
        const [px, pz] = [nx ? (nx < 0 ? b.minX : b.maxX) + nx * ACROSS : x, nz ? (nz < 0 ? b.minZ : b.maxZ) + nz * ACROSS : z];
        for (const k of holding(px, pz, 0)) if (tileOf(k) !== tileOf(c)) out.add(tileOf(k));
      }
    }
    return out;
  };
  const inTile = (p: Pt, tile: string) => holding(p[0], p[1], 0).some((k) => tileOf(k) === tile);
  return chains.flatMap((c, i) => {
    if (c.use !== "cars") return [];
    return [c.points[0]!, c.points[c.points.length - 1]!].flatMap((p) => {
      const tiles = across(p[0], p[1]);
      if (tiles.size === 0) return [];
      const goesOn = chains.some(
        (o, j) =>
          j !== i &&
          o.name === c.name &&
          o.use === c.use &&
          o.points.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= SEAM_REACH) &&
          [...tiles].some((t) => o.points.some((q) => inTile(q, t))),
      );
      return goesOn ? [{ at: near(p[0], p[1]), what: `${c.name} ends on the seam of ${[...tiles].join(",")}` }] : [];
    });
  });
};
