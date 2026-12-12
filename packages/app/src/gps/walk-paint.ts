import { BARRIER_OPENINGS, type GroundPoint, type GroundSurface } from "@seki/core";
import { type ChunkDef, STEP_HEIGHT, type StaticProp, clearedBuilding, ground, propEntity } from "@seki/sim";
import type { LublinChunkData } from "@seki/sim/lublin";
import { BLOCKED, BODY_RADIUS, CELL, CROWDED, type CellWindow, OPEN, SQUEEZE, WALK, type WalkGrid, fillPolygon, touchPolygon, tracePolyline } from "./walk-grid";

/**
 * What the walking grid holds (ADR-0106), painted a window of cells at a time (ADR-0115 B2): each
 * layer in the order the whole city's grid was painted in, from the chunks that reach into the
 * window, and nothing written outside it. A cell gets the same writes in the same order as when the
 * grid was painted whole, so a grid painted window by window, in any order, is the same grid.
 */

/**
 * How far past its bounds a chunk's map data and solids reach at most (m): a chunk farther off a
 * window paints nothing in it. Today a building on a seam reaches 35.6 m, a passage 22 m, the
 * surfaces, ways and barriers none; `walk-pages.test.ts` holds every chunk within it.
 */
export const PAINT_REACH = 64;

/** What the grid is painted from: the map's chunks, the world's (their solids and dug ground), the metro's entrances. */
export interface WalkSource {
  readonly map: readonly LublinChunkData[];
  readonly world: readonly ChunkDef[];
  readonly entrances: readonly { readonly chunk: string; readonly props: readonly StaticProp[] }[];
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
/** A shape this far off the window (m) writes nothing in it: a body's radius and a cell. */
export const TOUCH = BODY_RADIUS + CELL;

/** A box on the ground, world metres. */
interface Rect {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A window's box in world metres. */
interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

const boxOf = (g: WalkGrid, win: CellWindow): Box => ({ x0: g.minX + win.c0 * CELL, x1: g.minX + (win.c1 + 1) * CELL, z0: g.minZ + win.r0 * CELL, z1: g.minZ + (win.r1 + 1) * CELL });

const reaches = (b: Rect, box: Box, by: number): boolean => b.maxX + by >= box.x0 && b.minX - by <= box.x1 && b.maxZ + by >= box.z0 && b.minZ - by <= box.z1;

/** Does a flat polygon or line reach within `TOUCH` of the box? */
const flatReaches = (pts: readonly number[], box: Box): boolean => {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let k = 0; k + 1 < pts.length; k += 2) {
    const x = pts[k] as number;
    const z = pts[k + 1] as number;
    [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
  }
  return x1 + TOUCH >= box.x0 && x0 - TOUCH <= box.x1 && z1 + TOUCH >= box.z0 && z0 - TOUCH <= box.z1;
};

/** A convex part of a solid standing on the ground, as the grid takes it: blocking (big) or making its cells dear. */
interface SolidPart {
  readonly points: readonly GroundPoint[];
  readonly flat: readonly number[];
  readonly big: boolean;
  readonly box: Rect;
}

/** A convex part of a static solid before the ground under it is read: its outline, underside, top, box and middle. */
interface Prism {
  readonly points: readonly GroundPoint[];
  readonly bottom: number;
  readonly top: number;
  readonly box: Rect;
  readonly mid: GroundPoint;
}

/**
 * The convex parts of the static solids, from the simulation's own collision geometry (one source of truth): each
 * static prop's solid as `propEntity` makes it for the world, its convex parts or a block's box. A moving solid (a
 * lift, a door, P-2's robots) is left out, as the AI's ground raster leaves it. No ground is read yet.
 */
const solidPrisms = (props: readonly (readonly [StaticProp, string])[]): Prism[] => {
  const out: Prism[] = [];
  for (const [prop, chunk] of props) {
    if (!prop.solid || prop.interior) continue;
    const e = propEntity(0, prop, chunk);
    const box = e.solid;
    if (!box || e.velocity) continue;
    const parts = e.prisms ?? [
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
      out.push({ points: part.points, bottom: part.bottom, top: part.top, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, mid: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 } });
    }
  }
  return out;
};

/**
 * The part as the grid takes it (ADR-0106, G-1071), or null when it does not count: a part counts where it stands on
 * the ground (its underside within a step of the ground under its middle) and rises past a step. One raised higher is
 * a deck or a floor over dug ground (Alchemia's terraces over the food hall) or stands on one, and this grid of one
 * level on the terrain leaves those open. A big part blocks the cells whose centres it covers; a small one (a bench, a
 * planter, a crate, a post, the pieces of a stall) makes dear every cell it reaches into, grown by a body's radius
 * (configuration space, Lozano-Pérez 1983; the agent radius of Recast), the dearest those whose middle it takes (T1
 * 3.12). Dear, not blocked: blocking the middles shut off 336 cells of yards behind a lamp post or a planter in a gap
 * one cell wide. The ground under the middle may be another chunk's, on a tile its own chunk's content does not read
 * (G-1262): the paint asks `lacks` first.
 */
const standing = (p: Prism): SolidPart | null => {
  const y = ground(p.mid.x, p.mid.z).y;
  if (p.bottom - y > STEP_HEIGHT || p.top - y <= STEP_HEIGHT) return null;
  const big = Math.max(p.box.maxX - p.box.minX, p.box.maxZ - p.box.minZ) >= SOLID_SIDE && p.top - y >= SOLID_HEIGHT;
  return { points: p.points, flat: p.points.flatMap((q) => [q.x, q.z]), big, box: p.box };
};

/** The parts of solids that count (`standing`), the ground under each read now. */
export const solidParts = (props: readonly (readonly [StaticProp, string])[]): SolidPart[] => solidPrisms(props).flatMap((p) => standing(p) ?? []);

/** A point and whether the map's content round it is in (`SessionTiles.holds`, ADR-0115 B3c6d3). */
export type HoldsAt = (at: GroundPoint) => boolean;

const inside = (b: Rect, p: GroundPoint): boolean => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ;
const middle = (b: Rect): GroundPoint => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 });

/**
 * The solids a window's paint takes: the prisms of each chunk and each metro entrance made the first time a window
 * needs them, and kept, and each prism's part (`standing`, the ground under its middle read) likewise, only for a
 * prism that reaches into a window. An entrance's parts lie within `PAINT_REACH` of its chunk (a test holds it), so
 * a window far from it reads nothing of it, its height on the ground of a tile not loaded neither (B3c6d3).
 */
const windowSolids = (source: WalkSource) => {
  const prisms = new Map<object, readonly Prism[]>();
  const parts = new Map<Prism, SolidPart | null>();
  const bounds = new Map(source.map.map((c) => [c.id, c.bounds] as const));
  const of = (key: object, make: () => Prism[]): readonly Prism[] => {
    let own = prisms.get(key);
    if (!own) prisms.set(key, (own = make()));
    return own;
  };
  /** A chunk's solids in the order the world streams them in (`StreamCatalog`): its own, its street's, its rooms'. */
  const chunkPrisms = (c: ChunkDef) => of(c, () => solidPrisms([...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].map((p) => [p, c.id] as const)));
  return {
    /** The prisms within `TOUCH` of the window: those of the world's chunks reaching it, in their order, then the entrances'. */
    near: (box: Box, chunks: readonly ChunkDef[]): Prism[] =>
      [
        ...chunks.flatMap(chunkPrisms),
        ...source.entrances.filter((e) => reaches(bounds.get(e.chunk)!, box, PAINT_REACH)).flatMap((e) => of(e, () => solidPrisms(e.props.map((p) => [p, e.chunk] as const)))),
      ].filter((p) => reaches(p.box, box, TOUCH)),
    /** Whether the prism's part is made: its ground read. */
    made: (p: Prism): boolean => parts.has(p),
    part: (p: Prism): SolidPart | null => {
      if (!parts.has(p)) parts.set(p, standing(p));
      return parts.get(p)!;
    },
  };
};

/** Paints windows of a grid from `source`; the solids' parts are made the first time a window needs them, and kept. */
export const walkPainter = (source: WalkSource) => {
  const solids = windowSolids(source);
  const near = <C extends { readonly bounds: Rect }>(chunks: readonly C[], box: Box): C[] => chunks.filter((c) => reaches(c.bounds, box, PAINT_REACH));

  /**
   * The chunks whose tiles a window's paint would read and `holds` says are not in (ADR-0115 B3c7; none when it may
   * paint): first the map's chunks reaching into it, their content; once those are in, each solid's part reaching into
   * it reads the ground under its middle, a point guarded on its own (G-1262): the chunks under it, or none where no
   * chunk is (the ground's own guard, `LublinTables.missing`, reads nothing there).
   */
  const lacks = (g: WalkGrid, win: CellWindow, holds: HoldsAt): string[] => {
    const box = boxOf(g, win);
    const out = near(source.map, box).filter((c) => !holds(middle(c.bounds)));
    if (out.length > 0) return out.map((c) => c.id);
    const ids = new Set<string>();
    for (const p of solids.near(box, near(source.world, box))) if (!solids.made(p) && !holds(p.mid)) for (const c of source.map) if (inside(c.bounds, p.mid)) ids.add(c.id);
    return [...ids];
  };

  /** The map's ground: each chunk's plate open, then its surfaces, water first so a bridge's deck lies over it. */
  const paintGround = (g: WalkGrid, win: CellWindow, box: Box, chunks: readonly LublinChunkData[]): void => {
    for (const c of chunks) {
      const b = c.bounds;
      fillPolygon(g, [b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ], (i) => (g.cost[i] = OPEN), win);
    }
    const surfaces = chunks.flatMap((c) => c.ground).filter((a) => flatReaches(a.outline, box));
    for (const a of surfaces) if (COST[a.surface] === BLOCKED) fillPolygon(g, a.outline, (i) => (g.cost[i] = BLOCKED), win);
    for (const a of surfaces) if (COST[a.surface] === OPEN && a.bridge) fillPolygon(g, a.outline, (i) => (g.cost[i] = OPEN), win);
    for (const a of surfaces) if (COST[a.surface] === WALK) fillPolygon(g, a.outline, (i) => (g.cost[i] = WALK), win);
  };

  /** The map's solid barriers, the ways that cross them, the buildings. */
  const paintMapObstacles = (g: WalkGrid, win: CellWindow, box: Box, chunks: readonly LublinChunkData[], block: (i: number) => void): void => {
    const walk = (i: number) => (g.cost[i] = WALK);
    const open = (i: number) => (g.cost[i] ||= OPEN);
    for (const c of chunks) for (const b of c.barriers ?? []) if (!BARRIER_OPENINGS.has(b.kind)) tracePolyline(g, b.line, block, win);
    for (const c of chunks) {
      for (const b of c.barriers ?? []) if (BARRIER_OPENINGS.has(b.kind)) tracePolyline(g, b.line, walk, win);
      for (const s of c.streets) tracePolyline(g, s.line, open, win);
      for (const s of c.footWays ?? []) tracePolyline(g, s.line, walk, win);
      for (const s of c.serviceWays ?? []) tracePolyline(g, s.line, open, win);
    }
    for (const c of chunks) {
      for (const b of c.buildings) {
        if (clearedBuilding(b)) continue;
        const outline = b.outline.map((v, k) => v + (k % 2 === 0 ? b.x : b.z));
        if (flatReaches(outline, box)) fillPolygon(g, outline, block, win);
      }
    }
  };

  /** The game's solids of the chunks reaching into the window, then the metro's entrances'. */
  const paintSolids = (g: WalkGrid, win: CellWindow, box: Box, chunks: readonly ChunkDef[], block: (i: number) => void, crowd: (i: number, covered: boolean) => void): void => {
    for (const prism of solids.near(box, chunks)) {
      const part = solids.part(prism);
      if (!part) continue;
      if (part.big) fillPolygon(g, part.flat, block, win);
      else touchPolygon(g, part.points, BODY_RADIUS, crowd, win);
    }
  };

  /**
   * The ground the game digs out (`GroundCut`: a trench, a stair or lift shaft, a dug room): no
   * street there, only a floor of its own below it, so nothing of this one level leads over it. Its
   * walls are thinner than a cell or stop short of a bench over the street, so the solids leave it
   * open: before G-1072 the route ran over P-1's ramp trench and through its stair house by Alchemia.
   */
  const paintCuts = (g: WalkGrid, win: CellWindow, chunks: readonly ChunkDef[], block: (i: number) => void): void => {
    for (const c of chunks) {
      for (const { bounds: b } of c.cuts ?? []) {
        // Every cell it reaches into, a lift shaft narrower than a cell included.
        const ring = [b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ];
        fillPolygon(g, ring, block, win);
        tracePolyline(g, [...ring, b.minX, b.minZ], block, win);
      }
    }
  };

  /**
   * Paints the window's cells, which must be untouched (`BLOCKED`): the map's ground, its barriers, ways
   * and buildings, the game's solids, the dug ground, and the passages under the buildings last, so the
   * map's way through wins.
   */
  const paint = (g: WalkGrid, win: CellWindow): void => {
    const box = boxOf(g, win);
    const map = near(source.map, box);
    const world = near(source.world, box);
    const block = (i: number) => (g.cost[i] = BLOCKED);
    const crowd = (i: number, covered: boolean) => {
      if (g.cost[i] !== BLOCKED) g.cost[i] = Math.max(g.cost[i] as number, covered ? SQUEEZE : CROWDED);
    };
    paintGround(g, win, box, map);
    paintMapObstacles(g, win, box, map, block);
    paintSolids(g, win, box, world, block, crowd);
    paintCuts(g, win, world, block);
    for (const c of map) for (const p of c.passages ?? []) tracePolyline(g, [p.from.x, p.from.z, p.to.x, p.to.z], (i) => (g.cost[i] = WALK), win);
  };
  return { paint, lacks };
};
