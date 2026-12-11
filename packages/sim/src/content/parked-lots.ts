import { type VehicleModel, tileOfBounds, tileSlot } from "@seki/core";
import { lazy } from "./lazy";
import { type Box, chunksNearPoint } from "./lublin/chunk-reach";
import { MAP_CHUNKS, MAP_REACH } from "./lublin/map-chunks";
import type { LublinCarParkData, LublinChunkData } from "./lublin/types";
import { footprint } from "./parked-geometry";
import { chunkOf } from "./parked-street-rules";

/**
 * The parked cars' lots: one per map tile (ADR-0115 B3c4, the user's decision of 4.12, ADR-0115
 * point 8 (b)). A tile's cars are laid from its own chunks' streets and car parks, kept clear of
 * each other within the tile, and each car's body stands in its tile `EDGE_ROOM` off its edge, so
 * no car of one tile can stand on a car of another and a tile's cars hang on no other tile's.
 * Pattern: Spatial Partition (Nystrom, "Game Programming Patterns") with the tile as the cell, and
 * World Partition's actor per cell (Unreal): a car belongs to the tile its middle stands in, as a
 * chunk's things to the chunk their point lies in. Where we differ: the cell is the map tile, not a
 * grid cell of its own, and a car across a tile's edge is not moved to a cell above (World
 * Partition's bigger grid level) but left out, as a bay by a junction is (`JUNCTION_CLEAR`).
 */

/** A map tile's lot: its slot (`tileSlot`), its chunks in the table's order and their bounds' box. */
export interface ParkingLot {
  readonly slot: number;
  readonly chunks: readonly LublinChunkData[];
  readonly box: Box;
}

/**
 * Room a car's body keeps off its tile's edge (m): more than the 0.15 m round each body the overlap
 * test pads them by (`overlap`), so two cars either side of an edge never touch.
 */
export const EDGE_ROOM = 0.2;

const slotOf = (c: LublinChunkData): number => {
  const t = tileOfBounds(c.bounds);
  return tileSlot(t.col, t.row);
};

/** The lots of these chunks, in the order of their tiles' first chunks among them; by the chunks' bounds alone (no chunk's content). */
export const lotsOf = (chunks: readonly LublinChunkData[]): readonly ParkingLot[] => {
  const bySlot = new Map<number, LublinChunkData[]>();
  for (const c of chunks) {
    const s = slotOf(c);
    const own = bySlot.get(s);
    if (own) own.push(c);
    else bySlot.set(s, [c]);
  }
  return [...bySlot].map(([slot, chunks]) => ({
    slot,
    chunks,
    box: {
      minX: Math.min(...chunks.map((c) => c.bounds.minX)),
      maxX: Math.max(...chunks.map((c) => c.bounds.maxX)),
      minZ: Math.min(...chunks.map((c) => c.bounds.minZ)),
      maxZ: Math.max(...chunks.map((c) => c.bounds.maxZ)),
    },
  }));
};

/** Every lot of the map, in the order of their tiles' first chunks in the table. */
export const PARKING_LOTS = lazy((): readonly ParkingLot[] => lotsOf(MAP_CHUNKS));

const LOT_OF_CHUNK = lazy(() => new Map(PARKING_LOTS().flatMap((l) => l.chunks.map((c) => [c.id, l] as const))));

/** The lot of a chunk (by its id); undefined for a chunk off the map's tiles. */
export const lotOfChunk = (chunk: string): ParkingLot | undefined => LOT_OF_CHUNK().get(chunk);

/** Is (x, z) in the lot: in the first chunk of the table holding it, one of the lot's? */
export const inLot = (lot: ParkingLot, x: number, z: number): boolean => lotOfChunk(chunkOf(x, z)) === lot;

/** Does a car's body at (x, z), facing yaw, stand in the lot, `EDGE_ROOM` off its edge (every corner of the body grown by it)? */
export const bodyInLot = (lot: ParkingLot, x: number, z: number, yaw: number, model: VehicleModel): boolean =>
  footprint(x, z, yaw, model, EDGE_ROOM).every(([px, pz]) => inLot(lot, px, pz));

/** The map's car parks a lot's chunks list, each once, in the order of its first listing among them. */
export const lotCarParks = (lot: ParkingLot): readonly LublinCarParkData[] => [...new Map(lot.chunks.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()];

/** How far off a point the barriers look for parked cars at most (m), `barrier-room`'s `CAR_REACH`. */
export const LOT_QUERY_REACH = 7;
const lotChunks = chunksNearPoint(MAP_REACH, LOT_QUERY_REACH, 0);
/** The lots of a cell's list of chunks (the list `chunksNearPoint` keeps for the cell). */
const LOTS_NEAR = new WeakMap<readonly LublinChunkData[], readonly ParkingLot[]>();
/**
 * The lots whose cars may stand within `LOT_QUERY_REACH` of (x, z): those of the chunks near its
 * 16 m cell, as a car's middle lies in its lot's chunk. A cache to clear with the tiles (B3c8).
 */
export const lotsNear = (x: number, z: number): readonly ParkingLot[] => {
  const chunks = lotChunks(x, z, 0);
  let found = LOTS_NEAR.get(chunks);
  if (!found) {
    found = [...new Set(chunks.flatMap((c) => lotOfChunk(c.id) ?? []))];
    LOTS_NEAR.set(chunks, found);
  }
  return found;
};
