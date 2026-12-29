import { BUILDING_OVERHANG, CANOPY_POST, type LublinBuildingData, type LublinChunkData, canopyPosts, keptWalls } from "@seki/sim/lublin";
import type { WallMaterial } from "../facade-style";
import { chunksNearBox, keyedAt } from "../map-reach";
import { BELL_TOWERS, type BellTower } from "./bell-towers";
import { type P2, centroid, pointInRing } from "../polygon";
import { type CableAnchor, type LandmarkPart, RECIPE_BY_OSM } from "./recipes";

/**
 * Which map building a recipe's OSM id is (ADR-0062). A building view carries no OSM id, but the
 * entity of a map building stands at its data's position (the outline's centroid, rounded to
 * 0.1 m), so the recipes' ids are looked up in the map data and matched by that position and the
 * outline's corner count. The parts lifted onto a part and the tenements its cables run to come
 * from the same data. Per chunk (ADR-0115 B3c3): a place reads the chunks within `AT_SLACK` of it
 * (`keyedAt`), and a chunk's parts take the data of the chunks within `LANDMARK_CONTEXT` of it, so
 * the renderer reads the map data round the views it draws, not the whole city's.
 */

/** How far from a part's position another building's position may lie to count as its neighbour, metres. */
const NEARBY = 30;
/**
 * How far past a chunk's bounds the data its parts take lies (m): a neighbour within `NEARBY` of a part's position,
 * a part lifted onto one, under its outline (up to `BUILDING_OVERHANG` past the chunk), and the tenements its cables
 * run to (in its own chunk on the map of 6.12). A test holds the parts per chunk equal to the whole city's.
 */
export const LANDMARK_CONTEXT = BUILDING_OVERHANG + NEARBY;

const keyOf = (x: number, z: number, corners: number): string => `${Math.round(x * 10)},${Math.round(z * 10)},${corners}`;
/** A building's key: its position and its outline's corner count. */
const buildingKey = (b: LublinBuildingData): string => keyOf(b.x, b.z, b.outline.length / 2);

/** The world outline of a building of the data. */
const ringOf = (b: LublinBuildingData): P2[] => Array.from({ length: b.outline.length / 2 }, (_, i) => ({ x: b.x + (b.outline[i * 2] as number), z: b.z + (b.outline[i * 2 + 1] as number) }));

/** The buildings of the chunks a recipe has a part for. */
const recipeBuildings = (chunks: readonly LublinChunkData[]): LublinBuildingData[] => chunks.flatMap((c) => c.buildings.flatMap((b) => (RECIPE_BY_OSM.has(b.id) ? [b] : [])));

/**
 * Recipe parts by position and corner count, from the given map data, with the parts lifted onto each: the parts of
 * `chunks`, their neighbours, lifted parts and cables' tenements from `context` (the chunks themselves by default).
 */
export const landmarkIndex = (chunks: readonly LublinChunkData[], context: readonly LublinChunkData[] = chunks): ReadonlyMap<string, LandmarkPart> => {
  const found = recipeBuildings(chunks);
  const parts = context === chunks ? found : recipeBuildings(context);
  const wanted = new Set([...RECIPE_BY_OSM.values()].flatMap((p) => p.part.tier.cables ?? []));
  const anchors = new Map(context.flatMap((c) => c.buildings.flatMap((b): [string, CableAnchor][] => (wanted.has(b.id) ? [[b.id, { ring: ringOf(b), top: b.y + b.height }]] : []))));
  const out = new Map<string, LandmarkPart>();
  for (const b of found) {
    const part = RECIPE_BY_OSM.get(b.id) as LandmarkPart;
    const ring = ringOf(b);
    // Standing on its top, from the data: the tower on the annex, not the octagon on the tower.
    const above = parts.filter((o) => o !== b && o.soffit !== undefined && Math.abs(o.y + o.soffit - b.y - b.height) < 0.3 && RECIPE_BY_OSM.get(o.id)?.recipe === part.recipe && pointInRing(centroid(ringOf(o)), ring)).map(ringOf);
    const cableTo = (part.part.tier.cables ?? []).flatMap((id) => anchors.get(id) ?? []);
    // Standing against it or overlapping its fronts in the data (Teatr NN by Brama Grodzka).
    const nearby = context.flatMap((c) => c.buildings.flatMap((o) => (RECIPE_BY_OSM.get(o.id)?.recipe !== part.recipe && Math.hypot(o.x - b.x, o.z - b.z) < NEARBY ? [ringOf(o)] : [])));
    out.set(buildingKey(b), { ...part, ...(above.length > 0 ? { above } : {}), ...(cableTo.length > 0 ? { cableTo } : {}), ...(nearby.length > 0 ? { nearby } : {}) });
  }
  return out;
};

/** A chunk's recipe parts, with the data of the chunks round it; none read for a chunk without a recipe's building. */
const chunkLandmarks = (c: LublinChunkData): ReadonlyMap<string, LandmarkPart> =>
  recipeBuildings([c]).length === 0 ? new Map() : landmarkIndex([c], chunksNearBox(c.bounds, LANDMARK_CONTEXT));

const landmarks = keyedAt(chunkLandmarks);

/** The recipe part of the map building standing at (x, z) with an outline of `corners` points, or null. */
export const landmarkAt = (x: number, z: number, corners: number): LandmarkPart | null => landmarks(x, z, keyOf(x, z, corners)) ?? null;

const bellTowers = keyedAt((c) => new Map(c.buildings.flatMap((b): [string, readonly BellTower[]][] => {
  const towers = BELL_TOWERS.get(b.id);
  return towers ? [[buildingKey(b), towers]] : [];
})));

/** The bell towers of the renderer's on the map building standing at (x, z) with an outline of `corners` points: a church's of `BELL_TOWERS` (G-215), else none. */
export const bellTowersAt = (x: number, z: number, corners: number): readonly BellTower[] => bellTowers(x, z, keyOf(x, z, corners)) ?? [];

const towers = keyedAt((c) => new Map(c.buildings.flatMap((b): [string, true][] => (b.tower ? [[buildingKey(b), true]] : []))));

/** Whether the map building standing at (x, z) with an outline of `corners` points is a tower of the map (`tower`, G-232). */
export const towerAt = (x: number, z: number, corners: number): boolean => towers(x, z, keyOf(x, z, corners)) ?? false;

const kept = keyedAt((c) => new Map(c.buildings.flatMap((b): [string, true][] => (keptWalls(b) ? [[buildingKey(b), true]] : []))));

/** Whether the walls of the map building standing at (x, z) are kept: a landmark, a church, a public or a listed house (`keptWalls`). */
export const keptAt = (x: number, z: number, corners: number): boolean => kept(x, z, keyOf(x, z, corners)) ?? false;

/** The walls the map gives a building (G-244): `building:material` and `building:colour`. */
export interface MappedWall {
  readonly material?: WallMaterial;
  readonly wallColour?: string;
  /** A landmark, a church, a public or a listed house (`keptAt`): its walls are kept, whatever its district (ADR-0143 P3a-3). */
  readonly kept?: true;
}

const walls = keyedAt((c) =>
  new Map(c.buildings.flatMap((b): [string, MappedWall][] => (b.material || b.colour ? [[buildingKey(b), { ...(b.material ? { material: b.material } : {}), ...(b.colour ? { wallColour: b.colour } : {}) }]] : []))),
);

/** The walls of the map building standing at (x, z) with an outline of `corners` points, empty where the map is silent. */
export const wallAt = (x: number, z: number, corners: number): MappedWall => walls(x, z, keyOf(x, z, corners)) ?? {};

/** A roof on posts of the map (G-063): its posts' centres in world metres and their side. */
export interface MappedCanopy {
  readonly posts: readonly P2[];
  readonly post: number;
}

const canopies = keyedAt((c) =>
  new Map((c.canopies ?? []).map((k): [string, MappedCanopy] => [keyOf(k.x, k.z, k.outline.length / 2), { posts: canopyPosts(k).map((p) => ({ x: p.x + k.x, z: p.z + k.z })), post: CANOPY_POST }])),
);

/** The roof on posts standing at (x, z) with an outline of `corners` points (`canopies` of the data), or null. */
export const canopyAt = (x: number, z: number, corners: number): MappedCanopy | null => canopies(x, z, keyOf(x, z, corners)) ?? null;
