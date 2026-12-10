import type { MapLabelVm, MapRectVm, MapVm } from "@seki/ui";
import { CITY_MAP_GAME_TABLE } from "./city-map-game.generated";
import type { CityMapGameTable, GameLayerRect } from "./city-map-game-table";

/**
 * The city map's game layer, baked (ADR-0115 B3c5c3a): the blocks, decks, stairs, lifts, ladders and
 * water of the game's scenes, as `buildDistrictMap` classifies them over the ground under them. Their
 * heights and that ground come from the chunks' content (the decks of Krakowskie Przedmieście and the
 * Old Town, the paving under the car wash's cars), which the game holds only round the player; the map
 * shows the whole city, so it reads the table instead. `pnpm map:bake` writes the table from the content,
 * and the test of the bake (`city-map-game.test.ts`) fails when the scenes and the table differ.
 *
 * Pattern: data baked offline and read at run time (Unity's NavMesh bake, Unreal's World Partition
 * minimap and HLOD built from the levels in the editor), behind one function the map reads (Repository).
 */

/** The game's named interiors as the map's venues (ADR-0100), from the table: the rooms they stand by are the content's (B3c5c3b). */
export const cityMapInteriors = (t: CityMapGameTable = CITY_MAP_GAME_TABLE): MapLabelVm[] =>
  t.interiors.map(([text, x, z]) => ({ kind: "venue", text, key: true, venue: "interior", x, z, angle: 0 }));

/**
 * The map's buildings the set pieces clear (W-3, the car wash; ADR-0045), from the table as `chunk/index`: whether one
 * is cleared reads the set piece's blocks on the terrain under them (`clearedBuilding`), which the game holds only
 * round the player (B3c5c3b).
 */
export const cityMapCleared = (t: CityMapGameTable = CITY_MAP_GAME_TABLE): ReadonlySet<string> => new Set(t.cleared.map(([chunk, i]) => `${chunk}/${i}`));

/** The fields of the city map the game layer gives. */
export type CityMapGame = Pick<MapVm, "bounds" | "blocks" | "streets" | "decks" | "links" | "water">;

const rect = ([x, z, w, d]: GameLayerRect): MapRectVm => ({ x, z, w, d });

/** The game layer from the table, new objects each call; a field the table leaves out stays out. */
export const cityMapGame = (t: CityMapGameTable = CITY_MAP_GAME_TABLE): CityMapGame => ({
  bounds: rect(t.bounds),
  blocks: t.blocks.map(rect),
  streets: t.streets.map(rect),
  ...(t.decks ? { decks: t.decks.map(rect) } : {}),
  ...(t.links ? { links: t.links.map(([kind, x, z]) => ({ kind, x, z })) } : {}),
  ...(t.water ? { water: t.water.map(rect) } : {}),
});
