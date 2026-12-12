/**
 * The check of `pnpm ring:edge` (`ring-edge.ts`, curator's probe k1632 as a tool, decision of 12.12): wherever the
 * player stands, the renderer's reads of the map data round the chunks it draws hit only tiles the registry holds
 * there. Held: the tiles with a chunk within `MAP_TILE_DRAW_RADIUS` of the point and the tiles their rows of
 * `CONTENT_REACH` name (`withContentReach`, as `openMapTiles` and the registry take them); drawn: the chunks within the
 * far ring's unload radius (`SCENERY_FAR_UNLOAD_RADIUS`, the worst case: a chunk kept to it). A reader with reach `R`
 * reads round a drawn chunk the chunks whose bounds come within `R` of its own along each axis (`MAP_REACH.near`,
 * `SpatialHash` boxes). Over a grid of points round the map and at the named points.
 *
 * Pattern: Spatial Partition (Nystrom, "Game Programming Patterns"), the points grouped by what they hold and draw, so
 * each group is checked once.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAP_TILE_DRAW_RADIUS, type MapTileIndex, SCENERY_FAR_UNLOAD_RADIUS, mapTilesWithin } from "../../../packages/core/src/ports/map-tile-port.ts";
import { MEMORIAL_CLEAR } from "../../../packages/sim/src/content/remembrance.ts";
import { withContentReach } from "../../../packages/sim/src/content/lublin/tile-registry.ts";
import { SPAN_MAX } from "../../../packages/engine/src/renderer/mapcity/canyon-plan.ts";
import { LANDMARK_CONTEXT } from "../../../packages/engine/src/renderer/mapcity/landmarks/match.ts";
import { AT_SLACK } from "../../../packages/engine/src/renderer/mapcity/map-reach.ts";
import type { ProbePoint } from "./reach-probe.ts";

export { CONTENT_REACH } from "../../../packages/sim/src/content/lublin/tiles.ts";
export { readIndex } from "../../osm-import/src/tile-files.ts";

type Rows = Readonly<Record<string, readonly string[]>>;
type Bounds = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };

/** A reader of the renderer: how far round a drawn chunk's bounds it reads (m), and where that comes from. */
export interface RingReader {
  readonly name: string;
  readonly reach: number;
  readonly source: string;
}

const POLES = "packages/engine/src/renderer/mapcity/utility-poles.ts";
const STEPS = "packages/engine/src/renderer/mapcity/steps-osm.ts";

/** A module's own numeric constant `const NAME = <number>;` (exported or not) read from its source. */
export const constIn = (root: string, file: string, name: string): number => {
  const m = new RegExp(`^(?:export )?const ${name} = (-?\\d+(?:\\.\\d+)?);`, "m").exec(readFileSync(join(root, file), "utf8"));
  if (!m) throw new Error(`ring:edge: no \`const ${name} = <number>;\` in ${file}: export it and read it here`);
  return Number(m[1]);
};

/**
 * The renderer's readers of the map data round a drawn chunk. A place a reader asks about (a lamp, a band of steps, a
 * view) lies within `AT_SLACK` of its chunk's bounds (tested in `map-reach-readers.test.ts`), so its reach from the
 * chunk is its own plus `AT_SLACK`. Canyons and places of remembrance read no tiles today, listed as the curator
 * counts the renderer's reaches (k1635).
 */
export const renderReaders = (root: string): RingReader[] => {
  const street = constIn(root, POLES, "STREET_REACH");
  const run = Math.hypot(constIn(root, STEPS, "OFF"), constIn(root, STEPS, "PAST_END"));
  return [
    { name: "zabytki", reach: LANDMARK_CONTEXT, source: "landmarks/match.ts: chunksNearBox(chunk, LANDMARK_CONTEXT)" },
    { name: "pamięć", reach: MEMORIAL_CLEAR + SPAN_MAX, source: "map-building.ts: MEMORIAL_CLEAR + SPAN_MAX" },
    { name: "kaniony", reach: SPAN_MAX + AT_SLACK, source: "map-city.ts: SPAN_MAX + AT_SLACK" },
    { name: "słupy", reach: street + 2 * AT_SLACK, source: "utility-poles.ts: STREET_REACH + AT_SLACK od latarni w AT_SLACK" },
    { name: "schody", reach: run + 2 * AT_SLACK, source: "steps-osm.ts: RUN_REACH + AT_SLACK od pasa w AT_SLACK" },
    { name: "widoki", reach: 2 * AT_SLACK, source: "map-reach.ts keyedAt: AT_SLACK od widoku w AT_SLACK" },
  ];
};

/** `CONTENT_REACH` from the text of `content-reach.generated.ts` (a ref's, by `git show`). */
export const parseContentReach = (text: string): Rows => {
  const rows: Record<string, readonly string[]> = {};
  for (const m of text.matchAll(/"(-?\d+_-?\d+)": (\[[^\]]*\])/g)) rows[m[1]!] = JSON.parse(m[2]!) as string[];
  if (Object.keys(rows).length === 0) throw new Error("ring:edge: no rows in the text of CONTENT_REACH");
  return rows;
};

export interface RingChunk {
  readonly id: string;
  readonly tile: string;
  readonly bounds: Bounds;
}

const axisGap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const distance = (b: Bounds, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/** A group of points that hold the same tiles and draw the same chunks. */
export interface RingGroup {
  readonly within: readonly string[];
  readonly drawn: readonly RingChunk[];
  points: number;
  readonly first: { readonly x: number; readonly z: number };
  readonly named: string[];
}

export interface RingGrid {
  readonly chunks: readonly RingChunk[];
  readonly groups: readonly RingGroup[];
  readonly points: number;
}

/** The points of a grid `step` apart over the map and its draw radius round it, and the named ones, by group. */
export const ringGroups = (index: MapTileIndex, step: number, named: readonly ProbePoint[], heldRadius = MAP_TILE_DRAW_RADIUS, drawRadius = SCENERY_FAR_UNLOAD_RADIUS): RingGrid => {
  const chunks = index.tiles.flatMap((t) => t.chunks.map((c) => ({ id: c.id, tile: t.id, bounds: c.bounds })));
  const box = chunks.reduce((a, c) => ({ minX: Math.min(a.minX, c.bounds.minX), maxX: Math.max(a.maxX, c.bounds.maxX), minZ: Math.min(a.minZ, c.bounds.minZ), maxZ: Math.max(a.maxZ, c.bounds.maxZ) }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
  const groups = new Map<string, RingGroup>();
  let points = 0;
  const add = (x: number, z: number, name?: string) => {
    const within = mapTilesWithin(index, x, z, heldRadius);
    const drawn = chunks.filter((c) => distance(c.bounds, x, z) <= drawRadius);
    const key = `${within.join()}|${drawn.map((c) => c.id).join()}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { within, drawn, points: 0, first: { x, z }, named: [] }));
    if (name === undefined) {
      g.points++;
      points++;
    } else g.named.push(name);
  };
  const r = Math.max(heldRadius, drawRadius) + step;
  for (let x = Math.floor((box.minX - r) / step) * step; x <= box.maxX + r; x += step) for (let z = Math.floor((box.minZ - r) / step) * step; z <= box.maxZ + r; z += step) add(x, z);
  for (const p of named) add(p.x, p.z, p.name);
  return { chunks, groups: [...groups.values()], points };
};

/** A read of a tile not held: the reader, the chunk drawn, the chunk read and its tile; the points where it happens. */
export interface RingMiss {
  readonly reader: string;
  readonly drawn: string;
  readonly read: string;
  readonly tile: string;
  readonly first: { readonly x: number; readonly z: number };
  points: number;
  readonly named: string[];
}

/** The chunks a reader of `reach` reads round each chunk: those whose bounds come within it along each axis. */
export const chunkReads = (chunks: readonly RingChunk[], reach: number): Map<RingChunk, RingChunk[]> =>
  new Map(chunks.map((c) => [c, chunks.filter((k) => axisGap(c.bounds, k.bounds) <= reach)]));

/** The reads of tiles not held, over the grid's groups, with the rows `rows`. */
export const ringMisses = (index: MapTileIndex, grid: RingGrid, rows: Rows, readers: readonly RingReader[]): RingMiss[] => {
  const reads = new Map(readers.map((r) => [r.name, chunkReads(grid.chunks, r.reach)]));
  const misses = new Map<string, RingMiss>();
  for (const g of grid.groups) {
    const held = new Set(withContentReach(index, g.within, rows));
    for (const r of readers)
      for (const c of g.drawn)
        for (const k of reads.get(r.name)!.get(c)!) {
          if (held.has(k.tile)) continue;
          const key = `${r.name}|${c.id}|${k.id}`;
          let m = misses.get(key);
          if (!m) misses.set(key, (m = { reader: r.name, drawn: c.id, read: k.id, tile: k.tile, first: g.first, points: 0, named: [] }));
          m.points += g.points;
          m.named.push(...g.named);
        }
  }
  return [...misses.values()];
};

/** The tiles held at each group with two sets of rows: the groups where they differ, by the tiles gone and come. */
export const ringChanges = (index: MapTileIndex, grid: RingGrid, before: Rows, after: Rows): { gone: string; came: string; points: number; first: { x: number; z: number } }[] => {
  const out = new Map<string, { gone: string; came: string; points: number; first: { x: number; z: number } }>();
  for (const g of grid.groups) {
    const [b, a] = [new Set(withContentReach(index, g.within, before)), new Set(withContentReach(index, g.within, after))];
    const gone = [...b].filter((t) => !a.has(t)).join(" ");
    const came = [...a].filter((t) => !b.has(t)).join(" ");
    if (!gone && !came) continue;
    const e = out.get(`${gone}|${came}`) ?? { gone, came, points: 0, first: g.first };
    e.points += g.points;
    out.set(`${gone}|${came}`, e);
  }
  return [...out.values()].sort((p, q) => q.points - p.points);
};

/** The smallest reach (a multiple of `step` up to `max`) that reads a tile not held somewhere, or null. */
export const firstMissingReach = (index: MapTileIndex, grid: RingGrid, rows: Rows, step = 10, max = 500): number | null => {
  for (let r = step; r <= max; r += step) if (ringMisses(index, grid, rows, [{ name: "próba", reach: r, source: "" }]).length > 0) return r;
  return null;
};
