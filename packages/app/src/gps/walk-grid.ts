import { BARRIER_OPENINGS, type GroundPoint, type GroundSurface } from "@seki/core";
import { MAP_CHUNKS, STEP_HEIGHT, type StaticProp, WORLD_CHUNKS, WORLD_METRO, clearedBuilding, ground, propEntity } from "@seki/sim";
import type { LublinChunkData } from "@seki/sim/lublin";

/**
 * Where the player can walk in the city, as a grid for the GPS route (ADR-0106): Lublin's ground
 * at street level from the map data, a cell every `CELL` metres. A cell holds its cost of walking
 * (`BLOCKED` none): sidewalks, footways, squares and crossings the cheapest, a carriageway and
 * grass dearer, so the route keeps to the walks as a pedestrian does. Buildings, water, the map's
 * walls and fences, the game's big solids and the ground it digs out block it; the ways of the map
 * and the passages under buildings open what a wall's cut or a gate leaves at this grain. The
 * game's small solids (a bench, a planter, a crate) make the cells they reach into dear. One
 * level: decks, interiors and the metro are not in it.
 */

/** Metres per cell. */
export const CELL = 2;
export const BLOCKED = 0;
/** A sidewalk, a footway, a square, steps or a crossing. */
export const WALK = 2;
/** A carriageway, grass, or ground with no surface mapped. */
export const OPEN = 3;
/**
 * A cell a small solid of the game reaches into, a body's radius around it included (a bench, a
 * planter, a crate, a post), but not its middle: the route goes round it where a cell or two
 * beside it is free, and through it where nothing else leads (a narrow walk with a bench).
 */
export const CROWDED = 6;
/**
 * A cell whose middle a small solid takes, a body's radius around it included: only a squeeze past
 * it, if anything, and no diagonal step between two of them. The route goes round a row of planters
 * or a stall where the way round is shorter than about 40 m, and through only where nothing else
 * leads (a gap by a lamp post into a yard), so no corner of the city is shut off by a post.
 */
export const SQUEEZE = 40;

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

/** The game's own solids (ADR-0045 set pieces) block the route from this size; a smaller one makes its cells `CROWDED` or `SQUEEZE`. */
const SOLID_SIDE = 2;
const SOLID_HEIGHT = 1.5;
/** The walker's radius (sim `content/walker-size.ts`): how far from a solid the middle of a body stays (m). */
export const BODY_RADIUS = 0.38;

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

/**
 * Every cell a convex polygon (world points) reaches into once grown by `radius`, a conservative
 * rasterisation of its configuration-space obstacle: a cell is left out only when an axis (x, z or
 * an edge's normal) parts it from the polygon by more than `radius`, so it errs on the side of a
 * cell too many by at most (√2 − 1) · `radius` at a corner. `covered` tells the cells whose centre
 * the grown polygon holds, by the same axes: a line through that centre would run into it.
 */
export const touchPolygon = (g: WalkGrid, points: readonly GroundPoint[], radius: number, set: (i: number, covered: boolean) => void): void => {
  const n = points.length;
  if (n === 0) return;
  // The axes, four numbers each (normal x, z, the grown polygon's least and greatest projection): x, z, the edges' normals.
  const axes: number[] = [];
  const along = (nx: number, nz: number) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const q of points) {
      const d = q.x * nx + q.z * nz;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    axes.push(nx, nz, lo - radius, hi + radius);
  };
  along(1, 0);
  along(0, 1);
  for (let a = 0, b = n - 1; a < n && n >= 3; b = a++) {
    const pa = points[a] as GroundPoint;
    const pb = points[b] as GroundPoint;
    const len = Math.hypot(pa.x - pb.x, pa.z - pb.z);
    if (len > 1e-6) along((pa.z - pb.z) / len, (pb.x - pa.x) / len);
  }
  const c0 = Math.max(0, Math.floor(((axes[2] as number) - g.minX) / CELL));
  const c1 = Math.min(g.w - 1, Math.floor(((axes[3] as number) - g.minX) / CELL));
  const r0 = Math.max(0, Math.floor(((axes[6] as number) - g.minZ) / CELL));
  const r1 = Math.min(g.h - 1, Math.floor(((axes[7] as number) - g.minZ) / CELL));
  for (let r = r0; r <= r1; r++) {
    const cz = g.minZ + (r + 0.5) * CELL;
    for (let c = c0; c <= c1; c++) {
      const cx = g.minX + (c + 0.5) * CELL;
      let apart = false;
      let covered = true;
      for (let k = 0; k < axes.length && !apart; k += 4) {
        const nx = axes[k] as number;
        const nz = axes[k + 1] as number;
        // The cell along the axis: its centre's projection ± half its spread.
        const mid = cx * nx + cz * nz;
        const half = ((Math.abs(nx) + Math.abs(nz)) * CELL) / 2;
        apart = mid + half < (axes[k + 2] as number) || mid - half > (axes[k + 3] as number);
        covered &&= mid >= (axes[k + 2] as number) && mid <= (axes[k + 3] as number);
      }
      if (!apart) set(r * g.w + c, covered);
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

/** Every static prop the world streams in (`StreamCatalog`): each chunk's own, its street's and its rooms', and the metro entrances'. */
const streamedProps = (): (readonly [StaticProp, string])[] => [
  ...WORLD_CHUNKS.flatMap((c) => [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].map((p) => [p, c.id] as const)),
  ...WORLD_METRO.flatMap((s) => s.entrances.flatMap((e) => e.props.map((p) => [p, e.chunk] as const))),
];

/** A convex part of a solid on the map, between world heights. */
interface SolidPart {
  readonly points: readonly GroundPoint[];
  readonly bottom: number;
  readonly top: number;
}

/**
 * The game's solids, as an occupancy grid made from the simulation's own collision geometry (one
 * source of truth): each static prop's solid as `propEntity` makes it for the world, its convex parts
 * or a block's box, from every list the world streams. Before G-1071 only the chunks' own blocks
 * counted, and the route went through Alchemia's glass pavilion (prisms among the chunk's rooms).
 * A moving solid (a lift, a door, P-2's robots) is left out, as the AI's ground raster leaves it.
 * A part counts where it stands on the ground (its underside within a step of the ground under it)
 * and rises past a step: one raised higher is a deck or a floor over dug ground (Alchemia's terraces
 * over the food hall) or stands on one, and this grid of one level on the terrain leaves those open.
 * A big part blocks the cells whose centres it covers. A small one (a bench, a planter, a crate, a
 * post, the pieces of a stall) makes dear every cell it reaches into, grown by a body's radius
 * (configuration space, Lozano-Pérez 1983; the agent radius of Recast), the dearest those whose
 * middle it takes: before, it was left out, and the route ran over the benches before Neon Koi,
 * where a player who keeps to it stood for 3–4 s. Dear, not blocked: blocking the middles shut off
 * 336 cells of yards behind a lamp post or a planter in a gap one cell wide.
 */
const paintSolids = (g: WalkGrid, block: (i: number) => void, crowd: (i: number, covered: boolean) => void): void => {
  for (const [prop, chunk] of streamedProps()) {
    if (!prop.solid || prop.interior) continue;
    const e = propEntity(0, prop, chunk);
    const box = e.solid;
    if (!box || e.velocity) continue;
    const parts: readonly SolidPart[] = e.prisms ?? [
      {
        points: [
          { x: box.min.x, z: box.min.z },
          { x: box.max.x, z: box.min.z },
          { x: box.max.x, z: box.max.z },
          { x: box.min.x, z: box.max.z },
        ],
        bottom: box.min.y,
        top: box.max.y,
      },
    ];
    for (const part of parts) {
      const xs = part.points.map((q) => q.x);
      const zs = part.points.map((q) => q.z);
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const y = ground((x0 + x1) / 2, (z0 + z1) / 2).y;
      if (part.bottom - y > STEP_HEIGHT || part.top - y <= STEP_HEIGHT) continue;
      if (Math.max(x1 - x0, z1 - z0) >= SOLID_SIDE && part.top - y >= SOLID_HEIGHT) {
        fillPolygon(
          g,
          part.points.flatMap((q) => [q.x, q.z]),
          block,
        );
      } else touchPolygon(g, part.points, BODY_RADIUS, crowd);
    }
  }
};

/**
 * The ground the game digs out (`GroundCut`: a trench, a stair or lift shaft, a dug room): no
 * street there, only a floor of its own below it, so nothing of this one level leads over it. Its
 * walls are thinner than a cell or stop short of a bench over the street, so the solids leave it
 * open: before G-1072 the route ran over P-1's ramp trench and through its stair house by Alchemia.
 */
const paintCuts = (g: WalkGrid, block: (i: number) => void): void => {
  for (const c of WORLD_CHUNKS) {
    for (const { bounds: b } of c.cuts ?? []) {
      // Every cell it reaches into, a lift shaft narrower than a cell included.
      const ring = [b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ];
      fillPolygon(g, ring, block);
      tracePolyline(g, [...ring, b.minX, b.minZ], block);
    }
  }
};

/** The map's solid barriers, the ways that cross them, the buildings, the game's solids, the dug ground, and the passages under the buildings last: the map's way through wins. */
const paintObstacles = (g: WalkGrid, chunks: readonly LublinChunkData[]): void => {
  const block = (i: number) => (g.cost[i] = BLOCKED);
  const walk = (i: number) => (g.cost[i] = WALK);
  const crowd = (i: number, covered: boolean) => {
    if (g.cost[i] !== BLOCKED) g.cost[i] = Math.max(g.cost[i] as number, covered ? SQUEEZE : CROWDED);
  };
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
  paintSolids(g, block, crowd);
  paintCuts(g, block);
  for (const c of chunks) for (const p of c.passages ?? []) tracePolyline(g, [p.from.x, p.from.z, p.to.x, p.to.z], walk);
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
