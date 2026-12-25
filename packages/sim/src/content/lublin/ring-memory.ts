import type { MapTileId } from "@seki/core";

/**
 * A ring of tiles round a point kept with what it was made of (ADR-0079 E3b, stage 3): made again only once the point
 * or one of `parts` (a count of the tiles that came and went, the ids the ring is next to) is another. The stream asks
 * each ring up to five times a frame, standing or walking. The key holds the numbers x and z, never the point: the
 * player's position moves in place. It keeps the one last ring, as one source asks (the player), so a reader elsewhere
 * (a load's point) costs one making more. Only the ring is kept: what is in, on its way, held by a reader or waiting to
 * be asked for again is looked at each time.
 *
 * Pattern: Dirty Flag (Nystrom, "Game Programming Patterns") with a version count as its flag.
 */
export class RingMemory {
  private x = Number.NaN;
  private z = Number.NaN;
  private parts: readonly (MapTileId | number)[] = [];
  private tiles: readonly MapTileId[] = [];

  /** The ring round (x, z) of `parts`, by `make` when it is not the last one asked for; frozen, as every asker gets the same list. */
  round(x: number, z: number, parts: readonly (MapTileId | number)[], make: () => MapTileId[]): readonly MapTileId[] {
    if (x === this.x && z === this.z && parts.length === this.parts.length && parts.every((p, i) => p === this.parts[i])) return this.tiles;
    this.tiles = Object.freeze(make());
    this.x = x;
    this.z = z;
    this.parts = parts;
    return this.tiles;
  }
}
