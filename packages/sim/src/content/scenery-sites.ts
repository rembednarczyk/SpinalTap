import type { Rect } from "./builders";
import type { SceneryItem } from "./lublin/city";
import { boxesMeet } from "./lublin/chunk-reach";
import { MAP_CHUNKS } from "./lublin/map-chunks";
import { lazy } from "./lazy";

/*
 * The scenery's parts by place (ADR-0115 A2 and B3c3b): the catalog asks a part for one chunk's views, and a part that
 * knows where its views stand before they are made makes them only for a chunk there. Pattern: Spatial Partition with a
 * broad phase over bounding boxes (Nystrom, "Game Programming Patterns"), as the game's scenes' sites (`GAME_SCENES`),
 * and Lazy Load (Fowler, PoEAA): a scene's views are made the first time a chunk its site meets asks for them, so the
 * start's chunks make no view of the quay and read none of its terrain.
 */

/** The views of the scenery's list (ADR-0115 A2): a chunk's in the list's order, or the whole list. */
export interface SceneryParts {
  /** A chunk's views in the whole list's order: what the catalog streams in with the chunk. */
  of(chunk: string): readonly SceneryItem[];
  /** Every view in the list's order: the whole city. */
  all(): readonly SceneryItem[];
}

/** Horizontal distance from a point to a rectangle; 0 inside. */
export const distanceToRect = (x: number, z: number, r: Rect): number =>
  Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/** The map chunk a piece of content belongs to: the first holding its point, or the nearest. */
export const mapChunkOf = (x: number, z: number): string => {
  let best = MAP_CHUNKS[0]?.id ?? "";
  let bestD = Infinity;
  for (const c of MAP_CHUNKS) {
    const d = distanceToRect(x, z, c.bounds);
    if (d === 0) return c.id;
    if (d < bestD) {
      bestD = d;
      best = c.id;
    }
  }
  return best;
};

/** Each map chunk's bounds by its id (the index's, no chunk's content). */
export const MAP_BOUNDS: ReadonlyMap<string, Rect> = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));

/**
 * A part of the list whose views stand in `site`: made whole the first time a chunk whose bounds meet the site asks,
 * and handed out by the chunk each view names. A view's chunk holds the point that picks it (`mapChunkOf`), so with
 * that point in the site the chunk meets the site (a test pins it for every sited part): a chunk off the site would
 * get no view of it anyway, and asks without making any.
 */
export const sitedScenery = (site: Rect, make: () => readonly SceneryItem[]): SceneryParts => {
  const all = lazy(make);
  return {
    of: (chunk) => {
      const bounds = MAP_BOUNDS.get(chunk);
      return bounds && boxesMeet(site, bounds, 0) ? all().filter((s) => s.chunk === chunk) : [];
    },
    all,
  };
};

/** A part of the list whose views name `chunk` (Alchemia's, ADR-0074): made on that chunk's first ask. */
export const chunkOwnScenery = (chunk: string, make: () => readonly SceneryItem[]): SceneryParts => {
  const all = lazy(make);
  return { of: (c) => (c === chunk ? all().filter((s) => s.chunk === c) : []), all };
};

/** Parts one after another, in the list's order: a chunk's views part by part, the whole list made once. */
export const joinedScenery = (parts: readonly SceneryParts[]): SceneryParts => ({
  of: (chunk) => parts.flatMap((p) => p.of(chunk)),
  all: lazy(() => parts.flatMap((p) => p.all())),
});
