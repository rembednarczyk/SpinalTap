import { SpatialHash, pointInPairRingEvenOdd, segmentDistance } from "@seki/core";
import { DISTRICT_M0_PROPS } from "./district-m0";
import { KANAL_PROPS } from "./district-kanal";
import { METRO_FOOTPRINTS } from "./metro";
import { P2_CUTTING } from "./alchemia/p2";
import { HALL } from "./alchemia/plan";
import { BEDS } from "./alchemia/plaza";
import { inBuilding, nearestWall } from "./lublin/places";
import { MAP_CHUNKS } from "./lublin/sites";
import { bodyClearance, bodyNear } from "./furniture-index";
import { offKerbParks, onKerbPark } from "./crowd-kerb-parks";
import { offBarriers } from "./crowd-barriers";
import type { LublinChunkData } from "./lublin/types";
import { perTilePieces, trafficNet } from "./traffic-source";
import { streetSegments } from "./traffic-ramp";
import { GAME_SCENES } from "./game-scenes";
import { CROWD_BLOCK_SCENES, bakedSceneBlocks, solidBlocks } from "./scene-blocks";
import { lazy, lazyArray, lazyRecord } from "./lazy";
import { TileMemo, ownChunk } from "./lublin/tile-memo";

import { DOCKS_CHUNK, MARKET_CHUNK, crowdSpotsOf } from "./crowd-spots";

/**
 * The residents of the city (ADR-0041): the crowd on the sidewalks. Pure data: the routes the
 * walkers loop along, the places where the others stand, and how full each district is by the
 * hour. Kept apart from the district tables, so their content and ids stay as they were.
 */

/** Quality setting the crowd follows (the graphics quality: phones take "low"). */
export type CrowdDensity = "off" | "low" | "medium" | "high";

/** Most residents a chunk ever holds, per density. */
export const CROWD_CAP: Readonly<Record<CrowdDensity, number>> = { off: 0, low: 6, medium: 18, high: 32 };

/**
 * A closed route along the sidewalks, as a polygon of points (x, z) on the ground. Walkers go
 * round it both ways, each way on its own side (they keep left), and it is rounded at the corners.
 */
export interface CrowdLane {
  readonly id: string;
  readonly chunk: string;
  readonly points: readonly (readonly [number, number])[];
}

export type { CrowdSpot } from "./crowd-spot";

export { CROWD_SPOTS, crowdSpotsOf } from "./crowd-spots";

/** A lane of a set piece in the world, from its own coordinates. */
/** Half the width of a lane laid along a street of the map: walkers go up one side and back down the other. */
const STREET_LANE_HALF = 1.6;
/** Half widths tried for a street's lane, widest usual first: furniture (ADR-0050) can push a loop in or out. */
const LANE_HALVES: readonly number[] = [STREET_LANE_HALF, 1, 2.2, 2.8, 0.7, 3.4];
/** Every point of a street's lane keeps this far from the walls (the walkers' own offset and a body included). */
const LANE_CLEARANCE = 1.15;
/** Streets shorter than this make no lane. */
const MIN_LANE_LENGTH = 30;
/** The chunks of the deptak and the Rynek: the evening's full streets (ADR-0050). */
const BUSY_CHUNKS: ReadonlySet<string> = new Set(["krakowskie-1-0", "krakowskie-2-0", "stare-miasto-0-0", "stare-miasto-0-1"]);
/** Most lanes in such a chunk. */
const BUSY_LANES_PER_CHUNK = 6;
/** Most lanes per chunk: its longest streets. */
const LANES_PER_CHUNK = 3;

type Pt = readonly [number, number];

/** The loop round a polyline `half` metres either side of it (the left side out, the right side back). */
const loopAround = (line: readonly Pt[], half: number): Pt[] => {
  const side = (sign: 1 | -1): Pt[] =>
    line.map(([x, z], i) => {
      const [px, pz] = line[Math.max(0, i - 1)] as Pt;
      const [nx, nz] = line[Math.min(line.length - 1, i + 1)] as Pt;
      const dx = nx - px;
      const dz = nz - pz;
      const len = Math.hypot(dx, dz) || 1;
      // Left of the way along the line (+X east, +Z north): (-dz, dx).
      return [Math.round((x - (dz / len) * half * sign) * 100) / 100, Math.round((z + (dx / len) * half * sign) * 100) / 100] as const;
    });
  return [...side(1), ...side(-1).reverse()];
};

type Block = { minX: number; maxX: number; minZ: number; maxZ: number };

/** What of Alchemia stands by the map's alleys (G-2316): the food hall, the plaza's beds, and P-2's cutting, a pit with walls up to a parapet. They are no blocks of its scene. */
const ALCHEMIA_BLOCKS: readonly Block[] = lazyArray(() => [P2_CUTTING, HALL, ...BEDS.map((b) => ({ minX: b.x0, maxX: b.x1, minZ: b.z0, maxZ: b.z1 }))]);

/** The game's own solid blocks on the streets (the wreck, the van, crates, the metro pavilions, Alchemia): routes keep off them too. */
export const CROWD_BLOCKS: readonly Block[] = lazyArray(() => solidBlocks([...DISTRICT_M0_PROPS, ...KANAL_PROPS]).concat(METRO_FOOTPRINTS, ALCHEMIA_BLOCKS));

/** Clearance a route keeps from the game's blocks (the walkers' own offset and a body included). */
export const BLOCK_CLEARANCE = 0.9;

/** How far a lane bends round a piece of furniture: the walkers' own side, a body and a margin (m). */
const WEAVE_CLEARANCE = 1.0;

/** Pushes a point out of every furniture circle it is too close to. */
const pushOut = (p: Pt): Pt => {
  let [x, z] = p;
  for (const f of bodyNear(x, z)) {
    const d = Math.hypot(x - f.x, z - f.z);
    const want = f.r + WEAVE_CLEARANCE;
    if (d >= want) continue;
    // Straight through the middle: out to the east.
    const ux = d > 1e-6 ? (x - f.x) / d : 1;
    const uz = d > 1e-6 ? (z - f.z) / d : 0;
    x = f.x + ux * want;
    z = f.z + uz * want;
  }
  return [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
};

/**
 * A loop bent round the furniture on it (ADR-0050): resampled every metre, each sample pushed
 * out of the pieces it is too close to, then smoothed so the walk curves instead of zigzagging.
 */
const weave = (loop: readonly Pt[]): Pt[] => {
  const dense: Pt[] = [];
  for (let i = 0; i < loop.length; i++) {
    const [ax, az] = loop[i] as Pt;
    const [bx, bz] = loop[(i + 1) % loop.length] as Pt;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) dense.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  if (!dense.some((p) => bodyClearance(p[0], p[1]) < WEAVE_CLEARANCE)) return [...loop];
  let pts = dense.map(pushOut);
  for (let pass = 0; pass < 2; pass++) {
    pts = pts.map((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length] as Pt;
      const b = pts[(i + 1) % pts.length] as Pt;
      return pushOut([(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]);
    });
  }
  return pts;
};

const blockGrid = (list: readonly Block[]): SpatialHash<Block> => {
  const grid = new SpatialHash<Block>(16);
  for (const b of list) grid.insert(b, b.minX, b.minZ, b.maxX, b.maxZ);
  return grid;
};
const blockGap = (b: Block, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
/**
 * `CROWD_BLOCKS` by their boxes in 16 m cells (`SpatialHash`): the metro's and Alchemia's from their plans on first use, a scene's (M0's,
 * the Old Town's) the first time a point near its site asks (ADR-0115 B3c6d1c), as `nearGame` takes the scenes' blocks:
 * a scene's site holds its blocks' footprints (`game-scenes.ts`, tested), so the others' props, on their own terrain,
 * are not made for it. A test visits the few within `BLOCK_CLEARANCE`.
 */
const planBlocks = lazy(() => blockGrid([...METRO_FOOTPRINTS, ...ALCHEMIA_BLOCKS]));
const sceneBlocks = lazy(() => GAME_SCENES.filter((s) => CROWD_BLOCK_SCENES.has(s.name)).map((s) => ({ site: s.site, grid: lazy(() => blockGrid(bakedSceneBlocks(s.name).solid)) })));
const nearIn = (grid: SpatialHash<Block>, x: number, z: number): boolean =>
  grid.some(x - BLOCK_CLEARANCE, z - BLOCK_CLEARANCE, x + BLOCK_CLEARANCE, z + BLOCK_CLEARANCE, (b) => blockGap(b, x, z) < BLOCK_CLEARANCE);

/** Is (x, z) within `BLOCK_CLEARANCE` of one of `CROWD_BLOCKS`? */
export const nearCrowdBlock = (x: number, z: number): boolean =>
  nearIn(planBlocks(), x, z) || sceneBlocks().some((s) => blockGap(s.site, x, z) < BLOCK_CLEARANCE && nearIn(s.grid(), x, z));

const nearBlock = (x: number, z: number): boolean => bodyClearance(x, z) < BLOCK_CLEARANCE || nearCrowdBlock(x, z);

/** Shortest out-and-back walk worth a lane, metres. */
const MIN_RUN = 25;

/** How close to a car or trolleybus lane's line a walker of a square counts as on the carriageway (m). */
const CAR_LANE_REACH = 2.6;
/**
 * A map tile's segments of the traffic's lanes in a 16 m `SpatialHash`, each by its box widened by `CAR_LANE_REACH`,
 * for the carriageway test: a point outside that box lies further than the reach from the line. Made the first time a
 * walker near the tile is tested (ADR-0115 B3c5c2), from the tile's pieces of the routes, the segments the whole
 * routes had (ADR-0115 B3b3b2b).
 */
const carSegments = perTilePieces((t) => {
  // The fields of the table's rows (ADR-0115 B3c6d1): the route of a piece may not be whole, its row always is.
  const routes = trafficNet().rows;
  const grid = new SpatialHash<readonly [number, number, number, number]>(16);
  for (const p of t.pieces) {
    const r = routes[p.route]!;
    if (r.use === "deliveries") continue;
    // At the street's level: Alchemia's ramp routes go under the car park, off it (ADR-0074 §4); a segment at a time.
    for (const [[ax, az], [bx, bz]] of streetSegments({ points: p.points, ownWay: r.ownWay })) {
      grid.insert([ax, az, bx, bz], Math.min(ax, bx) - CAR_LANE_REACH, Math.min(az, bz) - CAR_LANE_REACH, Math.max(ax, bx) + CAR_LANE_REACH, Math.max(az, bz) + CAR_LANE_REACH);
    }
  }
  return grid;
});

/** Is (x, z) on a carriageway the traffic drives (within `CAR_LANE_REACH` of a lane's line)? */
export const onCarLane = (x: number, z: number): boolean =>
  trafficNet()
    .tilesNear(x, z, CAR_LANE_REACH)
    .some((t) => carSegments(t).some(x, z, x, z, ([ax, az, bx, bz]) => segmentDistance(x, z, ax, az, bx, bz) < CAR_LANE_REACH));

/** A square's or an alley's walker stays off the walls, the blocks, the carriageways and the kerbs' parking strips. */
const clearAt = (x: number, z: number): boolean => !inBuilding(x, z) && nearestWall(x, z).d >= LANE_CLEARANCE && !nearBlock(x, z) && !onCarLane(x, z) && !onKerbPark(x, z);

/**
 * The loop itself when it is clear of walls, blocks and carriageways all round; else its longest
 * clear stretch, walked there and back (an alley of Plac Litewski's park runs by a tenement's
 * wall at one end, a sidewalk mapped as a footway touches the road); null when no stretch is
 * `MIN_RUN` metres long. Sampled every metre, so the stretch is too.
 */
const clearRun = (loop: readonly Pt[]): Pt[] | null => {
  const dense: Pt[] = [];
  for (let i = 0; i < loop.length; i++) {
    const [ax, az] = loop[i] as Pt;
    const [bx, bz] = loop[(i + 1) % loop.length] as Pt;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) dense.push([Math.round((ax + ((bx - ax) * k) / n) * 100) / 100, Math.round((az + ((bz - az) * k) / n) * 100) / 100]);
  }
  const ok = dense.map(([x, z]) => clearAt(x, z));
  const start = ok.indexOf(false);
  if (start < 0) return [...loop];
  let best: Pt[] = [];
  let run: Pt[] = [];
  // From the first blocked sample once round, so a stretch across the loop's seam stays whole.
  for (let k = 1; k <= dense.length; k++) {
    const i = (start + k) % dense.length;
    if (ok[i]) run.push(dense[i] as Pt);
    else {
      if (run.length > best.length) best = run;
      run = [];
    }
  }
  if (best.length < MIN_RUN) return null;
  return [...best, ...best.slice(1, -1).reverse()];
};

/** Is every metre along the loop clear of the map's walls and the game's blocks? */
const clearLoop = (loop: readonly Pt[]): boolean => {
  for (let i = 0; i < loop.length; i++) {
    const [ax, az] = loop[i] as Pt;
    const [bx, bz] = loop[(i + 1) % loop.length] as Pt;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const z = az + ((bz - az) * k) / n;
      if (inBuilding(x, z) || nearestWall(x, z).d < LANE_CLEARANCE || nearBlock(x, z)) return false;
    }
  }
  return true;
};

const polyLength = (line: readonly Pt[]): number => line.reduce((s, p, i) => (i === 0 ? 0 : s + Math.hypot(p[0] - (line[i - 1] as Pt)[0], p[1] - (line[i - 1] as Pt)[1])), 0);

/**
 * Lanes along the pedestrian streets of the map (ADR-0045): for each chunk of Krakowskie
 * Przedmieście and Stare Miasto, loops round its longest deptak, square and alley lines that
 * stay clear of the walls (a narrower loop where the wide one touches a wall).
 */
const streetLanesOf = (c: LublinChunkData): CrowdLane[] => {
  const lines = c.streets
    .filter((st) => st.kind === "pedestrian" || st.kind === "living_street")
    .map((st) => {
      const pts: Pt[] = [];
      for (let i = 0; i + 1 < st.line.length; i += 2) pts.push([st.line[i] as number, st.line[i + 1] as number]);
      return pts;
    })
    .filter((pts) => pts.length >= 2 && polyLength(pts) >= MIN_LANE_LENGTH)
    .sort((a, b) => polyLength(b) - polyLength(a));
  const out: CrowdLane[] = [];
  // The deptak and the Rynek (ADR-0050): more routes, two side by side on a wide street.
  const busy = BUSY_CHUNKS.has(c.id);
  for (const line of lines) {
    const used: number[] = [];
    for (const half of LANE_HALVES) {
      if (out.length >= (busy ? BUSY_LANES_PER_CHUNK : LANES_PER_CHUNK) || used.length >= (busy ? 2 : 1)) break;
      if (used.some((u) => Math.abs(u - half) < 1.4)) continue;
      const loop = weave(loopAround(line, half));
      if (!clearLoop(loop)) continue;
      // Where the deptak's end meets a street, its walkers turn back at the kerb.
      const run = clearRun(loop);
      if (!run) continue;
      out.push({ id: `${c.id}-${out.length}`, chunk: c.id, points: run });
      used.push(half);
    }
  }
  return out;
};

/** Squares this large (m²) get loops of their own: Plac Litewski, Plac Łokietka, the Rynek. */
const SQUARE_AREA = 1500;
/** How far towards its middle a square's loop is drawn in, as shares of the way from the edge. */
const SQUARE_INSETS: readonly number[] = [0.7, 0.5, 0.3];
/** Most loops a chunk's squares and alleys add. */
const SQUARE_LANES_PER_CHUNK = 3;
/** Paths this large (m², some 60 m of a 2.5 m alley) make a loop of their own. */
const ALLEY_AREA = 150;

const ringOf = (flat: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) out.push([flat[i] as number, flat[i + 1] as number]);
  return out;
};

const ringArea = (ring: readonly Pt[]): number => Math.abs(ring.reduce((s, p, i) => {
  const q = ring[(i + 1) % ring.length] as Pt;
  return s + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;

/**
 * Loops across the big squares (Plac Litewski's alleys are paths without names, so no street
 * lane reaches them): the square's outline drawn in towards its middle, kept only where it stays
 * clear of the walls, the furniture and the fountains' water.
 */
const squareLanesOf = (c: LublinChunkData): CrowdLane[] => {
  const water = c.ground.filter((g) => g.surface === "water" || g.surface === "basin").map((g) => ringOf(g.outline));
  const dry = (loop: readonly Pt[]) => loop.every(([x, z]) => !water.some((w) => pointInPairRingEvenOdd(x, z, w)));
  // The squares and alleys as mapped, not as the partition cut them (`walkAreas`).
  const squares = (c.walkAreas ?? [])
    .filter((g) => g.surface === "square")
    .map((g) => ringOf(g.outline))
    .filter((r) => r.length >= 3 && ringArea(r) >= SQUARE_AREA)
    .sort((a, b) => ringArea(b) - ringArea(a));
  // The squares' alleys: a path's band is already a loop up one side and back down the other.
  const alleys = (c.walkAreas ?? [])
    .filter((g) => g.surface === "footway")
    .map((g) => ringOf(g.outline))
    .filter((r) => r.length >= 4 && ringArea(r) >= ALLEY_AREA)
    .sort((a, b) => ringArea(b) - ringArea(a));
  const out: CrowdLane[] = [];
  for (const ring of alleys) {
    if (out.length >= SQUARE_LANES_PER_CHUNK) break;
    const loop = offKerbParks(offBarriers(weave(ring)));
    // An alley that touches a wall, a block or the road somewhere is still walked where it is clear.
    const walk = clearRun(loop);
    if (walk && dry(walk)) out.push({ id: `${c.id}-square-${out.length}`, chunk: c.id, points: walk });
  }
  for (const ring of squares) {
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    for (const k of SQUARE_INSETS) {
      if (out.length >= SQUARE_LANES_PER_CHUNK) break;
      const loop = offKerbParks(offBarriers(weave(ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k] as const))));
      const walk = clearRun(loop);
      if (walk && dry(walk)) out.push({ id: `${c.id}-square-${out.length}`, chunk: c.id, points: walk });
    }
  }
  return out;
};

/**
 * A point `along` metres up Alchemia's west fence line (OSM way 783241007, from (406.1, 65.3)
 * north-north-east) and `out` metres outside it, on the path along Świętoduska (ADR-0063).
 */
const fenceOut = (along: number, out: number): Pt => [Math.round((406.1 + 0.437 * along - 0.899 * out) * 100) / 100, Math.round((65.3 + 0.899 * along + 0.437 * out) * 100) / 100];

/** The market's and the docks' own lanes (ADR-0041), placed with their set pieces. */
const SET_PIECE_LANES: readonly CrowdLane[] = [
  // The market in Alchemia (ADR-0074): round the east of T1 in front of the food hall, clear of
  // Hana's cart and Oyaji's back door and short of the seats down the plaza's stairs (z 78.5), and along the path to
  // Świętoduska west of the plot, as far as P-2's cutting leaves room (G-2316).
  {
    id: "targ-square",
    chunk: MARKET_CHUNK,
    points: [
      [430.5, 61],
      [446.5, 61],
      [446.5, 77],
      [433, 77],
    ],
  },
  { id: "targ-stalls", chunk: MARKET_CHUNK, points: [fenceOut(-5.5, 2.7), fenceOut(21.5, 2.7), fenceOut(21.5, 4.5), fenceOut(-5.5, 4.5)] },
  // W-3 (ADR-0082): the workers' round of the east yard and the pickup yard, along the east
  // fence, west along the basin's railing short of the container, back east under row N's wall,
  // south past the chamber.
  {
    id: "doki-round",
    chunk: DOCKS_CHUNK,
    points: [
      [2576, 396.5],
      [2602, 396.5],
      [2602, 448],
      [2540, 448],
      [2540, 443.5],
      [2576, 443.5],
    ],
  },
];

/** What the crowd keeps clear of: every solid a body meets (G-1036). */
export { bodyClearance as furnitureClearance };

/** The chunks whose streets and squares the crowd walks: Krakowskie Przedmieście's and the Old Town's (ADR-0045). */
const walked = (c: LublinChunkData): boolean => c.district === "shinsekai-7" || c.district === "kanal";
/** A chunk's own lanes along its streets and across its squares, as `crowdLanes` lays them, from it alone (ADR-0115 B3c5c3, W5b). */
export const chunkCrowdLanes = (c: LublinChunkData): readonly CrowdLane[] => (walked(c) ? [...streetLanesOf(c), ...squareLanesOf(c)] : []);

const MAP_CHUNK_BY_ID: ReadonlyMap<string, LublinChunkData> = new Map(MAP_CHUNKS.map((c) => [c.id, c]));
/**
 * Each chunk's lanes once laid: a chunk whose tile is not in fails to lay and keeps nothing (k1498). Made of the chunk,
 * whose `CONTENT_REACH` row holds what its lanes read round it: gone with its tile, or a tile of the row (ADR-0115 B3c8b).
 */
const LAID = new TileMemo<string, readonly CrowdLane[]>();

/**
 * The lanes of one chunk, laid when first asked for (ADR-0115 B3c6d1): its own along its streets and across its squares
 * and the set pieces' in it, in the order `crowdLanes` holds them, so a chunk's walkers and a barrier near it read the
 * chunks round them and no other. A chunk whose tile is not in is an error naming it, never a chunk without lanes.
 */
export const crowdLanesOf = (chunk: string): readonly CrowdLane[] => {
  let lanes = LAID.get(chunk);
  if (!lanes) {
    const c = MAP_CHUNK_BY_ID.get(chunk);
    lanes = [...(c ? chunkCrowdLanes(c) : []), ...SET_PIECE_LANES.filter((l) => l.chunk === chunk)];
    LAID.set(chunk, lanes, ownChunk(chunk));
  }
  return lanes;
};
/** The crowd's lanes, laid on first use (ADR-0114 E1b); the content's own loops read the plain array. */
export const crowdLanes: () => readonly CrowdLane[] = lazy(() => {
  const chunks = MAP_CHUNKS.filter(walked);
  return [...chunks.flatMap(streetLanesOf), ...chunks.flatMap(squareLanesOf), ...SET_PIECE_LANES];
});
/** `crowdLanes()` as an array, for the readers outside the content. */
export const CROWD_LANES: readonly CrowdLane[] = lazyArray(crowdLanes);

/**
 * How full a district is by the hour (0..1 of the chunk's share of the cap): Shinsekai lives at
 * night, the market is busiest in the evening, the docks work by day and are empty at night, the
 * deptak and the Rynek are full in the evening (ADR-0050).
 */
export const CROWD_BY_HOUR: Readonly<Record<string, readonly number[]>> = {
  //            0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16   17   18   19   20   21   22   23
  nightlife: [0.9, 0.9, 0.8, 0.6, 0.3, 0.2, 0.2, 0.4, 0.5, 0.5, 0.5, 0.6, 0.6, 0.6, 0.6, 0.6, 0.7, 0.8, 0.8, 0.9, 1.0, 1.0, 1.0, 1.0],
  street: [0.5, 0.4, 0.3, 0.2, 0.1, 0.2, 0.4, 0.7, 0.8, 0.6, 0.6, 0.7, 0.8, 0.7, 0.6, 0.6, 0.7, 0.9, 0.9, 0.8, 0.8, 0.7, 0.6, 0.6],
  market: [0.4, 0.3, 0.1, 0.1, 0.1, 0.1, 0.3, 0.5, 0.5, 0.6, 0.7, 0.8, 0.9, 0.8, 0.7, 0.7, 0.8, 1.0, 1.0, 1.0, 1.0, 1.0, 0.8, 0.6],
  docks: [0, 0, 0, 0, 0, 0.2, 0.5, 0.8, 0.9, 0.9, 0.9, 0.9, 0.7, 0.9, 0.9, 0.9, 0.8, 0.6, 0.3, 0.1, 0, 0, 0, 0],
  // The deptak of Krakowskie Przedmieście and the Rynek (ADR-0050): full from the evening to past midnight.
  evening: [0.9, 0.8, 0.6, 0.4, 0.2, 0.15, 0.2, 0.35, 0.5, 0.55, 0.6, 0.65, 0.7, 0.7, 0.7, 0.7, 0.8, 0.95, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
};



/** Each chunk's crowd: its profile by the hour and its share of the cap; on first read (ADR-0114 E1b). */
export const CROWD_CHUNKS: Readonly<Record<string, { readonly profile: keyof typeof CROWD_BY_HOUR; readonly share: number }>> = lazyRecord(
  MAP_CHUNKS.map((c) => c.id),
  (id) => {
    const c = MAP_CHUNKS.find((m) => m.id === id);
    if (!c || (crowdLanesOf(c.id).length === 0 && crowdSpotsOf(c.id).length === 0)) return undefined;
    const crowd =
      c.id === MARKET_CHUNK
        ? { profile: "market" as const, share: 1 }
        : c.id === DOCKS_CHUNK
          ? { profile: "docks" as const, share: 0.6 }
          : BUSY_CHUNKS.has(c.id)
            ? { profile: "evening" as const, share: 1 }
            : c.district === "shinsekai-7"
              ? { profile: "nightlife" as const, share: 0.6 }
              : c.district === "kanal"
                ? { profile: "street" as const, share: 0.8 }
                : c.district === "targ"
                  ? { profile: "street" as const, share: 0.7 }
                  : { profile: "street" as const, share: 0.4 };
    return crowd;
  },
  // By chunk: a chunk's crowd goes with its content (ADR-0115 B3c8b).
  true,
);
