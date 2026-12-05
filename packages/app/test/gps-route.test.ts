import { describe, expect, it } from "vitest";
import { type PointXZ, pointInRingEvenOdd } from "@seki/core";
import { PAVILION_ANNEX, PAVILION_CORNERS, PAVILION_OUTLINE, STEP_HEIGHT, WORLD_CHUNKS, ground, propEntity } from "@seki/sim";
import { findRoute, pullStraight, searchCells } from "../src/gps/route";
import { BLOCKED, BODY_RADIUS, CELL, OPEN, WALK, type WalkGrid, cellAt, costOf } from "../src/gps/walk-grid";
import { cityWalkGrid } from "../src/gps/walk-pages";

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
      if (i < 0 || costOf(g, i) === BLOCKED) return false;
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

/** Every point of the route at a tenth of a metre, as [x, z]. */
const samples = (pts: readonly number[]): [number, number][] => {
  const out: [number, number][] = [];
  for (let k = 0; k + 3 < pts.length; k += 2) {
    const [ax, az, bx, bz] = [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number, pts[k + 3] as number];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 10);
    for (let s = 0; s <= n; s++) out.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
  }
  return out;
};

/**
 * The outlines of the game's solid parts that a walker bumps into within `reach` of a box: standing
 * on the ground (underside within a step of it) and higher than a step, from the simulation's own
 * collision geometry of the chunks' props, streets and rooms (the world's streaming lists).
 */
const groundSolids = (x0: number, z0: number, x1: number, z1: number, reach: number): PointXZ[][] => {
  const out: PointXZ[][] = [];
  for (const c of WORLD_CHUNKS) {
    for (const prop of [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])]) {
      if (!prop.solid || prop.interior) continue;
      const e = propEntity(0, prop, c.id);
      const b = e.solid;
      if (!b || e.velocity || b.max.x < x0 - reach || b.min.x > x1 + reach || b.max.z < z0 - reach || b.min.z > z1 + reach) continue;
      const box = [{ x: b.min.x, z: b.min.z }, { x: b.max.x, z: b.min.z }, { x: b.max.x, z: b.max.z }, { x: b.min.x, z: b.max.z }];
      for (const part of e.prisms ?? [{ points: box, bottom: b.min.y, top: b.max.y }]) {
        const ring: PointXZ[] = part.points.map((q) => ({ x: q.x, z: q.z }));
        const y = ground(ring.reduce((n, q) => n + q.x, 0) / ring.length, ring.reduce((n, q) => n + q.z, 0) / ring.length).y;
        if (part.bottom - y <= STEP_HEIGHT && part.top - y > STEP_HEIGHT) out.push(ring);
      }
    }
  }
  return out;
};

/** The distance from a point to a ring (0 inside it). */
const ringDistance = (x: number, z: number, ring: readonly PointXZ[]): number => {
  if (pointInRingEvenOdd(x, z, ring)) return 0;
  let best = Infinity;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const p = ring[b] as PointXZ;
    const q = ring[a] as PointXZ;
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(p.x + t * dx - x, p.z + t * dz - z));
  }
  return best;
};

/** How near the route comes to the solids a walker bumps into (m), and where. */
const clearance = (pts: readonly number[]): { d: number; at: string } => {
  const xs = pts.filter((_, k) => k % 2 === 0);
  const zs = pts.filter((_, k) => k % 2 === 1);
  const solids = groundSolids(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), 2);
  let best = { d: Infinity, at: "" };
  for (const [x, z] of samples(pts)) {
    for (const ring of solids) {
      const d = ringDistance(x, z, ring);
      if (d < best.d) best = { d, at: `${x.toFixed(1)},${z.toFixed(1)}` };
    }
  }
  return best;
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
    expect(costOf(g, cellAt(g, 100, -56))).toBe(WALK);
    expect(costOf(g, cellAt(g, 843.5, 260))).toBe(BLOCKED);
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
    expect(costOf(g, cellAt(g, (a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3))).toBe(BLOCKED);
    expect(costOf(g, cellAt(g, (PAVILION_ANNEX.minX + PAVILION_ANNEX.maxX) / 2, (PAVILION_ANNEX.minZ + PAVILION_ANNEX.maxZ) / 2))).toBe(BLOCKED);
    // T1's way to the contract under the Kanałowa footbridge (seed 2) went from Bajkowskiego straight through its annex.
    const route = findRoute(g, { x: 418, z: -12 }, { x: 467, z: 35 });
    expect(route).not.toBeNull();
    expect(entersRing(route?.points ?? [], PAVILION_OUTLINE)).toBe(false);
  });

  it("blocks the ground the game digs out and leads round P-1's ramp trench and stair house by Alchemia (G-1072)", () => {
    const cuts = WORLD_CHUNKS.flatMap((c) => c.cuts ?? []).map((c) => c.bounds);
    for (const b of cuts) expect(costOf(g, cellAt(g, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)), JSON.stringify(b)).toBe(BLOCKED);
    // T1's way back from the contract under the Kanałowa footbridge (seed 2) to Kaito went through the stair house's walls.
    const route = findRoute(g, { x: 467, z: 35 }, { x: 317, z: -99.75 });
    expect(route).not.toBeNull();
    const ring = (b: (typeof cuts)[number]): PointXZ[] => [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }];
    const near = cuts.filter((b) => b.maxX > 405 && b.minX < 430 && b.maxZ > -10 && b.minZ < 25);
    expect(near.length).toBeGreaterThanOrEqual(2);
    for (const b of near) expect(entersRing(route?.points ?? [], ring(b)), JSON.stringify(b)).toBe(false);
  });

  // T1 3.12 (docs/plany/trasa-2h.md, problems 5 and 6): a player keeping to the line stood 3–5 s
  // at each small solid it ran over, below the size that blocks a cell: the benches and planters
  // on the deptak before Neon Koi (z ≈ −89.6, x 315–324, every seed), the benches before the clinic,
  // a stall of a post and a counter on the way to Plac Litewski, made of parts each below the size.
  it.each([
    ["the benches and planters before Neon Koi, eastwards", 308, -89.5, 332, -89.5],
    ["the benches and planters before Neon Koi, from its door", 315, -91.5, 338, -83],
    ["the benches before the clinic", 290, -76, 312, -76],
    ["the stall of parts on the way to Plac Litewski", 260.5, -81, 275, -81],
  ])("keeps a body's radius off %s", (_, x0, z0, x1, z1) => {
    const route = findRoute(g, { x: x0, z: z0 }, { x: x1, z: z1 });
    expect(route).not.toBeNull();
    const near = clearance(route?.points ?? []);
    expect(near.d, `${near.at} on ${JSON.stringify(route?.points)}`).toBeGreaterThanOrEqual(BODY_RADIUS);
    // The way round adds little.
    expect(route?.length).toBeLessThan(1.25 * Math.hypot(x1 - x0, z1 - z0) + 2);
  });

  it("has no walk to the docks: Nabrzeże is reached by the metro (stage 2)", () => {
    expect(findRoute(g, { x: 328, z: -77 }, { x: 2600, z: 60 })).toBeNull();
  });
});
