import { BLOCKED, type CellWindow, STEP_DX, STEP_DZ, type WalkAreas, type WalkGrid, shut } from "./walk-grid";

/**
 * The connected areas of the city's walking grid, labelled by the map's import (ADR-0115 B3c7b): `pnpm map:bake` paints
 * the grid whole, labels its areas (connected component labeling, Rosenfeld and Pfaltz 1966) and writes, page by page,
 * the city-wide area of each of the page's own areas (`walk-areas.generated.ts`). The grid painted by page labels a
 * page's own areas as it paints it, which needs no other page, and takes their city-wide areas from the table: the
 * search's start values for its areas (`route.ts`), so a search to a goal with no way ends before it floods the
 * start's side (B3c7 left the first flood, which over a bigger map would bring in its tiles). An index of the areas per
 * page, as a virtual memory's page table: a page fault reads the page's entry, not the city.
 */

/** The table of the city's areas, page by page, for a grid of this shape. */
export interface WalkAreaTable {
  readonly minX: number;
  readonly minZ: number;
  readonly w: number;
  readonly h: number;
  /** Cells along a page's side. */
  readonly page: number;
  /** The city's areas, labelled 1… in the order of their first cell, row by row. */
  readonly count: number;
  /** Per page, row by row of pages: the city-wide area of each of the page's own areas, in the order of their first cell in it. */
  readonly pages: readonly (readonly number[])[];
}

/** The areas within a window of a grid. */
export interface WindowAreas {
  /** A label per cell of the window, row by row: 1… in the order of their first cell, 0 where blocked. */
  readonly label: Uint32Array;
  readonly count: number;
}

/**
 * The areas within `win` of `g`: walkable cells joined by the search's steps (`route.ts`: eight neighbours, a
 * diagonal only past two sides not `shut`), taking only steps between cells of the window. A page's own areas, or,
 * over the whole grid, the city's.
 */
export const windowAreas = (g: WalkGrid, win: CellWindow): WindowAreas => {
  const ww = win.c1 - win.c0 + 1;
  const wh = win.r1 - win.r0 + 1;
  const label = new Uint32Array(ww * wh);
  const stack = new Int32Array(ww * wh);
  const { w, cost } = g;
  let count = 0;
  for (let i = 0; i < label.length; i++) {
    if (label[i] !== 0 || cost[(win.r0 + Math.floor(i / ww)) * w + win.c0 + (i % ww)] === BLOCKED) continue;
    label[i] = ++count;
    let top = 0;
    stack[top++] = i;
    while (top > 0) {
      const cur = stack[--top] as number;
      const lc = cur % ww;
      const lr = (cur - lc) / ww;
      const cc = win.c0 + lc;
      const cr = win.r0 + lr;
      for (let d = 0; d < 8; d++) {
        const nlc = lc + (STEP_DX[d] as number);
        const nlr = lr + (STEP_DZ[d] as number);
        if (nlc < 0 || nlr < 0 || nlc >= ww || nlr >= wh) continue;
        const n = nlr * ww + nlc;
        if (label[n] !== 0) continue;
        const nc = cc + (STEP_DX[d] as number);
        const nr = cr + (STEP_DZ[d] as number);
        if (cost[nr * w + nc] === BLOCKED) continue;
        if (d >= 4 && (shut(cost[cr * w + nc] as number) || shut(cost[nr * w + cc] as number))) continue;
        label[n] = count;
        stack[top++] = n;
      }
    }
  }
  return { label, count };
};

/** The areas a grid painted by page labels from the import's table as it paints its pages. */
export interface ImportedAreas {
  /** The labels so far: a painted page's walkable cells with their city-wide area, 0 elsewhere. */
  readonly areas: WalkAreas;
  /** Labels the page `p` (row by row of pages), its cells `win`, just painted. */
  page(p: number, win: CellWindow): void;
}

/**
 * The import's areas for `g`, painted by pages of `page` cells, or null when the table is for another grid. A page whose
 * own areas are not as many as the table says (a table older than the map) drops them all, those of floods too, for
 * good: the search then labels the areas by its floods alone, as without the table.
 */
export const importedAreas = (g: WalkGrid, table: WalkAreaTable | null, page: number): ImportedAreas | null => {
  if (!table || table.minX !== g.minX || table.minZ !== g.minZ || table.w !== g.w || table.h !== g.h || table.page !== page) return null;
  const areas: WalkAreas = { label: new Uint32Array(g.w * g.h), count: table.count };
  let off = false;
  return {
    areas,
    page: (p, win) => {
      if (off) return;
      const own = windowAreas(g, win);
      const city = table.pages[p] ?? [];
      if (own.count !== city.length) {
        off = true;
        areas.label.fill(0);
        areas.count = 0;
        return;
      }
      const ww = win.c1 - win.c0 + 1;
      for (let i = 0; i < own.label.length; i++) {
        const l = own.label[i] as number;
        if (l !== 0) areas.label[(win.r0 + Math.floor(i / ww)) * g.w + win.c0 + (i % ww)] = city[l - 1] as number;
      }
    },
  };
};
