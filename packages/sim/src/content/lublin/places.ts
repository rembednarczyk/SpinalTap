import { type GroundPoint, SpatialHash, type Vec3, pointInRingEvenOdd } from "@seki/core";
import { clearedBuilding } from "../cleared-buildings";
import { lazy, lazyPlace, pointAnchor } from "../lazy";
import type { ChunkReach } from "./chunk-reach";
import { BUILDING_OVERHANG, MAP_CHUNKS, MAP_REACH } from "./map-chunks";
import { groundY } from "./terrain";
import type { LublinChunkData } from "./types";

/**
 * Finding places by the map's buildings (ADR-0045), for the content that stands on the streets
 * of Lublin: a point pushed clear of the walls, a point against the nearest wall facing away
 * from it. Pure functions of the map data.
 *
 * The walls come in chunk by chunk (ADR-0115 B3b3): a query reads the buildings of the chunks
 * whose bounds, grown by `BUILDING_OVERHANG`, meet the grid cells it looks in, and of no other.
 * Pattern: Lazy Load (Fowler, PoEAA) over a Spatial Partition (Nystrom, "Game Programming
 * Patterns"), as Unreal's World Partition loads a cell's actors when a query reaches it. Unlike
 * it, a cell counts as in only once every chunk that could list a wall in it is, so the walls a
 * query meets are those of the whole map, and the answers are the pass over the whole map's.
 */

interface Wall {
  readonly a: GroundPoint;
  readonly b: GroundPoint;
}

/** Grid cell of the indexes below (m). */
const CELL = 16;
const cellOf = (v: number): number => Math.floor(v / CELL);
const key = (cx: number, cz: number): number => cx * 100003 + cz;
/** Furthest ring of cells the wall search looks in before it falls back to every wall. */
const MAX_RING = 40;
/** A chunk's walls in its table's place: up to this many a chunk, so a wall's rank is the whole map's order. */
const WALLS_PER_CHUNK = 1 << 20;

/** A building's outline as the walls take it: its map id and its points in the world. */
export interface BuildingOutline {
  readonly id: string;
  readonly pts: readonly GroundPoint[];
}

/** The outlines of a chunk's buildings that stay (not cleared for a set piece), in its order. */
const outlinesOf = (c: LublinChunkData): BuildingOutline[] =>
  c.buildings.filter((b) => !clearedBuilding(b)).map((b) => {
    const pts: GroundPoint[] = [];
    for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
    return { id: b.id, pts };
  });

/**
 * How far past its chunk's bounds a point of a building's outline lies (m). The walls bring a chunk in for the cells
 * within `BUILDING_OVERHANG` of its bounds, so a building reaching further would be missing from a query there: an
 * import that makes one fails here, naming it, and not with walls missing in the game (ADR-0115 B3b3b).
 */
const overhangOf = (c: LublinChunkData, pts: readonly GroundPoint[]): number =>
  Math.max(...pts.map((p) => Math.max(0, c.bounds.minX - p.x, p.x - c.bounds.maxX, c.bounds.minZ - p.z, p.z - c.bounds.maxZ)));

/** The cells a list of points' box touches. */
const cellsOf = (pts: readonly GroundPoint[], each: (k: number) => void): void => {
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.z);
  for (let cx = cellOf(Math.min(...xs)); cx <= cellOf(Math.max(...xs)); cx++) {
    for (let cz = cellOf(Math.min(...zs)); cz <= cellOf(Math.max(...zs)); cz++) each(key(cx, cz));
  }
};

/** The walls of a city's buildings as the content's places read them. */
export interface BuildingWalls {
  /** Is (x, z) inside a building? */
  inBuilding(x: number, z: number): boolean;
  /**
   * The nearest wall point to (x, z), its distance and the wall's outward normal. With `facing`,
   * only walls whose outside faces the point count (a party wall seen from its other side does not).
   */
  nearestWall(x: number, z: number, facing?: boolean): { readonly p: GroundPoint; readonly d: number; readonly nx: number; readonly nz: number };
  /** Is a wall nearer than `d` to (x, z)? `nearestWall(x, z).d < d`, from the cells within `d` alone (ADR-0115 B3c6c). */
  wallWithin(x: number, z: number, d: number): boolean;
  /** The chunks whose buildings came in so far (for the tests: what a query costs). */
  loaded(): readonly LublinChunkData[];
}

/**
 * The walls of `chunks` (in `reach`'s table), each chunk's taken in the first time a query looks
 * in a cell its buildings could reach, with `outlines` of a chunk the buildings that stay.
 */
export const buildingWalls = (chunks: readonly LublinChunkData[], reach: ChunkReach, outlines: (c: LublinChunkData) => readonly BuildingOutline[] = outlinesOf): BuildingWalls => {
  const walls: Wall[] = [];
  /** Each wall's place in the pass over the whole map: its chunk's place in the table, then its own in the chunk. */
  const ranks: number[] = [];
  const wallGrid = new Map<number, number[]>();
  const outlineGrid = new SpatialHash<readonly GroundPoint[]>(CELL);
  const loaded = new Set<LublinChunkData>();
  /** The cells every chunk that could list a wall in is in for. */
  const ready = new Set<number>();
  const load = (c: LublinChunkData): void => {
    if (loaded.has(c)) return;
    // Read before the chunk counts as in: a chunk whose tile is not loaded fails here and is asked again later (ADR-0115 B3b3b2a).
    const outlined = outlines(c);
    loaded.add(c);
    let local = 0;
    const base = reach.order(c) * WALLS_PER_CHUNK;
    for (const { id, pts } of outlined) {
      const over = overhangOf(c, pts);
      if (over > BUILDING_OVERHANG) throw new Error(`chunk ${c.id}: building ${id} reaches ${over.toFixed(1)} m past its bounds, past BUILDING_OVERHANG (${BUILDING_OVERHANG} m)`);
      const xs = pts.map((p) => p.x);
      const zs = pts.map((p) => p.z);
      outlineGrid.insert(pts, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
      pts.forEach((a, i) => {
        const w = { a, b: pts[(i + 1) % pts.length] as GroundPoint };
        const at = walls.length;
        walls.push(w);
        ranks.push(base + local++);
        cellsOf([w.a, w.b], (k) => {
          const cell = wallGrid.get(k);
          if (cell) cell.push(at);
          else wallGrid.set(k, [at]);
        });
      });
    }
  };
  /** Brings in every chunk whose buildings could reach cell (cx, cz). */
  const ensure = (cx: number, cz: number): void => {
    const k = key(cx, cz);
    if (ready.has(k)) return;
    for (const c of reach.near({ minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL }, BUILDING_OVERHANG)) load(c);
    ready.add(k);
  };
  /** The walls whose cells lie on ring `r` (Chebyshev distance in cells) round (cx, cz), those cells in first. */
  const ringWalls = (cx: number, cz: number, r: number, out: Set<number>): void => {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        ensure(cx + dx, cz + dz);
        for (const i of wallGrid.get(key(cx + dx, cz + dz)) ?? []) out.add(i);
      }
    }
  };
  const inBuilding = (x: number, z: number): boolean => {
    ensure(cellOf(x), cellOf(z));
    return outlineGrid.some(x, z, x, z, (pts) => pointInRingEvenOdd(x, z, pts));
  };
  const nearestWall: BuildingWalls["nearestWall"] = (x, z, facing = false) => {
    let best = { p: { x, z }, d: Infinity, nx: 0, nz: 1 };
    let bestRank = Infinity;
    const consider = (i: number): void => {
      const w = walls[i] as Wall;
      if (facing && (x - w.a.x) * (w.b.z - w.a.z) - (z - w.a.z) * (w.b.x - w.a.x) < 0) return;
      const dx = w.b.x - w.a.x;
      const dz = w.b.z - w.a.z;
      const len2 = dx * dx + dz * dz;
      if (len2 < 1e-9) return;
      // The foot as `segmentParam` of core gives it (`len2` is never 0 here), written out: this loop runs for every point the content places at import, and the call cost it 10%.
      const t = Math.max(0, Math.min(1, ((x - w.a.x) * dx + (z - w.a.z) * dz) / len2));
      const px = w.a.x + dx * t;
      const pz = w.a.z + dz * t;
      const d = Math.hypot(x - px, z - pz);
      // The first of equally near walls in the whole map's order, as a scan of every wall finds it.
      const rank = ranks[i]!;
      if (d < best.d || (d === best.d && rank < bestRank)) {
        const len = Math.sqrt(len2);
        // Counter-clockwise outlines: the outward normal is (dz, -dx).
        best = { p: { x: px, z: pz }, d, nx: dz / len, nz: -dx / len };
        bestRank = rank;
      }
    };
    // Ring by ring outwards: once the nearest wall is no further than the inner edge of the next
    // ring, no wall beyond can be nearer. The nearest of (distance, rank) does not hang on the order walls are met in.
    const cx = cellOf(x);
    const cz = cellOf(z);
    for (let r = 0; r <= MAX_RING; r++) {
      const ring = new Set<number>();
      ringWalls(cx, cz, r, ring);
      for (const i of ring) consider(i);
      if (best.d < r * CELL) return best;
    }
    for (const c of chunks) load(c);
    for (let i = 0; i < walls.length; i++) consider(i);
    return best;
  };
  // A wall nearer than `d` has a point within `d`, in a cell at most `d / CELL` and one rings off the point's.
  const wallWithin: BuildingWalls["wallWithin"] = (x, z, d) => {
    for (let r = 0; r <= Math.floor(d / CELL) + 1; r++) {
      const ring = new Set<number>();
      ringWalls(cellOf(x), cellOf(z), r, ring);
      for (const i of ring) {
        const w = walls[i] as Wall;
        const [dx, dz] = [w.b.x - w.a.x, w.b.z - w.a.z];
        const len2 = dx * dx + dz * dz;
        if (len2 < 1e-9) continue;
        // `nearestWall`'s distance, term by term.
        const t = Math.max(0, Math.min(1, ((x - w.a.x) * dx + (z - w.a.z) * dz) / len2));
        if (Math.hypot(x - (w.a.x + dx * t), z - (w.a.z + dz * t)) < d) return true;
      }
    }
    return false;
  };
  return { inBuilding, nearestWall, wallWithin, loaded: () => chunks.filter((c) => loaded.has(c)) };
};

/** The walls of the map's buildings that stay. */
const WALLS = buildingWalls(MAP_CHUNKS, MAP_REACH);

/** Is (x, z) inside a building of the map? */
export const inBuilding = (x: number, z: number): boolean => WALLS.inBuilding(x, z);

/** Is a wall of the map's buildings nearer than `d` to (x, z)? Read from the chunks whose buildings may reach within `d` alone. */
export const wallWithin = (x: number, z: number, d: number): boolean => WALLS.wallWithin(x, z, d);

/**
 * The nearest wall point to (x, z), its distance and the wall's outward normal. With `facing`,
 * only walls whose outside faces the point count (a party wall seen from its other side does not).
 */
export const nearestWall = (x: number, z: number, facing = false): { readonly p: GroundPoint; readonly d: number; readonly nx: number; readonly nz: number } => WALLS.nearestWall(x, z, facing);

/** The point a place of `spotNear`, `againstWall` or `ground` was asked for (ADR-0115 B3b3); any other point is its own. */
export const spotAnchor = (p: GroundPoint): GroundPoint => pointAnchor(p);

/**
 * How far `againstWall` may take the point asked for (G-1539): the wall nearest a point is found however far it lies, so a
 * point in the code far off its wall says where a thing does not stand (G-1528). A call that means a far wall says so.
 */
export const WALL_SHIFT = 1.5;

/** A place against a wall: the point in front of it and the yaw facing away from it. */
export interface WallPlace {
  readonly at: Vec3;
  readonly yaw: number;
  /** How far from the point asked for the place may lie (`WALL_SHIFT`): held by the content's test (`wall-places.test.ts`), not by the game. */
  readonly maxShift: number;
}

/** The content's places by a city's walls and ground (`placesOn`). */
export interface Places {
  /** A point near (x, z) at least `clearance` metres from every wall and outside the buildings, on the ground. */
  spotNear(x: number, z: number, clearance?: number): Vec3;
  /**
   * A point `off` metres in front of the wall nearest to (x, z) (its outside, the side the point is on; from inside a
   * building, first out of it), and the yaw facing away from the wall; the place is to lie within `maxShift` of (x, z).
   */
  againstWall(x: number, z: number, off?: number, maxShift?: number): WallPlace;
}

/**
 * The places by `walls` on `ground`, each computed on its first read (ADR-0115 B3b3b): a place is a lazy point
 * (`lazyPoint`, Virtual Proxy) whose anchor is the point asked for, and a wall's yaw is read with it. Placing a
 * character reads no building and no terrain, and its key's chunk is the point asked for (`spotAnchor`).
 */
export const placesOn = (walls: Pick<BuildingWalls, "inBuilding" | "nearestWall">, ground: (x: number, z: number) => number): Places => {
  /** The spot's place, rounded, and the point its ground is read at (`gx`, `gz`, not rounded). */
  const spotNow = (x: number, z: number, clearance: number): { x: number; z: number; gx: number; gz: number } => {
    let px = x;
    let pz = z;
    for (let round = 0; round < 8; round++) {
      const w = walls.nearestWall(px, pz);
      const inside = walls.inBuilding(px, pz);
      if (!inside && w.d >= clearance) break;
      // Out through the nearest wall, then the clearance beyond it.
      px = w.p.x + w.nx * (clearance + 0.05);
      pz = w.p.z + w.nz * (clearance + 0.05);
    }
    return { x: Math.round(px * 100) / 100, z: Math.round(pz * 100) / 100, gx: px, gz: pz };
  };
  const againstWall = (x: number, z: number, off = 0.5, maxShift = WALL_SHIFT): WallPlace => {
    const place = lazy(() => {
      const from = walls.inBuilding(x, z) ? spotNow(x, z, 0.6) : { x, z };
      const w = walls.nearestWall(from.x, from.z, true);
      const px = Math.round((w.p.x + w.nx * off) * 100) / 100;
      const pz = Math.round((w.p.z + w.nz * off) * 100) / 100;
      return { x: px, z: pz, yaw: Math.atan2(w.nx, w.nz) };
    });
    return {
      at: lazyPlace({ x, z }, place, (p) => ground(p.x, p.z)),
      get yaw() {
        return place().yaw;
      },
      maxShift,
    };
  };
  return { spotNear: (x, z, clearance = 0.6) => lazyPlace({ x, z }, () => spotNow(x, z, clearance), (p) => ground(p.gx, p.gz)), againstWall };
};

const PLACES = placesOn(WALLS, groundY);

/** A point near (x, z) at least `clearance` metres from every wall and outside the buildings, on the ground; read on first use (`placesOn`). */
export const spotNear = (x: number, z: number, clearance = 0.6): Vec3 => PLACES.spotNear(x, z, clearance);

/**
 * A point `off` metres in front of the wall nearest to (x, z) (its outside, the side the point is on; from inside a
 * building, first out of it), and the yaw facing away from the wall; both read on first use of either (`placesOn`). The
 * place is to lie within `maxShift` of (x, z) (`WALL_SHIFT`).
 */
export const againstWall = (x: number, z: number, off = 0.5, maxShift = WALL_SHIFT): WallPlace => PLACES.againstWall(x, z, off, maxShift);

