import type { LublinBuildingData, LublinChunkData, LublinMapBuildingData, LublinMapChunkData } from "./types";

/**
 * The map tiles' `map` layer (ADR-0115 B3): each chunk cut down to what the city map draws and
 * names, the light index of the whole city the game holds while the rest of a tile's content is
 * there only round the player. `pnpm osm:build` writes it next to the `chunks` layer; a city a tool
 * or a test sets without it gets it from its chunks here. Type imports only: the generators load
 * this file in native node.
 */

const mapBuilding = (b: LublinBuildingData): LublinMapBuildingData => ({
  x: b.x,
  z: b.z,
  outline: b.outline,
  use: b.use,
  ...(b.name === undefined ? {} : { name: b.name }),
  ...(b.heritage ? { heritage: b.heritage } : {}),
  ...(b.venues?.length ? { venues: b.venues } : {}),
});

/** A chunk as the map's layer holds it: its surfaces, its buildings, its named streets and its squares. */
export const mapChunkOf = (c: LublinChunkData): LublinMapChunkData => ({
  id: c.id,
  district: c.district,
  bounds: c.bounds,
  ground: c.ground.map((g) => ({ surface: g.surface, outline: g.outline })),
  buildings: c.buildings.map(mapBuilding),
  streets: c.streets.filter((s) => s.name).map((s) => ({ name: s.name, line: s.line })),
  ...(c.squares ? { squares: c.squares } : {}),
});
