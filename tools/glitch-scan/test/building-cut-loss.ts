/**
 * `building-cut-loss` (T-395, G-1382): a building of the map drawn with less of its OSM outline than lies in the districts,
 * by more than `CUT_LOSS_MIN` m². The import cuts a building centred off the map at the map's edge (G-556); cut by one
 * district's rectangle instead, it lost its piece in the district next to it (VIVO r5601275 across Podzamcze's and
 * Podwale's seam z 160: 1732 m² gone). Only buildings the game draws: one it leaves out (under ground, replaced, a slab
 * at the edge) is no cut.
 */
import { type Pt, type Rect, centroid, clipRingToRect, signedArea } from "../../osm-import/src/geometry.ts";

/** Under this much ground (m²) lost, rounding of the outlines and a sliver at a corner. */
export const CUT_LOSS_MIN = 20;

type Finding = { readonly at: string; readonly what: string };

/** The ground (m²) of a ring in the districts (they do not overlap) and the middle of its largest piece there. */
const onMap = (ring: readonly Pt[], districts: readonly Rect[]): { area: number; at: Pt } => {
  let area = 0;
  let best: { area: number; at: Pt } = { area: 0, at: centroid(ring) };
  for (const r of districts) {
    const piece = clipRingToRect(ring, r);
    const a = piece.length >= 3 ? Math.abs(signedArea(piece)) : 0;
    area += a;
    if (a > best.area) best = { area: a, at: centroid(piece) };
  }
  return { area, at: best.at };
};

/** The OSM buildings whose ground in the districts the game's outlines (by id, its pieces `<id>/<k>` summed) fall short of. */
export const buildingCutLoss = (osm: readonly { readonly id: string; readonly ring: readonly Pt[] }[], drawn: ReadonlyMap<string, number>, districts: readonly Rect[]): Finding[] => {
  const outlines = new Set(osm.map((b) => b.id));
  // A building across a seam is drawn as pieces `<id>/<k>` (T-395); a relation's own outer rings `r<id>/<k>` are outlines of their own.
  const pieces = new Map<string, number>();
  for (const [id, area] of drawn) {
    const slash = id.lastIndexOf("/");
    if (slash > 0 && !outlines.has(id)) pieces.set(id.slice(0, slash), (pieces.get(id.slice(0, slash)) ?? 0) + area);
  }
  return osm.flatMap((b) => {
    const own = drawn.get(b.id);
    if (own === undefined) return [];
    const game = own + (pieces.get(b.id) ?? 0);
    const { area, at } = onMap(b.ring, districts);
    const lost = area - game;
    return lost > CUT_LOSS_MIN ? [{ at: `${Math.round(at.x)},${Math.round(at.z)}`, what: `${b.id}: ${Math.round(lost)} m² of ${Math.round(area)} m² on the map not drawn` }] : [];
  });
};

/** The game's ground (m²) by building id, its outlines summed. */
export const drawnAreas = (buildings: readonly { readonly id: string; readonly ring: readonly Pt[] }[]): Map<string, number> => {
  const out = new Map<string, number>();
  for (const b of buildings) out.set(b.id, (out.get(b.id) ?? 0) + Math.abs(signedArea(b.ring)));
  return out;
};
