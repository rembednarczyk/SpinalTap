import { MAP_CHUNKS, WORLD_CHUNKS, WORLD_METRO, lazyArray } from "@seki/sim";
import type { LublinChunkData } from "@seki/sim/lublin";
import { WALK_AREAS } from "../walk-areas.generated";
import { type WalkAreaTable, importedAreas } from "./walk-areas";
import { type HoldsAt, type WalkSource, walkPainter } from "./walk-paint";
import { CELL, type PageState, type WalkGrid, wholeWindow } from "./walk-grid";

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
  readonly need: (c: number, r: number) => PageState;
  readonly paints: () => number;
  painted(): number[];
  readonly release: () => void;
}

/**
 * The map's tiles round the player a grid is painted over (ADR-0115 B3c7, the page as a source of streaming): whether
 * the content round a point is in, a way to bring in the tiles the content of some chunks is counted from, which
 * rejects when one did not come, and a way to keep those tiles in till the page is painted (B3c8d, `hold`).
 */
export interface WalkTiles {
  readonly holds: HoldsAt;
  bring(chunks: readonly string[]): Promise<void>;
  /** Keeps the tiles of the chunks in till the returned release is called. */
  hold(chunks: readonly string[]): () => void;
}

/** The worst of two pages' states: a failed one, else one waiting, else ready. */
const worse = (a: PageState, b: PageState): PageState => (a === "failed" || b === "failed" ? "failed" : a === "wait" ? a : b);

/**
 * The walking grid of `source`, each page painted the first time a cell of it is needed. Over `tiles` (ADR-0115 B3c7)
 * a page whose paint would read the content of a tile not in (`lacks`: its chunks, and the ground under its solids'
 * parts, point by point) asks for those tiles and waits, unpainted: its need says `wait` until they come, and paints
 * it then, so the route is the one over the whole city's grid. One whose tiles did not come says `failed` once, and
 * the next need asks again. A page waiting holds the tiles it asked for till it is painted or they did not come (B3c8d,
 * k1657 and v1657): the stream lets go of the tiles off the player's ring, and without the hold those brought for a page
 * far from her would leave before it is painted, and the page would ask for them again and again. Pattern: Lazy Load
 * with a page fault served asynchronously (virtual memory's demand paging), the search the waiting reader; the hold is
 * the page pinned in memory while its fault is served. The city's grid labels each page's cells with their areas from
 * the import's `table` as it paints it (`WalkGrid.areas`, B3c7b); a grid of another source has none.
 */
export const pagedWalkGrid = (source: WalkSource = CITY, tiles?: WalkTiles, table: WalkAreaTable | null = source === CITY ? WALK_AREAS : null): PagedWalkGrid => {
  const g = emptyGrid(source.map);
  const painter = walkPainter(source);
  const labels = importedAreas(g, table, PAGE);
  const across = Math.ceil(g.w / PAGE);
  const down = Math.ceil(g.h / PAGE);
  const done = new Uint8Array(across * down);
  /** The pages waiting for their tiles, and those whose tiles did not come. */
  const waits = new Map<number, "wait" | "failed">();
  /** The holds on the tiles each page waiting asked for, let go once it is painted or its tiles did not come. */
  const holds = new Map<number, (() => void)[]>();
  const letGo = (p: number): void => {
    for (const release of holds.get(p) ?? []) release();
    holds.delete(p);
  };
  let count = 0;
  const paintPage = (pc: number, pr: number): PageState => {
    const p = pr * across + pc;
    if (pc < 0 || pr < 0 || pc >= across || pr >= down || done[p] === 1) return "ready";
    const waiting = waits.get(p);
    if (waiting === "failed") waits.delete(p);
    if (waiting) return waiting;
    const win = { c0: pc * PAGE, c1: Math.min(g.w, (pc + 1) * PAGE) - 1, r0: pr * PAGE, r1: Math.min(g.h, (pr + 1) * PAGE) - 1 };
    const lacking = tiles ? painter.lacks(g, win, tiles.holds) : [];
    if (tiles && lacking.length > 0) {
      waits.set(p, "wait");
      // Those it asked for before stay held too: the ground under its solids' parts is asked for once their chunks are in.
      holds.set(p, [...(holds.get(p) ?? []), tiles.hold(lacking)]);
      tiles.bring(lacking).then(
        () => waits.delete(p),
        () => {
          waits.set(p, "failed");
          letGo(p);
        },
      );
      return "wait";
    }
    letGo(p);
    done[p] = 1;
    count++;
    painter.paint(g, win);
    labels?.page(p, win);
    return "ready";
  };
  // The cell's page, and at its edge the pages a step from it: a search asks once a cell it expands, not once a neighbour.
  const need = (c: number, r: number): PageState => {
    const pc = Math.floor(c / PAGE);
    const pr = Math.floor(r / PAGE);
    const ec = c - pc * PAGE;
    const er = r - pr * PAGE;
    let state = paintPage(pc, pr);
    if (ec > 0 && ec < PAGE - 1 && er > 0 && er < PAGE - 1) return state;
    for (let dr = er === 0 ? -1 : 0; dr <= (er === PAGE - 1 ? 1 : 0); dr++) for (let dc = ec === 0 ? -1 : 0; dc <= (ec === PAGE - 1 ? 1 : 0); dc++) state = worse(state, paintPage(pc + dc, pr + dr));
    return state;
  };
  // A search given up lets go of what its pages waiting hold; each still waits for what it asked for, so a stale answer
  // does not let go of a hold taken after it, and the next need of the page asks for what it lacks then.
  const release = (): void => [...holds.keys()].forEach(letGo);
  return { ...g, need, paints: () => count, painted: () => [...done.keys()].filter((p) => done[p] === 1), release, ...(labels && { areas: labels.areas }) };
};

let city: PagedWalkGrid | null = null;

/** Lublin's grid, its pages painted as the routes need them, and kept. */
export const cityWalkGrid = (): PagedWalkGrid => (city ??= pagedWalkGrid());

/** Lublin's grid over the map's tiles round the player (ADR-0115 B3c7): a session's own, its pages painted once their tiles are in, which it asks for. */
export const heldWalkGrid = (tiles: WalkTiles): (() => PagedWalkGrid) => {
  let own: PagedWalkGrid | null = null;
  return () => (own ??= pagedWalkGrid(CITY, tiles));
};
