import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLAYER_SPAWN } from "@seki/sim";
import { areaOf, findRoute, nearestOpen, searchCells } from "../src/gps/route";
import { BLOCKED, CELL, type WalkGrid } from "../src/gps/walk-grid";
import { PAGE, buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";
import { WALK_AREAS } from "../src/walk-areas.generated";
import { walkAreaTable, walkAreasText } from "./fixtures/walk-areas";

/*
 * The walking grid's areas labelled by the map's import (ADR-0115 B3c7b, the curator's k1657): the table is what the
 * city's grid painted whole gives, and the label the grid painted by page takes from it for each walkable cell is the
 * one a flood from any cell of its area gives, on every area. `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table
 * again.
 */

const TABLE = new URL("../src/walk-areas.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

let whole: WalkGrid | null = null;
/** The city's grid painted whole, once for the file. */
const wholeGrid = (): WalkGrid => (whole ??= buildWalkGrid());

const START = { x: PLAYER_SPAWN.position.x, z: PLAYER_SPAWN.position.z };
/** The docks, across the gap T-022: no way leads there on foot. */
const DOCKS = { x: 2600, z: 60 };

describe("the walking grid's areas labelled by the map's import (ADR-0115 B3c7b)", () => {
  it("is the table the city's walking grid painted whole gives", () => {
    const text = walkAreasText(walkAreaTable(wholeGrid(), PAGE));
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the grid and the table differ: `pnpm map:bake` writes the table again").toBe(text);
  });

  it("labels each walkable cell of the grid painted by page as a flood from any cell of its area does, on every area", () => {
    if (WRITE) return;
    const all = wholeGrid();
    const g = pagedWalkGrid();
    for (let r = 0; r < g.h; r += PAGE) for (let c = 0; c < g.w; c += PAGE) g.need(c, r);
    // Every cell's cost, read in one pass: `toEqual` on the grid's million cells was nearly half the test's time (G-1816).
    expect(g.cost.length).toBe(all.cost.length);
    const differs = g.cost.findIndex((c, i) => c !== all.cost[i]);
    expect(differs, `cell ${differs}: ${g.cost[differs]} painted by page, ${all.cost[differs]} whole`).toBe(-1);
    const imported = g.areas!.label;
    // Floods over the grid painted whole, as over one painted by page: each from the first cell of an area of the import's.
    const flood: WalkGrid = { ...all, need: () => "ready" };
    const firsts = new Map<number, number>();
    for (let i = 0; i < imported.length; i++) if (imported[i] !== 0 && !firsts.has(imported[i] as number)) firsts.set(imported[i] as number, i);
    expect(firsts.size).toBe(WALK_AREAS.count);
    const nowhere = all.cost.indexOf(BLOCKED);
    for (const cell of firsts.values()) expect(searchCells(flood, cell, nowhere)).toBeNull();
    // One area of the floods for each of the import's, and the other way round; a blocked cell in none.
    const toFlood = new Map<number, number>();
    const toImport = new Map<number, number>();
    const odd: number[] = [];
    for (let i = 0; i < imported.length; i++) {
      const a = imported[i] as number;
      const f = areaOf(flood, i);
      if (all.cost[i] === BLOCKED ? a !== 0 || f !== 0 : f === 0 || (toFlood.get(a) ?? f) !== f || (toImport.get(f) ?? a) !== a) odd.push(i);
      toFlood.set(a, f);
      toImport.set(f, a);
    }
    expect(odd.slice(0, 5)).toEqual([]);
  });

  it("ends the first search to a goal with no way after painting the pages of its two ends, without a flood", () => {
    const g = pagedWalkGrid();
    expect(findRoute(g, START, DOCKS)).toBeNull();
    // A page round each end, and the pages a step from them at their edge; the flood painted 66 (B3c7).
    expect(g.painted().length).toBeLessThanOrEqual(8);
    const flooded = pagedWalkGrid(undefined, undefined, null);
    expect(findRoute(flooded, START, DOCKS)).toBeNull();
    expect(flooded.painted().length).toBeGreaterThan(50);
  });

  it("drops the import's areas for good when a page has not as many as the table says, and searches as without them", () => {
    // The goal's page stale: the start's, painted first, labelled by then, and dropped with the rest.
    const at = Math.floor((DOCKS.z - WALK_AREAS.minZ) / CELL / PAGE) * Math.ceil(WALK_AREAS.w / PAGE) + Math.floor((DOCKS.x - WALK_AREAS.minX) / CELL / PAGE);
    const stale = { ...WALK_AREAS, pages: WALK_AREAS.pages.map((p, i) => (i === at ? [...p, 1] : p)) };
    const g = pagedWalkGrid(undefined, undefined, stale);
    expect(findRoute(g, START, DOCKS)).toBeNull();
    expect(g.painted().length).toBeGreaterThan(50);
    for (const to of [{ x: 328, z: -77 }, { x: -190, z: -260 }]) expect(findRoute(g, START, to)).toEqual(findRoute(wholeGrid(), START, to));
    // A page of Nabrzeże painted after: no area from the table.
    expect(g.areas!.label[nearestOpen(g, 2450, 300)]).toBe(0);
    // A table of another grid's shape gives none.
    expect(pagedWalkGrid(undefined, undefined, { ...WALK_AREAS, w: WALK_AREAS.w + 1 }).areas).toBeUndefined();
  });
});
