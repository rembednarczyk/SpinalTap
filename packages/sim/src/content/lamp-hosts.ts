import { BARRIER_THICKNESS, type BarrierKind, type GroundPoint, LAMP_HOSTS, LOW_WALL, STANDING_LAMPS, SpatialHash, type StreetPropItem, lampPierHalf } from "@seki/core";
import { FARA_RUIN_IDS } from "./lublin/fara-pad";
import { distanceToPiece } from "./lublin/furniture";
import { MAP_REACH } from "./lublin/map-chunks";
import { type ChunkReach, perChunk } from "./lublin/chunk-reach";
import type { LublinChunkData } from "./lublin/types";

/**
 * Which low wall of the map a street lamp stands on (G-1122, `lamp-mounts.ts` in core): the wall
 * whose face its foot comes within `FURNITURE_ROOM` of, where the wall used to give way to it.
 * Read from the map's barrier lines alone, before the game cuts them, so the barriers that give
 * way to the furniture (`barrier-room.ts`) and the lamps lifted onto their crowns
 * (`lamps-on-walls.ts`) ask the same question without either waiting for the other.
 */

/** A barrier keeps this far from a solid piece of furniture (m); a lamp nearer a low wall's face stands on the wall instead. */
export const FURNITURE_ROOM = 0.25;

/** A stretch of a low wall's line. */
interface HostSegment {
  readonly a: GroundPoint;
  readonly b: GroundPoint;
  readonly half: number;
  /** How far from `a` and from `b` a lamp's foot stays (m): its pier's half where the wall ends there, none where it runs on. */
  readonly ends: readonly [number, number];
}

/**
 * How far off its foot a lamp's footprint reaches at the most (m): a candelabrum's pedestal (its solid's corner, 0.45 m); the
 * grid's query is grown by it. So a lamp moves onto the wall's axis by at most `FURNITURE_ROOM`, the wall's half and its
 * footprint's reach that way: a park lamp 0.52 m, a pastoral 0.6 m, a modern pole 0.64 m, a road lamp 0.67 m, a candelabrum
 * 0.85 m (on a retaining wall 0.05 m more). The city's five moved 0.17-0.57 m (5.12), none a node of OSM: all from the plan's
 * and the furniture's rules (T-115, T-232), so the move takes none off its mapped place.
 */
const LAMP_REACH = 0.5;
/** How far off a lamp's point, along either axis, the walls it may stand on are looked for (m): its foot moves no further. */
export const LAMP_HOST_BOX = FURNITURE_ROOM + LAMP_REACH + 0.5;

/**
 * Is a wall of the map one a lamp stands on: a wall or a retaining wall up to `LOW_WALL` high, not a monument's? The
 * parish church's foundations (`FARA_RUIN_IDS`) are no host, nor the city walls (no `LAMP_HOSTS` kind): in Lublin the
 * lamps stand beside the relics (the curator's review of #1408), and the relic gives way to a lamp as any wall does.
 */
export const lampHostWall = (w: { readonly id: string; readonly kind: BarrierKind; readonly height: number }): boolean =>
  LAMP_HOSTS.has(w.kind) && w.height <= LOW_WALL && !FARA_RUIN_IDS.includes(w.id);

/**
 * A chunk's low walls' segments in 16 m cells (`SpatialHash`), made the first time a lamp near the chunk asks (ADR-0115
 * B3c2): the import cuts a barrier's line to its chunk's bounds, to `BARRIER_SLACK` (`street-scenery-tiles.test.ts` pins
 * it), so a lamp's walls are those of the chunks its query meets, and a lamp reads no other chunk's barriers.
 */
const BARRIER_SLACK = 0.01;
const hostsOf = (c: LublinChunkData): SpatialHash<HostSegment> => {
  const grid = new SpatialHash<HostSegment>(16);
  for (const w of c.barriers ?? []) {
    if (!lampHostWall(w)) continue;
    const half = BARRIER_THICKNESS[w.kind] / 2;
    // Past a wall's end its pier stood half in the air (G-2279). At the chunk's edge the wall may run on in the next one, at another wall's point in that one.
    const inset = (i: number): number => {
      const [x, z] = [w.line[i] as number, w.line[i + 1] as number];
      const cut = Math.min(Math.abs(x - c.bounds.minX), Math.abs(x - c.bounds.maxX), Math.abs(z - c.bounds.minZ), Math.abs(z - c.bounds.maxZ)) <= BARRIER_SLACK;
      const meets = (c.barriers ?? []).some((o) => LAMP_HOSTS.has(o.kind) && o.line.some((v, k) => k % 2 === 0 && (o !== w || k !== i) && Math.hypot(v - x, (o.line[k + 1] as number) - z) < half));
      return cut || meets ? 0 : lampPierHalf(w.kind);
    };
    for (let i = 2; i + 1 < w.line.length; i += 2) {
      const a = { x: w.line[i - 2] as number, z: w.line[i - 1] as number };
      const b = { x: w.line[i] as number, z: w.line[i + 1] as number };
      grid.insert({ a, b, half, ends: [i === 2 ? inset(0) : 0, i + 2 >= w.line.length ? inset(i) : 0] }, Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z));
    }
  }
  return grid;
};

/** The point of segment a-b nearest (x, z), `from` and `to` metres off its ends at the least (its middle, where it is too short). */
const nearestOn = (s: HostSegment, x: number, z: number, [from, to]: readonly [number, number] = [0, 0]): GroundPoint => {
  const [dx, dz] = [s.b.x - s.a.x, s.b.z - s.a.z];
  const len = Math.hypot(dx, dz) || 1;
  const [lo, hi] = from + to < len ? [from / len, 1 - to / len] : [0.5, 0.5];
  const t = Math.max(lo, Math.min(hi, ((x - s.a.x) * dx + (z - s.a.z) * dz) / (len * len)));
  return { x: s.a.x + dx * t, z: s.a.z + dz * t };
};

/**
 * `lampHost` over the chunks of `reach` (the map's, or a test's own laid by hand), each chunk's walls gridded the first
 * time a lamp near it asks.
 */
export const lampHostIn = (reach: ChunkReach): ((item: StreetPropItem) => GroundPoint | null) => {
  const grids = perChunk(hostsOf);
  const known = new WeakMap<StreetPropItem, GroundPoint | null>();
  return (item) => {
    if (!STANDING_LAMPS.has(item.prop)) return null;
    const seen = known.get(item);
    if (seen !== undefined) return seen;
    let best: { p: GroundPoint; d: number } | null = null;
    const r = LAMP_HOST_BOX;
    const box = { minX: item.x - r, maxX: item.x + r, minZ: item.z - r, maxZ: item.z + r };
    for (const c of reach.near(box, BARRIER_SLACK)) {
      grids(c).some(box.minX, box.minZ, box.maxX, box.maxZ, (s) => {
        const p = nearestOn(s, item.x, item.z);
        const d = Math.hypot(p.x - item.x, p.z - item.z);
        if (distanceToPiece(item, p.x, p.z) < FURNITURE_ROOM + s.half && (best === null || d < best.d)) best = { p: nearestOn(s, item.x, item.z, s.ends), d };
        return false;
      });
    }
    const found = (best as { p: GroundPoint } | null)?.p ?? null;
    known.set(item, found);
    return found;
  };
};

/**
 * The point of the low wall's axis a standing lamp stands on: the nearest of the walls whose
 * axis there its footprint comes within `FURNITURE_ROOM` and the wall's half thickness of; null
 * for any other piece. The same test as the wall giving way to the furniture, so no low wall gives
 * way to a lamp any more.
 */
export const lampHost = lampHostIn(MAP_REACH);
