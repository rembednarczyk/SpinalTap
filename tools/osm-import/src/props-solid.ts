/**
 * The solids of the street furniture as the simulation builds them (ADR-0050), kept apart while
 * the plan is placed: a piece placed later must not stand in one placed before (a bin in a
 * tree's trunk, a road lamp in a trolley pole).
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { furniturePrisms, furnitureRadius } from "../../../packages/sim/src/content/lublin/furniture.ts";
import type { Pt } from "./geometry.ts";

type Poly = readonly Pt[];

interface Solid {
  readonly prop: string;
  readonly p: Pt;
  readonly r: number;
  readonly parts: readonly Poly[];
}

const CELL = 4;

/** How deep two convex polygons run into each other (m), by separating axes; 0 when apart. */
const depth = (a: Poly, b: Poly): number => {
  let least = Infinity;
  for (const poly of [a, b])
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k]!;
      const q = poly[(k + 1) % poly.length]!;
      const len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      const nx = -(q.z - p.z) / len;
      const nz = (q.x - p.x) / len;
      const sa = a.map((v) => v.x * nx + v.z * nz);
      const sb = b.map((v) => v.x * nx + v.z * nz);
      least = Math.min(least, Math.min(Math.max(...sa), Math.max(...sb)) - Math.max(Math.min(...sa), Math.min(...sb)));
      if (least <= 0) return 0;
    }
  return least;
};

/** The convex hull of points (monotone chain), counter-clockwise. */
const hull = (pts: readonly Pt[]): Pt[] => {
  const s = [...pts].sort((a, b) => a.x - b.x || a.z - b.z);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const half = (list: readonly Pt[]) => {
    const out: Pt[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half([...s].reverse())];
};

/**
 * The ground a piece takes: the hull of all its parts, so nothing stands between a stall's
 * posts or inside a shelter, under the canvas or the roof the renderer draws over them.
 */
const solidOf = (item: StreetPropItem): Solid => ({
  prop: item.prop,
  p: { x: item.x, z: item.z },
  r: furnitureRadius(item),
  parts: [hull(furniturePrisms(item).flatMap((pr) => pr.points.map((q) => ({ x: item.x + q.x, z: item.z + q.z }))))],
});

/**
 * A stall keeps room round it from the street's fixed pieces (G-073): a buyer stands at its counter, so it is set
 * 0.9 m clear of a tree, a bike rack, a ticket machine and an advertising column, not only off their solids.
 */
const STALL_ROOM = { margin: 0.9, from: new Set(["tree", "bike-rack", "ticket-machine", "advertising-column"]) } as const;

/** A convex polygon grown by `m` each way (the hull of its corners moved ±m on both axes: a little more than an offset). */
const grown = (poly: Poly, m: number): Poly => hull(poly.flatMap((q) => [-m, m].flatMap((dx) => [-m, m].map((dz) => ({ x: q.x + dx, z: q.z + dz })))));

/** Kinds left out: bollards stand in tight rows of their own, a cover has no solid. */
const LOOSE: ReadonlySet<string> = new Set(["bollard", "manhole"]);

/** The solids of the pieces placed so far, in a grid of 4 m cells (`SolidIndex` is the simulation's). */
export class PropSolidIndex {
  /** The solids by their centres: one further than the reach of the largest is no clash. */
  private readonly grid = new SpatialHash<Solid>(CELL);
  private reach = 0;

  /** Does the piece's solid run into one already kept? */
  clashes(item: StreetPropItem): boolean {
    if (LOOSE.has(item.prop)) return false;
    const s = solidOf(item);
    if (s.r === 0) return false;
    const room = item.prop === "market-stall" ? STALL_ROOM.margin : 0;
    const roomy = room > 0 ? s.parts.map((b) => grown(b, room)) : s.parts;
    const far = s.r + this.reach + room;
    return this.grid.some(s.p.x - far, s.p.z - far, s.p.x + far, s.p.z + far, (o) => {
      const keep = room > 0 && STALL_ROOM.from.has(o.prop);
      if (Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) >= o.r + s.r + (keep ? room * Math.SQRT2 : 0)) return false;
      return o.parts.some((a) => (keep ? roomy : s.parts).some((b) => depth(a, b) > 0));
    });
  }

  add(item: StreetPropItem): void {
    if (LOOSE.has(item.prop)) return;
    const s = solidOf(item);
    if (s.r === 0) return;
    this.reach = Math.max(this.reach, s.r);
    this.grid.insertPoint(s, s.p.x, s.p.z);
  }
}

/** Slides along the piece's side (the kerb, the bench row), then to its front or back, nearest first (m). */
const SLIDES = [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6];

/**
 * The piece where its solid keeps out of the kept ones: where it stands, else slid to the
 * nearest spot `fits` accepts, at the 0.1 m the chunks keep; null when none is clear.
 */
export const clearSpot = (solids: PropSolidIndex, item: StreetPropItem, fits: (p: Pt) => boolean, move = false): StreetPropItem | null => {
  // `move`: its own point does not fit either (a shrub on a flight's edge, G-1055), so it looks round as one clashing would.
  if (!move && !solids.clashes(item)) return item;
  // The renderer's frame: the front is +z turned by the yaw, the side +x.
  const side = { x: Math.cos(item.yaw), z: -Math.sin(item.yaw) };
  const front = { x: Math.sin(item.yaw), z: Math.cos(item.yaw) };
  for (const d of [side, front])
    for (const s of SLIDES) {
      const q = { x: Math.round((item.x + d.x * s) * 10) / 10 + 0, z: Math.round((item.z + d.z * s) * 10) / 10 + 0 };
      const moved = { ...item, x: q.x, z: q.z };
      if (fits(q) && !solids.clashes(moved)) return moved;
    }
  return null;
};
