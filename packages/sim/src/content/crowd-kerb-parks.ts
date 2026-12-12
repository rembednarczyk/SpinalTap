import { pointInPairRingEvenOdd } from "@seki/core";
import { carParkBox } from "./lublin/car-parks";
import { type Box, type ChunkReach, perChunk } from "./lublin/chunk-reach";
import { MAP_REACH } from "./lublin/map-chunks";
import { TileMemo } from "./lublin/tile-memo";
import type { LublinCarParkData, LublinChunkData } from "./lublin/types";

/**
 * The crowd off the kerbs' parking strips (`amenity=parking`, `parking=lane|street_side`, G-177).
 * A footway's band drawn beside a strip ends on the strip's outer edge, the kerb the cars park
 * by, and a square's or an alley's loop is that band's edge: its walkers would walk the cars'
 * strip. The loop is moved onto the pavement instead, `KERB_PARK_REACH` off the strip's outline.
 */

type Pt = readonly [number, number];

/**
 * How far off a kerb car park's outline a loop is drawn (m): a walker keeps `LANE_HALF_GAP`
 * (0.28 m) to its side of the line, so the two ways walk 0.7–1.3 m off the kerb, about the axis
 * of a 2.5 m footway beside it (Kowalska's w173566577, 1.25 m off the strip).
 */
const KERB_PARK_REACH = 1;
/** A loop's point this much nearer the outline than `KERB_PARK_REACH` is on the strip (m): what pushing it out leaves of rounding. */
const SLACK = 0.1;

export interface Strip {
  /** Its place in the pass over the whole map. */
  readonly place: number;
  readonly ring: readonly Pt[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** How far a strip's box is grown: the loop's reach and a metre. */
const GROWN = KERB_PARK_REACH + 1;

/** Do the boxes overlap, edges apart (the import's test for listing a car park in a chunk, `rectsOverlap`)? */
const overlap = (a: Box, b: Box): boolean => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

/** An OSM id's place in an OSM file's order (OSM XML and PBF: nodes, ways, relations, each by id). */
const osmOrder = (id: string): number => "nwr".indexOf(id[0]!) * 1e10 + Number(id.slice(1));

/**
 * A kerb strip's place in the pass over the whole map (ADR-0115 B3c6d1e step 6): the first chunk in the table listing it,
 * then its place in that chunk's list, from the strip and the chunks' bounds alone. The import lists a car park whole in
 * every chunk whose bounds its box overlaps, each chunk's car parks in OSM order (both tested), so the first chunk is the
 * first whose bounds overlap the box, and its list orders the strips as their ids do. Before, the first listing was asked of
 * every chunk round the strip's box (`listedOnce`), up to a strip's side (150 m) off the place a loop's point was pushed at.
 */
export const stripPlace = (p: LublinCarParkData, reach: ChunkReach = MAP_REACH): number => {
  const box = carParkBox(p);
  const first = Math.min(...reach.near(box, 0).filter((c) => overlap(c.bounds, box)).map((c) => reach.order(c)));
  return first * 1e11 + osmOrder(p.id);
};

/** A strip's outline and its box grown by the loop's reach and a metre, made once. */
const STRIPS = new WeakMap<LublinCarParkData, Strip>();
export const stripOf = (p: LublinCarParkData): Strip => {
  let s = STRIPS.get(p);
  if (!s) {
    const ring = Array.from({ length: p.outline.length / 2 }, (_, i): Pt => [p.outline[2 * i]!, p.outline[2 * i + 1]!]);
    const xs = ring.map((q) => q[0]);
    const zs = ring.map((q) => q[1]);
    s = { place: stripPlace(p), ring, minX: Math.min(...xs) - GROWN, maxX: Math.max(...xs) + GROWN, minZ: Math.min(...zs) - GROWN, maxZ: Math.max(...zs) + GROWN };
    STRIPS.set(p, s);
  }
  return s;
};

/** The kerb strips (`lane`, `street_side`) a chunk lists. */
const isStrip = (p: LublinCarParkData): boolean => p.kind === "lane" || p.kind === "street_side";
const stripsListed = perChunk((c: LublinChunkData): readonly LublinCarParkData[] => (c.carParks ?? []).filter(isStrip));

/**
 * How far a point of a kerb strip's grown box lies from the chunks listing it, at most (m; ADR-0115 B3c6d1e step 6), on
 * the map's chunks: the box sampled every `step` metres and the step's half diagonal on top, as the distance moves no
 * faster than the point (so an upper bound). A cell meeting a strip's grown box has a point of it within this of a chunk
 * listing the strip. For the tests (`KERB_STRIP_REACH`); 65.4 m on the map of 12.12, a strip on the quay past its chunks.
 */
export const kerbStripReach = (chunks: readonly LublinChunkData[], step = 0.25): number => {
  const listing = new Map<string, { box: Box; at: Box[] }>();
  for (const c of chunks) {
    for (const p of (c.carParks ?? []).filter(isStrip)) {
      const e = listing.get(p.id) ?? { box: carParkBox(p), at: [] };
      e.at.push(c.bounds);
      listing.set(p.id, e);
    }
  }
  let most = 0;
  for (const { box, at } of listing.values()) {
    const [x0, x1, z0, z1] = [box.minX - GROWN, box.maxX + GROWN, box.minZ - GROWN, box.maxZ + GROWN];
    const [nx, nz] = [Math.ceil((x1 - x0) / step), Math.ceil((z1 - z0) / step)];
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) {
        const [x, z] = [Math.min(x1, x0 + i * step), Math.min(z1, z0 + j * step)];
        most = Math.max(most, Math.min(...at.map((b) => Math.hypot(Math.max(0, b.minX - x, x - b.maxX), Math.max(0, b.minZ - z, z - b.maxZ)))));
      }
    }
  }
  return most + (step * Math.SQRT2) / 2;
};

/**
 * How far from a cell of the strips' lookup the chunks listing its strips are looked for (m): `kerbStripReach` of the map,
 * rounded up (tested). A strip whose grown box meets the cell is listed in a chunk within this of it, so a point's strips
 * read the chunks within `KERB_CELL` and this of it, along either axis (ADR-0115 B3c6d1e step 6; before, the chunks within
 * a strip's side, 150 m, of the strip's grown box, and again round the box for its first listing).
 */
export const KERB_STRIP_REACH = 66;

/** Side of a cell of the strips' lookup (m). */
export const KERB_CELL = 32;
const CELL = KERB_CELL;
/**
 * The kerb strips (`lane`, `street_side`) whose grown boxes meet a cell, in the order of the pass
 * over the whole map, made when the cell is first asked for from the chunks near it (ADR-0115 B3b2):
 * a point pushed off several strips is pushed in that order. Each from the chunks within `KERB_STRIP_REACH` of the cell
 * that list it, its place from its box and the chunks' bounds (`stripPlace`, B3c6d1e step 6): the same strips in the same
 * order, the chunks of no other strip read.
 */
const CELLS = new TileMemo<number, readonly Strip[]>();
const stripsAt = (x: number, z: number): readonly Strip[] => {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const key = (cx + 32768) * 65536 + (cz + 32768);
  let found = CELLS.get(key);
  if (!found) {
    const cell = { minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL };
    const byId = new Map<string, Strip>();
    const chunks = MAP_REACH.near(cell, KERB_STRIP_REACH);
    for (const c of chunks) {
      for (const p of stripsListed(c)) {
        if (byId.has(p.id)) continue;
        const s = stripOf(p);
        if (s.minX <= cell.maxX && s.maxX >= cell.minX && s.minZ <= cell.maxZ && s.maxZ >= cell.minZ) byId.set(p.id, s);
      }
    }
    found = [...byId.values()].sort((a, b) => a.place - b.place);
    // Gone once one of the chunks it read is no longer held (ADR-0115 B3c8b).
    CELLS.set(key, found, chunks);
  }
  return found;
};

/** The point of a ring's outline nearest (x, z), how far it is, and the outline's way there. */
const nearestOnRing = (x: number, z: number, ring: readonly Pt[]) => {
  let best = { x: 0, z: 0, d: Infinity, tx: 1, tz: 0 };
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!;
    // Not `segmentParam`/`segmentDistance` of core: the parameter divides by `len * len` of the rounded length, another rounding than `dx * dx + dz * dz`.
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (len * len)));
    const q = { x: ax + (bx - ax) * t, z: az + (bz - az) * t };
    const d = Math.hypot(q.x - x, q.z - z);
    if (d < best.d) best = { ...q, d, tx: (bx - ax) / len, tz: (bz - az) / len };
  });
  return best;
};

const near = (s: Strip, x: number, z: number) => x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ;

/** Is (x, z) in one of the strips, or nearer its outline than a loop is drawn? */
export const onKerbParkAmong = (x: number, z: number, strips: readonly Strip[]): boolean =>
  strips.some((s) => near(s, x, z) && (pointInPairRingEvenOdd(x, z, s.ring) || nearestOnRing(x, z, s.ring).d < KERB_PARK_REACH - SLACK));

/** Is (x, z) in a kerb car park, or nearer its outline than a loop is drawn? */
export const onKerbPark = (x: number, z: number): boolean => onKerbParkAmong(x, z, stripsAt(x, z));

/** A point pushed off by one strip, if it is in it or too near; null if not. */
const pushedBy = (x: number, z: number, s: Strip): Pt | null => {
  const inside = pointInPairRingEvenOdd(x, z, s.ring);
  const q = nearestOnRing(x, z, s.ring);
  if (!inside && q.d >= KERB_PARK_REACH) return null;
  // Outside, straight away from its nearest point (round a corner too); inside, out across the nearest stretch, on the side of its normal off the ring.
  const [nx, nz] =
    !inside && q.d > 1e-3 ? [(x - q.x) / q.d, (z - q.z) / q.d] : pointInPairRingEvenOdd(q.x - q.tz * 0.05, q.z + q.tx * 0.05, s.ring) ? [q.tz, -q.tx] : [-q.tz, q.tx];
  return [q.x + nx * KERB_PARK_REACH, q.z + nz * KERB_PARK_REACH];
};

/** A point pushed out of every one of the strips (in their order) it is in or too near: the pass over a whole list. */
export const pushOffAmong = (p: Pt, strips: readonly Strip[]): Pt => {
  let [x, z] = p;
  for (const s of strips) {
    if (!near(s, x, z)) continue;
    [x, z] = pushedBy(x, z, s) ?? [x, z];
  }
  return [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
};

/**
 * A point pushed out of every kerb car park it is in or too near, straight away from the nearest
 * stretch of its outline: the strips in the pass's order, each looked at where the point is when
 * its turn comes. A strip not in the cell of that point is not near it.
 */
const pushOff = (p: Pt): Pt => {
  let [x, z] = p;
  for (let last = -1; ; ) {
    const s = stripsAt(x, z).find((t) => t.place > last && near(t, x, z));
    if (!s) break;
    last = s.place;
    [x, z] = pushedBy(x, z, s) ?? [x, z];
  }
  return [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
};

/** A closed loop resampled at most `step` apart. */
const resample = (loop: readonly Pt[], step: number): Pt[] => {
  const dense: Pt[] = [];
  for (let i = 0; i < loop.length; i++) {
    const [ax, az] = loop[i]!;
    const [bx, bz] = loop[(i + 1) % loop.length]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) dense.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return dense;
};

/**
 * A loop moved off the kerb car parks: resampled every half metre, each sample pushed out to
 * `KERB_PARK_REACH`, twice, as samples pushed round a strip's corner spread apart and the chord
 * between two cuts the corner; the loop as it was where no sample needs it.
 */
export const offKerbParks = (loop: readonly Pt[], push: (p: Pt) => Pt = pushOff): Pt[] => {
  const dense = resample(loop, 0.5);
  const once = dense.map((p) => push(p));
  if (!once.some((p, i) => Math.hypot(p[0] - dense[i]![0], p[1] - dense[i]![1]) > 0.01)) return [...loop];
  return resample(once, 0.5).map((p) => push(p));
};
