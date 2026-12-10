import type { MapLinkKind } from "@seki/ui";

/** A rect of the baked game layer (`city-map-game.generated.ts`, ADR-0115 B3c5c3a): its centre and size, metres. */
export type GameLayerRect = readonly [x: number, z: number, w: number, d: number];
/** A link of the baked game layer: stairs, a lift or a ladder at (x, z). */
export type GameLayerLink = readonly [kind: MapLinkKind, x: number, z: number];
/** An interior's name on the map (ADR-0100), baked since B3c5c3b: its catalogue key over the middle of its biggest room. */
export type GameLayerInterior = readonly [name: string, x: number, z: number];
/** A map building a set piece clears (ADR-0045, baked since B3c5c3b): its chunk and its index among the chunk's buildings. */
export type GameLayerCleared = readonly [chunk: string, building: number];

/**
 * The baked table's shape: the game layer's fields of the city map, a rect as [x, z, w, d], a link as [kind, x, z],
 * the interiors' names as [key, x, z] and the map's buildings the set pieces clear as [chunk, index].
 */
export interface CityMapGameTable {
  readonly bounds: GameLayerRect;
  readonly blocks: readonly GameLayerRect[];
  readonly streets: readonly GameLayerRect[];
  readonly decks?: readonly GameLayerRect[];
  readonly links?: readonly GameLayerLink[];
  readonly water?: readonly GameLayerRect[];
  readonly interiors: readonly GameLayerInterior[];
  readonly cleared: readonly GameLayerCleared[];
}
