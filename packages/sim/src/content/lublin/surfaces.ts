import { type GroundSurface, SURFACE_LIFT, pointInPairRingEvenOdd } from "@seki/core";
import { perChunk } from "./chunk-reach";
import { MAP_REACH } from "./map-chunks";
import { TileMemo } from "./tile-memo";

/**
 * The map's paved surfaces (ADR-0050): the pieces of ground the chunks lay, found under a point,
 * so a lane keeps to the carriageway, a parked car to the kerb and the drawn surface its lift. Per
 * chunk (ADR-0115 B3b): a point reads the chunks whose bounds hold it, and no other.
 */

type Pt = readonly [number, number];

interface Area {
  readonly surface: GroundSurface;
  /** Laid on a bridge's deck (ADR-0053). */
  readonly deck: boolean;
  readonly pts: readonly Pt[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A chunk's surfaces as areas, in its draw order: they lie in its bounds (the import clips them, tested). */
const areasOf = perChunk((c): readonly Area[] =>
  c.ground.map((g) => {
    const pts: Pt[] = [];
    for (let i = 0; i + 1 < g.outline.length; i += 2) pts.push([g.outline[i] as number, g.outline[i + 1] as number]);
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    return { surface: g.surface, deck: g.deck !== undefined, pts, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  }),
);

/** Side of a cell of the areas' lookup (m). */
const CELL = 32;
/** Slack for an area's points off its chunk's bounds by rounding (m). */
const SLACK = 0.01;
/**
 * The areas whose boxes meet a 32 m cell, in draw order over the whole map (the chunks' order, then
 * each chunk's), made when the cell is first asked for from the chunks whose bounds meet it
 * (ADR-0115 B3b): `at` gives those whose box holds a point, as a `SpatialHash` over the whole map did.
 */
const CELLS = new TileMemo<number, readonly Area[]>();
const cellAt = (x: number, z: number): readonly Area[] => {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const key = (cx + 32768) * 65536 + (cz + 32768);
  let found = CELLS.get(key);
  if (!found) {
    const [minX, maxX, minZ, maxZ] = [cx * CELL, (cx + 1) * CELL, cz * CELL, (cz + 1) * CELL];
    const chunks = MAP_REACH.near({ minX, maxX, minZ, maxZ }, SLACK);
    found = chunks.flatMap((c) => areasOf(c).filter((a) => a.minX <= maxX && a.maxX >= minX && a.minZ <= maxZ && a.maxZ >= minZ));
    // Gone once one of the chunks it read is no longer held (ADR-0115 B3c8b).
    CELLS.set(key, found, chunks);
  }
  return found;
};

const areasAt = (x: number, z: number): Area[] =>
  cellAt(x, z).filter((a) => x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ && pointInPairRingEvenOdd(x, z, a.pts));

/** The surfaces of the map under (x, z), in draw order. */
export const surfacesAt = (x: number, z: number): GroundSurface[] => areasAt(x, z).map((a) => a.surface);

/**
 * How far the renderer lifts the surface drawn at (x, z) above the ground there: the highest
 * `SURFACE_LIFT` of the pieces under it, those on a bridge's deck when the ground is the deck.
 */
export const surfaceLiftAt = (x: number, z: number, onDeck: boolean): number => {
  // `areasAt`'s, unmade: read under every wheel and every point of a car's body each substep.
  let lift = 0;
  for (const a of cellAt(x, z))
    if (a.deck === onDeck && x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ && pointInPairRingEvenOdd(x, z, a.pts)) lift = Math.max(lift, SURFACE_LIFT[a.surface]);
  return lift;
};

/**
 * The highest `SURFACE_LIFT` of the pieces whose boxes meet the box [x0, x1] x [z0, z1], on a deck or not (ADR-0120
 * D1): at least `surfaceLiftAt` at every point of the box.
 */
export const surfaceLiftIn = (x0: number, z0: number, x1: number, z1: number): number => {
  let lift = 0;
  for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
    for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++)
      for (const a of cellAt(cx * CELL, cz * CELL)) if (a.minX <= x1 && a.maxX >= x0 && a.minZ <= z1 && a.maxZ >= z0) lift = Math.max(lift, SURFACE_LIFT[a.surface]);
  return lift;
};

/** Is there the map's water at (x, z) on the ground (not a bridge's deck)? */
export const waterSurfaceAt = (x: number, z: number): boolean => areasAt(x, z).some((a) => a.surface === "water" && !a.deck);

/** The surfaces of a carriageway: its asphalt, and a zebra on it, a piece of its own since the ground is a partition (ADR-0078 step 3). */
export const CARRIAGEWAY: ReadonlySet<GroundSurface> = new Set<GroundSurface>(["road", "crossing"]);

/** Is (x, z) on a carriageway of the map? */
export const onRoad = (x: number, z: number): boolean => surfacesAt(x, z).some((s) => CARRIAGEWAY.has(s));
