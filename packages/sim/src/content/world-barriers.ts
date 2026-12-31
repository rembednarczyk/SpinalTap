import { BARRIER_OPENINGS, BARRIER_THICKNESS, type GroundPoint, type StreetPropItem, barrierLayout, barrierMaterial, barrierVariant } from "@seki/core";
import { barrierBlocked, pointsOf } from "./barrier-room";
import { lampHostWall } from "./lamp-hosts";
import { RETAINED_SIDE, barrierPieces } from "./lublin/barriers";
import { POINT_CELL } from "./lublin/chunk-reach";
import { terrainReach } from "./lublin/terrain-items";
import { FARA_FOUNDATION_TOP, FARA_RUIN_IDS } from "./lublin/fara-pad";
import { MAP_CHUNKS } from "./lublin/sites";
import { clearOfGame } from "./street-props";
import { BREAKLINES, nearBreakline } from "./lublin/breaklines";

/** The walls the terrain steps under (`breaklines.ts`, T-351). */
const BREAKLINE_IDS: ReadonlySet<string> = new Set(BREAKLINES.map((l) => l.id));
import { groundY, terraceY } from "./lublin/terrain";
import { lazyRecord } from "./lazy";
import { TileMemo, ownChunk } from "./lublin/tile-memo";
import { BARRIER_CUTS } from "./lublin/barrier-cuts.generated";
import type { LublinBarrierData, LublinChunkData } from "./lublin/types";

export { barrierBlocked } from "./barrier-room";

/**
 * The map's barriers in the game (ADR-0077 point 4): each chunk's walls, fences and hedges laid
 * as street pieces (`lublin/barriers.ts`), cut where the game's content needs the way clear
 * (`barrier-room.ts`).
 */

type Pt = GroundPoint;

/** Tested every this many metres; a stretch shorter than `MIN_RUN` left between cuts goes too. */
const STEP = 0.25;
const MIN_RUN = 0.6;

/** A point of a line the game tests: the direction of its segment and, at a segment's end, of the next one. */
interface Sample {
  readonly p: Pt;
  readonly along: Pt;
  readonly next: Pt | undefined;
}

/** The samples of a polyline: every `STEP` metres along each segment, a corner once (a route may cross the one side and run along the other). */
const samplesOf = (line: readonly Pt[]): Sample[] => {
  const out: Sample[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i] as Pt;
    const b = line[i + 1] as Pt;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const c = k === n ? line[i + 2] : undefined;
      const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
      out.push({ p, along: { x: b.x - a.x, z: b.z - a.z }, next: c === undefined ? undefined : { x: c.x - b.x, z: c.z - b.z } });
    }
  }
  return out;
};

/** The stretches of a polyline's samples the game leaves clear of (`clear`), runs shorter than `MIN_RUN` dropped. */
const clearRuns = (samples: readonly Sample[], clear: readonly boolean[]): Pt[][] => {
  const out: Pt[][] = [];
  let run: Pt[] = [];
  const close = () => {
    let len = 0;
    for (let k = 1; k < run.length; k++) len += Math.hypot((run[k] as Pt).x - (run[k - 1] as Pt).x, (run[k] as Pt).z - (run[k - 1] as Pt).z);
    if (len >= MIN_RUN) out.push(run);
    run = [];
  };
  samples.forEach((s, k) => (clear[k] ? run.push(s.p) : close()));
  close();
  return out.map(simplifyRun);
};

/**
 * Where the game cuts a barrier of the map, from the content round it (`barrierBlocked`): of a solid kind each sample of
 * its line blocked or clear, `half` thick either side, along both sides of a corner; of an opening (a gate) each of its
 * posts, clear of the game's places. A terrace's wall (`stepEdge`) stands along its flight; a low wall (`host`) runs on
 * under its lamps.
 */
const blockedOf = (b: LublinBarrierData): boolean[] => {
  const line = pointsOf(b.line);
  if (BARRIER_OPENINGS.has(b.kind)) return line.map((p) => !clearOfGame(p.x, p.z, 0.2));
  const half = BARRIER_THICKNESS[b.kind] / 2;
  const stepEdge = BREAKLINE_IDS.has(b.id);
  const host = lampHostWall(b);
  return samplesOf(line).map(({ p, along, next }) => {
    const edge = stepEdge && nearBreakline(p.x, p.z);
    const blocked = (d: Pt) => barrierBlocked(p.x, p.z, half, d, edge, host);
    return blocked(along) || (next !== undefined && blocked(next));
  });
};

/**
 * A barrier's cuts as the table holds them (`BARRIER_CUTS`): the number of its samples, then each sample where it turns
 * from clear to blocked or back, from clear at the first. From the content round it, never from the table (the bake's).
 */
export const barrierCuts = (b: LublinBarrierData): number[] => {
  const blocked = blockedOf(b);
  return [blocked.length, ...blocked.flatMap((x, k) => (x !== (blocked[k - 1] ?? false) ? [k] : []))];
};

/** The samples of a barrier the game leaves clear: from the baked table when it holds the line's (as many samples), else from the content round it. */
const clearOf = (chunk: string, index: number, b: LublinBarrierData, count: number): boolean[] => {
  const cuts = BARRIER_CUTS[chunk]?.[index];
  if (cuts?.[0] !== count) return blockedOf(b).map((x) => !x);
  const out: boolean[] = [];
  let k = 1;
  for (let i = 0; i < count; i++) {
    if (cuts[k] === i) k++;
    out.push(k % 2 === 1);
  }
  return out;
};

/** Drops the samples of a run on a straight line between its neighbours: it keeps its corners and ends. */
const simplifyRun = (run: readonly Pt[]): Pt[] =>
  run.filter((p, k) => {
    if (k === 0 || k === run.length - 1) return true;
    const a = run[k - 1] as Pt;
    const b = run[k + 1] as Pt;
    return Math.abs((p.x - a.x) * (b.z - a.z) - (p.z - a.z) * (b.x - a.x)) > 1e-4;
  });

/**
 * A piece whose top lies under `top` (the ground falling off a pad under it) standing taller to it: level, from under its
 * low end. The parish church's foundations (`fara-pad.ts`): their tops one level all round, under the hologram's foot.
 */
export const levelTop = (item: StreetPropItem, top: number): StreetPropItem => {
  const b = barrierLayout(item.variant);
  const half = { x: (Math.sin(item.yaw) * b.length) / 2, z: (Math.cos(item.yaw) * b.length) / 2 };
  const low = Math.min(groundY(item.x - half.x, item.z - half.z), groundY(item.x + half.x, item.z + half.z), item.y);
  if (low + b.height >= top - 0.02) return item;
  // On its low end, its top rounded up to the variant's decimetre: over the level by under 0.1 m, never short of it.
  const height = Math.ceil((top - low) * 10 - 1e-6) / 10;
  return { ...item, y: Math.round(low * 100) / 100, variant: barrierVariant({ ...b, height, rise: 0 }) };
};

/**
 * Stretches of a terrace's wall the NMPT sees no wall on (G-969, T-350): ±0.1 m over the ground on
 * both sides, no step in the NMT, before the cathedral's front past the breakline's end
 * (`breaklines.ts`). Drawn as the low kerb the orthophoto's line along the paving leaves room for,
 * not the terrace's parapet 1.4 m over its axis.
 */
const KERB_STRETCHES: readonly { readonly id: string; readonly minX: number; readonly maxX: number; readonly height: number }[] = [
  // From the breakline's end (604.8; −199.4) to (611.0; −202.1); on to x 643 along the cathedral's south wall the NMT steps 0.45-1.38 m and the NMPT has a parapet: a wall (the curator's review of #1049).
  { id: "w232362979", minX: 604.9, maxX: 611.3, height: 0.3 },
];
const asKerb = (id: string) => {
  const stretch = KERB_STRETCHES.find((k) => k.id === id);
  return (p: StreetPropItem): StreetPropItem =>
    stretch && p.x > stretch.minX && p.x < stretch.maxX ? { ...p, variant: barrierVariant({ ...barrierLayout(p.variant), height: stretch.height }) } : p;
};

/**
 * The pieces of one barrier of the map in the game, the `index`th of its chunk: an opening whole where its posts stand
 * clear, a solid kind in its clear runs. Where the game cuts it comes baked (`BARRIER_CUTS`, ADR-0115 B3c6d1e step 4), so
 * a barrier reads its own line and the ground under it, not the content round it.
 */
const piecesOf = (chunk: string, index: number, b: LublinBarrierData): StreetPropItem[] => {
  const line = pointsOf(b.line);
  const material = barrierMaterial(b.material);
  if (BARRIER_OPENINGS.has(b.kind)) return clearOf(chunk, index, b, line.length).every((c) => c) ? barrierPieces(b.kind, b.height, line, groundY, material) : [];
  // A retaining wall on a terrace's breakline (T-351) stands along its flight and from its lower side.
  const edge = BREAKLINE_IDS.has(b.id);
  const samples = samplesOf(line);
  const pieces = clearRuns(samples, clearOf(chunk, index, b, samples.length)).flatMap((run) => barrierPieces(b.kind, b.height, run, groundY, material, (x, z) => edge && nearBreakline(x, z), terraceY));
  return FARA_RUIN_IDS.includes(b.id) ? pieces.map((p) => levelTop(p, FARA_FOUNDATION_TOP)) : pieces.map(asKerb(b.id));
};

/**
 * A barrier's pieces, laid the first time a reader asks for them (its chunk's or a lamp's on it): a failed lay keeps
 * nothing. By its chunk and its index there, as the baked cuts are (`BARRIER_CUTS`), and made of its chunk, whose
 * `CONTENT_REACH` row holds the ground its pieces stand on: gone with the tile, or with a tile the row holds (ADR-0115
 * B3c8b), and laid afresh once they are back, the chunk's `index`th line taking the same row of the table. A line the
 * import clips to two chunks is two barriers, one in each: back in, each is laid once, by its own chunk (v1635).
 */
const LAID = new TileMemo<string, readonly StreetPropItem[]>();
const laid = (chunk: string, index: number, b: LublinBarrierData): readonly StreetPropItem[] => {
  const key = `${chunk}#${index}`;
  let out = LAID.get(key);
  if (!out) {
    out = piecesOf(chunk, index, b);
    LAID.set(key, out, ownChunk(chunk));
  }
  return out;
};

/** A chunk's barriers in the game, none (`undefined`) without one. */
export const chunkBarriers = (id: string): readonly StreetPropItem[] | undefined => {
  const items = (MAP_CHUNKS.find((c) => c.id === id)?.barriers ?? []).flatMap((b, k) => laid(id, k, b));
  return items.length > 0 ? items : undefined;
};

/**
 * The pieces of the barriers of `chunks` whose line comes within `reach` of (x, z) along either axis, chunk by chunk in
 * table order, each barrier in its chunk's order: of `WORLD_BARRIERS` of those chunks, the pieces of those lines alone
 * (ADR-0115 B3c6d1e step 3). A piece stands on its line (`barrierPieces` lays it along a run of it, its faces half its
 * thickness off it), so a piece at a point within `reach` less the thickest half of the point is among them. A lamp on
 * a low wall reads the walls round its foot and lays no other barrier of their chunks.
 */
export const barriersNear = (chunks: readonly string[], x: number, z: number, reach: number): StreetPropItem[] =>
  chunks.flatMap((id) =>
    (MAP_CHUNKS.find((c) => c.id === id)?.barriers ?? []).flatMap((b, i) => {
      const line = pointsOf(b.line);
      return line.some((p, k) => k > 0 && segmentNear(line[k - 1]!, p, x, z, reach)) || (line.length === 1 && segmentNear(line[0]!, line[0]!, x, z, reach)) ? laid(id, i, b) : [];
    }),
  );

/** Does the segment's box come within `r` of (x, z) along either axis? */
const segmentNear = (a: Pt, b: Pt, x: number, z: number, r: number): boolean =>
  Math.min(a.x, b.x) - r <= x && Math.max(a.x, b.x) + r >= x && Math.min(a.z, b.z) - r <= z && Math.max(a.z, b.z) + r >= z;

/**
 * The barriers of the game's Lublin per chunk (ADR-0077), as street pieces of kind `barrier`: the
 * chunks with any, in the map's order. Each chunk's are laid when first read (ADR-0114 E1b, 3.8 s
 * of the city's at once when the module loaded), and go with its content (ADR-0115 B3c8b).
 */
export const WORLD_BARRIERS: Readonly<Record<string, readonly StreetPropItem[]>> = lazyRecord(
  MAP_CHUNKS.map((c) => c.id),
  chunkBarriers,
  true,
);

/** The gap between two boxes along the axis they lie furthest apart on (m), 0 where they meet. */
const axisGap = (a: LublinChunkData["bounds"], b: LublinChunkData["bounds"]): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);

/**
 * The chunks the ground at points within `d` of chunk `id`'s bounds reads, along either axis (for the tests): a point's
 * height is the terrain of the chunk holding it, made whole (`terrainReach` of it, ADR-0115 B3c6d1e), and the decks of
 * its 16 m cell (`POINT_CELL`); so the chunks within `d` of it, each with the chunks within that of it.
 */
export const groundReads = (chunks: readonly LublinChunkData[], id: string, d: number): Set<string> => {
  const own = chunks.find((c) => c.id === id)!.bounds;
  const under = chunks.filter((c) => axisGap(c.bounds, own) <= d);
  const reach = terrainReach(chunks) + POINT_CELL;
  return new Set(chunks.filter((r) => under.some((u) => axisGap(r.bounds, u.bounds) <= reach)).map((r) => r.id));
};

/** The farthest a point of a barrier's line lies off its chunk's bounds, along either axis (m): the import clips the lines to their chunks. */
export const lineOverhang = (chunks: readonly LublinChunkData[]): number =>
  Math.max(0, ...chunks.flatMap((c) => (c.barriers ?? []).flatMap((b) => pointsOf(b.line).map((p) => Math.max(c.bounds.minX - p.x, p.x - c.bounds.maxX, c.bounds.minZ - p.z, p.z - c.bounds.maxZ)))));

/** How far off its chunk's bounds a barrier's pieces read the ground (m): its lines' overhang and a retaining wall's sides (`RETAINED_SIDE` off its axis). */
export const barrierFooting = (chunks: readonly LublinChunkData[]): number => lineOverhang(chunks) + RETAINED_SIDE;

/**
 * The chunks a chunk's barriers read (ADR-0115 B3c6d1e step 4, the curator's Z11b'; for the tests, the game reads what
 * it reads): the cuts baked, a barrier reads its own line and the ground under its pieces, so the ground within
 * `barrierFooting` of the chunk (`groundReads`). Before, a barrier tested every sample against the content round it: a
 * neighbour's lot of parked cars and its crowd's lanes and places whole, 449 m off its chunk.
 */
export const barrierReads = (chunks: readonly LublinChunkData[], id: string): Set<string> => groundReads(chunks, id, barrierFooting(chunks));
