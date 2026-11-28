import { BARRIER_OPENINGS, type GroundSurface } from "@seki/core";
import { MAP_CHUNKS, WORLD_CHUNKS, clearedBuilding, ground } from "@seki/sim";
import type { LublinChunkData } from "@seki/sim/lublin";

/**
 * Where the player can walk in the city, as a grid for the GPS route (ADR-0106): Lublin's ground
 * at street level from the map data, a cell every `CELL` metres. A cell holds its cost of walking
 * (`BLOCKED` none): sidewalks, footways, squares and crossings the cheapest, a carriageway and
 * grass dearer, so the route keeps to the walks as a pedestrian does. Buildings, water, the map's
 * walls and fences and the game's big solids block it; the ways of the map and the passages under
 * buildings open what a wall's cut or a gate leaves at this grain. One level: decks, interiors and
 * the metro are not in it.
 */

/** Metres per cell. */
export const CELL = 2;
export const BLOCKED = 0;
/** A sidewalk, a footway, a square, steps or a crossing. */
export const WALK = 2;
/** A carriageway, grass, or ground with no surface mapped. */
export const OPEN = 3;

export interface WalkGrid {
  readonly minX: number;
  readonly minZ: number;
  /** Cells across (x) and down (z). */
  readonly w: number;
  readonly h: number;
  /** Cost per cell, row by row from `minZ`; `BLOCKED` where no one walks. */
  readonly cost: Uint8Array;
}

const COST: Readonly<Record<GroundSurface, number>> = {
  sidewalk: WALK,
  footway: WALK,
  square: WALK,
  cobble: WALK,
  steps: WALK,
  crossing: WALK,
  road: OPEN,
  grass: OPEN,
  rail: OPEN,
  water: BLOCKED,
  basin: BLOCKED,
};

/** The game's own solids (ADR-0045 set pieces) block the route from this size: a bench or a bin does not. */
const SOLID_SIDE = 2;
const SOLID_HEIGHT = 1.5;
/** A solid whose underside is this high over its centre's ground is a deck, walked under. */
const SOLID_RAISED = 2;

/** Fills a polygon (flat `[x0, z0, x1, z1, …]`, world metres) by its cells' centres, even-odd. */
export const fillPolygon = (g: WalkGrid, points: readonly number[], set: (i: number) => void): void => {
  const n = points.length >> 1;
  if (n < 3) return;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let k = 1; k < points.length; k += 2) {
    minZ = Math.min(minZ, points[k] as number);
    maxZ = Math.max(maxZ, points[k] as number);
  }
  const r0 = Math.max(0, Math.ceil((minZ - g.minZ) / CELL - 0.5));
  const r1 = Math.min(g.h - 1, Math.floor((maxZ - g.minZ) / CELL - 0.5));
  const xs: number[] = [];
  for (let r = r0; r <= r1; r++) {
    const z = g.minZ + (r + 0.5) * CELL;
    xs.length = 0;
    for (let a = 0, b = n - 1; a < n; b = a++) {
      const az = points[2 * a + 1] as number;
      const bz = points[2 * b + 1] as number;
      if (az > z === bz > z) continue;
      const ax = points[2 * a] as number;
      const bx = points[2 * b] as number;
      xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil(((xs[k] as number) - g.minX) / CELL - 0.5));
      const c1 = Math.min(g.w - 1, Math.floor(((xs[k + 1] as number) - g.minX) / CELL - 0.5));
      for (let c = c0; c <= c1; c++) set(r * g.w + c);
    }
  }
};

/** The cell under a point, or −1 off the grid. */
export const cellAt = (g: WalkGrid, x: number, z: number): number => {
  const c = Math.floor((x - g.minX) / CELL);
  const r = Math.floor((z - g.minZ) / CELL);
  return c < 0 || r < 0 || c >= g.w || r >= g.h ? -1 : r * g.w + c;
};

/** Every cell a polyline (flat points) passes through, sampled at a quarter of a cell. */
export const tracePolyline = (g: WalkGrid, line: readonly number[], set: (i: number) => void): void => {
  for (let k = 0; k + 3 < line.length; k += 2) {
    const ax = line[k] as number;
    const az = line[k + 1] as number;
    const bx = line[k + 2] as number;
    const bz = line[k + 3] as number;
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 4)));
    for (let s = 0; s <= steps; s++) {
      const i = cellAt(g, ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps);
      if (i >= 0) set(i);
    }
  }
};

const emptyGrid = (chunks: readonly LublinChunkData[]): WalkGrid => {
  const minX = Math.floor(Math.min(...chunks.map((c) => c.bounds.minX)) / CELL) * CELL;
  const minZ = Math.floor(Math.min(...chunks.map((c) => c.bounds.minZ)) / CELL) * CELL;
  const maxX = Math.max(...chunks.map((c) => c.bounds.maxX));
  const maxZ = Math.max(...chunks.map((c) => c.bounds.maxZ));
  const w = Math.ceil((maxX - minX) / CELL);
  const h = Math.ceil((maxZ - minZ) / CELL);
  return { minX, minZ, w, h, cost: new Uint8Array(w * h) };
};

/** The ground: each chunk's plate open, then its surfaces, water first so a bridge's deck lies over it. */
const paintGround = (g: WalkGrid, chunks: readonly LublinChunkData[]): void => {
  for (const c of chunks) {
    const b = c.bounds;
    fillPolygon(g, [b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ], (i) => (g.cost[i] = OPEN));
  }
  const ground = chunks.flatMap((c) => c.ground);
  for (const a of ground) if (COST[a.surface] === BLOCKED) fillPolygon(g, a.outline, (i) => (g.cost[i] = BLOCKED));
  for (const a of ground) if (COST[a.surface] === OPEN && a.bridge) fillPolygon(g, a.outline, (i) => (g.cost[i] = OPEN));
  for (const a of ground) if (COST[a.surface] === WALK) fillPolygon(g, a.outline, (i) => (g.cost[i] = WALK));
};

/** The map's solid barriers, the ways that cross them, the buildings and the passages under them, the game's solids. */
const paintObstacles = (g: WalkGrid, chunks: readonly LublinChunkData[]): void => {
  const block = (i: number) => (g.cost[i] = BLOCKED);
  const walk = (i: number) => (g.cost[i] = WALK);
  for (const c of chunks) for (const b of c.barriers ?? []) if (!BARRIER_OPENINGS.has(b.kind)) tracePolyline(g, b.line, block);
  for (const c of chunks) {
    for (const b of c.barriers ?? []) if (BARRIER_OPENINGS.has(b.kind)) tracePolyline(g, b.line, walk);
    for (const s of c.streets) tracePolyline(g, s.line, (i) => (g.cost[i] ||= OPEN));
    for (const s of c.footWays ?? []) tracePolyline(g, s.line, walk);
    for (const s of c.serviceWays ?? []) tracePolyline(g, s.line, (i) => (g.cost[i] ||= OPEN));
  }
  for (const c of chunks) {
    for (const b of c.buildings) {
      if (clearedBuilding(b)) continue;
      fillPolygon(
        g,
        b.outline.map((v, k) => v + (k % 2 === 0 ? b.x : b.z)),
        block,
      );
    }
  }
  for (const c of chunks) for (const p of c.passages ?? []) tracePolyline(g, [p.from.x, p.from.z, p.to.x, p.to.z], walk);
  for (const chunk of WORLD_CHUNKS) {
    for (const p of chunk.props) {
      if (!p.solid || p.view.kind !== "block" || p.interior) continue;
      const s = p.view.size;
      if (Math.max(s.x, s.z) < SOLID_SIDE || s.y < SOLID_HEIGHT) continue;
      if (p.center.y - s.y / 2 - ground(p.center.x, p.center.z).y > SOLID_RAISED) continue;
      const x0 = p.center.x - s.x / 2;
      const x1 = p.center.x + s.x / 2;
      const z0 = p.center.z - s.z / 2;
      const z1 = p.center.z + s.z / 2;
      fillPolygon(g, [x0, z0, x1, z0, x1, z1, x0, z1], block);
    }
  }
};

/** The walking grid of `chunks` (all of Lublin by default). Pure; built once per call. */
export const buildWalkGrid = (chunks: readonly LublinChunkData[] = MAP_CHUNKS): WalkGrid => {
  const g = emptyGrid(chunks);
  paintGround(g, chunks);
  paintObstacles(g, chunks);
  return g;
};

let city: WalkGrid | null = null;

/** Lublin's grid, built on the first route and kept. */
export const cityWalkGrid = (): WalkGrid => (city ??= buildWalkGrid());
