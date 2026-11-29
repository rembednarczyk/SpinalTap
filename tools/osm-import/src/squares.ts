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
/** The ring clipped to a rectangle (Sutherland–Hodgman: a rectangle is convex, one pass per edge). */
export const clipToRect = (ring: readonly Pt[], r: Rect): Pt[] => {
  const edges: readonly [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p.x >= r.minX, (a, b) => ({ x: r.minX, z: a.z + ((b.z - a.z) * (r.minX - a.x)) / (b.x - a.x) })],
    [(p) => p.x <= r.maxX, (a, b) => ({ x: r.maxX, z: a.z + ((b.z - a.z) * (r.maxX - a.x)) / (b.x - a.x) })],
    [(p) => p.z >= r.minZ, (a, b) => ({ x: a.x + ((b.x - a.x) * (r.minZ - a.z)) / (b.z - a.z), z: r.minZ })],
    [(p) => p.z <= r.maxZ, (a, b) => ({ x: a.x + ((b.x - a.x) * (r.maxZ - a.z)) / (b.z - a.z), z: r.maxZ })],
  ];
  let out: Pt[] = [...ring];
  for (const [inside, cut] of edges) {
    const src = out;
    out = [];
    src.forEach((b, i) => {
      const a = src[(i + src.length - 1) % src.length]!;
      if (inside(b)) {
        if (!inside(a)) out.push(cut(a, b));
        out.push(b);
      } else if (inside(a)) out.push(cut(a, b));
    });
    if (out.length === 0) break;
  }
  return out;
};

/**
 * Every named square of the map once, by name: the biggest piece of an outline of that name inside
 * the map's rectangles (`rects`; the whole outline without them), its label point on that piece. A
 * park reaching into the map with its middle outside it (Błonia pod Zamkiem: the curator's review of
 * T-388) is named on its part in the map.
 */
const inRects = (p: Pt, rects: readonly Rect[]): boolean => rects.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ);

/**
 * The pieces of an outline its name may stand on: the whole outline when it lies in the map (across
 * two districts too); else cut to the box round the districts it reaches into, so only its part off
 * the map goes and no line along a border between two districts (Plac Ofiar Getta, the curator's
 * review); else, where that box reaches off the map too, its pieces in each district (Błonia pod Zamkiem).
 */
const piecesInMap = (ring: readonly Pt[], holes: readonly (readonly Pt[])[], rects: readonly Rect[]): (readonly Pt[])[] => {
  if (ring.every((p) => inRects(p, rects))) return [ring];
  const pieces = rects.map((r) => clipToRect(ring, r)).filter((c) => c.length >= 3);
  if (pieces.length === 0) return [];
  const reached = rects.filter((_, k) => clipToRect(ring, rects[k]!).length >= 3);
  const box: Rect = { minX: Math.min(...reached.map((r) => r.minX)), maxX: Math.max(...reached.map((r) => r.maxX)), minZ: Math.min(...reached.map((r) => r.minZ)), maxZ: Math.max(...reached.map((r) => r.maxZ)) };
  const boxed = clipToRect(ring, box);
  return boxed.length >= 3 && inRects(labelPoint(boxed, holes), rects) ? [boxed] : pieces;
};

/**
 * Every named square of the map once, by name: the biggest piece of an outline of that name in the
 * map's rectangles (`rects`; the whole outline without them, `piecesInMap`), its label point on it.
 * A park reaching into the map with its middle outside it (Błonia pod Zamkiem: the curator's review
 * of T-388) is named on its part in the map.
 */
export const namedSquares = (areas: readonly Area[], holesOf: (a: Area) => readonly (readonly Pt[])[] = () => [], rects?: readonly Rect[]): SquareOut[] => {
  const biggest = new Map<string, { a: Area; ring: readonly Pt[]; area: number }>();
  for (const a of areas) {
    if (!isNamedSquare(a.tags)) continue;
    const name = a.tags.name!;
    for (const ring of rects ? piecesInMap(a.ring, holesOf(a), rects) : [a.ring]) {
      const area = Math.abs(signedArea(ring));
      const was = biggest.get(name);
      if (area > 1 && (!was || area > was.area)) biggest.set(name, { a, ring, area });
    }
  }
  return [...biggest.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, { a, ring }]) => {
      const p = labelPoint(ring, holesOf(a));
      const alt = a.tags.alt_name;
      return { name, x: round(p.x), z: round(p.z), ...(alt ? { alt } : {}) };
    });
};

/** The squares whose names stand in the chunk (half-open rectangle). */
export const chunkSquares = (squares: readonly SquareOut[], r: Rect): SquareOut[] => squares.filter((s) => s.x >= r.minX && s.x < r.maxX && s.z >= r.minZ && s.z < r.maxZ);
