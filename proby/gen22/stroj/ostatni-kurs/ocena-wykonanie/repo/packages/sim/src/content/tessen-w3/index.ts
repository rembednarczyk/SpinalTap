import type { GroundPoint, StreetPropItem, Vec3, ViewDescriptor } from "@seki/core";
import type { ActorDef, BlockMaterial, StaticProp } from "../builders";
import { W3_CULVERT_ENTRY } from "./basement";
import { W3_HALL_BARRIERS, W3_HALL_PROPS, W3_HALL_SHELL } from "./hall";
import { W3_PALLETS } from "./hall-inside";
import { W3_EDGE_BARRIERS, W3_EDGE_PROPS } from "./quay";
import { W3_PUBLIC_ACTORS, W3_PUBLIC_PROPS, W3_YARD_PROPS, W3_ZONE_ACTORS } from "./public";
import { W3_TOWER_PROPS } from "./tower-pipes";
import { W3_Y, W3_ZONE } from "./site";
import { lazyArray } from "../lazy";

export * from "./site";
export { W3_NAV } from "./nav";
export { ESCORT_AMBUSH_Z, ESCORT_ROUTE, SNIPER_PERCHES, W3_CONTRACT_POSTS, W3_CONTRACT_SITE_SPAWNS, W3_ITEM_SPOTS, W3_SHIFT_MANAGER, W3_SMOKER, W3_TERMINAL_SPOTS, type ContractPost } from "./posts";
export { GENZO_SPOT } from "./public";
export { GENZO_BRAZIER, KAIUN_WALL, LADDER_BOARD, LOCKER_14_FRONT, PIPE_LANDING, TOWER_SMOKERS, W3_OUTSIDE_DETAIL } from "./outside-dress";
export {
  W3_AIRLOCK_POST,
  W3_CORE_BLIND_SPOT,
  W3_MANAGER_WINDOW,
  W3_OBSERVER,
  W3_PATROL_HALL,
  W3_PATROL_MANAGER,
  W3_PATROL_MEZZANINE,
  W3_ROOF_CAMERAS,
  W3_ROOF_N,
  W3_SERVER_CAMERA,
  W3_SERVER_N,
  W3_VIRUS_TERMINAL,
} from "./mission";
export { W3_ARMOURY_CHEST, W3_CHARGES_CASE, W3_STATION_SPOTS, W3_TECHNICIANS, W3_WAVE_AIRLOCKS, W3_WAVE_PICKUP, stationChargeAt } from "./mission-loud";
export { W3_OFFICE, W3_OFFICE_DOOR, W3_PIPE_LADDER, W3_TOWER_STAIR } from "./tower-pipes";
export { W3_BRIDGE_Z, W3_HALL_DOORS } from "./hall";
export { W3_CUTS, W3_LOCKER_14, W3_VAULTS } from "./basement";
export * as W3_LAYOUT from "./layout";
export { W3_UNSEEN_WALLS } from "./quay";

/**
 * W-3's props in the world (ADR-0082 stage 1): the hall's shell, the tower and the pipeline, the
 * edges, the public strip; last, the culvert's mouth to crawl in at (G-907), so the others' ids stay. On first use, as
 * the parts on the terrain (ADR-0115 B3b3b2a).
 */
export const W3_PROPS: readonly StaticProp[] = lazyArray(() => [...W3_HALL_PROPS, ...W3_TOWER_PROPS, ...W3_EDGE_PROPS, ...W3_YARD_PROPS, ...W3_PUBLIC_PROPS, W3_CULVERT_ENTRY]);
/** A plain block of W-3's inside, in the world: drawn by the renderer, not by its entity (ADR-0082 §4). */
export interface W3Block {
  readonly center: Vec3;
  readonly size: Vec3;
  readonly material: BlockMaterial;
}

/** A block the rooms' detail draws instead (ADR-0098): the pallets of parts on the hall's floor. */
const drawnByDetail = (c: Vec3): boolean => c.y < W3_Y + 1 && W3_PALLETS.some((r) => c.x > r.minX && c.x < r.maxX && c.z > r.minZ && c.z < r.maxZ);

/**
 * The plain blocks of the hall's rooms, the assembly hall, the test chamber and the basement
 * (`indoor` in the parts): scenery, so the entities are their solids alone and the renderer bakes
 * them into the hall's meshes with its own detail and light (ADR-0082 §4, stage 2b).
 */
export const W3_INSIDE_BLOCKS: readonly W3Block[] = W3_HALL_PROPS.flatMap((p) =>
  p.interior && p.scenery && p.view.kind === "block" && !drawnByDetail(p.center) ? [{ center: p.center, size: p.view.size, material: p.view.material }] : [],
);
export { W3_CRANE_BRIDGE, W3_PALLETS } from "./hall-inside";

/** Genzō on the public strip, the docker in the zone. */
export const W3_ACTORS: readonly ActorDef[] = [...W3_PUBLIC_ACTORS, ...W3_ZONE_ACTORS];

/** The barriers W-3 lays (its fence, railings, the retaining wall, row S's roof fence), drawn with the furniture. */
export const W3_BARRIERS: readonly StreetPropItem[] = lazyArray(() => [...W3_EDGE_BARRIERS, ...W3_HALL_BARRIERS]);

/** The x where Nabrzeże's chunks meet (`nabrzeze-0-1` | `nabrzeze-1-1`): a ground piece is draped on one chunk's terrain. */
const CHUNK_SEAM = 2500;

/** The part of a ring on one side of x = `at` (Sutherland-Hodgman against one line). */
const clipX = (ring: readonly GroundPoint[], at: number, keepWest: boolean): GroundPoint[] => {
  const out: GroundPoint[] = [];
  const side = (p: GroundPoint) => (keepWest ? at - p.x : p.x - at);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as GroundPoint;
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const [sa, sb] = [side(a), side(b)];
    if (sa >= 0) out.push(a);
    if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) out.push({ x: at, z: a.z + ((b.z - a.z) * sa) / (sa - sb) });
  }
  return out;
};

/** What the renderer draws of W-3 for good, with the city (`WORLD_SCENERY`), by the point that picks its chunk. */
export interface W3SceneryItem {
  readonly view: ViewDescriptor;
  readonly at: Vec3;
  /** A point inside the piece's chunk. */
  readonly in: GroundPoint;
}

const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * The zone's yards paved (asphalt over the riverside wood's lawn, which reaches far past the
 * fence and stays), one piece per chunk; the hall's shell; the barriers, one view per chunk.
 */
export const W3_SCENERY: readonly W3SceneryItem[] = lazyArray(() => [
  ...[true, false].map((west): W3SceneryItem => {
    const outline = clipX(W3_ZONE, CHUNK_SEAM, west);
    return { view: { kind: "ground", surface: "road", outline }, at: ORIGIN, in: { x: CHUNK_SEAM + (west ? -10 : 10), z: 420 } };
  }),
  ...W3_HALL_SHELL.map((s): W3SceneryItem => ({ view: s.view, at: s.at, in: { x: s.at.x, z: s.at.z } })),
  ...[true, false].map((west): W3SceneryItem => {
    const items = W3_BARRIERS.filter((i) => (i.x < CHUNK_SEAM) === west);
    return { view: { kind: "street-props", items }, at: ORIGIN, in: { x: CHUNK_SEAM + (west ? -10 : 10), z: 420 } };
  }),
]);
