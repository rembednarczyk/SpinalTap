import { describe, expect, it } from "vitest";
import { CONTRACT_SITE_SPAWNS, type ChunkDef, MAP_CHUNKS, PLAYER_SPAWN, WORLD_CHUNKS, WORLD_METRO, propEntity } from "@seki/sim";
import { type GpsRoute, findRoute } from "../src/gps/route";
import { BODY_RADIUS, CELL, WALK, type WalkGrid, cellAt, costOf } from "../src/gps/walk-grid";
import { PAINT_REACH, type WalkSource } from "../src/gps/walk-paint";
import { PAGE, buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";

/*
 * Lublin's walking grid painted by page on first use (ADR-0115 B2): the same grid as painted whole,
 * in any order of pages, and a route reads the solids only of the chunks round the pages it paints.
 */

const CITY: WalkSource = { map: MAP_CHUNKS, world: WORLD_CHUNKS, entrances: WORLD_METRO.flatMap((s) => s.entrances) };

/** The city with its world's chunks telling whose solids (`props`, `street`, `rooms`) were asked for. */
const counted = (read: Set<string>): WalkSource => ({
  ...CITY,
  world: WORLD_CHUNKS.map((c) => {
    const out = Object.create(c) as ChunkDef;
    for (const key of ["props", "street", "rooms"] as const) Object.defineProperty(out, key, { get: () => (read.add(c.id), c[key]) });
    return out;
  }),
});

type Bounds = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };

/** How far a flat list of points lies past a box at most (m). */
const past = (b: Bounds, pts: readonly number[]): number => {
  let most = 0;
  for (let k = 0; k + 1 < pts.length; k += 2) most = Math.max(most, b.minX - pts[k]!, pts[k]! - b.maxX, b.minZ - pts[k + 1]!, pts[k + 1]! - b.maxZ);
  return most;
};

/** The chunks whose bounds, grown by `PAINT_REACH`, reach into a painted page: those a page may read. */
const roundPages = (g: WalkGrid, pages: readonly number[]): Set<string> => {
  const across = Math.ceil(g.w / PAGE);
  const near = new Set<string>();
  for (const p of pages) {
    const [x0, z0] = [g.minX + (p % across) * PAGE * CELL, g.minZ + Math.floor(p / across) * PAGE * CELL];
    const box = { minX: x0, maxX: x0 + PAGE * CELL, minZ: z0, maxZ: z0 + PAGE * CELL };
    for (const c of WORLD_CHUNKS) if (c.bounds.maxX + PAINT_REACH >= box.minX && c.bounds.minX - PAINT_REACH <= box.maxX && c.bounds.maxZ + PAINT_REACH >= box.minZ && c.bounds.minZ - PAINT_REACH <= box.maxZ) near.add(c.id);
  }
  return near;
};

const differing = (a: WalkGrid, b: WalkGrid): number => a.cost.reduce((n, v, i) => n + (v === b.cost[i] ? 0 : 1), 0);

describe("Lublin's walking grid by page (ADR-0115 B2)", () => {
  const whole = buildWalkGrid();

  it("paints, page by page in any order, the grid painted whole", () => {
    const g = pagedWalkGrid();
    const [across, down] = [Math.ceil(g.w / PAGE), Math.ceil(g.h / PAGE)];
    const pages = [...Array(across * down).keys()];
    // The table's order, backwards, and every other page first.
    for (const order of [pages, [...pages].reverse(), [...pages.filter((p) => p % 2 === 1), ...pages.filter((p) => p % 2 === 0)]]) {
      const paged = pagedWalkGrid();
      expect(paged).toMatchObject({ minX: whole.minX, minZ: whole.minZ, w: whole.w, h: whole.h });
      for (const p of order) paged.need((p % across) * PAGE + PAGE / 2, Math.floor(p / across) * PAGE + PAGE / 2);
      expect(paged.painted()).toEqual(pages);
      expect(differing(paged, whole)).toBe(0);
    }
  });

  it("holds every chunk's map data and solids within PAINT_REACH of its bounds", () => {
    let most = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      const lines = [...(c.barriers ?? []), ...c.streets, ...(c.footWays ?? []), ...(c.serviceWays ?? [])].map((l) => l.line);
      const shapes = [...c.ground.map((g) => g.outline), ...lines, ...c.buildings.map((h) => h.outline.map((v, k) => v + (k % 2 === 0 ? h.x : h.z)))];
      for (const s of [...shapes, ...(c.passages ?? []).map((p) => [p.from.x, p.from.z, p.to.x, p.to.z])]) most = Math.max(most, past(b, s));
    }
    const entrances = WORLD_METRO.flatMap((s) => s.entrances).map((e) => ({ id: e.chunk, props: e.props }));
    for (const c of [...WORLD_CHUNKS.map((w) => ({ id: w.id, props: [...w.props, ...(w.street ?? []), ...(w.rooms ?? [])] })), ...entrances]) {
      const b = WORLD_CHUNKS.find((w) => w.id === c.id)!.bounds;
      for (const p of c.props) {
        const e = p.solid && !p.interior ? propEntity(0, p, c.id) : null;
        if (!e?.solid) continue;
        const pts = e.prisms ? e.prisms.flatMap((q) => q.points.flatMap((v) => [v.x, v.z])) : [e.solid.min.x, e.solid.min.z, e.solid.max.x, e.solid.max.z];
        most = Math.max(most, past(b, pts));
      }
      for (const k of WORLD_CHUNKS.find((w) => w.id === c.id)?.cuts ?? []) most = Math.max(most, past(b, [k.bounds.minX, k.bounds.minZ, k.bounds.maxX, k.bounds.maxZ]));
    }
    // Today 35.6 m: a building on a seam. A shape reaches a body's radius and a cell past its points.
    expect(most).toBeGreaterThan(30);
    expect(most + BODY_RADIUS + CELL).toBeLessThanOrEqual(PAINT_REACH);
  });

  const START = PLAYER_SPAWN.position;
  const site = CONTRACT_SITE_SPAWNS[Object.keys(CONTRACT_SITE_SPAWNS)[0] as keyof typeof CONTRACT_SITE_SPAWNS][0]!;
  it.each([
    ["babcia Ume's spot on the deptak", 328, -77, 4],
    ["a contract's site", site.x, site.z, 6],
    ["the castle's yard", 886.2, 233.1, 40],
    ["Podzamcze's far corner", 1100, 770, 60],
    ["the map's south-west corner", -190, -260, 24],
  ])("leads from the start to %s as over the grid painted whole, reading the solids round the pages along it", (_, x, z, pages) => {
    const read = new Set<string>();
    const g = pagedWalkGrid(counted(read));
    const route: GpsRoute | null = findRoute(g, START, { x, z });
    expect(route).not.toBeNull();
    expect(route).toEqual(findRoute(whole, START, { x, z }));
    const painted = g.painted();
    expect(painted.length).toBeLessThanOrEqual(pages);
    const near = roundPages(g, painted);
    expect([...read].filter((c) => !near.has(c))).toEqual([]);
    expect(read.size).toBeLessThan(WORLD_CHUNKS.length);
  });

  it("reads no cell of a page before it is painted, along a long route", () => {
    const g = pagedWalkGrid();
    const across = Math.ceil(g.w / PAGE);
    const pageOf = (i: number) => Math.floor(Math.floor(i / g.w) / PAGE) * across + Math.floor((i % g.w) / PAGE);
    const ready = new Set<number>();
    const early: number[] = [];
    // The search's every read of a cost, told against the pages painted by then.
    const cost = new Proxy(g.cost, {
      get: (target, key) => {
        if (typeof key === "string" && /^\d+$/.test(key)) {
          const p = pageOf(Number(key));
          if (!ready.has(p)) for (const q of g.painted()) ready.add(q);
          if (!ready.has(p)) early.push(Number(key));
          return target[Number(key)];
        }
        const v = Reflect.get(target, key) as unknown;
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
      },
    });
    const watched: WalkGrid = { ...g, cost };
    expect(findRoute(watched, START, { x: -190, z: -260 })).toEqual(findRoute(whole, START, { x: -190, z: -260 }));
    expect(early).toEqual([]);
  });

  it("opens every passage under a building of the map: its way through is painted last", () => {
    const g = pagedWalkGrid();
    const passages = MAP_CHUNKS.flatMap((c) => c.passages ?? []);
    expect(passages.length).toBeGreaterThan(3);
    for (const p of passages) expect(costOf(g, cellAt(g, (p.from.x + p.to.x) / 2, (p.from.z + p.to.z) / 2)), JSON.stringify(p.from)).toBe(WALK);
  });

  it("leads nowhere from the start to the docks, as over the grid painted whole: the search floods the start's side of the river", () => {
    const read = new Set<string>();
    const g = pagedWalkGrid(counted(read));
    expect(findRoute(g, START, { x: 2600, z: 60 })).toBeNull();
    expect(findRoute(whole, START, { x: 2600, z: 60 })).toBeNull();
    const painted = g.painted();
    expect([...read].filter((c) => !roundPages(g, painted).has(c))).toEqual([]);
    // Of the docks only the goal's page, to find the cell nearest to it.
    expect([...read].filter((c) => c.startsWith("nabrzeze")).length).toBeLessThanOrEqual(2);
  });
});
