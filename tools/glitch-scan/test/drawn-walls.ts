import type { GroundPoint } from "../../../packages/core/src";
import { CAPSULE_SITE } from "../../../packages/sim/src/content/capsule-room";
import { clearedBuilding } from "../../../packages/sim/src/content/cleared-buildings";
import { buildingProp } from "../../../packages/sim/src/content/lublin/city";
import { MAP_REACH } from "../../../packages/sim/src/content/lublin/map-chunks";
import { type BuildingOutline, type BuildingWalls, buildingWalls } from "../../../packages/sim/src/content/lublin/places";
import { MAP_CHUNKS, ROOM_SITES, type RoomSite } from "../../../packages/sim/src/content/lublin/sites";
import type { LublinBuildingData, LublinChunkData } from "../../../packages/sim/src/content/lublin/types";

/**
 * The map's walls as the game draws its buildings (G-191), for the scan's checks by the outlines:
 * a tenement with a room cut into its ground floor (ADR-0045: the clinic, Neon Koi, the capsule
 * room) has its front straightened onto the room's (`buildingProp`), up to 0.6 m off the import's
 * outline that `places.ts` reads, so a sign or a door on that front fell in or out of the wall there.
 */

/** The rooms cut into the map's buildings. */
export const CUT_SITES: readonly RoomSite[] = [...ROOM_SITES, CAPSULE_SITE];

/** A building's outline in the world as the game draws it: with its room's front straightened when it has one. */
export const drawnOutline = (b: LublinBuildingData, site: RoomSite | undefined): GroundPoint[] => {
  if (site) {
    const view = buildingProp(b, { site, doors: [] }).view;
    if (view.kind === "building") return view.outline.map((p) => ({ x: p.x + b.x, z: p.z + b.z }));
  }
  const pts: GroundPoint[] = [];
  for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
  return pts;
};

/** A chunk's buildings that stay, as `places.ts` takes them, their outlines drawn. */
const drawnOutlines = (c: LublinChunkData): BuildingOutline[] =>
  c.buildings.filter((b) => !clearedBuilding(b)).map((b) => ({ id: b.id, pts: drawnOutline(b, CUT_SITES.find((s) => s.building === b.id)) }));

let walls: BuildingWalls | undefined;
const drawn = (): BuildingWalls => (walls ??= buildingWalls(MAP_CHUNKS, MAP_REACH, drawnOutlines));

/** Is (x, z) inside a building of the map as drawn? */
export const inBuilding = (x: number, z: number): boolean => drawn().inBuilding(x, z);

/** The nearest drawn wall point to (x, z), its distance and the wall's outward normal (`places.ts`' `nearestWall`). */
export const nearestWall = (x: number, z: number, facing = false): ReturnType<BuildingWalls["nearestWall"]> => drawn().nearestWall(x, z, facing);

/** The drawn walls for the checks that take them. */
export const DRAWN_WALLS = { inBuilding, nearestWall } as const;
