import { BARRIER_THICKNESS, LAMP_HOSTS, type StreetPropItem, barrierLayout, lampMount, lampPierHalf, pierTop, withLampMount } from "@seki/core";
import { lampHost } from "./lamp-hosts";
import { lazyRecord } from "./lazy";
import { MAP_CHUNKS } from "./lublin/sites";
import { groundY } from "./lublin/terrain";
import { WORLD_STREET_PROPS, streetChunksNear } from "./street-props";
import { barrierFooting, barriersNear, groundReads } from "./world-barriers";
import { LAMP_HOST_BOX } from "./lamp-hosts";
import { pointsOf } from "./barrier-room";
import type { LublinChunkData } from "./lublin/types";

/**
 * The lamps on the low walls' crowns (G-1122, `lamp-mounts.ts` in core): a lamp the map sets on a
 * low wall's line (`lamp-hosts.ts`) moved onto the wall's axis and up onto the crown of the piece
 * drawn there, the wall's height over the ground in its variant, so the renderer stands it on the
 * wall's pier with its post that much shorter. Where the game cut the wall there for another reason (a
 * route along it, a door's way), the lamp stays where the map set it, on the ground.
 *
 * A layer over `WORLD_STREET_PROPS`, not in it: the walls are laid round the furniture
 * (`barrier-room.ts`), so the furniture they read stands where the map set it, and the lamps read
 * the walls after. The solids and the views of the game take this layer.
 */

const round2 = (v: number): number => Math.round(v * 100) / 100;
const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/** A point this far past a piece's end still stands on it (m): the pieces of a line meet end to end. */
const END = 0.02;

/** The low wall's piece drawn at (x, z) and its crown there (its top, along its rise); null where no low wall's piece stands. */
export const crownAt = (pieces: readonly StreetPropItem[], x: number, z: number): { readonly crown: number; readonly piece: StreetPropItem } | null => {
  for (const p of pieces) {
    const b = barrierLayout(p.variant);
    if (p.prop !== "barrier" || !LAMP_HOSTS.has(b.kind)) continue;
    const [dx, dz] = [x - p.x, z - p.z];
    const along = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
    const across = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw);
    if (Math.abs(along) <= b.length / 2 + END && Math.abs(across) <= BARRIER_THICKNESS[b.kind] / 2) return { crown: p.y + b.height + (b.rise * along) / (b.length || 1), piece: p };
  }
  return null;
};

/** A yaw turned to the nearest of the four square to a wall's `wall`: a pier stands square in its wall. */
const squareTo = (yaw: number, wall: number): number => wall + Math.round((yaw - wall) / (Math.PI / 2)) * (Math.PI / 2);

/** How far off a lamp's foot a piece covering a sample of its pier stands at most (m): the thickest half of a wall, and of a pier, a little over. */
export const LINE_REACH = Math.max(...Object.values(BARRIER_THICKNESS)) / 2 + Math.max(...[...LAMP_HOSTS].map(lampPierHalf)) + END + 0.01;

/** A lamp's walls are those of the chunks within this of its foot (m), along either axis. */
const FOOT_CHUNKS = 0.5;

/** The longest extent of a barrier's line along either axis (m): a lamp lays a wall near its foot whole. */
const longestLine = (chunks: readonly LublinChunkData[]): number =>
  Math.max(0, ...chunks.flatMap((c) => (c.barriers ?? []).map((b) => {
    const ps = pointsOf(b.line);
    return Math.max(Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x)), Math.max(...ps.map((p) => p.z)) - Math.min(...ps.map((p) => p.z)));
  })));

/** How far off its chunk's bounds, along either axis, a lamp reads the walls (m): its foot within `LAMP_HOST_BOX` of it on a wall's axis, the chunks within `FOOT_CHUNKS` of the foot and their lines within `LINE_REACH` of it. */
export const LAMP_WALLS = LAMP_HOST_BOX + Math.max(FOOT_CHUNKS, LINE_REACH);

/**
 * The chunks a chunk's lamps on the walls read (ADR-0115 B3c6d1e step 4; for the tests): a lamp stands in its chunk; the
 * walls within `LAMP_WALLS` of it, each laid whole (`longestLine` past that), with the ground under their pieces
 * (`barrierFooting`, `groundReads`). Before, a wall laid for a lamp tested its samples against the content round them:
 * a neighbour's crowd's lanes whole, 316 m off the lamp's chunk.
 */
export const lampReads = (chunks: readonly LublinChunkData[], id: string): Set<string> => groundReads(chunks, id, LAMP_WALLS + longestLine(chunks) + barrierFooting(chunks));

/** Samples a pier's length along its wall for the crowns under it. */
const PIER_SAMPLES = 8;

/** The highest crown of the low walls' pieces drawn along a pier of half side `half` at (x, z) on a wall running along `yaw`. */
const highestCrown = (pieces: readonly StreetPropItem[], x: number, z: number, yaw: number, half: number): number => {
  let top = -Infinity;
  for (let k = 0; k <= PIER_SAMPLES; k++) {
    const s = half * ((2 * k) / PIER_SAMPLES - 1);
    const [px, pz] = [x + Math.sin(yaw) * s, z + Math.cos(yaw) * s];
    for (const p of pieces) top = Math.max(top, crownAt([p], px, pz)?.crown ?? -Infinity);
  }
  return top;
};

/**
 * A lamp on the crown of the wall it stands on, where the wall is drawn there, square to it, on the axis to the
 * millimetre (its pier a few centimetres out of both faces); its variant holds the wall's kind and material and the
 * pier's top over the highest crown under it (`lampPier`, `pierTop`: a step where two stretches meet); any other piece
 * as it is.
 */
const onWall = (item: StreetPropItem): StreetPropItem => {
  const at = lampHost(item);
  if (!at) return item;
  const [x, z] = [round3(at.x), round3(at.z)];
  // The walls whose line comes near the foot alone (ADR-0115 B3c6d1e step 3): a piece covering a sample of the pier lies
  // within `LINE_REACH` of it, so the others, which no sample meets, change no crown, and their chunks' walls are not laid.
  const pieces = barriersNear(streetChunksNear({ minX: x, maxX: x, minZ: z, maxZ: z }, FOOT_CHUNKS), x, z, LINE_REACH);
  const host = crownAt(pieces, x, z);
  if (host === null) return item;
  const { kind, material } = barrierLayout(host.piece.variant);
  const y = round2(host.crown);
  const top = pierTop(highestCrown(pieces, x, z, host.piece.yaw, lampPierHalf(kind)) - y);
  const variant = withLampMount(item.variant, host.crown - groundY(x, z), { host: kind, material, top });
  return { ...item, x, z, y, yaw: squareTo(item.yaw, host.piece.yaw), variant };
};

/** A lamp's hanging basket (on its foot's point, `props-streets.ts`) goes with it: to its new foot, as high over the ground as its arm stays, turned with it. */
const withLamp = (basket: StreetPropItem, moved: ReadonlyMap<StreetPropItem, StreetPropItem>): StreetPropItem => {
  for (const [from, to] of moved) {
    if (Math.abs(from.x - basket.x) < 0.01 && Math.abs(from.z - basket.z) < 0.01) return { ...basket, x: to.x, z: to.z, y: round2(to.y - lampMount(to.variant)), yaw: basket.yaw + to.yaw - from.yaw };
  }
  return basket;
};

/** A chunk's furniture with its lamps on the low walls' crowns. */
export const chunkPropsOnWalls = (id: string): readonly StreetPropItem[] => {
  const items = WORLD_STREET_PROPS[id] ?? [];
  if (!items.some((i) => lampHost(i) !== null)) return items;
  const moved = new Map<StreetPropItem, StreetPropItem>();
  for (const i of items) {
    const on = onWall(i);
    if (on !== i) moved.set(i, on);
  }
  return items.map((i) => moved.get(i) ?? (i.prop === "hanging-basket" ? withLamp(i, moved) : i));
};

/** The game's street furniture per chunk as drawn and solid: `WORLD_STREET_PROPS` with the lamps on the low walls' crowns (G-1122). */
export const STREET_PROPS_ON_WALLS: Readonly<Record<string, readonly StreetPropItem[]>> = lazyRecord(
  MAP_CHUNKS.map((c) => c.id),
  chunkPropsOnWalls,
  // By chunk: gone with its content (ADR-0115 B3c8b).
  true,
);
