import type { StreetPropItem } from "@seki/core";
import type { CrowdSpot } from "./crowd-spot";
import { activitySpotsNear } from "./activity-spots";
import { bodyClearance } from "./furniture-index";
import { inBuilding, nearestWall } from "./lublin/places";
import { SEAT_KINDS, type SeatSpot, seatGroups } from "./lublin/seats";
import { groundY } from "./lublin/terrain";
import { MAP_CHUNKS } from "./lublin/sites";
// Not from `world-map`: its chunks lay the map's barriers clear of the crowd (ADR-0077), whose seats these are.
import { WORLD_STREET_PROPS, gameActorsNear } from "./street-props";
import { lazyArray } from "./lazy";
import { TileMemo, ownChunk } from "./lublin/tile-memo";

/**
 * The residents' places at the street furniture (ADR-0050): sitting on the benches and in the
 * café gardens, talking by a garden's fence, queueing at a kiosk, waiting under a bus shelter.
 * Groups, taken whole by the standers of a chunk. Pure data of the map's furniture, chosen once:
 * per chunk the groups in an order of their position's hash, kept apart from each other, from
 * the walls, the passers-by's spots and the named characters.
 */

/** Most groups a chunk offers; its standers take some of them (the seed picks which). */
const GROUPS_PER_CHUNK = 14;
/** Groups' first spots keep this far apart, so one square is not a single crowd (m). */
const GROUP_SPACING = 7;
/** Every spot keeps this far from a wall (a body and a little air). */
const WALL_CLEARANCE = 0.5;
/** And this far from the passers-by's spots and the named characters' places. */
const OTHERS_CLEARANCE = 1.3;
/** And a body's radius from every solid piece of furniture, its own seat's bench included. */
const BODY_CLEARANCE = 0.39;

/** Integer hash of a position, for an order that does not depend on the table's. */
const hashOf = (x: number, z: number): number => {
  let h = Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};

/**
 * Is one of the game's characters standing on the ground within `OTHERS_CLEARANCE` of (x, z)? Of the characters near
 * the point alone (`gameActorsNear`, ADR-0115 B3c6d1c): the whole cast's places and their ground are not read for it.
 */
const byNamed = (x: number, z: number): boolean =>
  gameActorsNear(x, z, OTHERS_CLEARANCE).some((p) => Math.hypot(p.x - x, p.z - z) < OTHERS_CLEARANCE && Math.abs(p.y - groundY(p.x, p.z)) < 1);

const spotFits = (s: SeatSpot, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean =>
  s.x >= bounds.minX &&
  s.x <= bounds.maxX &&
  s.z >= bounds.minZ &&
  s.z <= bounds.maxZ &&
  !inBuilding(s.x, s.z) &&
  nearestWall(s.x, s.z).d >= WALL_CLEARANCE &&
  bodyClearance(s.x, s.z) >= BODY_CLEARANCE &&
  !activitySpotsNear(s.x, s.z, OTHERS_CLEARANCE).some((a) => Math.hypot(a.at.x - s.x, a.at.z - s.z) < OTHERS_CLEARANCE) &&
  !byNamed(s.x, s.z);

/**
 * Two talking before a café garden, by the first one's place there: where they stand instead, at the garden's end, off the
 * line of the morning's delivery van (G-2283). It passes a quarter of a metre before these gardens' decks (`van-room.ts`),
 * so it stood before the two for good. Moved once chosen: every other group of the chunk stays where it was.
 */
const OFF_VAN_LINE: Readonly<Record<string, readonly [readonly [number, number], readonly [number, number]]>> = {
  // Przechodnia.
  "330.93,-155.26": [[333.25, -152.5], [332.35, -152.47]],
  // Grodzka.
  "607.04,11.98": [[607.42, 8.93], [606.72, 9.49]],
  "581.5,-17.06": [[577.91, -17.4], [578.53, -18.06]],
};
const offVanLine = (g: readonly SeatSpot[]): readonly SeatSpot[] => {
  const to = OFF_VAN_LINE[`${g[0]!.x},${g[0]!.z}`];
  return to ? to.map(([x, z], i) => ({ ...g[i]!, x, z, yaw: Math.atan2(to[1 - i]![0] - x, to[1 - i]![1] - z) })) : g;
};

const chunkSpots = (chunk: string, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, items: readonly StreetPropItem[]): CrowdSpot[] => {
  const groups = items
    .filter((i) => SEAT_KINDS.has(i.prop))
    .flatMap((i) => seatGroups(i))
    .filter((g) => g.length > 0 && g.every((s) => spotFits(s, bounds)))
    .sort((a, b) => hashOf(a[0]!.x, a[0]!.z) - hashOf(b[0]!.x, b[0]!.z));
  const taken: SeatSpot[][] = [];
  for (const g of groups) {
    if (taken.length >= GROUPS_PER_CHUNK) break;
    const first = g[0]!;
    if (taken.some((t) => Math.hypot(t[0]!.x - first.x, t[0]!.z - first.z) < GROUP_SPACING)) continue;
    taken.push(g);
  }
  return taken.flatMap((g, k) =>
    offVanLine(g).map((s): CrowdSpot => ({ chunk, at: { x: s.x, y: groundY(s.x, s.z), z: s.z }, yaw: s.yaw, does: s.does, group: `${chunk}:seat-${k}`, ...(s.indoor ? { indoor: true as const } : {}) })),
  );
};

const BOUNDS = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
/** Made of the chunk, whose `CONTENT_REACH` row holds what its spots read round it: gone with its content (ADR-0115 B3c8b). */
const BY_CHUNK = new TileMemo<string, readonly CrowdSpot[]>();

/**
 * The furniture's crowd spots of a chunk (ADR-0115 B3c6d1c): they read the walls, the terrain, the furniture, the
 * passers-by's spots and the named characters round it alone. Kept once made whole: a read that fails keeps nothing.
 */
export const seatSpotsOf = (chunk: string): readonly CrowdSpot[] => {
  let out = BY_CHUNK.get(chunk);
  if (!out) {
    const bounds = BOUNDS.get(chunk);
    out = bounds ? chunkSpots(chunk, bounds, WORLD_STREET_PROPS[chunk] ?? []) : [];
    BY_CHUNK.set(chunk, out, ownChunk(chunk));
  }
  return out;
};

/**
 * The furniture's crowd spots of every chunk, in the chunk table's order. On first use (ADR-0115 B3b3b): they read
 * the walls, the terrain, the furniture of every chunk and the places of the named characters.
 */
export const SEAT_SPOTS: readonly CrowdSpot[] = lazyArray(() => MAP_CHUNKS.flatMap((c) => seatSpotsOf(c.id)));
