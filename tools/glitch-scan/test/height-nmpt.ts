/**
 * Buildings far under the surface model over them (G-1548, the curator's
 * `height-under-nmpt`; Karłowicza 4 in Chopina stood at 11.8 m under a
 * surface at 37.6 m): NMPT GUGiK 0.5 m less NMT (the extract `data/gugik/nmpt`, which the import
 * measures trees by) puts the 90th percentile of the outline's cells over `NMPT_OVER` above the
 * game's top (walls and roof). Each source of the height, as the curator counted (krakowskie 3:
 * a default one, a `building:levels` one, a LoD1 one); what the reviews keep (a landmark's nave
 * under its tower, a yard under LoD1) stays in the baseline. Outlines from `NMPT_MIN_AREA` only:
 * on a small one the neighbours' eaves and the trees over it are much of the cells. The 90th
 * percentile, not the highest cell: a chimney, a lift's shaft or an aerial is a cell or two.
 */
import type { Puwg } from "../../osm-import/src/project.ts";
import { type Pt, pointInRing, ringBounds, signedArea } from "../../osm-import/src/geometry.ts";
import { worldRing } from "../../osm-import/src/lod1-heights.ts";

/** How far the surface may stand over the game's top, metres (the curator's threshold). */
export const NMPT_OVER = 6;
/** The smallest outline the check looks at, m². */
export const NMPT_MIN_AREA = 200;
/** The share of the outline's cells at or under the surface height the check takes. */
const PERCENTILE = 0.9;

interface Building {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly outline: readonly number[];
  readonly height: number;
  readonly roof?: number;
  readonly source: string;
  readonly soffit?: number;
}

/**
 * The 90th percentile (nearest rank; `share` another one) of the surface's height over the ground in
 * the 1 m cells of the extract whose centres lie in the world ring, NaN where none has data. `toPuwg`
 * takes the ring to PUWG once; the cells are then the extract's own, each counted once.
 */
export const surfaceP90 = (ring: readonly Pt[], toPuwg: (p: Pt) => Puwg, chm: (e: number, n: number) => number, share = PERCENTILE): number => {
  const puwg = ring.map((p) => {
    const g = toPuwg(p);
    return { x: g.e, z: g.n };
  });
  const b = ringBounds(puwg);
  const cells: number[] = [];
  for (let n = Math.floor(b.minZ); n < b.maxZ; n++) {
    for (let e = Math.floor(b.minX); e < b.maxX; e++) {
      if (!pointInRing({ x: e + 0.5, z: n + 0.5 }, puwg)) continue;
      const h = chm(e + 0.5, n + 0.5);
      if (!Number.isNaN(h)) cells.push(h);
    }
  }
  if (cells.length === 0) return Number.NaN;
  cells.sort((a, c) => a - c);
  return cells[Math.ceil(share * cells.length) - 1]!;
};

/** Each building (not a lifted part) from `NMPT_MIN_AREA` whose surface p90 stands over `NMPT_OVER` above its top. */
export const heightUnderNmpt = (
  buildings: readonly Building[],
  toPuwg: (p: Pt) => Puwg,
  chm: (e: number, n: number) => number,
): { readonly at: string; readonly what: string }[] =>
  buildings.flatMap((b) => {
    if (b.soffit !== undefined) return [];
    const ring = worldRing(b);
    const area = Math.abs(signedArea(ring));
    if (ring.length < 3 || area < NMPT_MIN_AREA) return [];
    const top = b.height + (b.roof ?? 0);
    const p90 = surfaceP90(ring, toPuwg, chm);
    if (!(p90 > top + NMPT_OVER)) return [];
    return [{ at: `${b.x.toFixed(0)},${b.z.toFixed(0)}`, what: `${b.id} ${b.source}: top ${top.toFixed(1)} m, NMPT p90 ${p90.toFixed(1)} m (${area.toFixed(0)} m²)` }];
  });

/**
 * Each building site of the map (`isSite`: `building=construction`) standing at its LoD1 height whose
 * surface median as world y (`surfaceY`: NMPT, the extract's surface over the ground plus the ground)
 * stands over `NMPT_OVER` above its top: LoD1 2024 caught it being built (G-1587, w1248893204 on
 * Niecała: LoD1 7 m, top y -9.0, the finished block's surface median y -1.1). The median, not p90:
 * a site's crane or scaffold is a corner of the outline.
 */
export const siteUnderNmpt = (
  buildings: readonly (Building & { readonly y: number })[],
  isSite: (id: string) => boolean,
  toPuwg: (p: Pt) => Puwg,
  surfaceY: (e: number, n: number) => number,
): { readonly at: string; readonly what: string }[] =>
  buildings.flatMap((b) => {
    if (b.source !== "lod1" || b.soffit !== undefined || !isSite(b.id)) return [];
    const ring = worldRing(b);
    if (ring.length < 3) return [];
    const top = b.y + b.height + (b.roof ?? 0);
    const median = surfaceP90(ring, toPuwg, surfaceY, 0.5);
    if (!(median > top + NMPT_OVER)) return [];
    return [{ at: `${b.x.toFixed(0)},${b.z.toFixed(0)}`, what: `${b.id}: top y ${top.toFixed(1)}, NMPT median y ${median.toFixed(1)}` }];
  });
