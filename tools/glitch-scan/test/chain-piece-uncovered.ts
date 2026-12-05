/**
 * A piece of a street carrying traffic that no chain runs along (`chain-piece-uncovered`, ADR-0115 B3b2b, the curator's
 * review of #1406, K2): a chunk's piece (`trafficPiecesOf`) with a point of its line, an end or a segment's middle,
 * farther than `COVER_REACH` from every chain of its street's name and use. The chains are joined from the pieces of
 * the chunks the tiles' `map` layer names the street in (`streetChainsOf`), so a piece a stale or missing entry leaves
 * out would be a street cut short without a word: its traffic would never drive there. The whole map's chains cover
 * every piece today (a chain is its pieces' points joined), so the base is empty. Pattern: a coverage check of a
 * derived index against its source (a graph built from tiles checked to hold every edge of the source's lines).
 */

type Pt = readonly [number, number];
type Finding = { readonly at: string; readonly what: string };

interface CoverChain {
  readonly name: string;
  readonly use: string;
  readonly points: readonly Pt[];
}

interface CoverPiece {
  readonly name: string;
  readonly use: string;
  readonly pts: readonly Pt[];
}

/** How far a piece's point may lie from its chain (m): the chain is its pieces' points, so only rounding. */
export const COVER_REACH = 0.05;

const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

/** The distance from (x, z) to a polyline. */
const toLine = (x: number, z: number, pts: readonly Pt[]): number => {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1]!, pts[i]!];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
};

/** The chunks' pieces of streets carrying traffic with a point off every chain of their name and use, one finding a piece. */
export const uncoveredPieces = (chains: readonly CoverChain[], chunks: readonly { readonly id: string; readonly pieces: readonly CoverPiece[] }[]): Finding[] => {
  const byStreet = new Map<string, CoverChain[]>();
  for (const c of chains) byStreet.set(`${c.name}|${c.use}`, [...(byStreet.get(`${c.name}|${c.use}`) ?? []), c]);
  return chunks.flatMap(({ id, pieces }) =>
    pieces.flatMap((p) => {
      const own = byStreet.get(`${p.name}|${p.use}`) ?? [];
      const points = p.pts.flatMap((a, i): Pt[] => (i === 0 ? [a] : [[(p.pts[i - 1]![0] + a[0]) / 2, (p.pts[i - 1]![1] + a[1]) / 2], a]));
      const off = points.find(([x, z]) => !own.some((c) => toLine(x, z, c.points) <= COVER_REACH));
      return off ? [{ at: near(off[0], off[1]), what: `${p.name} (${p.use}) in ${id} off its chains` }] : [];
    }),
  );
};
