import { describe, expect, it } from "vitest";
import { PLAYER_SPAWN } from "@seki/sim";
import { createGpsTracker } from "../src/gps/gps-tracker";
import { findRoute } from "../src/gps/route";
import { BLOCKED, type PageState, WALK, type WalkGrid } from "../src/gps/walk-grid";
import { buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";

/*
 * The areas of the walking grid a search flooded whole (ADR-0115 B3c7, G-1117; connected component labeling, done
 * lazily by the floods): a search that finds no way labels every cell its start reaches, and the next one from a
 * cell of that area to a goal off it ends without flooding it again. Before, a goal with no way on foot (the docks)
 * flooded the start's side of the river again every 4 m the player walked. The routes stay those of the grid painted
 * whole. The city's grid has the areas the map's import labelled (B3c7b, `walk-areas.test.ts`): without them, the first
 * search floods.
 */

const START = { x: PLAYER_SPAWN.position.x, z: PLAYER_SPAWN.position.z };
/** The docks, across the river: no way leads there on foot (ADR-0115 B2). */
const DOCKS = { x: 2600, z: 60 };
/** The quay's east, on the docks' side. */
const QUAY = { x: 2800, z: 400 };
/** Cells a search asks for past which it flooded: the start's side of the river is some hundred thousand, a search ended by its area a few. */
const FLOOD = 10_000;

/** The grid with each need counted. */
const counting = (g: WalkGrid): { readonly grid: WalkGrid; needs(): number } => {
  let needs = 0;
  return { grid: { ...g, need: (c, r) => (needs++, g.need!(c, r)) }, needs: () => needs };
};

/** A grid `w` × `h` of `WALK`, `blocked` cells shut, each read through a need (as a grid painted by page) or, `whole`, without one. */
const toy = (w: number, h: number, blocked: (c: number, r: number) => boolean, whole = false): WalkGrid => {
  const cost = new Uint8Array(w * h);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cost[r * w + c] = blocked(c, r) ? BLOCKED : WALK;
  return whole ? { minX: 0, minZ: 0, w, h, cost } : { minX: 0, minZ: 0, w, h, cost, need: (): PageState => "ready" };
};

describe("the walking grid's areas a flood labelled (ADR-0115 B3c7, G-1117)", () => {
  it.each([
    ["once, without the import's areas", null, [0]],
    ["never, with the import's areas", undefined, []],
  ] as const)("floods the start's side %s on a march of 40 m towards the docks, where no way leads on foot", (_, table, floods0) => {
    const { grid, needs } = counting(pagedWalkGrid(undefined, undefined, table));
    // Without the metro's stations (ADR-0106 stage 2 leads there by metro, `gps-metro.test.ts`): no way at all.
    const track = createGpsTracker(() => grid, null, []);
    const [dx, dz] = [DOCKS.x - START.x, DOCKS.z - START.z];
    const len = Math.hypot(dx, dz);
    const floods: number[] = [];
    for (let m = 0; m <= 40; m++) {
      const before = needs();
      expect(track({ x: START.x + (dx * m) / len, z: START.z + (dz * m) / len }, { ...DOCKS, to: "waypoint" })).toBeNull();
      if (needs() - before > FLOOD) floods.push(m);
    }
    // Searched again every 4 m: at once from the area the first flood, or the import, labelled.
    expect(floods).toEqual(floods0);
  });

  it("leads, after the flood, as over the grid painted whole: nowhere across the river, the same ways on either side", () => {
    const whole = buildWalkGrid();
    const g = pagedWalkGrid();
    expect(findRoute(g, START, DOCKS)).toBeNull();
    for (const [from, to] of [
      [START, { x: 328, z: -77 }],
      [START, { x: -190, z: -260 }],
      [DOCKS, QUAY],
      [QUAY, START],
      [START, QUAY],
    ] as const) {
      expect(findRoute(g, from, to), JSON.stringify([from, to])).toEqual(findRoute(whole, from, to));
    }
  });

  it("labels no area of a search cut short by its limit: a goal past the cells it closed is still led to", () => {
    // A million open cells, the goal in a shut pocket: the search gives up after its limit with the far corner unclosed.
    const pocket = (c: number, r: number) => Math.max(Math.abs(c - 990), Math.abs(r - 990)) === 3;
    const g = toy(1000, 1000, pocket);
    expect(findRoute(g, { x: 10, z: 10 }, { x: 1981, z: 1981 })).toBeNull();
    expect(findRoute(g, { x: 10, z: 10 }, { x: 1981, z: 11 })).not.toBeNull();
  });

  it("labels no area of a grid painted whole, which may change between searches", () => {
    // A wall across a field of 10 × 10 cells, then a gap in it.
    const g = toy(10, 10, (c) => c === 5, true);
    expect(findRoute(g, { x: 1, z: 1 }, { x: 17, z: 1 })).toBeNull();
    g.cost[9 * 10 + 5] = WALK;
    expect(findRoute(g, { x: 1, z: 1 }, { x: 17, z: 1 })).not.toBeNull();
  });
});
