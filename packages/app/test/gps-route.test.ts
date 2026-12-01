import { describe, expect, it } from "vitest";
import { type PointXZ, pointInRingEvenOdd } from "@seki/core";
import { PAVILION_ANNEX, PAVILION_CORNERS, PAVILION_OUTLINE, WORLD_CHUNKS } from "@seki/sim";
import { findRoute, pullStraight, searchCells } from "../src/gps/route";
import { BLOCKED, CELL, OPEN, WALK, type WalkGrid, cellAt, cityWalkGrid } from "../src/gps/walk-grid";

/*
 * The GPS route (ADR-0106 stage 1): A* on the walking grid of Lublin's map data. A small grid by
 * hand for the search's rules, then the city's grid for routes the player walks.
 */

/** A grid from rows of text, north row last (z grows with the row): `#` blocked, `.` a walk, `,` open ground. */
const gridOf = (rows: readonly string[]): WalkGrid => {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const cost = new Uint8Array(w * h);
  rows.forEach((row, r) => [...row].forEach((ch, c) => (cost[r * w + c] = ch === "#" ? BLOCKED : ch === "." ? WALK : OPEN)));
  return { minX: 0, minZ: 0, w, h, cost };
};

/** Every point of the route at a tenth of a metre lies on a walkable cell. */
const walkable = (g: WalkGrid, pts: readonly number[]): boolean => {
  for (let k = 0; k + 3 < pts.length; k += 2) {
    const [ax, az, bx, bz] = [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number, pts[k + 3] as number];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 10);
    for (let s = 0; s <= n; s++) {
      const i = cellAt(g, ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n);
      if (i < 0 || g.cost[i] === BLOCKED) return false;
    }
  }
  return true;
};

/** Does the route (flat points) pass, at a tenth of a metre, inside the ring? */
const entersRing = (pts: readonly number[], ring: readonly PointXZ[]): boolean => {
  for (let k = 0; k + 3 < pts.length; k += 2) {
    const [ax, az, bx, bz] = [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number, pts[k + 3] as number];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 10);
    for (let s = 0; s <= n; s++) if (pointInRingEvenOdd(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n, ring)) return true;
  }
  return false;
};

describe("the GPS search on the grid", () => {
  it("goes through the gap of a wall, not over it", () => {
    const g = gridOf(["......", "......", "##.###", "......", "......"]);
    const route = findRoute(g, { x: 1, z: 1 }, { x: 11, z: 9 });
    expect(route).not.toBeNull();
    expect(walkable(g, route?.points ?? [])).toBe(true);
    // It crosses the wall's row (z 5) in the gap, x 4–6.
    const pts = route?.points ?? [];
    const crossing = pts.flatMap((_, k) => {
      if (k % 2 !== 0 || k + 3 >= pts.length) return [];
      const [ax, az, bx, bz] = [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number, pts[k + 3] as number];
      return (az - 5) * (bz - 5) <= 0 && az !== bz ? [ax + ((5 - az) / (bz - az)) * (bx - ax)] : [];
    });
    expect(crossing).toHaveLength(1);
    expect(crossing[0]).toBeGreaterThanOrEqual(4);
    expect(crossing[0]).toBeLessThanOrEqual(6);
  });

  it("never squeezes diagonally between the corners of two blocks", () => {
    // The south-west cell's only ways out are past two blocks that touch at a corner: sealed.
    const sealed = gridOf([".#.", "#..", "..."]);
    expect(searchCells(sealed, 0, 2 * 3 + 2)).toBeNull();
    // With the north block gone the way goes up first, then across.
    const open = gridOf([".#.", "...", "..."]);
    const cells = searchCells(open, 0, 2 * 3 + 2) ?? [];
    expect(cells[1]).toBe(3);
  });

  it("keeps to the walks: a sidewalk round a square of open ground beats the straight line over it", () => {
    const g = gridOf([".......", ".,,,,,.", ".,,,,,.", ".,,,,,.", "......."]);
    const cells = searchCells(g, 0, 4 * 7 + 6) ?? [];
    expect(cells.every((c) => g.cost[c] === WALK)).toBe(true);
  });

  it("pulls a path straight where nothing stands in the way, and keeps the corner where something does", () => {
    const g = gridOf(["......", "......", "......"]);
    expect(pullStraight(g, [0, 1, 2, 3, 4, 5])).toEqual([0, 5]);
    const walled = gridOf([".....", "..#..", "....."]);
    const path = searchCells(walled, 1 * 5 + 0, 1 * 5 + 4) ?? [];
    expect(pullStraight(walled, path).length).toBeGreaterThan(2);
  });

  it("ends outside a building whose middle is the goal, at the nearest open cell", () => {
    const g = gridOf(["......", ".####.", ".####.", "......"]);
    const route = findRoute(g, { x: 1, z: 1 }, { x: 6, z: 4 });
    const pts = route?.points ?? [];
    const end = cellAt(g, pts[pts.length - 2] as number, pts[pts.length - 1] as number);
    expect(g.cost[end]).not.toBe(BLOCKED);
    expect(Math.hypot((pts[pts.length - 2] as number) - 6, (pts[pts.length - 1] as number) - 4)).toBeLessThanOrEqual(2 * CELL);
  });

  it("finds nothing between two islands", () => {
    const g = gridOf(["..#..", "..#..", "..#.."]);
    expect(findRoute(g, { x: 1, z: 1 }, { x: 9, z: 5 })).toBeNull();
  });
});

describe("GPS routes in Lublin", () => {
  const g = cityWalkGrid();

  it("blocks the buildings and the river, opens the deptak", () => {
    // Krakowskie Przedmieście's deptak, Zamek's walls (w48500136 runs past (843, 233)), the Bystrzyca by W-3.
    expect(g.cost[cellAt(g, 100, -56)]).toBe(WALK);
    expect(g.cost[cellAt(g, 843.5, 260)]).toBe(BLOCKED);
  });

  it("walks the deptak to babcia Ume's spot almost straight (G-035's target)", () => {
    const route = findRoute(g, { x: 100, z: -56 }, { x: 328, z: -77 });
    expect(route).not.toBeNull();
    expect(walkable(g, route?.points ?? [])).toBe(true);
    expect(route?.length).toBeLessThan(1.1 * Math.hypot(228, 21));
  });

  it("walks from the deptak up to the castle's yard without crossing a building", () => {
    const route = findRoute(g, { x: 100, z: -56 }, { x: 886.2, z: 233.1 });
    expect(route).not.toBeNull();
    expect(walkable(g, route?.points ?? [])).toBe(true);
    expect(route?.length).toBeLessThan(1.5 * Math.hypot(786.2, 289.1));
  });

  it("blocks Alchemia's glass pavilion, a solid among the chunk's rooms, and leads round it (G-1071)", () => {
    const [a, b, c] = PAVILION_CORNERS;
    expect(g.cost[cellAt(g, (a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3)]).toBe(BLOCKED);
    expect(g.cost[cellAt(g, (PAVILION_ANNEX.minX + PAVILION_ANNEX.maxX) / 2, (PAVILION_ANNEX.minZ + PAVILION_ANNEX.maxZ) / 2)]).toBe(BLOCKED);
    // T1's way to the contract under the Kanałowa footbridge (seed 2) went from Bajkowskiego straight through its annex.
    const route = findRoute(g, { x: 418, z: -12 }, { x: 467, z: 35 });
    expect(route).not.toBeNull();
    expect(entersRing(route?.points ?? [], PAVILION_OUTLINE)).toBe(false);
  });

  it("blocks the ground the game digs out and leads round P-1's ramp trench and stair house by Alchemia (G-1072)", () => {
    const cuts = WORLD_CHUNKS.flatMap((c) => c.cuts ?? []).map((c) => c.bounds);
    for (const b of cuts) expect(g.cost[cellAt(g, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)], JSON.stringify(b)).toBe(BLOCKED);
    // T1's way back from the contract under the Kanałowa footbridge (seed 2) to Kaito went through the stair house's walls.
    const route = findRoute(g, { x: 467, z: 35 }, { x: 317, z: -99.75 });
    expect(route).not.toBeNull();
    const ring = (b: (typeof cuts)[number]): PointXZ[] => [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }];
    const near = cuts.filter((b) => b.maxX > 405 && b.minX < 430 && b.maxZ > -10 && b.minZ < 25);
    expect(near.length).toBeGreaterThanOrEqual(2);
    for (const b of near) expect(entersRing(route?.points ?? [], ring(b)), JSON.stringify(b)).toBe(false);
  });

  it("has no walk to the docks: Nabrzeże is reached by the metro (stage 2)", () => {
    expect(findRoute(g, { x: 328, z: -77 }, { x: 2600, z: 60 })).toBeNull();
  });
});
