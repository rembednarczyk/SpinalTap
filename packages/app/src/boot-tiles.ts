import type { SessionTiles } from "./session-deps";

/**
 * The map's tiles `boot.ts` opened round the boot point (ADR-0115 B3c6d3), handed to `main.tsx`, which loads after
 * them: the stream the game session brings its tiles in through. None before the boot, or on the preview's page.
 */
let booted: SessionTiles | undefined;

export const setBootTiles = (tiles: SessionTiles): void => {
  booted = tiles;
};

export const bootTiles = (): SessionTiles | undefined => booted;
