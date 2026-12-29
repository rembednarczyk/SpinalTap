import { MAP_REACH } from "./map-chunks";
import type { LublinBuildingData, LublinChunkData } from "./types";
import { isLandmark } from "./vertical";

/**
 * How worn the walls of a district are (ADR-0143 P3a-3, the user on 28.12: fewer marks in the middle of the city, more in the
 * quarters less looked after): 0 kept, 1 as the vision has its walls, 2 neglected. The fronts of 2077 on Krakowskie have a
 * state of their own (`facade2077/state.ts`).
 */
export const WALL_STATE: Readonly<Record<LublinChunkData["district"], number>> = {
  "shinsekai-7": 0.5,
  niecala: 0.5,
  chopina: 0.5,
  kanal: 0.5,
  podwale: 1,
  targ: 1.3,
  czechowka: 1.5,
  doki: 1.75,
};

/** How far from a district's border its state is its own (m): between two of them it goes over in twice as much, so no border cuts a row of houses. */
export const STATE_EASE = 30;

/** The state of the walls round a place: its district's, eased into the next one's at their border; 0 off the map. */
export const wallStateAt = (x: number, z: number): number => {
  const off = new Map<LublinChunkData["district"], number>();
  for (const { district, bounds: b } of MAP_REACH.near({ minX: x, maxX: x, minZ: z, maxZ: z }, STATE_EASE)) {
    const d = Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
    off.set(district, Math.min(off.get(district) ?? STATE_EASE, d));
  }
  let [sum, all] = [0, 0];
  for (const [district, d] of off) {
    const share = 1 - d / STATE_EASE;
    sum += share * WALL_STATE[district];
    all += share;
  }
  return all > 0 ? sum / all : 0;
};

/**
 * Tenements of the register of monuments that the map does not mark as such, by their element of the map and their entry in it
 * (National Institute of Cultural Heritage, "Rejestr zabytków nieruchomych, woj. lubelskie", 13.08.2026, looked up by address).
 */
export const LISTED_WALLS: ReadonlyMap<string, string> = new Map([
  // The Lubomelskis' tenement, Rynek 8.
  ["r18246399", "A/267"],
  // Archidiakońska 3.
  ["w66293636", "A/526"],
]);

/** Whether a building's walls are kept whatever its district: a landmark, a church, a public or a listed house. */
export const keptWalls = (b: Pick<LublinBuildingData, "id" | "use" | "name" | "heritage">): boolean => isLandmark(b) || b.heritage === true || LISTED_WALLS.has(b.id);
