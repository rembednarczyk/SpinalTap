/**
 * The names of the map's squares (G-084, T-048): OSM draws a square as an area, not a line, so the
 * streets' labels never name it. A named area tagged `place=square` or mapped as a pedestrian
 * square (`highway=pedestrian` on an area) is a square; its name stands over a point inside it,
 * once on the map: the same square mapped twice (a way and a relation, `place=square` and
 * `highway=pedestrian`) keeps its biggest outline. The label point is the outline's centroid, or
 * where that falls outside an L-shaped square or on a building standing in it as a hole (the Rynek's
 * Trybunał: the curator's review; a fenced hole stays the square's) the point inside it and off them farthest from
 * their edges (the pole of inaccessibility, sampled on a grid; the method of `polylabel`, coarse).
 * A name a street's label already gives, or its `alt_name` does (the Rynek's "Rynek"), the map leaves
 * to the street.
 */
import type { Area } from "./features.ts";
import { type Pt, type Rect, centroid, pointInRing, signedArea } from "./geometry.ts";
import type { SquareOut } from "./model.ts";

/** A lawn is named on the map only as a square or a skwer (T-388): a named grass of another kind (a verge's, a yard's) is not a place. */
const NAMED_LAWN = /^(Skwer|Plac)\b/;

/**
 * A named square: `place=square` or a pedestrian square, and (the user's decision of 29.11, T-388)
 * a named park, a village green or a lawn named as a square or a skwer.
 */
export const isNamedSquare = (tags: Area["tags"]): boolean =>
  !!tags.name &&
  (tags.place === "square" || tags.highway === "pedestrian" || tags.leisure === "park" || tags.landuse === "village_green" || (tags.landuse === "grass" && NAMED_LAWN.test(tags.name)));

const edgeDistance = (p: Pt, ring: readonly Pt[]): number => {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const l = dx * dx + dz * dz;
    const t = l < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l));
    best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz)));
  }
  return best;
};

/** A point inside the outline to hang its name on. */
export const labelPoint = (ring: readonly Pt[], holes: readonly (readonly Pt[])[] = []): Pt => {
  const inside = (p: Pt): boolean => pointInRing(p, ring) && !holes.some((h) => pointInRing(p, h));
  const c = centroid(ring);
  if (inside(c)) return c;
  const xs = ring.map((p) => p.x);
  const zs = ring.map((p) => p.z);
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const step = Math.max(0.5, Math.max(maxX - minX, maxZ - minZ) / 40);
  let best = ring[0]!;
  let far = -1;
  for (let x = minX + step / 2; x < maxX; x += step)
    for (let z = minZ + step / 2; z < maxZ; z += step) {
      const p = { x, z };
      if (!inside(p)) continue;
      const d = Math.min(edgeDistance(p, ring), ...holes.map((h) => edgeDistance(p, h)));
      if (d > far) [best, far] = [p, d];
    }
  return best;
};

const round = (v: number): number => Math.round(v * 10) / 10;

/** Every named square of the map once, by name: the biggest outline of that name, its label point. */
export const namedSquares = (areas: readonly Area[], holesOf: (a: Area) => readonly (readonly Pt[])[] = () => []): SquareOut[] => {
  const biggest = new Map<string, Area>();
  for (const a of areas) {
    if (!isNamedSquare(a.tags)) continue;
    const name = a.tags.name!;
    const was = biggest.get(name);
    if (!was || Math.abs(signedArea(a.ring)) > Math.abs(signedArea(was.ring))) biggest.set(name, a);
  }
  return [...biggest.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, a]) => {
      const p = labelPoint(a.ring, holesOf(a));
      const alt = a.tags.alt_name;
      return { name, x: round(p.x), z: round(p.z), ...(alt ? { alt } : {}) };
    });
};

/** The squares whose names stand in the chunk (half-open rectangle). */
export const chunkSquares = (squares: readonly SquareOut[], r: Rect): SquareOut[] => squares.filter((s) => s.x >= r.minX && s.x < r.maxX && s.z >= r.minZ && s.z < r.maxZ);
