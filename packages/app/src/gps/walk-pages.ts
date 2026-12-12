import { MAP_CHUNKS, WORLD_CHUNKS, WORLD_METRO, lazyArray } from "@seki/sim";
import type { LublinChunkData } from "@seki/sim/lublin";
import { type WalkSource, chunksPainted, walkPainter } from "./walk-paint";
import { CELL, type WalkGrid, wholeWindow } from "./walk-grid";

/**
 * The city's walking grid painted by page on first use (ADR-0115 B2): the route's search asks for a
 * cell (`WalkGrid.need`), and the page of `PAGE` × `PAGE` cells holding it is painted then, from the
 * chunks that reach into it, and kept. The grid's size comes from the chunks' bounds alone, so a new
 * game, whose first route runs a few hundred metres, paints the pages along it and reads the solids
 * (`props`, `street`, `rooms`) of the chunks there, not the whole city's. Patterns: Lazy Load (Fowler,
 * PoEAA) and Spatial Partition (Nystrom, "Game Programming Patterns"), as a virtual memory of pages
 * faulted in by the reader; the route is the one the grid painted whole gives (`walk-paint.ts`).
 */

/** Cells along a page's side: 128 m, a cell of the map city's (ADR-0115). */
export const PAGE = 64;

/** Lublin's map, its world's chunks and the metro's entrances, these listed on the first paint (ADR-0115 B3c5c3b, W6: built on the terrain). */
const CITY: WalkSource = { map: MAP_CHUNKS, world: WORLD_CHUNKS, entrances: lazyArray(() => WORLD_METRO.flatMap((s) => s.entrances)) };

/** An untouched grid over the chunks' bounds, `BLOCKED` everywhere. */
const emptyGrid = (chunks: readonly LublinChunkData[]): WalkGrid => {
  const minX = Math.floor(Math.min(...chunks.map((c) => c.bounds.minX)) / CELL) * CELL;
  const minZ = Math.floor(Math.min(...chunks.map((c) => c.bounds.minZ)) / CELL) * CELL;
  const maxX = Math.max(...chunks.map((c) => c.bounds.maxX));
  const maxZ = Math.max(...chunks.map((c) => c.bounds.maxZ));
  const w = Math.ceil((maxX - minX) / CELL);
  const h = Math.ceil((maxZ - minZ) / CELL);
  return { minX, minZ, w, h, cost: new Uint8Array(w * h) };
};

/** The walking grid of `source` painted whole, at once: what every page of the paged one adds up to (tests, tools). */
export const buildWalkGrid = (source: WalkSource = CITY): WalkGrid => {
  const g = emptyGrid(source.map);
  walkPainter(source).paint(g, wholeWindow(g));
  return g;
};

/** A walking grid painted by page; `painted` tells which pages are, by number (row by row of pages). */
export interface PagedWalkGrid extends WalkGrid {
  readonly need: (c: number, r: number) => void;
  readonly paints: () => number;
  painted(): number[];
}

/**
 * The walking grid of `source`, each page painted the first time a cell of it is needed. With `holds` (the map's
 * tiles round the player, ADR-0115 B3c6d3) a page whose paint would read a chunk whose content is not in stays
 * untouched (`BLOCKED`) and unpainted, so a later need paints it once its tiles came in: the route does not run
 * through it meanwhile (the search waiting for its tile is B3c7).
 */
export const pagedWalkGrid = (source: WalkSource = CITY, holds?: (at: { readonly x: number; readonly z: number }) => boolean): PagedWalkGrid => {
  const g = emptyGrid(source.map);
  const painter = walkPainter(source);
  const across = Math.ceil(g.w / PAGE);
  const down = Math.ceil(g.h / PAGE);
  const done = new Uint8Array(across * down);
  let count = 0;
  const paintPage = (pc: number, pr: number): void => {
    if (pc < 0 || pr < 0 || pc >= across || pr >= down || done[pr * across + pc] === 1) return;
    const win = { c0: pc * PAGE, c1: Math.min(g.w, (pc + 1) * PAGE) - 1, r0: pr * PAGE, r1: Math.min(g.h, (pr + 1) * PAGE) - 1 };
    if (holds && !chunksPainted(source, g, win).every(({ bounds: b }) => holds({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }))) return;
    done[pr * across + pc] = 1;
    count++;
    painter.paint(g, win);
  };
  // The cell's page, and at its edge the pages a step from it: a search asks once a cell it expands, not once a neighbour.
  const need = (c: number, r: number): void => {
    const pc = Math.floor(c / PAGE);
    const pr = Math.floor(r / PAGE);
    const ec = c - pc * PAGE;
    const er = r - pr * PAGE;
    paintPage(pc, pr);
    if (ec > 0 && ec < PAGE - 1 && er > 0 && er < PAGE - 1) return;
    for (let dr = er === 0 ? -1 : 0; dr <= (er === PAGE - 1 ? 1 : 0); dr++) for (let dc = ec === 0 ? -1 : 0; dc <= (ec === PAGE - 1 ? 1 : 0); dc++) paintPage(pc + dc, pr + dr);
  };
  return { ...g, need, paints: () => count, painted: () => [...done.keys()].filter((p) => done[p] === 1) };
};

let city: PagedWalkGrid | null = null;

/** Lublin's grid, its pages painted as the routes need them, and kept. */
export const cityWalkGrid = (): PagedWalkGrid => (city ??= pagedWalkGrid());

/** Lublin's grid over the map's tiles in (`holds`, ADR-0115 B3c6d3): a session's own, its pages painted once their tiles are in. */
export const heldWalkGrid = (holds: (at: { readonly x: number; readonly z: number }) => boolean): (() => PagedWalkGrid) => {
  let own: PagedWalkGrid | null = null;
  return () => (own ??= pagedWalkGrid(CITY, holds));
};
