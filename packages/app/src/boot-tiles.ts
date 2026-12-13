import type { SessionTiles } from "./session-deps";

/**
 * The map's tiles `boot.ts` opened round the boot point (ADR-0115 B3c6d3), handed to `main.tsx`, which loads after
 * them: the stream the game session brings its tiles in through. None before the boot, or on the preview's page.
 */
let booted: SessionTiles | undefined;
/** Whether the map on the server was deployed anew since the index the tiles stream by (`FetchTilePort.mapUpdated`, ADR-0115 B3c8d4). */
let updated: (() => boolean) | undefined;

export const setBootTiles = (tiles: SessionTiles, mapUpdated?: () => boolean): void => {
  booted = tiles;
  updated = mapUpdated;
};

export const bootTiles = (): SessionTiles | undefined => booted;

/** Whether the map was deployed anew since the boot's index; false without tiles. */
export const bootMapUpdated = (): boolean => updated?.() ?? false;
